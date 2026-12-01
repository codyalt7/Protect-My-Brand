// Offline checks for the automatic repair capacity (lib/capacity-config.mjs, lib/flows/capacity.mjs).
import { capacityFor, monthKey, STARTED_OUTSIDE_CHECKOUT } from '../lib/capacity-config.mjs';
import { repairCasesStarted, liveCapacity } from '../lib/flows/capacity.mjs';

let failed = 0;
const check = async (name, fn) => { try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); } };
const assert = (c, m) => { if (!c) throw new Error(m); };
const db = (orders) => ({ async selectMany(table, q) { assert(table === 'orders' && q.status === 'eq.succeeded', 'wrong query'); return orders; } });

await check('month: Eastern time (11:30 pm ET on Nov 30 is still November)', async () => {
  assert(monthKey(new Date('2026-12-01T04:30:00Z')) === '2026-11', monthKey(new Date('2026-12-01T04:30:00Z')));
  assert(monthKey(new Date('2026-12-01T05:30:00Z')) === '2026-12', 'December start');
});

await check('December 2026 starts at 3 left (7 started outside checkout), then counts purchases', async () => {
  assert(STARTED_OUTSIDE_CHECKOUT['2026-12'] === 7, 'offline count');
  const c = capacityFor('2026-12', 0);
  assert(c.left === 3 && c.line === '3 of December’s 10 repair spots left.' && /January/.test(c.wait), JSON.stringify(c));
  assert(capacityFor('2026-12', 2).left === 1 && /1 repair spot left/.test(capacityFor('2026-12', 2).wait), 'singular');
  const full = capacityFor('2026-12', 5);
  assert(full.left === 0 && /are taken\. New cases start in January/.test(full.line), full.line);
});

await check('a new month resets to 10 on its own', async () => {
  const jan = capacityFor('2027-01', 0);
  assert(jan.left === 10 && jan.monthName === 'January' && jan.nextMonthName === 'February', JSON.stringify(jan));
});

await check('cases = first paid month of each Repair membership; renewals and other plans do not count', async () => {
  const orders = [
    { id: 'o1', whop_membership_id: 'm1', plan_name: 'Repair Core', created_at: '2026-11-10T15:00:00Z' },   // started in Nov
    { id: 'o2', whop_membership_id: 'm1', plan_name: 'Repair Core', created_at: '2026-12-08T15:00:00Z' },   // renewal in Dec
    { id: 'o3', whop_membership_id: 'm2', plan_name: 'Repair Intro', created_at: '2026-12-03T15:00:00Z' },  // new in Dec
    { id: 'o4', whop_membership_id: null, plan_name: 'Repair Private', created_at: '2026-12-04T15:00:00Z' }, // new in Dec (no membership)
    { id: 'o5', whop_membership_id: 'm3', plan_name: 'Build Pro', created_at: '2026-12-05T15:00:00Z' },     // not repair
  ];
  assert(await repairCasesStarted(db(orders), '2026-12') === 2, 'expected 2 new repair cases in December');
  const live = await liveCapacity(db(orders), new Date('2026-12-15T12:00:00Z'));
  assert(live.left === 1, JSON.stringify(live));
});

await check('if the database cannot be read, only the outside-checkout count applies', async () => {
  const broken = { async selectMany() { throw new Error('down'); } };
  const live = await liveCapacity(broken, new Date('2026-12-15T12:00:00Z'));
  assert(live.left === 3, JSON.stringify(live));
});

console.log(failed ? `\n${failed} capacity check(s) failed` : '\nAll capacity checks passed');
process.exit(failed ? 1 : 0);
