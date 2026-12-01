/**
 * Repair intake capacity for the landers. The numbers live in lib/capacity-config.mjs and
 * update themselves: this is the count when the page was built; /api/capacity serves the live
 * count, and public/js/site.js swaps it in on load (so purchases and the new month show at once).
 */
import { capacityFor, monthKey, REPAIR_CASES_PER_MONTH } from '../../lib/capacity-config.mjs';

const built = capacityFor(monthKey());
export const CAPACITY = { perMonth: REPAIR_CASES_PER_MONTH, month: built.month, left: built.left };
export const capacityMonth = built.monthName;
export const capacityNextMonth = built.nextMonthName;
export const capacityOn = () => true;
export const capacityLine = () => built.line;
export const capacityWait = () => built.wait;
