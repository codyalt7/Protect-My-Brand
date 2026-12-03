// Price test (Cody, 3 Dec 2026): on the six ad landers (/lp/page-one and its
// versions), half of visitors see the price and half don't. Each visitor is
// assigned once, at random, and keeps that version (localStorage). We count
// visits, audit requests and purchases for each version; the morning report
// shows the running result.
//
// To end the test: set `winner` to 'shown' or 'hidden' (every visitor then
// gets that version) and `active` to false.
export const PRICE_TEST = {
  id: 'price-2026-12',
  start: '2026-12-03',
  active: true,
  winner: null,
};

export const VARIANTS = ['shown', 'hidden'];

/** { test, variant } from a browser payload, or null when it is not this test. */
export function cleanPriceTest(input) {
  if (!input || typeof input !== 'object') return null;
  if (input.test !== PRICE_TEST.id || !VARIANTS.includes(input.variant)) return null;
  return { test: PRICE_TEST.id, variant: input.variant };
}
