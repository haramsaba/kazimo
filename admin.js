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
            await syncUser(payment.user_id);
            message.textContent = 'Payment ' + decision + '.';
            await refreshPayments();
            await refreshUsers();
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
  var ticker, userPoll, usersLoading = false, busyActions = 0, users = [], hasMore = false;
  async function syncUser(id) {
    var index = users.findIndex(function (user) { return user.id === id; });
    if (index < 0) return;
    var result = await api('/api/membership/admin/users?userId=' + encodeURIComponent(id));
    if (result.users[0]) users[index] = result.users[0];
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
    if (usersLoading) return;
    usersLoading = true;
    var moreButton = document.getElementById('load-more');
    moreButton.disabled = true;
    try {
    var last = users[users.length - 1];
    var query = loadMore && last ? '?beforeTime=' + encodeURIComponent(last.created_at) + '&beforeId=' + encodeURIComponent(last.id) : '';
    var result = await api('/api/membership/admin/users' + query);
    if (result.needsMigration) message.textContent = 'Block ke liye Supabase SQL Editor mein membership-add-blocked.sql run karein.';
    var pending = {};
    (await api('/api/membership/admin/payments')).payments.forEach(function (payment) {
      if (!pending[payment.user_id]) pending[payment.user_id] = payment;
    });
    var offset = Date.parse(result.serverTime) - Date.now();
    var target = document.getElementById('users');
    target.replaceChildren();
    clearInterval(ticker);
    var cards = [];
    var limit = Math.max(20, users.length);
    var combined = loadMore ? users.concat(result.users) : result.users.concat(users);
    var seen = new Set();
    users = combined.filter(function (user) {
      if (seen.has(user.id)) return false;
      seen.add(user.id);
      return true;
    });
    if (!loadMore && users.length > limit) {
      users = users.slice(0, limit);
      hasMore = true;
    } else if (loadMore || limit === 20) {
      hasMore = result.hasMore;
    }
    moreButton.classList.toggle('hidden', !hasMore);
    users.forEach(function (user) {
      var card = document.createElement('article');
      card.className = 'panel stack';
      var status = text('strong', '');
      var timer = text('span', '');
      var payment = pending[user.id];
      var actions = document.createElement('div');
      actions.className = 'row';
      ['approved', 'rejected'].forEach(function (decision) {
        var button = text('button', decision === 'approved' ? 'APPROVE' : 'REJECT');
        button.type = 'button';
        button.disabled = !payment;
        button.title = payment ? '' : 'No pending payment for this user';
        button.addEventListener('click', async function () {
          if (!window.confirm(decision === 'approved' ? 'Approve this payment?' : 'Reject this payment?')) return;
          button.disabled = true;
          busyActions++;
          try {
            await post('/api/membership/admin/payments/' + encodeURIComponent(payment.id) + '/review', { decision: decision });
            await syncUser(user.id);
            message.textContent = 'Payment ' + decision + '.';
            await Promise.all([refreshPayments(), refreshUsers()]);
          } catch (error) { message.textContent = error.message; button.disabled = false; }
          finally { busyActions--; }
        });
        actions.appendChild(button);
      });
      var block = text('button', user.blocked ? 'UNBLOCK' : 'BLOCK');
      block.type = 'button';
      block.addEventListener('click', async function () {
        var next = !user.blocked;
        if (!window.confirm(next ? 'Block this user?' : 'Unblock this user?')) return;
        block.disabled = true;
        busyActions++;
        try {
          await post('/api/membership/admin/users/' + encodeURIComponent(user.id) + '/block', { blocked: next });
          await syncUser(user.id);
          message.textContent = next ? 'User blocked.' : 'User unblocked.';
          await refreshUsers();
        } catch (error) { message.textContent = error.message; block.disabled = false; }
        finally { busyActions--; }
      });
      actions.appendChild(block);
      if (role === 'super_admin') {
        var reset = text('button', 'RESET DEVICE');
        reset.type = 'button';
        reset.addEventListener('click', async function () {
          if (!window.confirm('Kya aap is user ka device reset karna chahte hain?')) return;
          reset.disabled = true;
          busyActions++;
          try {
            await post('/api/membership/admin/users/' + encodeURIComponent(user.id) + '/reset-device');
            message.textContent = 'Device reset ho gaya.';
            await refreshUsers();
          } catch (error) { message.textContent = error.message; reset.disabled = false; }
          finally { busyActions--; }
        });
        actions.appendChild(reset);
      }
      card.append(text('span', user.name + ' — ' + user.email), status, timer, actions);
      target.appendChild(card);
      cards.push({ user: user, status: status, timer: timer, last: null });
    });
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
    }
  }
  async function showAdmin() {
    var result = await api('/api/membership/admin/me');
    role = result.role;
    document.getElementById('user-section').classList.remove('hidden');
    if (role === 'super_admin') {
      document.getElementById('settings').classList.remove('hidden');
    }
    login.classList.add('hidden');
    dashboard.classList.remove('hidden');
    document.getElementById('logout').classList.remove('hidden');
    clearInterval(userPoll);
    userPoll = setInterval(function () {
      if (busyActions) return;
      refreshUsers().catch(function (error) { message.textContent = error.message; });
    }, 10000);
    var tasks = [refreshPayments(), refreshUsers()];
    if (role === 'super_admin') tasks.push(refreshSettings());
    await Promise.all(tasks.map(function (task) {
      return task.catch(function (error) { message.textContent = error.message; });
    }));
  }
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
    try { await post('/api/membership/logout'); location.reload(); }
    catch (error) { message.textContent = error.message; }
  });
  showAdmin().catch(function (error) {
    if (error.message !== 'Please sign in.') message.textContent = error.message;
  });
})();
