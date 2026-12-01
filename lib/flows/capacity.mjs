// Live repair capacity: counts the repair cases started this month from purchases.
// A case starts with the first successful payment of a Repair plan (renewals of the same
// membership don't count again). Any checkout that records orders (Whop today, Commas once its
// webhook writes orders) is counted automatically. See lib/capacity-config.mjs.

import { capacityFor, monthKey } from '../capacity-config.mjs';

export async function repairCasesStarted(db, month = monthKey()) {
  const rows = await db.selectMany('orders', {
    select: 'id,whop_membership_id,plan_name,status,created_at',
    status: 'eq.succeeded', plan_name: 'like.Repair*', order: 'created_at.asc', limit: '5000',
  });
  const firstSeen = new Map();
  for (const r of rows || []) {
    if (!/^Repair/.test(String(r.plan_name || ''))) continue;
    const key = r.whop_membership_id || `order:${r.id}`;
    if (!firstSeen.has(key)) firstSeen.set(key, r.created_at);
  }
  let started = 0;
  for (const at of firstSeen.values()) if (monthKey(new Date(at)) === month) started += 1;
  return started;
}

/** Capacity right now. If the database can't be read, count only cases started outside checkout. */
export async function liveCapacity(db, now = new Date()) {
  const month = monthKey(now);
  const started = await repairCasesStarted(db, month).catch(() => 0);
  return capacityFor(month, started);
}
