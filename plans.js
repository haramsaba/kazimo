(function () {
  'use strict';
  var country = document.getElementById('country');
  var list = document.getElementById('plans');
  var payment = document.getElementById('payment');
  var details = document.getElementById('details');
  var message = document.getElementById('message');
  var form = document.getElementById('payment-form');
  var plans = [];
  var chosen = null;
  var accounts = {
    IN: [{ label: 'UPI Address', value: 'shahatamuhammad70@okicici', name: 'Atta Muhammad' }],
    PK: [{ label: 'NayaPay', value: '0301-5055451', name: 'Masood ahmed' },
      { label: 'NayaPay', value: '0314-6566988', name: 'Shoukat sultan' }]
  };

  async function api(url, options) {
    var response = await fetch(url, options);
    var data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Request failed.');
    return data;
  }
  function amount(plan) {
    return country.value === 'PK' ? Math.round(Number(plan.price_inr) * Number(plan.exchange_rate) * 100) / 100 : Number(plan.price_inr);
  }
  function currency(value) {
    return new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(value);
  }
  function render() {
    list.replaceChildren();
    payment.classList.toggle('hidden', !country.value || !chosen);
    if (!country.value) return;
    plans.forEach(function (plan) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'plan panel';
      button.setAttribute('aria-pressed', String(Boolean(chosen && chosen.id === plan.id)));
      button.textContent = plan.name + ' — ' + (country.value === 'PK' ? 'PKR ' : 'INR ') + currency(amount(plan));
      button.addEventListener('click', function () { chosen = plan; render(); });
      list.appendChild(button);
    });
    if (!chosen) return;
    document.getElementById('selected-plan').textContent = chosen.name + ' — ' + (country.value === 'PK' ? 'PKR ' : 'INR ') + currency(amount(chosen));
    document.getElementById('conversion').textContent = country.value === 'PK' ? 'INR ' + currency(Number(chosen.price_inr)) + ' ka PKR me convert' : '';
    details.replaceChildren();
    accounts[country.value].forEach(function (account) {
      var row = document.createElement('div');
      row.className = 'row';
      var label = document.createElement('span');
      label.className = 'detail';
      label.textContent = account.label + ': ' + account.value + ' — ' + account.name;
      var copy = document.createElement('button');
      copy.type = 'button';
      copy.textContent = 'Copy';
      copy.addEventListener('click', async function () {
        try { await navigator.clipboard.writeText(account.value); message.textContent = 'Copied.'; }
        catch (error) { console.error('Copy failed:', error); message.textContent = 'Copy failed; please copy the payment details manually.'; }
      });
      row.append(label, copy);
      details.appendChild(row);
    });
  }
  country.addEventListener('change', render);
  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (!chosen || !country.value) return;
    var file = form.elements.screenshot.files[0];
    if (!file || file.size > 5 * 1024 * 1024) { message.textContent = 'Screenshot must be no larger than 5 MB.'; return; }
    var body = new FormData(form);
    body.set('country', country.value);
    body.set('planId', chosen.id);
    var button = form.querySelector('button[type=submit]');
    button.disabled = true;
    message.textContent = 'Submitting...';
    try {
      var result = await api('/api/membership/payments', { method: 'POST', body: body });
      message.textContent = 'Payment submitted. Waiting for admin approval.' +
        (result.notification === 'failed' ? ' Admin notification could not be sent.' : '');
      form.reset();
    } catch (error) { message.textContent = error.message; }
    finally { button.disabled = false; }
  });
  document.getElementById('logout').addEventListener('click', async function () {
    try { await api('/api/membership/logout', { method: 'POST' }); location.href = 'index.html'; }
    catch (error) { message.textContent = error.message; }
  });
  (async function () {
    try {
      var me = await api('/api/membership/me');
      if (me.user.expired) message.textContent = 'Plan khatam ho gaya';
      var result = await api('/api/membership/plans');
      plans = result.plans;
      if (!Array.isArray(plans) || !plans.length) throw new Error('No plans are available.');
      render();
    } catch (error) { message.textContent = error.message; }
  })();
})();
