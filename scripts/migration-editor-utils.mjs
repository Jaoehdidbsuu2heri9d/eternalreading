import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readMigrationFiles } from 'drizzle-orm/migrator';

export const projectRoot = fileURLToPath(new URL('../', import.meta.url));
export const migrationFolder = resolve(projectRoot, 'drizzle/migrations');

/** Read the same original bytes, timestamp and hash used by Drizzle itself. */
export async function readEditorMigration(tag, index) {
  const journal = JSON.parse(await readFile(resolve(migrationFolder, 'meta/_journal.json'), 'utf8'));
  if (journal.entries.findIndex(entry => entry.tag === tag) !== index || journal.entries[index]?.idx !== index) {
    throw new Error(`A posição de ${tag.slice(0, 4)} no histórico mudou; revise o exportador.`);
  }
  const migrations = readMigrationFiles({ migrationsFolder: migrationFolder });
  const target = migrations[index];
  const original = await readFile(resolve(migrationFolder, `${tag}.sql`), 'utf8');
  if (createHash('sha256').update(original).digest('hex') !== target.hash) throw new Error('Hash divergente do Drizzle.');
  const expected = journal.entries.slice(0, index).map((entry, position) =>
    `      ('${entry.tag}', '${migrations[position].hash}', ${entry.when}::bigint)`
  ).join(',\n');
  return { original, target, expected, previous: migrations.slice(0, index) };
}
