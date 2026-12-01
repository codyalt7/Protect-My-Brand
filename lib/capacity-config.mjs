// Repair intake capacity: a real limit, shown as scarcity on the individuals lander.
// Cody, 1 Dec 2026: "we only take on 10 cases per month and have 3 spots left."
//
// Nobody updates this by hand. Spots left = 10 minus the repair cases started this month,
// counted automatically from repair purchases (orders table, see lib/flows/capacity.mjs),
// plus any cases started outside checkout listed below. The month rolls over on its own
// (Eastern time), so each month starts again at 10. /api/capacity serves the live count
// and public/js/site.js puts it on the page. The free audit itself is never capped.

export const REPAIR_CASES_PER_MONTH = 10;
/**
 * Cases started outside checkout (calls, invoices), by month (Eastern time). Cody said "3 spots
 * left" on the evening of 30 Nov 2026 ET, so 7 are taken for the rest of November and December.
 * Once every case starts through checkout, nothing goes here.
 */
export const STARTED_OUTSIDE_CHECKOUT = { '2026-11': 7, '2026-12': 7 };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** YYYY-MM in Eastern time (the business runs on Miami time). */
export function monthKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit' }).format(date).slice(0, 7);
}

/** The capacity for a month, given the repair cases started through checkout that month. */
export function capacityFor(month = monthKey(), startedViaCheckout = 0) {
  const taken = (STARTED_OUTSIDE_CHECKOUT[month] || 0) + Math.max(0, startedViaCheckout);
  const left = Math.max(0, REPAIR_CASES_PER_MONTH - taken);
  const i = Number(month.slice(5, 7)) - 1;
  const monthName = MONTHS[i];
  const nextMonthName = MONTHS[(i + 1) % 12];
  const line = left > 0
    ? `${left} of ${monthName}’s ${REPAIR_CASES_PER_MONTH} repair spots left.`
    : `${monthName}’s ${REPAIR_CASES_PER_MONTH} repair spots are taken. New cases start in ${nextMonthName}.`;
  const wait = left > 0
    ? `${monthName} has ${left} repair ${left === 1 ? 'spot' : 'spots'} left; when they fill, new cases start in ${nextMonthName}.`
    : `${monthName}’s repair spots are taken; new cases start in ${nextMonthName}.`;
  return { month, perMonth: REPAIR_CASES_PER_MONTH, taken, left, monthName, nextMonthName, line, wait };
}
