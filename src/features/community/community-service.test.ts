import { afterEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { StatisticsStore } from '../../services/statistics/statistics-store';
import {
  COMMUNITY_PLACES,
  findTownPath,
  isWalkable,
  placeDoor,
  TOWN_SPAWN,
} from '../../data/catalogs/community';

const stores: StatisticsStore[] = [];
afterEach(() => {
  for (const store of stores.splice(0)) store.close();
});
function create() {
  const store = new StatisticsStore(':memory:');
  stores.push(store);
  return store;
}
function visit(store: StatisticsStore, index: number, date = new Date(2026, 11, 1)) {
  const place = COMMUNITY_PLACES[index];
  const door = placeDoor(place);
  store.community.move(door.x, door.y);
  return store.community.visit(place.id, date);
}

describe('community exploration', () => {
  it('routes across all regions and enforces region boundaries for visits and collections', () => {
    const store = create();
    expect(() => store.community.travel('unknown')).toThrow();
    expect(() => store.community.visit('ranger')).toThrow('区域');
    expect(() => store.community.collect('ranger')).toThrow();
    for (const place of COMMUNITY_PLACES.filter((p) => p.region !== 'town')) {
      store.community.travel(place.region);
      const path = findTownPath(TOWN_SPAWN, placeDoor(place), place.region);
      expect(path).not.toBeNull();
      for (const point of path!) expect(isWalkable(point, place.region)).toBe(true);
      const door = placeDoor(place);
      store.community.move(door.x, door.y);
      expect(() => store.community.collect(place.id)).toThrow('见面');
      store.community.visit(place.id);
      const first = store.community.collect(place.id).snapshot;
      expect(store.community.collect(place.id).snapshot.souvenirs).toEqual(first.souvenirs);
    }
    expect(store.community.claim('traveler').snapshot.balance).toBe(270);
    expect(() => store.community.claim('traveler')).toThrow();
    expect(() => store.community.claim('pioneer')).toThrow();
    store.resetUserData();
    expect(store.community.getSnapshot()).toMatchObject({
      region: 'town',
      souvenirs: [],
      travelerClaimed: false,
    });
  });
  it('keeps water blocked and bridges traversable in each wilderness map', () => {
    expect(isWalkable({ x: 12, y: 4 }, 'forest')).toBe(false);
    expect(isWalkable({ x: 12, y: 6 }, 'forest')).toBe(true);
    expect(isWalkable({ x: 17, y: 12 }, 'harbor')).toBe(false);
    expect(isWalkable({ x: 17, y: 13 }, 'harbor')).toBe(true);
  });
  it('upgrades v19 without losing completed rewards, then restores travel and souvenirs', () => {
    const directory = mkdtempSync(join(tmpdir(), 'deskpet-v19-'));
    const file = join(directory, 'statistics.sqlite');
    let store: StatisticsStore | undefined;
    try {
      store = new StatisticsStore(file);
      for (let i = 0; i < 6; i++) visit(store, i);
      store.community.claim('pioneer', new Date(2026, 11, 1));
      store.close();
      store = undefined;
      const db = new DatabaseSync(file);
      db.exec(
        'DROP TABLE garden_plots; DROP TABLE life_materials; DROP TABLE life_harvests; DROP TABLE fishing_runs; DROP TABLE fish_collection; DROP TABLE life_quest_claims; DROP TABLE habits; DROP TABLE habit_days; DROP TABLE community_souvenirs; ALTER TABLE community_state DROP COLUMN region; PRAGMA user_version=19;',
      );
      db.close();
      store = new StatisticsStore(file);
      expect(store.community.getSnapshot()).toMatchObject({
        region: 'town',
        pioneerClaimed: true,
        balance: 210,
      });
      store.community.travel('forest');
      store.community.move(3, 5);
      store.community.visit('ranger');
      store.community.collect('ranger');
      store.close();
      store = new StatisticsStore(file);
      expect(store.community.getSnapshot()).toMatchObject({
        region: 'forest',
        souvenirs: ['ranger'],
        pioneerClaimed: true,
        balance: 225,
      });
    } finally {
      store?.close();
      rmSync(directory, { recursive: true, force: true });
    }
  });
  it('routes to every door without crossing buildings or the pond', () => {
    for (const place of COMMUNITY_PLACES.filter((p) => p.region === 'town')) {
      const path = findTownPath(TOWN_SPAWN, placeDoor(place))!;
      expect(path.length).toBeGreaterThan(0);
      let previous = TOWN_SPAWN;
      for (const step of path) {
        expect(isWalkable(step)).toBe(true);
        expect(Math.abs(step.x - previous.x) + Math.abs(step.y - previous.y)).toBe(1);
        previous = step;
      }
      expect(previous).toEqual(placeDoor(place));
    }
    expect(findTownPath(TOWN_SPAWN, { x: 10, y: 7 })).toBeNull();
  });
  it('rejects malformed movement, remote visits and unknown commands', () => {
    const service = create().community;
    for (const value of [NaN, Infinity, -1, 999, 1.5, '2', null, {}])
      expect(() => service.move(value, 6)).toThrow();
    expect(() => service.visit('home')).toThrow('门口');
    expect(() => service.visit('__proto__')).toThrow();
    expect(() => service.claim('coins')).toThrow();
    expect(() => service.claim('daily')).toThrow();
    expect(() => service.decorate('night')).toThrow('印章不足');
    expect(() => service.decorate({})).toThrow();
  });
  it('awards first visits once and increases friendship only on a new day', () => {
    const store = create();
    visit(store, 0);
    visit(store, 0);
    expect(store.community.getSnapshot(new Date(2026, 11, 1))).toMatchObject({
      balance: 15,
      dailyVisits: 1,
      visits: expect.arrayContaining([{ placeId: 'home', days: 1, visitedToday: true }]),
    });
    visit(store, 0, new Date(2026, 11, 2));
    expect(store.community.getSnapshot(new Date(2026, 11, 2))).toMatchObject({
      balance: 15,
      visits: expect.arrayContaining([{ placeId: 'home', days: 2, visitedToday: true }]),
    });
  });
  it('settles daily and collection rewards exactly once and gates home themes', () => {
    const store = create();
    const date = new Date(2026, 11, 1);
    for (let i = 0; i < 3; i++) visit(store, i, date);
    expect(store.community.decorate('peach').homeTheme).toBe('peach');
    expect(store.community.claim('daily', date).snapshot.balance).toBe(105);
    expect(() => store.community.claim('daily', date)).toThrow();
    expect(() => store.community.claim('pioneer', date)).toThrow();
    for (let i = 3; i < 6; i++) visit(store, i, date);
    expect(store.community.decorate('night').homeTheme).toBe('night');
    expect(store.community.claim('pioneer', date).snapshot.balance).toBe(270);
    expect(() => store.community.claim('pioneer', date)).toThrow();
    const tomorrow = new Date(2026, 11, 2);
    expect(store.community.getSnapshot(tomorrow)).toMatchObject({
      dailyVisits: 0,
      dailyClaimed: false,
      pioneerClaimed: true,
    });
    for (let i = 0; i < 3; i++) visit(store, i, tomorrow);
    expect(store.community.claim('daily', tomorrow).snapshot.balance).toBe(330);
  });
  it('clears community and adventure on full reset but retains them on statistics clear', () => {
    const store = create();
    visit(store, 0);
    store.adventure.start('cat');
    store.clear();
    expect(store.community.getSnapshot().balance).toBe(15);
    store.resetUserData();
    expect(store.community.getSnapshot()).toMatchObject({
      position: TOWN_SPAWN,
      balance: 0,
      homeTheme: 'mint',
      dailyVisits: 0,
      pioneerClaimed: false,
    });
    expect(store.community.getSnapshot().visits.every((v) => v.days === 0)).toBe(true);
    expect(store.adventure.getSnapshot().run).toBeNull();
  });
  it('migrates v18 with a snapshot, preserves old data and restores community after restart', () => {
    const directory = mkdtempSync(join(tmpdir(), 'deskpet-community-'));
    const file = join(directory, 'statistics.sqlite');
    let store: StatisticsStore | undefined;
    try {
      store = new StatisticsStore(file);
      store.add({ date: '2026-12-01', keyboardCount: 250, mouseCount: 0, activeSeconds: 10 });
      const growth = store.snapshot().growth;
      store.close();
      store = undefined;
      const db = new DatabaseSync(file);
      db.exec(
        'DROP TABLE garden_plots; DROP TABLE life_materials; DROP TABLE life_harvests; DROP TABLE fishing_runs; DROP TABLE fish_collection; DROP TABLE life_quest_claims; DROP TABLE habits; DROP TABLE habit_days; DROP TABLE community_souvenirs; DROP TABLE community_state; DROP TABLE community_visits; DROP TABLE community_rewards; PRAGMA user_version = 18;',
      );
      db.close();
      store = new StatisticsStore(file);
      expect(store.snapshot().growth).toEqual(growth);
      visit(store, 0);
      store.close();
      store = new StatisticsStore(file);
      expect(store.community.getSnapshot()).toMatchObject({
        position: placeDoor(COMMUNITY_PLACES[0]),
        balance: 15,
      });
      const backup = new DatabaseSync(join(directory, 'statistics.pre-v21.sqlite'), {
        readOnly: true,
      });
      try {
        expect(backup.prepare('PRAGMA user_version').get()).toEqual({ user_version: 18 });
      } finally {
        backup.close();
      }
    } finally {
      store?.close();
      rmSync(directory, { recursive: true, force: true });
    }
  });
  it('rolls back visits and wallet when the economy write fails', () => {
    const directory = mkdtempSync(join(tmpdir(), 'deskpet-community-rollback-'));
    const file = join(directory, 'statistics.sqlite');
    const store = new StatisticsStore(file);
    const db = new DatabaseSync(file);
    try {
      db.exec(
        "CREATE TRIGGER fail_community BEFORE INSERT ON economy_transactions WHEN NEW.kind = 'community' BEGIN SELECT RAISE(ABORT, 'write failed'); END;",
      );
      expect(() => visit(store, 0)).toThrow('write failed');
      expect(store.community.getSnapshot().balance).toBe(0);
      expect(store.community.getSnapshot().visits[0].days).toBe(0);
      db.exec('DROP TRIGGER fail_community');
      expect(visit(store, 0).snapshot.balance).toBe(15);
    } finally {
      db.close();
      store.close();
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
