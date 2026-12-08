// Screen layout for the HTML report (the page /api/report serves).
//
// report.html.mustache is laid out for print: a Letter page whose margins come
// from @page, with print-sized type. In a browser that meant no margins at all,
// small, tight text, and on phones no viewport tag, so the page was drawn 980px
// wide and shrunk. This layer only applies on screen (print and the PDF are
// unchanged): the report sits on a page with gutters and a max width, type is
// larger with more line height, blocks get more room, short notes and pills size
// to their text, prose keeps a readable line length, and tables stack on phones.
//
// renderReport() adds it to every new report. /api/report adds it to reports
// stored before it existed (withScreenLayout skips a page that already has it).

export const SCREEN_MARK = 'pmb-screen-v1';

export const SCREEN_CSS = `
@media screen {
  html { background: #eef2f7; padding: 40px 24px 64px; }
  body { max-width: 820px; margin: 0 auto; padding: 40px 48px 48px; background: #fff; border: 1px solid #d5e0ec; border-radius: 18px; box-shadow: 0 1px 2px rgba(7,27,49,.05), 0 16px 40px rgba(7,27,49,.07); font-size: 13px; line-height: 1.6; zoom: 1.15; }

  /* Masthead and title */
  .masthead { padding-bottom: 16px; }
  .title { margin-top: 24px; }
  .title h1 { font-size: 27px; }
  .meta { margin-top: 8px; font-size: 11.5px; line-height: 1.5; }

  /* Sections: clear headings and steady spacing between blocks. */
  .section, .page-break + .section { margin-top: 40px !important; }
  .section-title { flex-wrap: wrap; column-gap: 20px; row-gap: 4px; padding-bottom: 10px; margin-bottom: 16px; }
  .section-title h2 { font-size: 18px; }
  .section-title span { font-size: 11px; text-align: right; }
  .scoreband { margin-top: 22px; }
  .summary, .bottom { margin-top: 18px; }

  /* Score block */
  .sb-col { padding: 20px 22px 20px; }
  .sb-mean { font-size: 12.5px; line-height: 1.5; }
  .sb-counts ul { gap: 14px 8px; }

  /* Summary and bottom line */
  .summary-body { padding: 22px 26px; }
  .summary-body h2 { font-size: 19px; line-height: 1.3; }
  .summary-body p { margin-top: 10px; font-size: 13px; line-height: 1.65; max-width: 66ch; }
  .clean, .concern { width: fit-content; max-width: 100%; margin-top: 14px; padding: 8px 14px; border-radius: 10px; }
  .clean + .concern { margin-top: 8px; }
  .bottom .bl-text { padding: 20px 24px; }
  .bottom h2 { font-size: 17.5px; line-height: 1.35; }
  .bottom .bl-text p:last-child { margin-top: 8px; font-size: 13px; line-height: 1.6; max-width: 66ch; }
  .bl-cta { padding: 20px; }
  .bl-btn { padding: 10px 12px; font-size: 12.5px; }

  /* Pills size to their text wherever they sit (grid and flex cells too). */
  .chip, .sb-band, .score-band { width: auto; justify-self: start; align-self: center; flex: none; }
  .chip { line-height: 1.5; }

  /* Cards and boxes: more padding, more room between lines. */
  .top { gap: 14px; }
  .top-card { padding: 14px 16px; }
  .top-card h3 { font-size: 13.5px; line-height: 1.35; }
  .top-card p { font-size: 11.5px; line-height: 1.55; }
  .serp { padding: 16px 20px 12px; }
  .serp-item { padding: 12px 6px 12px 4px; }
  .serp-title { font-size: 14px; }
  .serp-snip { font-size: 11.5px; line-height: 1.5; }
  .snap-note { margin-top: 10px; padding-top: 10px; font-size: 11.5px; }
  .guide { padding: 18px 20px; }
  .guide h3 { font-size: 14px; }
  .guide-tags { gap: 8px 20px; margin-top: 12px; font-size: 12px; }
  .guide-tags li { display: flex; align-items: center; gap: 8px; }
  .guide-tags .chip { margin-right: 0; }
  .guide p { margin-top: 12px; font-size: 12px; line-height: 1.6; }
  .two { gap: 16px; align-items: start; }
  /* With a long look-alike list the identity card takes the full width, its lists in two columns. */
  .two:has(.lookalike) { grid-template-columns: minmax(0, 1fr); }
  .two:has(.lookalike) .card > ul, .two:has(.lookalike) .lookalike ul { display: block; columns: 2; column-gap: 32px; }
  .two:has(.lookalike) .card > ul > li, .two:has(.lookalike) .lookalike li { break-inside: avoid; margin-bottom: 8px; }
  .card { padding: 18px 20px; }
  .card h3 { font-size: 14px; }
  .card ul { margin-top: 10px; gap: 9px; }
  .card li { font-size: 12px; line-height: 1.55; }
  .card .none { font-size: 12px; line-height: 1.6; }
  .lookalike { margin-top: 14px; padding: 14px 16px; }
  .lookalike p { font-size: 12px; line-height: 1.6; }
  .lookalike ul { margin-top: 8px; font-size: 11.5px; line-height: 1.5; }
  .lookalike li + li { margin-top: 3px; }

  /* Findings */
  .finding { padding: 20px 24px; margin-top: 16px; }
  .finding h3 { font-size: 16px; line-height: 1.35; }
  .finding > p { margin-top: 10px; max-width: 66ch; line-height: 1.65; }
  .callouts { gap: 10px; margin-top: 14px; justify-items: start; }
  .callout { max-width: 100%; padding: 10px 14px; font-size: 12px; line-height: 1.6; border-radius: 10px; }
  .callout .chip { vertical-align: 1px; }
  .sources { margin-top: 14px; font-size: 11px; }
  .sources th { padding: 6px 8px; }
  .sources td { padding: 8px; line-height: 1.45; }
  .sources td a, .table td a { overflow-wrap: anywhere; }

  /* Tables */
  .table { font-size: 12px; }
  .table th { padding: 8px 10px; }
  .table td { padding: 10px; line-height: 1.5; vertical-align: middle; }

  /* AI answers */
  .aip { padding: 16px 18px; margin-top: 14px; }
  .aip-ask { margin-top: 12px; padding: 8px 14px; font-size: 11.5px; line-height: 1.5; }
  .aip-answer { margin-top: 10px; padding: 12px 14px; font-size: 12px; line-height: 1.65; }
  .chips { gap: 6px; margin-top: 10px; }
  .aip-note { margin-top: 10px; padding: 9px 12px; font-size: 11.5px; line-height: 1.55; }
  .aip-meta { margin-top: 8px; }

  /* Coverage, working and limits */
  .scorecalc, .limits { margin-top: 12px; padding: 13px 16px; font-size: 11.5px; line-height: 1.6; }
  .scorecalc p + p { margin-top: 8px; }

  /* Plan, offers, next steps, FAQ */
  .routes { gap: 10px; }
  .routes li { padding: 14px 16px; }
  .routes li > .chip, .routes li > span:first-child { justify-self: start; }
  .steps > div { padding: 14px 14px; }
  .steps p { font-size: 11.5px; line-height: 1.5; }
  .offers-head { margin-top: 24px; }
  .offers { gap: 14px; margin-top: 12px; }
  .offer { padding: 18px; }
  .offer-quote, .offer-why, .offer-reason { font-size: 11.5px; line-height: 1.55; }
  .offers-why { margin-top: 12px; padding: 12px 16px; font-size: 12px; line-height: 1.6; }
  .offer-btn { margin-top: 14px; padding: 9px 12px; font-size: 12px; }
  .nsteps { gap: 12px; }
  .nsteps li { padding: 14px; }
  .nsteps p { font-size: 11.5px; line-height: 1.5; }
  .faq-q { margin-top: 14px; font-size: 12.5px; }
  .faq-a { margin-top: 3px; font-size: 11.5px; line-height: 1.6; }
  .next { margin-top: 40px; padding: 26px 28px; }
  .next h2 { font-size: 18px; }
  .next p { margin-top: 8px; font-size: 13px; line-height: 1.6; max-width: 66ch; }
  .next-cta { margin-top: 16px; }
  .next-btn { padding: 11px 18px; font-size: 13px; }
}

/* Tablets and small laptops: same page, a little less zoom and margin. */
@media screen and (max-width: 999px) {
  html { padding: 20px 16px 40px; }
  body { padding: 32px 32px 36px; zoom: 1.08; }
  /* The score band: the two scores side by side, the counts on a row of their own. */
  .scoreband { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sb-col.sb-counts { grid-column: 1 / -1; border-left: 0; border-top: 1px solid rgba(255,255,255,.12); }
  .sb-counts ul { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .offers, .offers.c2 { grid-template-columns: minmax(0, 1fr); }
  .nsteps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

/* Phones: a narrow page with its own margins; side-by-side blocks stack. */
@media screen and (max-width: 760px) {
  html { padding: 10px 10px 28px; }
  body { padding: 22px 16px 24px; border-radius: 14px; zoom: 1.08; }
  .scoreband, .nsteps { grid-template-columns: minmax(0, 1fr); }
  .masthead { flex-direction: column; align-items: flex-start; gap: 10px; }
  .masthead .right { text-align: left; }
  .masthead .right span { overflow-wrap: anywhere; }
  .title h1 { font-size: 25px; }
  .section, .page-break + .section { margin-top: 32px !important; }
  .two:has(.lookalike) .card > ul, .two:has(.lookalike) .lookalike ul { columns: 1; }
  .offers-head { flex-direction: column; align-items: flex-start; gap: 4px; }
  .section-title { flex-direction: column; align-items: flex-start; gap: 3px; }
  .section-title span { text-align: left; }
  .summary-body { padding: 18px 18px; }
  .bottom .bl-text { padding: 18px 18px; }
  .sb-col { padding: 18px 18px; }
  .finding { padding: 16px 16px; }
  .finding-head { flex-wrap: wrap; }
  .card, .guide { padding: 16px; }
  .serp { padding: 12px 12px 8px; }
  .serp-item { grid-template-columns: 22px minmax(0, 1fr); gap: 6px 8px; }
  .serp-item > .serp-rank { grid-row: 1; align-self: center; padding-top: 0; }
  .serp-item > .chip { grid-row: 1; grid-column: 2; }
  .serp-item > .serp-body { grid-row: 2; grid-column: 2; }
  .aip { padding: 14px; }
  .aip-ask { max-width: 92%; }
  .routes li { padding: 14px; }
  .next { padding: 22px 20px; }

  /* Tables become one block per row; data-label names each value. */
  .sources, .sources tbody, .sources tr, .sources td, .table, .table tbody, .table tr, .table td { display: block; width: auto; }
  .sources colgroup, .sources thead, .table thead { display: none; }
  .sources tr, .table tr { padding: 10px 0; border-bottom: 1px solid var(--line); }
  .sources tr:last-child, .table tr:last-child { border-bottom: 0; }
  .sources td, .table td { padding: 0; border: 0; }
  .sources td:first-child { margin-bottom: 4px; }
  .sources td + td { display: inline-block; margin-right: 12px; color: var(--slate); }
  .sources td[data-label]::before, .table td[data-label]::before { content: attr(data-label) ': '; color: var(--slate); }
  .table tr { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
  .table td:first-child { flex: 1 1 0; min-width: 0; font-weight: 600; color: var(--navy); }
  .table td:nth-child(2) { flex: none; }
  .table td:nth-child(n+3) { flex: 1 1 100%; }
  .table td:empty { display: none; }
  .table .cap { display: block; }
  /* Coverage and searches: the counts sit on one line under the name. */
  .table.cov td:nth-child(n+3), .table.searches td:nth-child(n+2) { flex: none; color: var(--slate); }
  .table.cov td.c-neg { color: var(--error); }

  /* Phones: nothing smaller than about 13px on screen, and links easy to tap (8 Dec 2026). */
  .meta, .small, .more, .concern, .guide p, .guide-tags, .nsteps p, .faq-a, .top-card p, .lookalike p, .lookalike ul,
  .worst-w, .sb-mean, .limits, .aip-note, .serp-snip, .table td, .sources td, .section-title span, .cap, .routes li, .card li, .card p { font-size: 12.5px; }
  .chip, .eyebrow, .sb-k, .bl-k, .worst-k, .serp-rank, .aip-meta, .sb-conf, .sb-counts li span, .table th { font-size: 11px; }
  .src-chip { padding-top: 8px; padding-bottom: 8px; }
  .sources a, .lookalike a, .table a { display: inline-block; padding: 6px 0; }
  .masthead .right span { font-size: 12px; overflow-wrap: anywhere; }
}
`;

export const SCREEN_HEAD = `<meta name="viewport" content="width=device-width, initial-scale=1">\n<style id="${SCREEN_MARK}">${SCREEN_CSS}</style>\n`;

/** Adds the screen layer to a rendered report once (before </head>). */
export function withScreenLayout(html) {
  const page = String(html ?? '');
  if (page.includes(SCREEN_MARK) || !page.includes('</head>')) return page;
  return page.replace('</head>', `${SCREEN_HEAD}</head>`);
}
