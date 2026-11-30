// Protect My Brand: public, browser-safe configuration.
// Ported from the live config.js?v=36. Host routing is unchanged.
//
// Never put PMB_INTAKE_TOKEN, TURNSTILE_SECRET_KEY, or any other server secret
// in browser code. A Turnstile *site* key is public and is safe to expose.
(function () {
  var host = window.location.hostname.toLowerCase();
  var stagingHost = [
    'protect-my-brand-private-scan.yuhyuhyee.chatgpt.site',
    'pmb-v2-staging.vercel.app',
    // The new site's Vercel project (30 Nov 2026). Scans here go to the staging
    // scanner; Turnstile works once Branden allows this hostname in Cloudflare.
    'protect-my-brand-v2.vercel.app'
  ].indexOf(host) !== -1;
  var productionHost = [
    'protectmybrand.com',
    'www.protectmybrand.com'
  ].indexOf(host) !== -1;
  var scanHost = stagingHost || productionHost;

  // Staging and production use separate Railway services. Any other host
  // (local dev, Vercel previews) gets no intake URL: preview only, no live scan.
  var apiHost = stagingHost
    ? 'https://fabulous-comfort-staging.up.railway.app'
    : productionHost
      ? 'https://fabulous-comfort-production-e923.up.railway.app'
      : '';

  window.PMB_CONFIG = window.PMB_CONFIG || {
    environment: productionHost ? 'production' : stagingHost ? 'staging' : 'preview',
    intakeUrl: apiHost ? apiHost + '/public/free-scan' : '',
    dashboardSessionUrl: apiHost ? apiHost + '/public/free-scan/session' : '',
    dashboardRetryUrl: apiHost ? apiHost + '/public/free-scan/retry' : '',
    // Copy of each accepted scan request for our own follow-up flows (api/lead.mjs).
    // Same origin; the server checks the scan session with the scanner before storing anything.
    leadUrl: apiHost ? '/api/lead' : '',
    // Scan-first funnel: the intake returns a scan_session_token when the scan
    // is accepted. Keep true on scan hosts, as on the live site.
    scanFirst: scanHost,
    requireVerifiedEmail: false,
    // Real hostname-restricted managed widget. Cloudflare allows both production
    // hostnames and pmb-v2-staging.vercel.app. New hosts need Branden to update Turnstile.
    turnstileSiteKey: scanHost ? '0x4AAAAAAE8MZL4QMVhZkYA6' : '',

    // Tracking. Tags load on production hosts only, so staging and previews
    // can never fire production conversions (brief §9, §13.6).
    loadTags: productionHost,
    googleAdsId: 'AW-16453829164',
    // Google Tag Manager container (Cody, 30 Nov 2026). Loads after the consent defaults,
    // production hosts only. Site events reach it as pmb_* dataLayer events.
    gtmId: 'GTM-KS5CKFV5',
    adsLeadConversion: 'AW-16453829164/OSawCO70iYIdEKyE5qU9',
    chatgptPixelId: 'Uv7pSuyUxnPS3AhEBAmaQ3',
    // GA4 measurement ID from Cody, e.g. 'G-XXXXXXXXXX'. Empty = GA4 off.
    ga4Id: '',
    // Hashed email for Google Ads Enhanced Conversions (already disclosed in Privacy).
    enhancedConversions: true,

    // Needs Branden: add an "Audit path: Personal|Business" line to the existing
    // notes field. Off: the final handoff says not to change the payload
    // unilaterally, so the intake matches the live site exactly until approved.
    notePathInIntake: false,
    // Approved (Cody and Branden, 30 Nov 2026): send the matching details (social
    // username, workplace or business, website) in the API's structured handles /
    // businesses / website_domain fields as well as the notes, so his searches use them.
    sendIdentityFields: true,
    // Needs Branden: send UTMs / gclid / landing page with the intake. Off until
    // the API confirms it accepts the extra field. Attribution is still stored
    // first-party in localStorage either way.
    sendAttribution: false,
    // Needs Branden: let /thank-you read real scan status from the session
    // endpoint. Off by default; the page shows honest static copy instead.
    thankYouStatusPolling: false
  };
})();
