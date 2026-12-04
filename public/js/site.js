// Protect My Brand: small page behaviors. No framework.
(function () {
  // Old links: /?access=scan opens the scan. Vercel redirects to /free-scan;
  // this covers hosts without the redirect (local preview).
  try {
    var params = new URLSearchParams(window.location.search);
    if (window.location.pathname === '/' && params.get('access') === 'scan' && !document.getElementById('scanDialog')) {
      window.location.replace('/free-scan');
      return;
    }
  } catch (_) {}

  // Affiliate partner links (Glitchy): ?sub1=&sub2=&sub3=&sub4= (affiliate id, offer id,
  // transaction id, source). Kept in this browser for 30 days, newest link wins, and sent
  // with the free audit request so a later purchase credits the partner (lib/flows/affiliate.mjs).
  try {
    var affParams = new URLSearchParams(window.location.search);
    var aff = {};
    ['sub1', 'sub2', 'sub3', 'sub4'].forEach(function (k) {
      var v = (affParams.get(k) || '').trim();
      if (v && /^[A-Za-z0-9._~:@-]{1,100}$/.test(v)) aff[k] = v;
    });
    if (Object.keys(aff).length) {
      aff.at = new Date().toISOString();
      localStorage.setItem('pmbAffiliate', JSON.stringify(aff));
    }
  } catch (_) {}
  window.PMB_AFFILIATE = function () {
    try {
      var saved = JSON.parse(localStorage.getItem('pmbAffiliate') || 'null');
      if (!saved || !saved.at || Date.now() - Date.parse(saved.at) > 30 * 86400000) return null;
      return saved;
    } catch (_) { return null; }
  };

  // Price test (lib/experiments.mjs): count one visit per page view for the visitor's
  // version. No identifier is sent: only the test, the version and the page path.
  try {
    if (typeof window.PMB_PRICE_TEST === 'function' && window.fetch && !/[?&]price=/.test(location.search)) {
      var pt = window.PMB_PRICE_TEST();
      fetch('/api/exp', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ test: pt.test, variant: pt.variant, page: location.pathname }) }).catch(function () {});
    }
  } catch (_) {}

  // Free Google + AI visibility check form (/local): post without leaving the page.
  // Without JavaScript the form posts normally and the endpoint redirects back.
  function initVisibilityForms() {
    document.querySelectorAll('[data-visibility-form]').forEach(function (form) {
      var started = form.querySelector('[data-vc-started]');
      if (started) started.value = String(Date.now());
      var status = form.querySelector('[data-vc-status]');
      if (/[?&]sent=1/.test(location.search) && status) { status.hidden = false; status.textContent = 'Thanks. Your request is in. We will reply by email.'; }
      form.addEventListener('submit', function (e) {
        if (!window.fetch) return;
        e.preventDefault();
        var data = {};
        new FormData(form).forEach(function (v, k) { data[k] = String(v); });
        var missing = ['name', 'business', 'link', 'email'].filter(function (k) { return !data[k] || !data[k].trim(); });
        if (missing.length || !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(data.email || '')) {
          status.hidden = false; status.setAttribute('data-state', 'error');
          status.textContent = 'Please fill in your name, business, website or Google listing link, and a valid email.';
          return;
        }
        var button = form.querySelector('button[type=submit]');
        if (button) button.disabled = true;
        fetch('/api/visibility-check', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(data) })
          .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
          .then(function (res) {
            status.hidden = false;
            if (res.ok) {
              status.removeAttribute('data-state');
              status.textContent = 'Thanks. Your request is in. We will reply by email with what we find.';
              form.reset();
              if (typeof window.pmbTrack === 'function') window.pmbTrack('visibility_check_submitted', { page: location.pathname });
            } else {
              status.setAttribute('data-state', 'error');
              status.textContent = (res.j && res.j.message) || 'Something went wrong. Please email pmb@protectmybrand.com instead.';
              if (button) button.disabled = false;
            }
          })
          .catch(function () {
            status.hidden = false; status.setAttribute('data-state', 'error');
            status.textContent = 'Something went wrong. Please email pmb@protectmybrand.com instead.';
            if (button) button.disabled = false;
          });
      });
    });
  }

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(initVisibilityForms);

  ready(function () {
    // Repair capacity (lib/capacity-config.mjs): swap in the live count from /api/capacity
    // (purchases this month, new month included). If it can't be read, hide any line whose
    // month has passed, so an old count never shows.
    try {
      var capEls = document.querySelectorAll('[data-capacity-month]');
      if (capEls.length && window.fetch) {
        var hideStale = function () {
          var month = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);
          capEls.forEach(function (el) { if (el.getAttribute('data-capacity-month') !== month) el.hidden = true; });
        };
        fetch('/api/capacity', { headers: { accept: 'application/json' } })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (c) {
            if (!c || typeof c.left !== 'number' || !c.line) return hideStale();
            document.querySelectorAll('[data-capacity]').forEach(function (el) {
              var text = el.getAttribute('data-capacity') === 'wait' ? c.wait : c.line;
              el.textContent = (el.hasAttribute('data-capacity-pad') ? ' ' : '') + text;
            });
            capEls.forEach(function (el) { el.setAttribute('data-capacity-month', c.month); el.hidden = false; });
          })
          .catch(hideStale);
      }
    } catch (_) {}

    // Mobile menu
    var toggle = document.querySelector('[data-menu-toggle]');
    var menu = document.querySelector('[data-mobile-menu]');
    if (toggle && menu) {
      toggle.addEventListener('click', function () {
        var open = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', String(!open));
        menu.classList.toggle('is-open', !open);
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && menu.classList.contains('is-open')) {
          menu.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
          toggle.focus();
        }
      });
    }

    function goToScan(value, variant, path) {
      try { if (value) sessionStorage.setItem('pmbPrefillSubject', value.slice(0, 120)); } catch (_) {}
      var query = [];
      if (variant === 'presence') query.push('variant=presence');
      if (path) query.push('path=' + encodeURIComponent(path));
      window.location.assign('/free-scan' + (query.length ? '?' + query.join('&') : ''));
    }

    function pagePath() {
      return (document.body && document.body.getAttribute('data-audit-path')) || '';
    }

    function pageVariant() {
      return (document.body && document.body.getAttribute('data-scan-variant')) || 'default';
    }

    // One-field hero forms: open the full form with the name pre-filled.
    // Without JS they submit GET /free-scan?name=..., which tags.js moves out of the URL.
    document.querySelectorAll('[data-quick-scan]').forEach(function (quick) {
      quick.addEventListener('submit', function (event) {
        event.preventDefault();
        var input = quick.querySelector('input[name="name"]');
        var value = input ? input.value.trim() : '';
        var variant = quick.getAttribute('data-variant') || pageVariant();
        var picked = quick.querySelector('input[name="quick_path"]:checked');
        var path = picked ? picked.value : (quick.getAttribute('data-path') || pagePath());
        if (window.PMB_SCAN && document.getElementById('scanDialog')) {
          window.PMB_SCAN.open(value, { variant: variant, path: path });
        } else {
          goToScan(value, variant, path);
        }
      });
    });

    // Any "Get my free scan" link or button.
    document.addEventListener('click', function (event) {
      var trigger = event.target.closest('[data-scan-trigger]');
      if (!trigger) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button === 1) return;
      var inlineRoot = document.querySelector('[data-scan-root][data-mode="inline"]');
      if (inlineRoot) {
        event.preventDefault();
        if (trigger.getAttribute('data-path') && window.PMB_SCAN) window.PMB_SCAN.setPath(trigger.getAttribute('data-path'));
        inlineRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
        var subject = document.getElementById('scanSubject');
        if (subject) setTimeout(function () { subject.focus({ preventScroll: true }); }, 250);
        return;
      }
      if (window.PMB_SCAN && document.getElementById('scanDialog')) {
        event.preventDefault();
        var quickInput = document.querySelector('[data-quick-scan] input[name="name"]');
        var quickPicked = document.querySelector('[data-quick-scan] input[name="quick_path"]:checked');
        window.PMB_SCAN.open(quickInput ? quickInput.value : '', {
          variant: trigger.getAttribute('data-variant') || pageVariant(),
          path: trigger.getAttribute('data-path') || (quickPicked ? quickPicked.value : '') || pagePath()
        });
      }
    });
  });
})();
