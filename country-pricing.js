(function () {
  'use strict';
  var widgets = Array.from(document.querySelectorAll('[data-country-pricing]'));
  if (!widgets.length) return;
  var country = '';
  var plans = [];
  var loading = false;
  var error = '';

  function render() {
    widgets.forEach(function (widget) {
      widget.querySelector('[data-price-country]').value = country;
      var list = widget.querySelector('[data-price-list]');
      widget.dispatchEvent(new CustomEvent('country-pricing-update', { detail: { country: country, plans: plans, loading: loading, error: error } }));
      if (!list) return;
      list.replaceChildren();
      if (!country || country === 'OTHER' || loading || error || !plans.length) {
        list.textContent = !country ? 'Select a country to see prices.' : country === 'OTHER' ? 'Contact Admin for pricing.' : loading ? 'Loading prices...' : error || 'No plans are available.';
        return;
      }
      plans.forEach(function (plan) {
        var item = document.createElement('div');
        var rate = plan.rates && plan.rates[country];
        item.textContent = plan.name + ' — ' + (rate == null ? 'Price unavailable' :
          (country === 'IN' ? 'INR ' : 'PKR ') + new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(rate));
        list.appendChild(item);
      });
    });
  }
  async function refresh() {
    if (!country || country === 'OTHER' || loading) return;
    loading = true;
    if (!plans.length) render();
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 15000);
    try {
      var response = await fetch('/api/membership/plans', { cache: 'no-store', signal: controller.signal });
      var result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load prices.');
      if (!Array.isArray(result.plans)) throw new Error('Invalid pricing response.');
      plans = result.plans;
      error = '';
    } catch (err) {
      plans = [];
      error = err.name === 'AbortError' ? 'Loading prices timed out. Please try again.' : err.message || 'Unable to load prices.';
    } finally {
      clearTimeout(timeout);
      loading = false;
      render();
    }
  }
  widgets.forEach(function (widget) {
    widget.querySelector('[data-price-country]').addEventListener('change', function (event) {
      country = event.target.value;
      render();
      refresh();
    });
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
  setInterval(function () { if (!document.hidden) refresh(); }, 10000);
})();
