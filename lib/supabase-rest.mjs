// Minimal Supabase REST client for server-side flows (Vercel functions, Inngest).
// Uses the project's secret key (SUPABASE_SECRET_KEY, `sb_secret_...`), which
// bypasses row-level security. Never import this into browser code.

export function supabase(env = process.env) {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY are required');
  const headers = { apikey: key, 'Content-Type': 'application/json' };

  async function call(method, path, { body, prefer, query } = {}) {
    const qs = query ? `?${new URLSearchParams(query)}` : '';
    const res = await fetch(`${url}/rest/v1/${path}${qs}`, {
      method,
      headers: { ...headers, ...(prefer ? { Prefer: prefer } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) {
      const err = new Error(`Supabase ${method} ${path} -> ${res.status}: ${text.slice(0, 300)}`);
      err.status = res.status;
      err.code = data?.code;
      throw err;
    }
    return data;
  }

  return {
    /** Insert a row; returns false if it already existed (by primary key or unique column). */
    async insertOnce(table, row) {
      try {
        await call('POST', table, { body: row, prefer: 'return=minimal' });
        return true;
      } catch (e) {
        if (e.status === 409 || e.code === '23505') return false;
        throw e;
      }
    },
    /** Insert or update by a unique column; returns the stored row. */
    async upsert(table, row, onConflict) {
      const rows = await call('POST', table, { body: row, prefer: 'resolution=merge-duplicates,return=representation', query: { on_conflict: onConflict } });
      return rows?.[0] ?? null;
    },
    async update(table, match, patch) {
      const query = Object.fromEntries(Object.entries(match).map(([k, v]) => [k, `eq.${v}`]));
      return call('PATCH', table, { body: patch, prefer: 'return=representation', query });
    },
    async selectOne(table, match, columns = '*') {
      const query = { select: columns, limit: '1', ...Object.fromEntries(Object.entries(match).map(([k, v]) => [k, `eq.${v}`])) };
      const rows = await call('GET', table, { query });
      return rows?.[0] ?? null;
    },
    async remove(table, match) {
      const query = Object.fromEntries(Object.entries(match).map(([k, v]) => [k, `eq.${v}`]));
      return call('DELETE', table, { query });
    },
  };
}
