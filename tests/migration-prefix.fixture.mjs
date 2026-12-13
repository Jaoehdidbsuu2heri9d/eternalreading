import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/** Keep an editor test scoped to its own version when future migrations exist. */
export async function migrationPrefixFixture(sourceFolder, lastIndex) {
  const journal = JSON.parse(await readFile(resolve(sourceFolder, 'meta/_journal.json'), 'utf8'));
  const entries = journal.entries.slice(0, lastIndex + 1);
  if (entries.at(-1)?.idx !== lastIndex) throw new Error('Invalid migration prefix fixture.');
  const folder = await mkdtemp(join(tmpdir(), 'eternal-migrations-'));
  try {
    await mkdir(join(folder, 'meta'));
    await writeFile(join(folder, 'meta/_journal.json'), JSON.stringify({ ...journal, entries }));
    await Promise.all(entries.map(entry => copyFile(resolve(sourceFolder, `${entry.tag}.sql`), join(folder, `${entry.tag}.sql`))));
  } catch (error) {
    await rm(folder, { recursive: true, force: true });
    throw error;
  }
  return { folder, cleanup: () => rm(folder, { recursive: true, force: true }) };
}
