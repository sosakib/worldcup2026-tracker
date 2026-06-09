import fs from 'fs';
import path from 'path';
import db from './db';

export function runMigrations() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');

  const statements = schema
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0);

  const migrate = db.transaction(() => {
    for (const statement of statements) {
      db.prepare(statement).run();
    }
  });

  migrate();
  console.log('[DB] Migrations complete');
}
