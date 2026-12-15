(function () {
  'use strict';
  var login = document.getElementById('login');
  var dashboard = document.getElementById('dashboard');
  var message = document.getElementById('message');
  var role;

  async function api(url, options) {
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 20000);
    try {
    var response = await fetch(url, Object.assign({}, options, { signal: controller.signal }));
    if (response.status === 404 && url === '/api/membership/admin/login') {
      throw new Error('Admin login API not found. Restart the website server and try again.');
    }
    if (!(response.headers.get('content-type') || '').toLowerCase().includes('application/json')) {
      throw new Error('Server did not return JSON. Open the admin page through the running website server.');
    }
    var raw = await response.text();
    if (!raw.trim()) throw new Error('Server returned an empty response for ' + url + ' (HTTP ' + response.status + ').');
    var body;
    try { body = JSON.parse(raw); }
    catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new Error('Server returned invalid JSON for ' + url + ' (HTTP ' + response.status + ').');
    }
    if (!response.ok) throw new Error((body.error || 'Request failed.') + (body.detail ? ' (' + body.detail + ')' : ''));
    return body;
    } finally { clearTimeout(timeout); }
  }
  function post(url, body) {
    return api(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  }
  function text(tag, value) {
    var element = document.createElement(tag);
    element.textContent = value;
    return element;
  }
  async function refreshPayments() {
    var target = document.getElementById('payments');
    var result = await api('/api/membership/admin/payments');
    target.replaceChildren();
    if (!result.payments.length) target.appendChild(text('p', 'No pending payments.'));
    result.payments.forEach(function (payment) {
      var card = document.createElement('article');
      card.className = 'panel stack';
      var user = payment.users || {};
      card.appendChild(text('strong', (user.name || 'User') + ' — ' + (user.email || '')));
      card.appendChild(text('span', payment.plan_name + ' · ' + payment.currency + ' ' + payment.amount));
      card.appendChild(text('span', 'Transaction ID: ' + payment.transaction_id));
      var screenshot = text('a', 'View screenshot');
      screenshot.href = '/api/membership/admin/payments/' + encodeURIComponent(payment.id) + '/screenshot';
      screenshot.target = '_blank';
      screenshot.rel = 'noopener';
      card.appendChild(screenshot);
      var actions = document.createElement('div');
      actions.className = 'row';
      ['approved', 'rejected'].forEach(function (decision) {
        var button = text('button', decision === 'approved' ? 'APPROVE' : 'REJECT');
        button.type = 'button';
        button.addEventListener('click', async function () {
          if (!window.confirm(decision === 'approved' ? 'Approve this payment?' : 'Reject this payment?')) return;
          button.disabled = true;
          busyActions++;
          try {
            await post('/api/membership/admin/payments/' + encodeURIComponent(payment.id) + '/review', { decision: decision });
            message.textContent = 'Payment ' + decision + '.';
            await refreshPayments();
          } catch (error) { message.textContent = error.message; button.disabled = false; }
          finally { busyActions--; }
        });
        actions.appendChild(button);
      });
      card.appendChild(actions);
      target.appendChild(card);
    });
  }
  async function refreshSettings() {
    var result = await api('/api/membership/plans');
    settingsPlans = result.plans;
    renderSettings();
  }
  var settingsPlans = [];
  var availablePlans = [];
  function renderSettings() {
    var country = document.getElementById('price-country').value;
    var target = document.getElementById('plan-settings');
    target.replaceChildren();
    if (!country) return;
    var form = document.createElement('form');
    form.className = 'stack';
    var inputs = [];
    settingsPlans.forEach(function (plan) {
      var label = text('label', plan.name + ' (' + (country === 'IN' ? 'INR' : 'PKR') + ')');
      var input = document.createElement('input');
      input.type = 'number';
      input.min = '0.01';
      input.max = '10000000';
      input.step = '0.01';
      input.required = true;
      input.value = plan.rates[country] == null ? '' : plan.rates[country];
      label.appendChild(input);
      form.appendChild(label);
      inputs.push({ plan: plan, input: input });
    });
    if (!inputs.length) { target.appendChild(text('p', 'No plans are available.')); return; }
    var save = text('button', 'Save Prices');
    save.type = 'submit';
    form.appendChild(save);
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      var selector = document.getElementById('price-country');
      save.disabled = true;
      selector.disabled = true;
      inputs.forEach(function (entry) { entry.input.disabled = true; });
      try {
        await post('/api/membership/admin/country-rates', {
          country: country, rates: inputs.map(function (entry) { return { planId: entry.plan.id, rate: Number(entry.input.value) }; })
        });
        inputs.forEach(function (entry) { entry.plan.rates[country] = Number(entry.input.value); });
        message.textContent = 'Prices saved for ' + (country === 'IN' ? 'India.' : 'Pakistan.');
      } catch (error) { message.textContent = error.message; }
      finally {
        save.disabled = false;
        selector.disabled = false;
        inputs.forEach(function (entry) { entry.input.disabled = false; });
      }
    });
    target.appendChild(form);
  }
  var ticker, userPoll, usersLoading = false, busyActions = 0, users = [], hasMore = false, section = '', sectionVersion = 0;
  function choosePlan(user, actions) {
    var select = document.createElement('select');
    select.setAttribute('aria-label', 'Select plan for ' + user.name);
    var placeholder = text('option', 'Select plan');
    placeholder.value = '';
    select.appendChild(placeholder);
    availablePlans.forEach(function (plan) {
      var option = text('option', plan.name);
      option.value = plan.id;
      select.appendChild(option);
    });
    actions.appendChild(select);
    return select;
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function userState(user, now) {
    var end = user.expires_at ? Date.parse(user.expires_at) : NaN;
    if (user.role === 'admin' || user.role === 'super_admin') return { label: 'ADMIN', left: null };
    if (user.blocked) return { label: 'BLOCKED', left: null };
    if (Number.isFinite(end) && end > now && user.access_enabled) return { label: 'ACTIVE', left: end - now };
    if (Number.isFinite(end)) return { label: 'EXPIRED', left: null };
    return { label: 'PENDING', left: null };
  }
  async function refreshUsers(loadMore) {
    if (usersLoading || !['pending', 'active', 'blocked', 'expired', 'admins'].includes(section)) return;
    usersLoading = true;
    var currentSection = section;
    var version = sectionVersion;
    var moreButton = document.getElementById('load-more');
    moreButton.disabled = true;
    try {
    var last = loadMore ? users[users.length - 1] : null;
    var count = loadMore ? 20 : Math.max(20, users.length);
    var fetched = [], result;
    do {
      var query = '?status=' + encodeURIComponent(currentSection);
      if (last) query += '&beforeTime=' + encodeURIComponent(last.created_at) + '&beforeId=' + encodeURIComponent(last.id);
      result = await api('/api/membership/admin/users' + query);
      if (version !== sectionVersion) return;
      fetched = fetched.concat(result.users);
      last = result.users[result.users.length - 1];
    } while (result.hasMore && last && fetched.length < count);
    var pendingPayments = {};
    if (currentSection === 'pending') {
      var payments = (await api('/api/membership/admin/payments')).payments;
      if (version !== sectionVersion) return;
      payments.forEach(function (payment) {
        if (!pendingPayments[payment.user_id]) pendingPayments[payment.user_id] = payment;
      });
    }
    if (result.needsMigration) message.textContent = 'Block ke liye Supabase SQL Editor mein membership-add-blocked.sql run karein.';
    var offset = Date.parse(result.serverTime) - Date.now();
    var target = document.getElementById('users');
    target.replaceChildren();
    clearInterval(ticker);
    var cards = [];
    users = loadMore ? users.concat(fetched) : fetched;
    hasMore = result.hasMore;
    moreButton.classList.toggle('hidden', !hasMore);
    users.forEach(function (user) {
      var card = document.createElement('article');
      card.className = 'panel stack';
      var status = text('strong', '');
      var timer = text('span', '');
      var actions = document.createElement('div');
      actions.className = 'row';
      function action(label, endpoint, body, confirmMessage, paymentId) {
        var button = text('button', label);
        button.type = 'button';
        if ((endpoint === 'delete' || endpoint === 'reset-device') && role !== 'super_admin') {
          button.disabled = true;
          button.title = 'Super admin required';
        }
        button.addEventListener('click', async function () {
          var data = typeof body === 'function' ? body() : body;
          if (!data) { message.textContent = 'Select a plan first.'; return; }
          if (confirmMessage && !window.confirm(confirmMessage)) return;
          button.disabled = true;
          busyActions++;
          try {
            var url = paymentId ? '/api/membership/admin/payments/' + encodeURIComponent(paymentId) + '/review'
              : '/api/membership/admin/users/' + encodeURIComponent(user.id) + '/' + endpoint;
            await post(url, data);
            message.textContent = label + ' completed.';
            await refreshUsers();
          } catch (error) { message.textContent = error.message; button.disabled = false; }
          finally { busyActions--; }
        });
        actions.appendChild(button);
      }
      var planSelect;
      var pendingPayment = pendingPayments[user.id];
      if (currentSection === 'pending') {
        if (pendingPayment) {
          card.appendChild(text('span', pendingPayment.plan_name + ' · ' + pendingPayment.currency + ' ' + pendingPayment.amount));
          var receipt = text('a', 'View payment screenshot');
          receipt.href = '/api/membership/admin/payments/' + encodeURIComponent(pendingPayment.id) + '/screenshot';
          receipt.target = '_blank';
          receipt.rel = 'noopener';
          card.appendChild(receipt);
          action('APPROVE', 'review', { decision: 'approved' }, 'Approve this payment?', pendingPayment.id);
        } else {
          planSelect = choosePlan(user, actions);
          action('APPROVE', 'approve', function () { return planSelect.value ? { planId: planSelect.value } : null; },
            'No pending payment was found. Approve this user manually?');
        }
      }
      if (currentSection === 'blocked') {
        if (!user.expires_at || Date.parse(user.expires_at) <= Date.now() + offset) planSelect = choosePlan(user, actions);
        action('UNBLOCK', 'block', function () {
          return planSelect && !planSelect.value ? null : { blocked: false, planId: planSelect ? planSelect.value : undefined };
        }, 'Unblock this user?');
        var alreadyBlocked = text('button', 'BLOCK');
        alreadyBlocked.type = 'button';
        alreadyBlocked.disabled = true;
        actions.appendChild(alreadyBlocked);
      } else if (currentSection !== 'admins') {
        action('BLOCK', 'block', { blocked: true }, 'Block this user?');
        if (currentSection === 'active') {
          var alreadyActive = text('button', 'UNBLOCK');
          alreadyActive.type = 'button';
          alreadyActive.disabled = true;
          actions.appendChild(alreadyActive);
        }
      }
      if (currentSection !== 'admins') action('DELETE USER', 'delete', {}, 'Are you sure you want to delete this user?');
      if (currentSection === 'active') action('RESET DEVICE', 'reset-device', {}, 'Kya aap is user ka device reset karna chahte hain?');
      card.append(text('span', user.name + ' — ' + user.email), status, timer, actions);
      target.appendChild(card);
      cards.push({ user: user, status: status, timer: timer, last: null });
    });
    if (!users.length) target.appendChild(text('p', 'No users in this section.'));
    function tick() {
      var now = Date.now() + offset;
      var changed = false;
      cards.forEach(function (card) {
        var state = userState(card.user, now);
        card.status.textContent = state.label;
        if (state.left !== null) {
          var s = Math.floor(state.left / 1000);
          card.timer.textContent = Math.floor(s / 86400) + ' Days : ' + pad(Math.floor(s % 86400 / 3600)) + ' Hours : ' +
            pad(Math.floor(s % 3600 / 60)) + ' Min : ' + pad(s % 60) + ' Sec Left';
        } else {
          card.timer.textContent = state.label === 'ADMIN' ? 'Admin - No Expiry' : state.label === 'EXPIRED' ? 'EXPIRED' : '';
        }
        if (card.last === 'ACTIVE' && state.label === 'EXPIRED') changed = true;
        card.last = state.label;
      });
      if (changed) { clearInterval(ticker); refreshUsers().catch(function (error) { message.textContent = error.message; }); }
    }
    tick();
    ticker = setInterval(tick, 1000);
    } finally {
      usersLoading = false;
      moreButton.disabled = false;
      if (version !== sectionVersion && ['pending', 'active', 'blocked', 'expired', 'admins'].includes(section)) {
        refreshUsers().catch(function (error) { message.textContent = error.message; });
      }
    }
  }
  async function navigate() {
    sectionVersion++;
    users = [];
    clearInterval(ticker);
    document.getElementById('admin-home').classList.toggle('hidden', Boolean(section));
    document.getElementById('admin-back').classList.toggle('hidden', !section);
    document.getElementById('settings').classList.toggle('hidden', section !== 'prices' || role !== 'super_admin');
    document.getElementById('payments-section').classList.toggle('hidden', section !== 'payments');
    var isUsers = ['pending', 'active', 'blocked', 'expired', 'admins'].includes(section);
    document.getElementById('user-section').classList.toggle('hidden', !isUsers);
    if (isUsers) {
      document.getElementById('user-heading').textContent = { pending: 'New User Request', active: 'Active User', blocked: 'Blocked User', expired: 'Expired Users', admins: 'Admins' }[section];
      await refreshUsers();
    } else if (section === 'payments') await refreshPayments();
    else if (section === 'prices') {
      if (role !== 'super_admin') { message.textContent = 'Only super admins can change prices.'; return; }
      await refreshSettings();
    }
  }
  async function showAdmin() {
    var result = await api('/api/membership/admin/me');
    role = result.role;
    var initial = location.hash.slice(1);
    section = ['pending', 'active', 'blocked', 'expired', 'admins', 'prices', 'payments'].includes(initial) ? initial : '';
    window.history.replaceState({ adminPanel: true, section: '', base: true }, '', location.pathname + location.search);
    window.history.pushState({ adminPanel: true, section: section }, '', section ? '#' + section : location.pathname + location.search);
    login.classList.add('hidden');
    dashboard.classList.remove('hidden');
    document.getElementById('logout').classList.remove('hidden');
    clearInterval(userPoll);
    userPoll = setInterval(function () {
      if (busyActions || !section) return;
      refreshUsers().catch(function (error) { message.textContent = error.message; });
    }, 10000);
    try {
      var available = (await api('/api/membership/admin/available-plans')).plans;
      if (!Array.isArray(available)) throw new Error('Invalid plan list.');
      availablePlans = available;
    }
    catch (error) { message.textContent = error.message; }
    await navigate();
  }
  function showSection(next) {
    section = next;
    window.history.replaceState({ adminPanel: true, section: '', base: true }, '', location.pathname + location.search);
    window.history.pushState({ adminPanel: true, section: section }, '', '#' + section);
    navigate().catch(function (error) { message.textContent = error.message; });
  }
  function goBack(event) {
    if (!role) return;
    event.preventDefault();
    if (section) window.history.back();
  }
  document.querySelectorAll('#admin-home a').forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (!role) return;
      event.preventDefault();
      var next = link.getAttribute('href').slice(1);
      if (['pending', 'active', 'blocked', 'expired', 'admins', 'prices', 'payments'].includes(next)) showSection(next);
    });
  });
  document.getElementById('header-back').addEventListener('click', goBack);
  document.getElementById('admin-back').addEventListener('click', goBack);
  window.addEventListener('popstate', function (event) {
    if (!role) return;
    var state = event.state;
    if (!state || !state.adminPanel || state.base) {
      section = '';
      window.history.pushState({ adminPanel: true, section: '' }, '', location.pathname + location.search);
    } else {
      section = state.section || '';
    }
    navigate().catch(function (error) { message.textContent = error.message; });
  });
  login.addEventListener('submit', async function (event) {
    event.preventDefault();
    var submit = login.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      await post('/api/membership/admin/login', { email: login.elements.email.value, password: login.elements.password.value });
      login.reset();
      await showAdmin();
    } catch (error) { message.textContent = error.message; }
    finally { submit.disabled = false; }
  });
  document.getElementById('load-more').addEventListener('click', function () {
    refreshUsers(true).catch(function (error) { message.textContent = error.message; });
  });
  document.querySelector('[data-password-toggle]').addEventListener('click', function (event) {
    var button = event.currentTarget;
    var input = login.elements.password;
    var show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    button.setAttribute('aria-pressed', String(show));
  });
  document.getElementById('refresh').addEventListener('click', async function () {
    try { await refreshPayments(); } catch (error) { message.textContent = error.message; }
  });
  document.getElementById('price-country').addEventListener('change', renderSettings);
  document.getElementById('logout').addEventListener('click', async function () {
    try { await post('/api/membership/logout'); role = null; location.replace('/'); }
    catch (error) { message.textContent = error.message; }
  });
  showAdmin().catch(function (error) {
    if (error.message !== 'Please sign in.') message.textContent = error.message;
  });
})();
