// Protect My Brand: free-scan client.
//
// Ported from the live app.js?v=live-42 (brief §13). The API contract is
// unchanged: same Railway endpoints, same JSON body, same Turnstile site key,
// same sessionStorage keys. What changed:
//   - Two-step form (name + email, then location, details, consent).
//   - Google Ads + ChatGPT lead conversions fire ONLY when the scan is accepted
//     (scan_session_token + request_id returned). Never when the API only
//     queued a confirmation email, never on errors, never off production.
//   - No simulated progress. Preview hosts say plainly that no scan started.
(function () {
  var root = document.querySelector('[data-scan-root]');
  if (!root) return;

  var config = window.PMB_CONFIG || {};
  var dialog = document.getElementById('scanDialog');
  var form = document.getElementById('deliveryForm');
  var alertBox = document.getElementById('formValidationMessage');
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var PRESENCE_NOTE = 'Presence scan: check for a missing or unclaimed Business Profile and a thin name search.';
  var state = { subject: '', city: '', region: '', match: 'business', email: '', website: '' };
  var turnstileWidgetId = null;
  var turnstileRenderPending = false;
  var clientRequestId = null;
  var intakeFailed = false;
  var lastErrorCode = null;
  var submitting = false;
  var scanGeneration = 0;
  var variant = root.getAttribute('data-variant') || 'default';

  // A finished or abandoned intake must not reopen anything on the next visit.
  clearLiveScanResume();

  function track(name, params) {
    try { if (typeof window.pmbTrack === 'function') window.pmbTrack(name, params || {}); } catch (_) {}
  }

  // Funnel events that count people, not repeats: sent at most once per form
  // session (a page load, or each time the audit dialog opens).
  var sentOnce = {};
  function trackOnce(name, params) {
    if (sentOnce[name]) return;
    sentOnce[name] = true;
    track(name, params);
  }

  // The security check failed for this visitor (GA4: pmb_scan_check_failed).
  // reason: error (Cloudflare reported an error), timeout (no pass after 20 s),
  // script_blocked (the check never loaded), blocked_submit (they pressed the
  // final button without a pass). Only the first reason in a session is sent.
  function captchaFailed(reason, code) {
    trackOnce('scan_check_failed', {
      scan_variant: variant,
      reason: reason,
      error_code: code ? String(code).slice(0, 16) : '',
      page_path: window.location.pathname
    });
  }

  function newSubmissionId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    var bytes = new Uint8Array(24);
    window.crypto.getRandomValues(bytes);
    return Array.prototype.map.call(bytes, function (value) { return value.toString(16).padStart(2, '0'); }).join('');
  }

  function clearLiveScanResume() {
    ['pmbScanSessionToken', 'pmbResumeLiveScan'].forEach(function (key) {
      try { sessionStorage.removeItem(key); } catch (_) {}
      try { localStorage.removeItem(key); } catch (_) {}
    });
  }

  function saveScan() {
    try { sessionStorage.setItem('pmbScan', JSON.stringify(state)); } catch (_) {}
  }

  // ---------- Variant (default / presence) ----------
  function setVariant(next) {
    variant = next === 'presence' ? 'presence' : 'default';
    root.setAttribute('data-variant', variant);
    document.querySelectorAll('[data-copy-title]').forEach(function (title) {
      title.textContent = title.getAttribute('data-title-' + variant) || title.textContent;
    });
    document.querySelectorAll('[data-copy-line]').forEach(function (line) {
      line.textContent = line.getAttribute('data-line-' + variant) || line.textContent;
    });
    var notes = form.elements.specific_issue;
    if (notes) {
      if (variant === 'presence' && !notes.value.trim()) notes.value = PRESENCE_NOTE;
      if (variant !== 'presence' && notes.value.trim() === PRESENCE_NOTE) notes.value = '';
    }
  }

  // ---------- Audit path (personal / business) ----------
  // Drives copy, hints, and analytics. It reaches the API only if Branden
  // approves (config.notePathInIntake), as a line in the existing notes field;
  // never as a new field (final handoff §06, §09).
  // When the selector is off (launch default), the page's audience still sets a
  // context path so hints read correctly; nothing about it reaches the API.
  var contextPath = '';
  var hasSelector = !!form.querySelector('input[name="audit_path"]');

  function setPath(next) {
    if (next !== 'personal' && next !== 'business') return;
    contextPath = next;
    var radio = form.querySelector('input[name="audit_path"][value="' + next + '"]');
    if (radio) radio.checked = true;
    syncPath();
  }

  function currentPath() {
    var checked = form.querySelector('input[name="audit_path"]:checked');
    return checked ? checked.value : contextPath;
  }

  function syncPath() {
    var path = currentPath();
    var hint = document.getElementById('scanAgeHint');
    if (hint && path) hint.textContent = hint.getAttribute('data-hint-' + path) || hint.textContent;
    var group = form.querySelector('.path-choice');
    if (group && path) group.classList.remove('is-invalid');
    var label = document.getElementById('scanWebsiteLabel');
    var site = form.elements.website_or_business;
    var key = path === 'business' ? 'business' : 'personal';
    if (label) label.textContent = label.getAttribute('data-label-' + key) || label.textContent;
    if (site) site.placeholder = site.getAttribute('data-placeholder-' + key) || site.placeholder;
    updateCommonName(false);
  }

  // ---------- Common names ----------
  // Same-name people are the main way a scan goes wrong. When the last name is one of
  // the most common US surnames (Census 2010 top list, plus common Asian and South
  // Asian surnames), open "Help us find the right you" and ask once for one detail.
  // Personal audits only. Nothing here is sent anywhere: the details themselves go in
  // the existing fields.
  var COMMON_SURNAMES = ('smith johnson williams brown jones garcia miller davis rodriguez martinez hernandez lopez gonzalez ' +
    'wilson anderson thomas taylor moore jackson martin lee perez thompson white harris sanchez clark ramirez lewis robinson ' +
    'walker young allen king wright scott torres nguyen hill flores green adams nelson baker hall rivera campbell mitchell ' +
    'carter roberts gomez phillips evans turner diaz parker cruz edwards collins reyes stewart morris morales murphy cook ' +
    'rogers gutierrez ortiz morgan cooper peterson bailey reed kelly howard ramos kim cox ward richardson watson brooks ' +
    'chavez wood james bennett gray mendoza ruiz hughes price alvarez castillo sanders patel myers long ross foster jimenez ' +
    'powell jenkins perry russell sullivan bell coleman butler henderson barnes gonzales fisher vasquez simmons romero ' +
    'jordan patterson alexander hamilton graham reynolds griffin wallace moreno west cole hayes bryant herrera gibson ellis ' +
    'tran medina aguilar stevens murray ford castro marshall owens harrison fernandez mcdonald woods washington kennedy ' +
    'wells vargas henry chen freeman webb tucker guzman burns crawford olson simpson porter hunter gordon mendez silva shaw ' +
    'snyder mason dixon munoz hunt hicks holmes palmer wagner black robertson boyd rose stone salazar fox warren mills meyer ' +
    'rice schmidt garza daniels ferguson nichols stephens soto weaver ryan gardner payne grant dunn kelley spencer hawkins ' +
    'arnold pierce vazquez hansen peters santos hart bradley knight elliott cunningham duncan armstrong hudson carroll lane ' +
    'riley andrews alvarado ray delgado berry perkins hoffman johnston matthews pena richards contreras willis carpenter ' +
    'lawrence sandoval wang li zhang liu yang huang zhao wu zhou xu sun ma zhu hu guo he lin luo gao singh kumar khan ali ' +
    'ahmed shah park choi jung kang cho yoon le pham hoang huynh phan vu vo dang bui do ngo duong ly').split(' ');
  var commonNudged = false;

  function commonSurname(name) {
    var parts = String(name || '').toLowerCase().replace(/[^a-z\s'-]/g, ' ').split(/\s+/).filter(Boolean)
      .filter(function (w) { return !/^(jr|sr|ii|iii|iv|md|phd|esq)$/.test(w); });
    if (parts.length < 2) return false;
    return COMMON_SURNAMES.indexOf(parts[parts.length - 1]) !== -1;
  }

  function hasIdentityDetail() {
    return ['social_profile', 'website_or_business', 'other_names', 'past_cities'].some(function (n) {
      return form.elements[n] && String(form.elements[n].value || '').trim();
    });
  }

  // urgent: the visitor tried to submit without a detail (asked once only).
  function updateCommonName(urgent) {
    var note = document.getElementById('scanCommonName');
    if (!note) return false;
    var subject = form.elements.subject ? form.elements.subject.value.trim() : '';
    var common = !!COMMON_SURNAMES && currentPath() !== 'business' && commonSurname(subject);
    note.hidden = !common;
    if (!common) return false;
    var first = subject.split(/\s+/)[0];
    note.classList.toggle('is-urgent', !!urgent);
    note.innerHTML = '';
    var b = document.createElement('b');
    b.textContent = subject;
    note.appendChild(document.createTextNode(urgent ? 'One detail first: ' : ''));
    note.appendChild(b);
    note.appendChild(document.createTextNode(urgent
      ? ' is a common name. Add where you work, a profile or a past city so we check the right ' + first + '. Or submit again to continue without it.'
      : ' is a common name. Add where you work or a profile link below, so we check the right ' + first + ' and not someone else.'));
    var help = document.getElementById('scanMatchHelp');
    if (help) help.open = true;
    return true;
  }

  form.querySelectorAll('input[name="audit_path"]').forEach(function (radio) {
    radio.addEventListener('change', syncPath);
  });

  // ---------- Steps ----------
  function showStep(name) {
    root.querySelectorAll('.scan-step').forEach(function (step) {
      step.hidden = step.getAttribute('data-step') !== name;
    });
    if (name !== 'details') {
      var active = root.querySelector('.scan-step[data-step="' + name + '"]');
      if (active) setTimeout(function () { try { active.focus({ preventScroll: true }); } catch (_) {} }, 30);
    }
  }

  function showPart(number, focus) {
    form.querySelectorAll('.scan-part').forEach(function (part) {
      part.hidden = part.getAttribute('data-part') !== String(number);
    });
    var label = root.querySelector('[data-part-label]');
    var bar = root.querySelector('[data-part-bar]');
    if (label) label.textContent = 'Step ' + number + ' of 2';
    if (bar) bar.style.setProperty('--p', number === 1 ? '50%' : '100%');
    if (number === 2) {
      ensureTurnstile();
      trackOnce('scan_reached_step_2', { scan_variant: variant, page_path: window.location.pathname });
    }
    if (focus !== false) {
      var first = form.querySelector('.scan-part[data-part="' + number + '"] input, .scan-part[data-part="' + number + '"] select');
      if (number === 1 && form.elements.subject.value.trim()) first = form.elements.email;
      // Delayed so the step is visible first. Never take focus from a field the visitor
      // has already moved to: on a slow device the delay can outlast their first click,
      // and what they type would land in the wrong box.
      if (first) setTimeout(function () {
        var part = form.querySelector('.scan-part[data-part="' + number + '"]');
        var active = document.activeElement;
        if (active && active !== first && part && part.contains(active)) return;
        try { first.focus({ preventScroll: number === 2 ? false : true }); } catch (_) {}
      }, 60);
    }
  }

  function openScan(query, options) {
    options = options || {};
    var value = String(query || '').trim().slice(0, 120);
    if (options.variant) setVariant(options.variant);
    if (options.path) setPath(options.path);
    state.subject = value || form.elements.subject.value.trim();
    sentOnce = {};
    state.submissionId = newSubmissionId();
    state.requestId = null;
    state.scanSessionToken = null;
    if (value) form.elements.subject.value = value;
    hideAlert();
    showStep('details');
    showPart(1, options.focus);
    if (dialog && !dialog.open) {
      try { dialog.showModal(); } catch (_) { dialog.setAttribute('open', ''); }
    }
    track('start_scan', { scan_variant: variant, audit_path: currentPath() || 'unset', page_path: window.location.pathname });
  }

  // ---------- Validation ----------
  var FIELD_LABELS = {
    audit_path: 'Choose who this audit is for: you, or your business.',
    subject: 'Enter the name or business you want us to audit.',
    email: 'Enter a complete email address, like name@example.com.',
    city: 'Enter your city.',
    region: 'Enter your state or region.',
    age_range: 'Choose your age range.',
    search_consent: 'Check the box to authorize the search.'
  };

  function hideAlert() {
    alertBox.hidden = true;
    alertBox.textContent = '';
    form.querySelectorAll('[aria-invalid="true"]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
  }

  function showAlert(problems, headline) {
    alertBox.textContent = '';
    var title = document.createElement('strong');
    title.textContent = headline || (problems.length === 1 ? 'One thing to fix:' : 'A few things to fix:');
    alertBox.appendChild(title);
    if (problems.length) {
      var list = document.createElement('ul');
      problems.forEach(function (problem) {
        var item = document.createElement('li');
        if (problem.id) {
          var link = document.createElement('a');
          link.href = '#' + problem.id;
          link.textContent = problem.message;
          link.addEventListener('click', function (event) {
            event.preventDefault();
            var target = document.getElementById(problem.id);
            if (target) target.focus();
          });
          item.appendChild(link);
        } else {
          item.textContent = problem.message;
        }
        list.appendChild(item);
      });
      alertBox.appendChild(list);
    }
    alertBox.hidden = false;
    try { alertBox.focus({ preventScroll: false }); } catch (_) {}
  }

  function check(names) {
    var problems = [];
    names.forEach(function (name) {
      var field = form.elements[name];
      if (!field) return;
      var ok;
      if (name === 'audit_path') {
        if (!hasSelector) return;
        ok = !!currentPath();
        var group = form.querySelector('.path-choice');
        if (group) group.classList.toggle('is-invalid', !ok);
        if (!ok) problems.push({ id: 'scanPathPersonal', message: FIELD_LABELS.audit_path });
        return;
      }
      if (name === 'search_consent') ok = field.checked;
      else if (name === 'email') ok = emailPattern.test(String(field.value || '').trim().toLowerCase());
      else ok = String(field.value || '').trim().length > 0;
      if (!ok) {
        field.setAttribute('aria-invalid', 'true');
        problems.push({ id: field.id, message: FIELD_LABELS[name] });
      } else {
        field.removeAttribute('aria-invalid');
      }
    });
    return problems;
  }

  // Same normalization as the live client (validateDelivery + matchNotes).
  function collect() {
    var data = new FormData(form);
    state.subject = String(data.get('subject') || '').trim();
    state.email = String(data.get('email') || '').trim().toLowerCase();
    state.city = String(data.get('city') || '').trim();
    state.region = String(data.get('region') || '').trim();
    state.ageRange = String(data.get('age_range') || '');
    state.socialProfile = String(data.get('social_profile') || '').trim();
    state.concerns = ['bad_reviews', 'arrest_court', 'old_news', 'explicit_content', 'negative_articles'];
    state.primaryConcern = '';
    state.specificIssue = matchNotes(data);
    state.searchConsent = data.get('search_consent') === 'on';
    state.website = '';
    state.websiteOrBusiness = String(data.get('website_or_business') || '').trim();
    state.variant = variant;
    state.auditPath = currentPath();
  }

  // Optional matching answers stay inside the existing notes field.
  function matchNotes(data) {
    var lines = [];
    // The page the visitor came from sets the audit type when there is no picker;
    // no page type means personal, as /api/lead records it.
    var path = String(data.get('audit_path') || '') || currentPath() || 'personal';
    var typed = String(data.get('specific_issue') || '').trim();
    if (typed) lines.push(typed);
    [['Other names', 'other_names'], ['Past cities', 'past_cities'], ['Website or business', 'website_or_business']].forEach(function (pair) {
      var value = String(data.get(pair[1]) || '').replace(/\s+/g, ' ').trim();
      if (value) lines.push(pair[0] + ': ' + value);
    });
    var tail = path && config.notePathInIntake ? '\nAudit path: ' + (path === 'business' ? 'Business' : 'Personal') : '';
    return (lines.join('\n').slice(0, 1000 - tail.length) + tail).replace(/^\n/, '');
  }

  // ---------- Form wiring ----------
  root.querySelector('[data-next]').addEventListener('click', function () {
    var problems = check(['audit_path', 'subject', 'email']);
    if (problems.length) return showAlert(problems);
    hideAlert();
    state.subject = form.elements.subject.value.trim();
    track('scan_step_1', { scan_variant: variant, audit_path: currentPath() });
    showPart(2);
    commonNudged = false;
    updateCommonName(false);
  });

  root.querySelector('[data-back]').addEventListener('click', function () {
    hideAlert();
    showPart(1);
  });

  // Enter in step 1 should continue, not submit the hidden step 2.
  form.querySelector('.scan-part[data-part="1"]').addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && event.target.tagName === 'INPUT') {
      event.preventDefault();
      root.querySelector('[data-next]').click();
    }
  });

  form.addEventListener('input', function (event) {
    if (event.target && event.target.removeAttribute) event.target.removeAttribute('aria-invalid');
    if (intakeFailed) clientRequestId = null;
  });
  form.addEventListener('change', function () {
    if (intakeFailed) clientRequestId = null;
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (submitting) return;
    var part1 = check(['audit_path', 'subject', 'email']);
    if (part1.length) { showPart(1, false); return showAlert(part1); }
    var problems = check(['city', 'region', 'age_range', 'search_consent']);
    if (problems.length) return showAlert(problems);
    if (!commonNudged && !hasIdentityDetail() && updateCommonName(true)) {
      commonNudged = true;
      track('scan_common_name_prompt', { scan_variant: variant });
      var note = document.getElementById('scanCommonName');
      if (note) note.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (form.elements.website_or_business) form.elements.website_or_business.focus({ preventScroll: true });
      return;
    }
    // A quick visitor can click before the security check has finished. Wait for it
    // (up to 10 s) and carry on, instead of making them click a second time.
    if (config.intakeUrl && !state.captchaToken && turnstileWidgetId !== null) {
      submitting = true;
      var waitButton = event.submitter || form.querySelector('[type="submit"]');
      var waitLabel = waitButton ? waitButton.innerHTML : '';
      if (waitButton) { waitButton.disabled = true; waitButton.setAttribute('aria-busy', 'true'); waitButton.textContent = 'Finishing the security check…'; }
      await waitForCaptcha(10000);
      if (waitButton) { waitButton.disabled = false; waitButton.removeAttribute('aria-busy'); waitButton.innerHTML = waitLabel; }
      submitting = false;
    }
    if (config.intakeUrl && !state.captchaToken) {
      captchaFailed('blocked_submit');
      setCaptchaMessage('Please complete the security check before starting your audit.', false);
      var host = document.getElementById('turnstileWidget');
      if (host) host.classList.add('invalid');
      return showAlert([{ id: '', message: 'Complete the security check above the consent box.' }]);
    }
    hideAlert();
    collect();
    beginClientRequest();
    state.startedAt = new Date().toISOString();
    state.mode = 'preliminary';
    saveScan();
    await run();
  });

  async function run() {
    submitting = true;
    var submitButton = form.querySelector('[type="submit"]');
    if (submitButton) submitButton.disabled = true;
    setStatus('sending');
    showStep('status');
    var result = await submitIntake(state);
    if (submitButton) submitButton.disabled = false;
    submitting = false;
    await handleIntakeResult(result);
  }

  function beginClientRequest() {
    if (!clientRequestId) clientRequestId = newSubmissionId();
    state.clientRequestId = clientRequestId;
  }

  function finishClientRequest() {
    clientRequestId = null;
    intakeFailed = false;
  }

  // Personalize /thank-you only for what looks like a person's name: never for
  // a business context or a name with a company marker ("Acme Plumbing LLC").
  var BUSINESS_MARKER = /(^|\s)(llc|l\.l\.c\.|inc\.?|corp\.?|co\.|ltd\.?|llp|pllc|company|group|agency|studios?|clinic|dental|roofing|plumbing|realty|consulting|solutions|services|marketing|holdings|ventures|partners|my|the|of|and|for|your|our|&)(\s|$)|\d/i;
  function reportFirstName(subject) {
    if (currentPath() === 'business' || BUSINESS_MARKER.test(String(subject || ''))) return '';
    var token = String(subject || '').trim().split(/\s+/)[0] || '';
    var name = token.replace(/^[.,!?:;]+|[.,!?:;]+$/g, '');
    return /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'’-]{0,39}$/.test(name) ? name : '';
  }

  // The report is emailed. Remember the address and first name, then leave.
  function openThankYou() {
    scanGeneration += 1;
    finishClientRequest();
    try {
      if (state.email) sessionStorage.setItem('pmbReportEmail', state.email);
      var firstName = reportFirstName(state.subject);
      if (firstName) sessionStorage.setItem('pmbReportFirstName', firstName);
      else sessionStorage.removeItem('pmbReportFirstName');
      sessionStorage.setItem('pmbThankYouStartedAt', String(Date.now()));
    } catch (_) {}
    if (!config.thankYouStatusPolling) clearLiveScanResume();
    window.location.assign('/thank-you');
  }

  // Usernames from the social field ("@name", or a profile link), a workplace or
  // business name, and a website domain, shaped the way the scanner's API checks them.
  function identityFields(scan) {
    var handles = [];
    String(scan.socialProfile || '').split(/[\s,]+/).forEach(function (token) {
      var t = token.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
      var seg = t.indexOf('/') !== -1 ? t.split('/').pop() : t;
      seg = seg.replace(/^@/, '');
      if ((token.indexOf('@') === 0 || t.indexOf('/') !== -1) && /^[a-zA-Z0-9_.-]{2,60}$/.test(seg) && !/^(in|company|profile|user|channel|c)$/i.test(seg)) {
        if (handles.indexOf(seg) === -1) handles.push(seg);
      }
    });
    var raw = String(scan.websiteOrBusiness || '').trim();
    var looksLikeSite = /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(raw);
    return {
      handles: handles.slice(0, 2),
      businesses: raw && !looksLikeSite ? [raw.slice(0, 120)] : [],
      website_domain: looksLikeSite ? raw.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '').toLowerCase().slice(0, 253) : ''
    };
  }

  // ---------- API ----------
  async function submitIntake(scan) {
    if (!config.intakeUrl) return { queued: false, previewOnly: true };
    var payload = {
      display_name: scan.subject,
      business_name: null,
      intake_version: 2,
      age: null,
      age_range: scan.ageRange,
      social_profile: scan.socialProfile || null,
      specific_issue: scan.specificIssue || '',
      primary_concern: scan.primaryConcern,
      concerns: scan.concerns || [scan.primaryConcern],
      handles: [],
      city: scan.city || null,
      state: scan.region || null,
      email: scan.email,
      website_domain: String(scan.website || '').replace(/^https?:\/\//, '').replace(/\/.*$/, ''),
      submission_id: scan.submissionId,
      client_request_id: scan.clientRequestId,
      captcha_token: scan.captchaToken || null,
      search_consent: scan.searchConsent === true
    };
    // Needs Branden: also put the matching details into the structured fields the
    // scanner's own searches use. The API already accepts and validates all three:
    // each handle and business becomes a "Name" "detail" search, and website_domain
    // marks the person's own site. Off until Branden confirms (payload unchanged).
    if (config.sendIdentityFields) {
      var ids = identityFields(scan);
      payload.handles = ids.handles;
      payload.businesses = ids.businesses;
      if (ids.website_domain) payload.website_domain = ids.website_domain;
    }
    // Needs Branden: only send attribution once the API accepts the field.
    if (config.sendAttribution && typeof window.PMB_ATTRIBUTION === 'function') {
      try { payload.attribution = window.PMB_ATTRIBUTION(); } catch (_) {}
    }
    var body = JSON.stringify(payload);
    var networkError = null;
    for (var attempt = 0; attempt < 2; attempt += 1) {
      try {
        var response = await fetch(config.intakeUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: body
        });
        var result = await response.json().catch(function () { return {}; });
        if (!response.ok) {
          intakeFailed = true;
          return { queued: false, error: true, status: response.status, code: result.error || 'error', message: result.message || '' };
        }
        if (!needsEmailConfirmation(result)) {
          scan.requestId = result.request_id || null;
          scan.scanSessionToken = result.scan_session_token || null;
          scan.mode = 'queued-live';
          notifyLead(scan);
        }
        saveScan();
        track('scan_submitted', { scan_variant: variant, audit_path: scan.auditPath || '' });
        return { queued: true, result: result, duplicate: result.duplicate === true };
      } catch (error) {
        networkError = error;
      }
    }
    scan.mode = 'preliminary';
    saveScan();
    intakeFailed = true;
    return { queued: false, error: true, code: 'network', status: 0, message: networkError ? String(networkError.message || '') : '' };
  }

  // Our follow-up flows get a copy of an accepted scan request (fire and forget;
  // never blocks or changes the scanner call). No captcha token, no tracking IDs.
  function notifyLead(scan) {
    if (!config.leadUrl || !scan.scanSessionToken) return;
    try {
      fetch(config.leadUrl, {
        method: 'POST',
        keepalive: true,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          environment: config.environment,
          email: scan.email,
          subject: scan.subject,
          audit_type: scan.auditPath === 'business' ? 'business' : 'personal',
          submission_id: scan.submissionId,
          scan_session_token: scan.scanSessionToken,
          concerns: scan.concerns || [],
          ga_client_id: typeof window.PMB_GA_CLIENT_ID === 'function' ? window.PMB_GA_CLIENT_ID() : '',
          affiliate: typeof window.PMB_AFFILIATE === 'function' ? window.PMB_AFFILIATE() : null,
          price_test: typeof window.PMB_PRICE_TEST === 'function' ? window.PMB_PRICE_TEST() : null
        })
      }).catch(function () {});
    } catch (_) {}
  }

  function needsEmailConfirmation(payload) {
    if (!payload) return false;
    if (payload.confirmation_required === true) return true;
    return payload.verification_required === true && !payload.scan_session_token;
  }

  async function handleIntakeResult(result) {
    var response = result && result.result ? result.result : {};

    if (result && result.previewOnly) {
      setStatus('error', ['Preview only. No audit was started.', 'Live audits run on protectmybrand.com and the staging host. Nothing was sent from this address.']);
      return;
    }

    // Confirmation email queued: the scan has NOT started. No conversions here.
    if (result && result.queued && needsEmailConfirmation(response)) {
      var detail = document.getElementById('confirmEmailDetail');
      if (detail) {
        var email = state.email || 'your email';
        var lead = response.duplicate
          ? 'We already sent a confirmation link to ' + email + '.'
          : 'We sent a confirmation link to ' + email + '.';
        detail.textContent = lead + ' The scan does not start until you click the link.';
      }
      finishClientRequest();
      showStep('confirm-email');
      return;
    }

    if (result && result.duplicate) {
      // Same submission already accepted earlier; its conversion already fired.
      openThankYou();
      return;
    }

    if (!result || result.error) {
      handleError(result || { code: 'error' });
      return;
    }

    var token = response.scan_session_token;
    if (!token || !response.request_id) {
      intakeFailed = true;
      handleError({ code: 'scan-session' });
      return;
    }

    // Scan accepted and started: the one moment conversions may fire.
    state.requestId = response.request_id;
    state.scanSessionToken = token;
    state.mode = 'queued-live';
    try { sessionStorage.setItem('pmbScanSessionToken', token); } catch (_) {}
    saveScan();
    track('scan_confirmed', { scan_variant: variant, audit_path: state.auditPath || '', transaction_id: state.submissionId });
    try {
      if (typeof window.pmbLeadConversion === 'function') await window.pmbLeadConversion(state.submissionId, state.email);
    } catch (_) {}
    openThankYou();
  }

  // ---------- Errors ----------
  var ERROR_COPY = {
    captcha: ['The security check expired.', 'Please complete a fresh security check, then start the audit again.'],
    'rate-limit': ['Too many audits were requested.', 'Please wait a little while before trying again from this network.'],
    'scan-session': ['We could not open this audit securely.', 'Please try again. If it keeps happening, email us and we will run it for you.'],
    network: ['We could not reach the audit service.', 'Check your connection and try again.'],
    'scan-timeout': ['This is taking longer than expected.', 'Please try again.'],
    'scan-failed': ['We could not complete this audit.', 'No incomplete or unverified results were shown. Please try again.'],
    'retry-limit': ['This audit has reached its retry limit.', 'Please start a new audit.'],
    'retry-expired': ['This audit’s retry window has expired.', 'Please start a new audit.'],
    budget: ['Live scanning is paused for a moment.', 'Please try again later, or email us and we will run it for you.'],
    'scan-session-required': ['This audit session has expired.', 'Please return to the form and start a fresh audit.']
  };

  function badInputCopy(message) {
    var detail = String(message || '').toLowerCase();
    if (detail.indexOf('website') !== -1) return { part: 2, id: 'scanWebsite', copy: 'Check the website address. Enter a domain like company.com, or leave it blank.' };
    if (detail.indexOf('email') !== -1) return { part: 1, id: 'scanEmail', copy: 'Check the email address. Enter a complete address like name@example.com.' };
    if (detail.indexOf('city') !== -1 || detail.indexOf('state') !== -1) return { part: 2, id: 'scanCity', copy: 'Check the location. Enter your city and state, like Miami, FL.' };
    if (detail.indexOf('name') !== -1) return { part: 1, id: 'scanSubject', copy: 'Check the name. Enter the full person or business name you want us to scan.' };
    return { part: 1, id: '', copy: 'Please check your name or business, email, city, and search consent, then try again.' };
  }

  function handleError(result) {
    lastErrorCode = result.code || 'error';
    // A server answer consumes the Turnstile token; send people back to the form.
    if (lastErrorCode === 'captcha') {
      showStep('details');
      showPart(2, false);
      resetTurnstile();
      setCaptchaMessage('The security check expired. Please complete it again.', false);
      showAlert([], ERROR_COPY.captcha[0] + ' ' + ERROR_COPY.captcha[1]);
      return;
    }
    if (lastErrorCode === 'bad-input') {
      var info = badInputCopy(result.message);
      showStep('details');
      showPart(info.part, false);
      resetTurnstile();
      showAlert([{ id: info.id, message: info.copy }], 'Please check your audit details.');
      return;
    }
    setStatus('error', ERROR_COPY[lastErrorCode] || ['We could not start your audit.', 'Please try again.']);
  }

  function setStatus(mode, copy) {
    var sending = root.querySelector('[data-status-sending]');
    var error = root.querySelector('[data-status-error]');
    var panel = root.querySelector('[data-status-panel]');
    var title = root.querySelector('[data-status-title]');
    var retry = document.getElementById('retryScan');
    if (mode === 'sending') {
      if (title) title.textContent = 'Starting your audit.';
      if (panel) panel.classList.remove('is-error');
      if (sending) sending.hidden = false;
      if (error) error.hidden = true;
      return;
    }
    var unfinished = lastErrorCode === 'scan-timeout' || lastErrorCode === 'scan-failed';
    if (title) title.textContent = unfinished ? 'Your audit did not finish.' : 'Your audit did not start.';
    if (panel) panel.classList.add('is-error');
    if (sending) sending.hidden = true;
    if (error) error.hidden = false;
    root.querySelector('[data-error-title]').textContent = copy[0];
    root.querySelector('[data-error-detail]').textContent = copy[1];
    if (retry) retry.hidden = !config.intakeUrl;
    showStep('status');
  }

  // Retry. With a live session token, use the retry endpoint (as today).
  // After a network error, resend the same request (same client_request_id).
  // Otherwise the Turnstile token was used, so return to the form for a fresh one.
  document.getElementById('retryScan').addEventListener('click', async function (event) {
    var button = event.currentTarget;
    var token = null;
    try { token = sessionStorage.getItem('pmbScanSessionToken'); } catch (_) {}
    if (token && config.dashboardRetryUrl) {
      button.disabled = true;
      setStatus('sending');
      var retried = await retryScanSession(config.dashboardRetryUrl, token);
      button.disabled = false;
      if (!retried.error) return pollSession(token);
      return handleError({ code: retried.code });
    }
    if (lastErrorCode === 'network' && (clientRequestId || state.clientRequestId)) {
      beginClientRequest();
      return run();
    }
    showStep('details');
    showPart(2);
    resetTurnstile();
  });

  root.querySelector('[data-edit]').addEventListener('click', function () {
    showStep('details');
    showPart(1);
    resetTurnstile();
  });

  async function retryScanSession(url, token) {
    if (!url || !token) return { error: true, code: 'scan-session-required' };
    try {
      var response = await fetch(url, { method: 'POST', headers: { accept: 'application/json', authorization: 'Bearer ' + token } });
      var payload = await response.json().catch(function () { return {}; });
      if (!response.ok) return { error: true, code: payload.error || 'error', status: response.status };
      return { error: false, payload: payload };
    } catch (_) {
      return { error: true, code: 'network', status: 0 };
    }
  }

  async function loadScanSession(url, token) {
    if (!url || !token) return null;
    var response = await fetch(url, { headers: { accept: 'application/json', authorization: 'Bearer ' + token } });
    if (response.status === 401 || response.status === 404) return null;
    if (!response.ok) throw new Error('session-temporarily-unavailable');
    var payload = await response.json();
    if (payload.session_authorized !== true) return null;
    return payload.scan || payload;
  }

  // Used only by the retry path: wait up to 20 seconds for real status.
  async function pollSession(token) {
    var generation = ++scanGeneration;
    var startedAt = Date.now();
    try {
      while (Date.now() - startedAt < 20000) {
        if (generation !== scanGeneration) return;
        var latest = await loadScanSession(config.dashboardSessionUrl, token).catch(function () { return { status: 'reconnecting' }; });
        if (generation !== scanGeneration) return;
        if (!latest) return handleError({ code: 'scan-session-required' });
        if (latest.status === 'failed') return handleError({ code: 'scan-failed' });
        if (['completed', 'verification_incomplete'].indexOf(latest.status) !== -1) return openThankYou();
        await new Promise(function (resolve) { setTimeout(resolve, 2000); });
      }
      handleError({ code: 'scan-timeout' });
    } catch (_) {
      if (generation === scanGeneration) handleError({ code: 'network' });
    }
  }

  // ---------- Turnstile ----------
  var captchaWatch = 0;

  function resetTurnstile() {
    state.captchaToken = null;
    if (window.turnstile && turnstileWidgetId !== null) {
      try { window.turnstile.reset(turnstileWidgetId); } catch (_) {}
    }
  }

  function setCaptchaMessage(text, showRetry) {
    var message = document.getElementById('captchaMessage');
    var textNode = document.getElementById('captchaMessageText');
    var button = document.getElementById('retryCaptcha');
    if (textNode) textNode.textContent = text;
    if (button) button.hidden = !showRetry;
    if (message) message.hidden = false;
  }

  function showCaptchaRetry() {
    captchaWatch += 1;
    var host = document.getElementById('turnstileWidget');
    if (host) host.classList.add('invalid');
    setCaptchaMessage('The security check did not finish.', true);
    resetTurnstile();
  }

  var captchaWaiters = [];
  function waitForCaptcha(ms) {
    if (state.captchaToken) return Promise.resolve(state.captchaToken);
    return new Promise(function (resolve) {
      var done = false;
      function finish() { if (done) return; done = true; resolve(state.captchaToken || null); }
      captchaWaiters.push(finish);
      setTimeout(finish, ms);
    });
  }
  function releaseCaptchaWaiters() { captchaWaiters.splice(0).forEach(function (fn) { fn(); }); }

  function armCaptchaWatch() {
    var ticket = ++captchaWatch;
    setTimeout(function () {
      if (ticket !== captchaWatch || state.captchaToken) return;
      var host = document.getElementById('turnstileWidget');
      if (!host || host.hidden || host.offsetParent === null) return;
      captchaFailed('timeout');
      showCaptchaRetry();
    }, 20000);
  }

  function turnstileOptions(host) {
    return {
      sitekey: config.turnstileSiteKey,
      theme: 'light',
      callback: function (token) {
        captchaWatch += 1;
        state.captchaToken = token;
        releaseCaptchaWaiters();
        host.classList.remove('invalid');
        var message = document.getElementById('captchaMessage');
        var button = document.getElementById('retryCaptcha');
        if (button) button.hidden = true;
        if (message) message.hidden = true;
      },
      'expired-callback': function () {
        state.captchaToken = null;
        releaseCaptchaWaiters();
        showCaptchaRetry();
      },
      'error-callback': function (code) {
        captchaFailed('error', code);
        state.captchaToken = null;
        releaseCaptchaWaiters();
        showCaptchaRetry();
      }
    };
  }

  function ensureTurnstile() {
    if (!config.intakeUrl || !config.turnstileSiteKey) return;
    var host = document.getElementById('turnstileWidget');
    host.hidden = false;
    function render() {
      if (!window.turnstile || turnstileWidgetId !== null || turnstileRenderPending) return;
      turnstileRenderPending = true;
      try {
        turnstileWidgetId = window.turnstile.render(host, turnstileOptions(host));
        armCaptchaWatch();
      } finally {
        turnstileRenderPending = false;
      }
    }
    if (turnstileWidgetId !== null) return;
    var script = document.querySelector('script[data-pmb-turnstile]');
    if (script && window.turnstile) return render();
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.setAttribute('data-pmb-turnstile', '1');
      script.addEventListener('error', function () { captchaFailed('script_blocked'); }, { once: true });
      document.head.appendChild(script);
    }
    script.addEventListener('load', render, { once: true });
  }

  var retryCaptcha = document.getElementById('retryCaptcha');
  if (retryCaptcha) {
    retryCaptcha.addEventListener('click', function () {
      var host = document.getElementById('turnstileWidget');
      if (host) host.classList.remove('invalid');
      var message = document.getElementById('captchaMessage');
      if (message) message.hidden = true;
      retryCaptcha.hidden = true;
      resetTurnstile();
      armCaptchaWatch();
    });
  }

  // ---------- Dialog ----------
  if (dialog) {
    var closeButton = dialog.querySelector('[data-scan-close]');
    if (closeButton) closeButton.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog && !submitting) dialog.close();
    });
    dialog.addEventListener('cancel', function (event) {
      if (submitting) event.preventDefault();
    });
    dialog.addEventListener('close', function () {
      scanGeneration += 1;
      clearLiveScanResume();
      hideAlert();
      showStep('details');
    });
    window.addEventListener('popstate', function () { if (dialog.open) dialog.close(); });
  }

  // ---------- Public API + page start ----------
  window.PMB_SCAN = { open: openScan, setVariant: setVariant, setPath: setPath };

  var params = new URLSearchParams(window.location.search);
  var prefill = '';
  try {
    prefill = sessionStorage.getItem('pmbPrefillSubject') || '';
    sessionStorage.removeItem('pmbPrefillSubject');
  } catch (_) {}
  var urlVariant = params.get('variant');
  var urlPath = params.get('path') || root.getAttribute('data-path') || '';
  if (urlPath) setPath(urlPath);
  if (urlVariant === 'presence') setVariant('presence');
  else if (variant === 'presence') setVariant('presence');

  if (root.getAttribute('data-mode') === 'inline') {
    openScan(prefill, { focus: !!prefill || params.get('access') === 'scan' });
  } else if (params.get('access') === 'scan') {
    // Old links: /?access=scan. Vercel redirects to /free-scan; this is the fallback.
    setTimeout(function () { openScan(''); }, 0);
  }
})();
