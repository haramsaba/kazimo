(function () {
  'use strict';
  var login = document.getElementById('login');
  var dashboard = document.getElementById('dashboard');
  var message = document.getElementById('message');
  var role;

  async function api(url, options) {
    var response = await fetch(url, options);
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
    if (!response.ok) throw new Error(body.error || 'Request failed.');
    return body;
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
          try {
            await post('/api/membership/admin/payments/' + encodeURIComponent(payment.id) + '/review', { decision: decision });
            message.textContent = 'Payment ' + decision + '.';
            await refreshPayments();
          } catch (error) { message.textContent = error.message; button.disabled = false; }
        });
        actions.appendChild(button);
      });
      card.appendChild(actions);
      target.appendChild(card);
    });
  }
  async function refreshSettings() {
    var result = await api('/api/membership/plans');
    var target = document.getElementById('plan-settings');
    target.replaceChildren();
    result.plans.forEach(function (plan) {
      var form = document.createElement('form');
      form.className = 'row';
      var label = text('label', plan.name + ' (INR)');
      var input = document.createElement('input');
      input.type = 'number';
      input.min = '0.01';
      input.max = '10000000';
      input.step = '0.01';
      input.required = true;
      input.value = plan.price_inr;
      label.appendChild(input);
      var save = text('button', 'Save Price');
      save.type = 'submit';
      form.append(label, save);
      form.addEventListener('submit', async function (event) {
        event.preventDefault();
        try { await post('/api/membership/admin/plans/' + encodeURIComponent(plan.id), { priceInr: Number(input.value) }); message.textContent = 'Plan price saved.'; }
        catch (error) { message.textContent = error.message; }
      });
      target.appendChild(form);
    });
    if (result.plans.length) document.getElementById('rate').value = result.plans[0].exchange_rate;
  }
  async function refreshUsers() {
    var result = await api('/api/membership/admin/users');
    var target = document.getElementById('users');
    target.replaceChildren();
    result.users.forEach(function (user) {
      var row = document.createElement('div');
      row.className = 'row';
      row.appendChild(text('span', user.name + ' — ' + user.email));
      var button = text('button', 'Reset Device');
      button.type = 'button';
      button.addEventListener('click', async function () {
        if (!window.confirm('Reset this user’s device lock?')) return;
        try {
          await post('/api/membership/admin/users/' + encodeURIComponent(user.id) + '/reset-device');
          message.textContent = 'Device lock reset.';
        } catch (error) { message.textContent = error.message; }
      });
      row.appendChild(button);
      target.appendChild(row);
    });
  }
  async function showAdmin() {
    var result = await api('/api/membership/admin/me');
    role = result.role;
    await refreshPayments();
    if (role === 'super_admin') {
      await Promise.all([refreshSettings(), refreshUsers()]);
      document.getElementById('settings').classList.remove('hidden');
      document.getElementById('user-section').classList.remove('hidden');
    }
    login.classList.add('hidden');
    dashboard.classList.remove('hidden');
    document.getElementById('logout').classList.remove('hidden');
  }
  login.addEventListener('submit', async function (event) {
    event.preventDefault();
    try {
      await post('/api/membership/admin/login', { email: login.elements.email.value, password: login.elements.password.value });
      login.reset();
      await showAdmin();
      message.textContent = '';
    } catch (error) { message.textContent = error.message; }
  });
  document.getElementById('refresh').addEventListener('click', async function () {
    try { await refreshPayments(); } catch (error) { message.textContent = error.message; }
  });
  document.getElementById('rate-form').addEventListener('submit', async function (event) {
    event.preventDefault();
    try {
      await post('/api/membership/admin/exchange-rate', { rate: Number(document.getElementById('rate').value) });
      message.textContent = 'Exchange rate saved.';
    } catch (error) { message.textContent = error.message; }
  });
  document.getElementById('logout').addEventListener('click', async function () {
    try { await post('/api/membership/logout'); location.reload(); }
    catch (error) { message.textContent = error.message; }
  });
  showAdmin().catch(function (error) {
    if (error.message !== 'Please sign in.') message.textContent = error.message;
  });
})();
