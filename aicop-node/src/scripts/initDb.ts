import fs from 'fs';
import mysql from 'mysql2/promise';
import path from 'path';
import { env } from '../config/env';

async function initDb() {
  const sqlPath = path.resolve(process.cwd(), '..', 'database.sql');
  if (!fs.existsSync(sqlPath)) {
    throw new Error(`database.sql not found at ${sqlPath}`);
  }
  const sql = fs.readFileSync(sqlPath, 'utf8');
  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  try {
    await conn.query(sql);
    console.log(`[AICOP] Database '${env.db.name}' initialized & seeded from database.sql.`);
  } finally {
    await conn.end();
  }
}

initDb().catch((err) => {
  console.error('[AICOP] Failed to initialize database:', err);
  process.exit(1);
});
