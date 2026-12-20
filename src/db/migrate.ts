import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import { makeDb, type DB } from './index';

export async function runMigrations(db: DB, url = process.env.DATABASE_URL) {
  const migrationsFolder = new URL('../../drizzle', import.meta.url).pathname;
  if (url) await migratePg(db as never, { migrationsFolder });
  else await migratePglite(db, { migrationsFolder });
}

// `npm run db:migrate`
if (process.argv[1]?.endsWith('migrate.ts')) {
  runMigrations(makeDb()).then(() => { console.log('Migrations applied.'); process.exit(0); })
    .catch(e => { console.error(e); process.exit(1); });
}
