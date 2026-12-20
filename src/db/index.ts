import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import * as schema from './schema';

/**
 * One database handle for the whole app.
 * - Production: real Postgres (Supabase, Neon...) through DATABASE_URL.
 * - Local and tests: PGlite, a real Postgres compiled to WASM, stored in ./.data
 *   (or in memory for tests). Same SQL, same migrations, no server to install.
 */
export type DB = ReturnType<typeof drizzlePglite<typeof schema>>;

const g = globalThis as unknown as { __taplistDb?: DB };

export function makeDb(url = process.env.DATABASE_URL, dataDir = process.env.PGLITE_DIR ?? './.data/pg'): DB {
  if (url) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool } = require('pg') as typeof import('pg');
    const pool = new Pool({ connectionString: url, max: 5, ssl: url.includes('localhost') ? undefined : { rejectUnauthorized: false } });
    return drizzlePg(pool, { schema }) as unknown as DB;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require('@electric-sql/pglite') as typeof import('@electric-sql/pglite');
  if (dataDir !== 'memory://') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require('node:fs') as typeof import('node:fs')).mkdirSync(dataDir, { recursive: true });
  }
  const client = dataDir === 'memory://' ? new PGlite() : new PGlite(dataDir);
  return drizzlePglite(client, { schema });
}

export function db(): DB {
  if (!g.__taplistDb) g.__taplistDb = makeDb();
  return g.__taplistDb;
}

export { schema };
