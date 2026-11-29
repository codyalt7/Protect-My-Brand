// /thank-you: personalize from sessionStorage (keys unchanged from the live site).
// No countdown. The page never claims the report was sent; the backend emails it.
(function () {
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var namePattern = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'’-]{0,39}$/;
  function stored(key) { try { return sessionStorage.getItem(key) || ''; } catch (_) { return ''; } }
  var saved = {};
  try { saved = JSON.parse(stored('pmbScan') || '{}') || {}; } catch (_) {}
  var email = String(stored('pmbReportEmail') || saved.email || '').trim();
  var first = String(stored('pmbReportFirstName') || '').trim();
  if (!first && saved.subject) first = String(saved.subject).trim().split(/\s+/)[0] || '';
  first = first.replace(/^[.,!?:;]+|[.,!?:;]+$/g, '');

  var headline = document.getElementById('thankYouHeadline');
  if (headline && namePattern.test(first)) headline.textContent = first + ', your deep scan is running.';
  var line = document.getElementById('thankYouDelivery');
  if (line && emailPattern.test(email)) {
    line.textContent = 'Your private report is aimed at about 20 minutes. It will be emailed to ' + email + ' from pmb@protectmybrand.com.';
  }

  // Optional real status (needs Branden): reads the existing session endpoint.
  var config = window.PMB_CONFIG || {};
  var token = stored('pmbScanSessionToken') || saved.scanSessionToken || '';
  if (!config.thankYouStatusPolling || !config.dashboardSessionUrl || !token) return;
  var box = document.getElementById('scanStatus');
  var title = document.getElementById('scanStatusTitle');
  var detail = document.getElementById('scanStatusDetail');
  var labels = {
    queued: 'Queued. Your scan is in line to start.',
    searching: 'Searching public results.',
    verifying: 'Verifying which results belong to you.',
    building_report: 'Building your report.',
    completed: 'The scan has finished. Your report is sent by email next.',
    verification_incomplete: 'The scan has finished. Some matches could not be verified; the report will say which.',
    failed: 'The scan did not finish. Email pmb@protectmybrand.com and we will run it for you.'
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
