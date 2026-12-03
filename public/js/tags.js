// Protect My Brand: shared tracking snippet, loaded on every public page.
//
// - Google tag (Ads AW-16453829164, plus GA4 when an ID is configured)
// - ChatGPT Ads pixel (OpenAI), init on every page
// - Consent Mode v2 with a small cookie notice; Global Privacy Control honored
// - First-party attribution storage (utm_*, gclid, gbraid, wbraid, landing path)
//
// Tags load on production hosts only (PMB_CONFIG.loadTags). Staging and preview
// hosts never load them, so they can never fire production conversions.
// A tracking error must never block the page or the scan.
(function () {
  var config = window.PMB_CONFIG || {};
  var CONSENT_KEY = 'pmbConsent';
  var ATTR_KEY = 'pmbAttribution';
  var PREFILL_KEY = 'pmbPrefillSubject';

  function safe(fn) { try { return fn(); } catch (_) { return undefined; } }
  function getLocal(key) { return safe(function () { return window.localStorage.getItem(key); }) || null; }
  function setLocal(key, value) { safe(function () { window.localStorage.setItem(key, value); }); }

  // 1. Keep personal data out of URLs before any tag reads page_location.
  // The no-JS fallback of the hero form sends ?name=...; move it to session storage.
  safe(function () {
    var url = new URL(window.location.href);
    var name = url.searchParams.get('name');
    if (name !== null) {
      if (name) window.sessionStorage.setItem(PREFILL_KEY, name.slice(0, 120));
      url.searchParams.delete('name');
      window.history.replaceState(window.history.state, '', url.pathname + (url.search || '') + url.hash);
    }
  });

  // 2. Attribution, first-party only. Sent to the intake only when Branden confirms.
  safe(function () {
    var params = new URLSearchParams(window.location.search);
    var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid'];
    var touch = {};
    var found = false;
    keys.forEach(function (key) {
      var value = params.get(key);
      if (value) { touch[key] = value.slice(0, 200); found = true; }
    });
    var stored = {};
    try { stored = JSON.parse(getLocal(ATTR_KEY) || '{}') || {}; } catch (_) { stored = {}; }
    var ninetyDays = 90 * 24 * 60 * 60 * 1000;
    if (stored.first && stored.first.at && Date.now() - stored.first.at > ninetyDays) stored = {};
    var referrer = safe(function () {
      if (!document.referrer) return '';
      var ref = new URL(document.referrer);
      return ref.hostname === window.location.hostname ? '' : ref.origin;
    }) || '';
    if (found || !stored.first) {
      touch.landing_path = window.location.pathname;
      touch.referrer = referrer;
      touch.at = Date.now();
      if (!stored.first) stored.first = touch;
      if (found || !stored.last) stored.last = touch;
      setLocal(ATTR_KEY, JSON.stringify(stored));
    }
    window.PMB_ATTRIBUTION = function () {
      try { return JSON.parse(getLocal(ATTR_KEY) || '{}'); } catch (_) { return {}; }
    };
  });

  // 3. Consent. EU/UK-style opt-in where likely required (Europe/* time zones),
  // opt-out elsewhere. GPC or a "Decline" choice means denied everywhere.
  var europe = safe(function () { return /^Europe\//.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); }) || false;
  var gpc = safe(function () { return navigator.globalPrivacyControl === true; }) || false;
  var choice = getLocal(CONSENT_KEY); // 'granted' | 'denied' | null
  var granted = choice === 'granted' || (!choice && !europe && !gpc);

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  var state = granted ? 'granted' : 'denied';
  window.gtag('consent', 'default', {
    ad_storage: state,
    ad_user_data: state,
    ad_personalization: state,
    analytics_storage: state,
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  });
  window.gtag('set', 'url_passthrough', true);
  window.gtag('set', 'ads_data_redaction', !granted);

  var googleLoaded = false;
  var pixelLoaded = false;

  function loadScript(src) {
    var script = document.createElement('script');
    script.async = true;
    script.src = src;
    document.head.appendChild(script);
  }

  function loadGoogle() {
    if (googleLoaded || !config.loadTags) return;
    googleLoaded = true;
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(config.googleAdsId));
    window.gtag('js', new Date());
    window.gtag('config', config.googleAdsId, { allow_enhanced_conversions: !!config.enhancedConversions });
    if (config.ga4Id) window.gtag('config', config.ga4Id);
    // Google Tag Manager: the standard start event, then the container. Consent Mode
    // defaults are already set above, so tags inside GTM follow the visitor's choice.
    if (config.gtmId) {
      window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      loadScript('https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(config.gtmId));
    }
  }

  // The OpenAI pixel has no consent-mode equivalent, so it waits for consent.
  function loadChatGptPixel() {
    if (pixelLoaded || !config.loadTags || !config.chatgptPixelId) return;
    pixelLoaded = true;
    (function (w, d, s, u) {
      if (w.oaiq) return;
      var q = function () { q.q.push(arguments); };
      q.q = []; w.oaiq = q;
      var js = d.createElement(s); js.async = true; js.src = u;
      var f = d.getElementsByTagName(s)[0]; f.parentNode.insertBefore(js, f);
    })(window, document, 'script', 'https://bzrcdn.openai.com/sdk/oaiq.min.js');
    window.oaiq('init', { pixelId: config.chatgptPixelId });
  }

  safe(loadGoogle); // Consent Mode keeps Google cookieless until granted.
  if (granted) safe(loadChatGptPixel);

  function applyConsent(value) {
    setLocal(CONSENT_KEY, value);
    var next = value === 'granted' ? 'granted' : 'denied';
    window.gtag('consent', 'update', {
      ad_storage: next,
      ad_user_data: next,
      ad_personalization: next,
      analytics_storage: next
    });
    window.gtag('set', 'ads_data_redaction', next !== 'granted');
    if (next === 'granted') safe(loadChatGptPixel);
  }

  // GA client ID from the _ga cookie (GA1.1.<id>.<time>); only set when analytics is allowed.
  window.PMB_GA_CLIENT_ID = function () {
    var m = safe(function () { return document.cookie.match(/(?:^|; )_ga=GA\d\.\d\.(\d+\.\d+)/); });
    return m ? m[1] : '';
  };

  // 4. Event helper. GA4 events go to GA4 only; nothing fires off production.
  window.pmbTrack = function (name, params) {
    safe(function () {
      // Price test pages: every event carries the visitor's version (shown or hidden).
      var priceVersion = document.documentElement.getAttribute('data-price');
      if (priceVersion) { params = params || {}; if (!params.price_test) params.price_test = priceVersion; }
      if (window.PMB_DEBUG_EVENTS) window.PMB_DEBUG_EVENTS.push([name, params || {}]);
      // GTM sees every site event as pmb_<name> (no names or emails are ever passed here).
      if (config.loadTags && config.gtmId) {
        var gtmEvent = { event: 'pmb_' + name };
        Object.keys(params || {}).forEach(function (key) { gtmEvent[key] = params[key]; });
        window.dataLayer.push(gtmEvent);
      }
      if (!config.loadTags || !config.ga4Id) return;
      var payload = {};
      Object.keys(params || {}).forEach(function (key) { payload[key] = params[key]; });
      payload.send_to = config.ga4Id;
      window.gtag('event', name, payload);
    });
  };

  // Lead conversions: called only when a scan is confirmed or actually started.
  // Resolves when Google acknowledges the hit or after a short timeout, so the
  // page can navigate without losing it. Never rejects.
  window.pmbLeadConversion = function (submissionId, email) {
    return new Promise(function (resolve) {
      var done = false;
      function finish() { if (!done) { done = true; resolve(); } }
      setTimeout(finish, 900);
      safe(function () {
        if (!config.loadTags) return finish();
        if (config.enhancedConversions && email) window.gtag('set', 'user_data', { email: String(email).trim().toLowerCase() });
        // For GTM triggers: the lead, with its id only (the email stays with Google Ads' hashed enhanced conversions).
        if (config.gtmId) window.dataLayer.push({ event: 'pmb_lead', submission_id: submissionId ? String(submissionId) : '' });
        var payload = { send_to: config.adsLeadConversion, event_callback: finish };
        if (submissionId) payload.transaction_id = String(submissionId);
        window.gtag('event', 'conversion', payload);
        if (typeof window.oaiq === 'function') {
          if (submissionId) window.oaiq('measure', 'lead_created', { type: 'customer_action' }, { event_id: String(submissionId) });
          else window.oaiq('measure', 'lead_created', { type: 'customer_action' });
        }
      });
    });
  };

  // 5. Cookie notice. Shown until the visitor chooses; reopen from the footer.
  function wireBanner() {
    var banner = document.getElementById('consentBanner');
    if (!banner) return;
    if (!choice && !gpc) banner.hidden = false;
    banner.addEventListener('click', function (event) {
      var button = event.target.closest('[data-consent]');
      if (!button) return;
      choice = button.getAttribute('data-consent');
      applyConsent(choice);
      banner.hidden = true;
    });
    document.querySelectorAll('[data-consent-open]').forEach(function (button) {
      button.addEventListener('click', function () { banner.hidden = false; });
    });
  }

  // 6. Click events declared in markup: data-track="book_call_click" etc.
  function wireClicks() {
    document.addEventListener('click', function (event) {
      var el = event.target.closest('[data-track]');
      if (!el) return;
      window.pmbTrack(el.getAttribute('data-track'), { link_url: el.getAttribute('href') || '', page_path: window.location.pathname });
    });
    var type = document.body && document.body.getAttribute('data-page-type');
    if (type === 'service') window.pmbTrack('view_service', { service: window.location.pathname.split('/').pop() });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { safe(wireBanner); safe(wireClicks); });
  } else {
    safe(wireBanner); safe(wireClicks);
  }
})();
