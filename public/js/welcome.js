// /welcome?plan=<slug>: where Commas sends a buyer after payment. Names the plan and records
// the sale once per browser session as purchase_complete (GTM sees pmb_purchase_complete) with
// the plan, the day-one amount and USD. Only known plans count; the page itself takes no
// payment and never claims more than "your payment went through".
(function () {
  var plans = {};
  try { plans = JSON.parse(document.getElementById('welcomePlans').textContent || '{}') || {}; } catch (_) {}
  var key = '';
  try { key = new URLSearchParams(window.location.search).get('plan') || ''; } catch (_) {}
  var plan = Object.prototype.hasOwnProperty.call(plans, key) ? plans[key] : null;

  var headline = document.getElementById('welcomeHeadline');
  if (plan && headline) headline.textContent = 'You’re in: ' + plan.name + '.';

  function seen() { try { return sessionStorage.getItem('pmbPurchaseSent') === key; } catch (_) { return false; } }
  function mark() { try { sessionStorage.setItem('pmbPurchaseSent', key); } catch (_) {} }

  function send(tries) {
    if (typeof window.pmbTrack !== 'function') {
      if (tries < 20) setTimeout(function () { send(tries + 1); }, 150);
      return;
    }
    if (!plan || seen()) return;
    mark();
    window.pmbTrack('purchase_complete', { plan: key, plan_name: plan.name, value: plan.value, currency: 'USD', page_path: window.location.pathname });
  }
  send(0);
})();
