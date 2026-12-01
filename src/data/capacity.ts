/**
 * Repair intake capacity: a real limit, shown as scarcity on the individuals lander.
 *
 * Cody, 1 Dec 2026: "we only take on 10 cases per month and have 3 spots left."
 * The line has to stay true (FTC: no fake scarcity), so:
 *  - Update `left` whenever a new repair case starts this month, then redeploy.
 *  - At the start of each month, set `month` to the new month and `left` back to `perMonth`.
 *  - The line only renders when the build month matches `month`, and public/js/site.js hides
 *    it in the browser once the calendar month moves on, so an old count never shows.
 * The free audit itself is never capped; only new repair cases are.
 */
export const CAPACITY = {
  perMonth: 10,
  /** The month `left` refers to, YYYY-MM. */
  month: '2026-12',
  left: 3,
  /** When `left` was last confirmed. */
  updated: '2026-12-01',
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthIndex = Number(CAPACITY.month.slice(5, 7)) - 1;
export const capacityMonth = MONTHS[monthIndex];
export const capacityNextMonth = MONTHS[(monthIndex + 1) % 12];

/** True when the count belongs to the month this build is made in. */
export const capacityOn = () => new Date().toISOString().slice(0, 7) === CAPACITY.month;

/** Short line, e.g. "3 of December’s 10 repair spots left." */
export const capacityLine = () => CAPACITY.left > 0
  ? `${CAPACITY.left} of ${capacityMonth}’s ${CAPACITY.perMonth} repair spots left.`
  : `${capacityMonth}’s ${CAPACITY.perMonth} repair spots are taken. New cases start in ${capacityNextMonth}.`;
