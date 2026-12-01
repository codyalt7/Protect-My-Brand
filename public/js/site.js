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

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    // Repair capacity lines (src/data/capacity.ts) belong to one month: hide them once it has passed.
    try {
      var now = new Date();
      var month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
      document.querySelectorAll('[data-capacity-month]').forEach(function (el) {
        if (el.getAttribute('data-capacity-month') !== month) el.hidden = true;
      });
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
