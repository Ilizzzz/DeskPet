import { describe, expect, it } from 'vitest';
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA_VERSION, StatisticsStore } from '../../services/statistics/statistics-store';

/** 一次性的真实存档升级检查：只读取用户库副本，不改动原件。 */
const source = join(process.env.APPDATA ?? '', 'DeskPet', 'statistics.sqlite');

/**
 * 源库的架构版本。
 *
 * 这个用例验证的是「旧库升级到当前版本」：升级后 v22+ 新增的社区表应当为空。
 * 但本机存档一旦被开发版正常使用过，这些表就会有数据，断言必然失败。
 * 因此只在源库版本低于当前版本时才运行，否则跳过。
 */
function sourceVersion(): number {
  if (!existsSync(source)) return 0;
  const db = new DatabaseSync(source, { readOnly: true });
  try {
    return (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
  } finally {
    db.close();
  }
}

const needsMigration = existsSync(source) && sourceVersion() < SCHEMA_VERSION;

describe.skipIf(!needsMigration)('real profile upgrade', () => {
  it('migrates the local profile to the current schema and keeps progression', () => {
    const directory = mkdtempSync(join(tmpdir(), 'deskpet-real-profile-'));
    const file = join(directory, 'statistics.sqlite');
    cpSync(source, file);

    const read = (query: string) => {
      const db = new DatabaseSync(file, { readOnly: true });
      try {
        return db.prepare(query).get();
      } finally {
        db.close();
      }
    };
    const before = {
      version: (read('PRAGMA user_version') as { user_version: number }).user_version,
      level: (read('SELECT level FROM growth_state WHERE id = 1') as { level: number }).level,
      balance: (read('SELECT balance FROM wallet WHERE id = 1') as { balance: number }).balance,
      items: (read('SELECT COUNT(*) AS count FROM inventory') as { count: number }).count,
    };

    const store = new StatisticsStore(file);
    try {
      expect(store.snapshot().growth.level).toBe(before.level);
      expect(store.appearance.get().balance).toBe(before.balance);

      const after = {
        version: (read('PRAGMA user_version') as { user_version: number }).user_version,
        balance: (read('SELECT balance FROM wallet WHERE id = 1') as { balance: number }).balance,
        items: (read('SELECT COUNT(*) AS count FROM inventory') as { count: number }).count,
      };
      expect(after.version).toBe(SCHEMA_VERSION);
      expect(after.balance).toBe(before.balance);
      expect(after.items).toBe(before.items);

      const db = new DatabaseSync(file, { readOnly: true });
      try {
        for (const table of [
          'community_memory',
          'community_actions',
          'community_purchases',
          'community_fog',
          'community_meetings',
          'community_story',
          'community_home_items',
        ])
          expect(db.prepare(`SELECT 1 FROM ${table} LIMIT 1`).all()).toEqual([]);
      } finally {
        db.close();
      }
      expect(existsSync(join(directory, `statistics.pre-v${SCHEMA_VERSION}.sqlite`))).toBe(true);
    } finally {
      store.close();
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
