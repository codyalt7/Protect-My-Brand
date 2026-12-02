// /thank-you: personalize from sessionStorage (keys unchanged from the live site).
// The red timer estimates report delivery (usually under 10 minutes), counted from when the audit
// was accepted. When it runs out, it tells people to check their inbox and spam folder; it
// never claims the report was sent (the backend emails it).
(function () {
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var namePattern = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'’-]{0,39}$/;
  function stored(key) { try { return sessionStorage.getItem(key) || ''; } catch (_) { return ''; } }
  var saved = {};
  try { saved = JSON.parse(stored('pmbScan') || '{}') || {}; } catch (_) {}
  var email = String(stored('pmbReportEmail') || saved.email || '').trim();
  var first = String(stored('pmbReportFirstName') || '').trim();
  first = first.replace(/^[.,!?:;]+|[.,!?:;]+$/g, '');

  var headline = document.getElementById('thankYouHeadline');
  if (headline && namePattern.test(first)) headline.textContent = first + ', your audit is running.';
  var line = document.getElementById('thankYouDelivery');
  if (line && emailPattern.test(email)) {
    line.textContent = 'Your private report will be emailed to ' + email + ' from pmb@protectmybrand.com.';
  }

  // Delivery timer: 10 minutes from when the audit was accepted (set by scanner.js).
  var ESTIMATE_MS = 10 * 60 * 1000;
  var nextBox = document.getElementById('tyNext');
  var label = document.getElementById('tyLabel');
  var time = document.getElementById('tyTime');
  var clock = document.getElementById('tyClock');
  var todo = document.getElementById('tyDo');
  var startedAt = Number(stored('pmbThankYouStartedAt')) || 0;
  if (!startedAt || startedAt > Date.now() || Date.now() - startedAt > 24 * 60 * 60 * 1000) {
    startedAt = Date.now();
    try { sessionStorage.setItem('pmbThankYouStartedAt', String(startedAt)); } catch (_) {}
  }
  var inbox = emailPattern.test(email) ? email : 'your inbox';
  function tick() {
    if (!nextBox || !clock) return;
    var left = Math.max(0, ESTIMATE_MS - (Date.now() - startedAt));
    var minutes = Math.floor(left / 60000);
    var seconds = Math.floor((left % 60000) / 1000);
    clock.textContent = minutes + ':' + (seconds < 10 ? '0' : '') + seconds;
    time.hidden = false;
    if (left > 0) {
      label.textContent = 'Your report should arrive in about';
      todo.textContent = 'Check your email shortly.';
      setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    } else {
      nextBox.classList.add('is-done');
      label.textContent = 'It should be there now';
      time.hidden = true;
      todo.textContent = 'Check ' + inbox + ' now, including spam and promotions.';
    }
  }
  tick();

  // Optional real status (needs Branden): reads the existing session endpoint.
  var config = window.PMB_CONFIG || {};
  var token = stored('pmbScanSessionToken') || saved.scanSessionToken || '';
  if (!config.thankYouStatusPolling || !config.dashboardSessionUrl || !token) return;
  var box = document.getElementById('scanStatus');
  var title = document.getElementById('scanStatusTitle');
  var detail = document.getElementById('scanStatusDetail');
  var labels = {
    queued: 'Queued. Your audit is in line to start.',
    searching: 'Searching public results.',
    verifying: 'Verifying which results belong to you.',
    building_report: 'Building your report.',
    completed: 'The audit has finished. Your report is sent by email next.',
    verification_incomplete: 'The audit has finished. Some matches could not be verified; the report will say which.',
    failed: 'The audit did not finish. Email pmb@protectmybrand.com and we will run it for you.'
  };
  var started = Date.now();
  function poll() {
    fetch(config.dashboardSessionUrl, { headers: { accept: 'application/json', authorization: 'Bearer ' + token } })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (payload) {
        if (!payload || payload.session_authorized !== true) return;
        var scan = payload.scan || payload;
        var text = labels[scan.status];
        if (!text) return schedule();
        box.hidden = false;
        title.textContent = 'Scan status';
        detail.textContent = text;
        box.classList.toggle('is-error', scan.status === 'failed');
        if (['completed', 'verification_incomplete', 'failed'].indexOf(scan.status) === -1) schedule();
      })
      .catch(schedule);
  }
  function schedule() { if (Date.now() - started < 30 * 60 * 1000) setTimeout(poll, 15000); }
  poll();
})();
