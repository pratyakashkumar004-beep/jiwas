import pg from 'pg';
const g = globalThis as unknown as { pool?: pg.Pool };
export function pool() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  return (g.pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 8 }));
}
export async function q<T = any>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await pool().query(text, params)).rows as T[];
}
export const one = async <T = any>(text: string, params: unknown[] = []) => (await q<T>(text, params))[0] as T | undefined;
export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try { await c.query('begin'); const r = await fn(c); await c.query('commit'); return r; }
  catch (e) { await c.query('rollback'); throw e; }
  finally { c.release(); }
}
