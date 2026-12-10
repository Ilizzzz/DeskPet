import { afterEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { SCHEMA_VERSION, StatisticsStore } from '../../services/statistics/statistics-store';
import { CROPS, FISH } from '../../data/catalogs/life';

const stores: StatisticsStore[] = [];
const start = new Date(2026, 11, 1, 12);
const after = (ms: number) => new Date(start.getTime() + ms);
const create = () => {
  const store = new StatisticsStore(':memory:');
  stores.push(store);
  return store;
};
afterEach(() => {
  for (const store of stores.splice(0)) store.close();
});

describe('garden and life', () => {
  it('grows offline, accelerates only once, and awards each harvest once', () => {
    const store = create();
    expect(store.life.snapshot(start).plots).toHaveLength(4);
    expect(() => store.life.plant(1.1, 'daisy', start)).toThrow();
    expect(() => store.life.plant(1, 'unknown', start)).toThrow();
    store.life.plant(1, 'daisy', start);
    expect(() => store.life.plant(1, 'tomato', start)).toThrow();
    expect(() => store.life.harvest(1, after(100))).toThrow('成熟');
    const watered = store.life.water(1, start).snapshot.plots[0];
    expect(watered.readyAt).toBe(after(90000).getTime());
    expect(() => store.life.water(1, start)).toThrow();
    const result = store.life.harvest(1, after(90000));
    expect(result.snapshot).toMatchObject({ harvests: 1, balance: 8, materials: { daisy: 2 } });
    expect(() => store.life.harvest(1, after(100000))).toThrow();
    expect(store.life.snapshot().balance).toBe(8);
  });
  it('supports all crops and crafts only after collecting the full materials', () => {
    const store = create();
    expect(() => store.life.craft('sunflower_bouquet')).toThrow('材料不足');
    for (let i = 1; i <= 4; i++) store.life.plant(i, 'daisy', start);
    for (let i = 1; i <= 4; i++) store.life.harvest(i, after(120000));
    const before = store.life.snapshot().balance;
    store.life.craft('sunflower_bouquet');
    expect(store.life.snapshot().materials.daisy).toBe(0);
    expect(store.life.snapshot().balance).toBe(before);
    expect(store.appearance.get().inventory).toContainEqual({
      itemId: 'sunflower_bouquet',
      quantity: 1,
    });
    expect(store.appearance.get().discoveredItemIds).toContain('sunflower_bouquet');
    expect(() => store.life.craft('sunflower_bouquet')).toThrow();
    for (const crop of CROPS.slice(1)) {
      store.life.plant(1, crop.id, start);
      store.life.harvest(1, after(crop.minutes * 60000));
      expect(store.life.snapshot().materials[crop.id]).toBe(crop.yield);
    }
  });
  it('persists pending fish and never loses a catch to a missed timing window', () => {
    const store = create();
    expect(() => store.life.catchFish(start)).toThrow();
    store.life.startFishing(start, () => 0.999);
    expect(() => store.life.startFishing(start)).toThrow('已经抛竿');
    expect(() => store.life.catchFish(after(19999))).toThrow();
    const state = store.life.catchFish(after(86400000)).snapshot;
    expect(state).toMatchObject({
      fishing: null,
      catches: 1,
      fish: { star: 1 },
      materials: { fish_token: 1 },
      balance: 50,
    });
    expect(() => store.life.catchFish(after(86400000))).toThrow();
    expect(state.quests.find((q) => q.id === 'fish')?.progress).toBe(1);
    expect(FISH.reduce((s, f) => s + f.weight, 0)).toBe(100);
  });
  it('limits fishing to twelve starts per day and resets the next day', () => {
    const store = create();
    for (let i = 0; i < 12; i++) {
      store.life.startFishing(after(i * 30000), () => 0);
      store.life.catchFish(after(i * 30000 + 20000));
    }
    expect(store.life.snapshot(start).fishingRemaining).toBe(0);
    expect(() => store.life.startFishing(after(500000))).toThrow('12');
    expect(store.life.startFishing(after(86400000)).snapshot.fishingRemaining).toBe(11);
  });
  it('uses actual progress for quests, prevents toggle farming, and rolls dates', () => {
    const store = create();
    expect(() => store.life.claimQuest('habit', start)).toThrow();
    const habit = store.habits.create('看看窗外').habits[0];
    store.habits.mark(habit.id, true, start);
    expect(store.life.claimQuest('habit', start).snapshot.balance).toBe(20);
    store.habits.mark(habit.id, false, start);
    store.habits.mark(habit.id, true, start);
    expect(() => store.life.claimQuest('habit', start)).toThrow();
    expect(store.life.snapshot(after(86400000)).quests.find((q) => q.id === 'habit')).toMatchObject(
      { claimed: false, progress: 0 },
    );
    store.habits.mark(habit.id, true, after(86400000));
    expect(store.life.claimQuest('habit', after(86400000)).snapshot.balance).toBe(40);
  });
  it('records a rolling seven days with idempotent habits and input validation', () => {
    const store = create();
    expect(() => store.habits.create('  ')).toThrow();
    expect(() => store.habits.create('x'.repeat(61))).toThrow();
    const habit = store.habits.create(' 阅读 ').habits[0];
    expect(habit.title).toBe('阅读');
    for (let i = 0; i < 8; i++) store.habits.mark(habit.id, true, after(i * 86400000));
    const result = store.habits.mark(habit.id, true, after(7 * 86400000));
    expect(result.habits[0].days).toHaveLength(7);
    expect(store.achievements.list().find((a) => a.id === 'habit_week')?.claimable).toBe(true);
    expect(() => store.habits.mark(habit.id, 1)).toThrow();
    for (let i = 0; i < 11; i++) store.habits.create('习惯' + i);
    expect(() => store.habits.create('太多了')).toThrow('12');
    expect(store.habits.remove(habit.id).habits).toHaveLength(11);
    expect(() => store.habits.mark(habit.id, true)).toThrow();
  });
  it('keeps life on statistics clear and removes it on full reset', () => {
    const store = create();
    store.life.plant(1, 'tomato', start);
    store.life.startFishing(start);
    store.habits.create('散步');
    store.clear();
    expect(store.life.snapshot().plots[0].crop).toBe('tomato');
    store.resetUserData();
    expect(store.life.snapshot()).toMatchObject({
      harvests: 0,
      catches: 0,
      materials: {},
      fish: {},
      fishing: null,
    });
    expect(store.habits.snapshot().habits).toEqual([]);
  });
  it('upgrades v20 with a backup, retains wealth, and restores life after restart', () => {
    const dir = mkdtempSync(join(tmpdir(), 'deskpet-life-migration-'));
    const file = join(dir, 'statistics.sqlite');
    let store: StatisticsStore | undefined;
    try {
      store = new StatisticsStore(file);
      store.close();
      store = undefined;
      const db = new DatabaseSync(file);
      db.exec(
        'DROP TABLE garden_plots; DROP TABLE life_materials; DROP TABLE life_harvests; DROP TABLE fishing_runs; DROP TABLE fish_collection; DROP TABLE life_quest_claims; DROP TABLE habits; DROP TABLE habit_days; UPDATE wallet SET balance = 777; PRAGMA user_version = 20;',
      );
      db.close();
      store = new StatisticsStore(file);
      expect(store.appearance.get().balance).toBe(777);
      store.life.plant(2, 'pumpkin', start);
      store.life.startFishing(start);
      store.habits.create('喝水');
      store.close();
      store = undefined;
      store = new StatisticsStore(file);
      expect(store.life.snapshot(start).plots[1].crop).toBe('pumpkin');
      expect(store.life.snapshot(start).fishing).not.toBeNull();
      expect(store.habits.snapshot().habits[0].title).toBe('喝水');
      const backup = new DatabaseSync(join(dir, `statistics.pre-v${SCHEMA_VERSION}.sqlite`), {
        readOnly: true,
      });
      expect(backup.prepare('PRAGMA user_version').get()).toEqual({ user_version: 20 });
      backup.close();
    } finally {
      store?.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it('rolls back harvest, quest and crafting if a database write fails', () => {
    const dir = mkdtempSync(join(tmpdir(), 'deskpet-life-rollback-'));
    const file = join(dir, 'statistics.sqlite');
    const store = new StatisticsStore(file);
    const db = new DatabaseSync(file);
    try {
      store.life.plant(1, 'daisy', start);
      db.exec(
        "CREATE TRIGGER fail_life BEFORE INSERT ON economy_transactions BEGIN SELECT RAISE(ABORT, 'write failed'); END;",
      );
      expect(() => store.life.harvest(1, after(120000))).toThrow('write failed');
      expect(store.life.snapshot().plots[0].crop).toBe('daisy');
      expect(store.life.snapshot().materials).toEqual({});
      const habit = store.habits.create('散步').habits[0];
      store.habits.mark(habit.id, true, start);
      expect(() => store.life.claimQuest('habit', start)).toThrow('write failed');
      expect(store.life.snapshot(start).quests.find((q) => q.id === 'habit')?.claimed).toBe(false);
      db.exec(
        "DROP TRIGGER fail_life; INSERT INTO life_materials VALUES ('daisy',8); CREATE TRIGGER fail_craft BEFORE INSERT ON inventory BEGIN SELECT RAISE(ABORT, 'craft failed'); END;",
      );
      expect(() => store.life.craft('sunflower_bouquet')).toThrow('craft failed');
      expect(store.life.snapshot().materials.daisy).toBe(8);
    } finally {
      db.close();
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
