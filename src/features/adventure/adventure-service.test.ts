import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { ADVENTURE_DURATION_MS, AdventureService } from './adventure-service';

function database(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE wallet(id INTEGER PRIMARY KEY, balance INTEGER NOT NULL, fragments INTEGER NOT NULL);
    INSERT INTO wallet VALUES(1, 0, 0);
    CREATE TABLE economy_transactions(id INTEGER PRIMARY KEY, kind TEXT, item_id TEXT, amount INTEGER, created_at INTEGER);
    CREATE TABLE unlocks(id TEXT PRIMARY KEY);
    CREATE TABLE growth_state(id INTEGER PRIMARY KEY, level INTEGER);
    INSERT INTO growth_state VALUES(1, 1);
    CREATE TABLE adventure_runs(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      character_id TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      ends_at INTEGER NOT NULL,
      status TEXT NOT NULL,
      reward_kind TEXT,
      reward_amount INTEGER,
      treasure_id TEXT,
      claimed_at INTEGER
    );
    CREATE TABLE adventure_treasures(treasure_id TEXT PRIMARY KEY, obtained_at INTEGER NOT NULL);`);
  return db;
}

function wallet(db: DatabaseSync) {
  return db.prepare('SELECT balance, fragments FROM wallet WHERE id = 1').get();
}

function sequence(values: number[]): () => number {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)];
}

describe('春日部探险', () => {
  it('starts a five minute adventure with an unlocked companion only', () => {
    const db = database();
    const service = new AdventureService(db);
    expect(() => service.start('dog', 100)).toThrow('伙伴尚未解锁');
    const snapshot = service.start('cat', 100);
    expect(snapshot.run).toMatchObject({
      characterId: 'cat',
      characterName: '小猫',
      startedAt: 100,
      endsAt: 100 + ADVENTURE_DURATION_MS,
      status: 'active',
    });
    expect(() => service.start('cat', 200)).toThrow('已有进行中的探险');
    db.close();
  });

  it('refuses to claim an adventure that is still running', () => {
    const db = database();
    const service = new AdventureService(db);
    service.start('cat', 0);
    expect(() => service.claim(ADVENTURE_DURATION_MS - 1)).toThrow('探险还在进行中');
    db.close();
  });

  it('claims a treasure from the missing collection', () => {
    const db = database();
    const service = new AdventureService(db);
    service.start('cat', 0);
    const { reward, snapshot } = service.claim(ADVENTURE_DURATION_MS, sequence([0, 0]));
    expect(reward).toMatchObject({ kind: 'treasure', amount: 1, treasureId: 'action_card' });
    expect(snapshot.run).toBeNull();
    expect(snapshot.treasuresOwned).toBe(1);
    expect(snapshot.treasures.find((treasure) => treasure.id === 'action_card')?.obtained).toBe(
      true,
    );
    expect(() => service.claim(ADVENTURE_DURATION_MS)).toThrow('没有进行中的探险');
    db.close();
  });

  it('awards coins when no treasure is found', () => {
    const db = database();
    const service = new AdventureService(db);
    service.start('cat', 0);
    const { reward } = service.claim(ADVENTURE_DURATION_MS, sequence([0.5, 0]));
    expect(reward).toMatchObject({ kind: 'coins', amount: 40 });
    expect(wallet(db)).toMatchObject({ balance: 40, fragments: 0 });
    expect(db.prepare('SELECT kind, amount FROM economy_transactions').get()).toMatchObject({
      kind: 'adventure',
      amount: 40,
    });
    db.close();
  });

  it('awards fragments as the fallback reward', () => {
    const db = database();
    const service = new AdventureService(db);
    service.start('cat', 0);
    const { reward } = service.claim(ADVENTURE_DURATION_MS, sequence([0.9, 0]));
    expect(reward).toMatchObject({ kind: 'fragments', amount: 1 });
    expect(wallet(db)).toMatchObject({ balance: 0, fragments: 1 });
    db.close();
  });

  it('exposes a ready state after the timer ends', () => {
    const db = database();
    const service = new AdventureService(db);
    service.start('shin_chan', 0);
    expect(service.getSnapshot(ADVENTURE_DURATION_MS).run?.status).toBe('ready');
    expect(service.getSnapshot(ADVENTURE_DURATION_MS + 1).treasuresTotal).toBe(6);
    db.close();
  });
});
