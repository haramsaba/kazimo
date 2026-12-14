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
  var loadingPlans = false;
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
    var rate = plan.rates && plan.rates[country.value];
    return rate == null ? null : Number(rate);
  }
  function currency(value) {
    return new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(value);
  }
  function render() {
    list.replaceChildren();
    payment.classList.toggle('hidden', !country.value || !chosen || amount(chosen) === null);
    if (!country.value) return;
    plans.forEach(function (plan) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'plan panel';
      button.setAttribute('aria-pressed', String(Boolean(chosen && chosen.id === plan.id)));
      var price = amount(plan);
      button.disabled = price === null;
      button.textContent = plan.name + ' — ' + (price === null ? 'Price unavailable' : (country.value === 'PK' ? 'PKR ' : 'INR ') + currency(price));
      button.addEventListener('click', function () { chosen = plan; render(); });
      list.appendChild(button);
    });
    if (!chosen || amount(chosen) === null) return;
    document.getElementById('selected-plan').textContent = chosen.name + ' — ' + (country.value === 'PK' ? 'PKR ' : 'INR ') + currency(amount(chosen));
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
  async function refreshPlans() {
    if (loadingPlans) return;
    loadingPlans = true;
    try {
      var result = await api('/api/membership/plans', { cache: 'no-store' });
      if (!Array.isArray(result.plans) || !result.plans.length) throw new Error('No plans are available.');
      var previousAmount = chosen && amount(chosen);
      var chosenId = chosen && chosen.id;
      plans = result.plans;
      chosen = chosenId ? plans.find(function (plan) { return plan.id === chosenId; }) || null : null;
      if (chosenId && (!chosen || previousAmount !== amount(chosen))) {
        message.textContent = 'The plan price changed. Check the current price; if you already paid, contact support.';
        chosen = null;
      }
      render();
    } finally { loadingPlans = false; }
  }
  country.addEventListener('change', render);
  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (!chosen || !country.value || amount(chosen) === null) { message.textContent = 'Select an available plan and country.'; return; }
    var file = form.elements.screenshot.files[0];
    if (!file || file.size > 5 * 1024 * 1024) { message.textContent = 'Screenshot must be no larger than 5 MB.'; return; }
    var body = new FormData(form);
    body.set('country', country.value);
    body.set('planId', chosen.id);
    body.set('expectedAmount', String(amount(chosen)));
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
      await refreshPlans();
    } catch (error) { message.textContent = error.message; }
  })();
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) refreshPlans().catch(function (error) { message.textContent = error.message; });
  });
  setInterval(function () {
    if (document.hidden) return;
    refreshPlans().catch(function (error) { message.textContent = error.message; });
  }, 10000);
})();
