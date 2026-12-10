import { afterEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SCHEMA_VERSION, StatisticsStore } from '../../services/statistics/statistics-store';
import {
  COMMUNITY_PLACES,
  dailyQuests,
  findTownPath,
  isWalkable,
  memoryNote,
  placeDoor,
  resolveDialogue,
  streetResident,
  TOWN_SPAWN,
} from '../../data/catalogs/community';
import { localDate } from '../../shared/types/statistics';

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
/** 完成当日三条委托，用来验证领奖条件；跨区域时先切地图再走到门口。 */
function runQuests(store: StatisticsStore, date: Date) {
  const quests = dailyQuests(localDate(date));
  for (const quest of quests) {
    const place = COMMUNITY_PLACES.find((p) => p.id === quest.placeId)!;
    if (store.community.getSnapshot(date).region !== place.region)
      store.community.travel(place.region);
    const door = placeDoor(place);
    store.community.move(door.x, door.y);
    store.community.act(place.id, quest.actionId, date);
  }
  return quests;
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
        'DROP TABLE garden_plots; DROP TABLE life_materials; DROP TABLE life_harvests; DROP TABLE fishing_runs; DROP TABLE fish_collection; DROP TABLE life_quest_claims; DROP TABLE habits; DROP TABLE habit_days; DROP TABLE community_souvenirs; DROP TABLE community_memory; DROP TABLE community_actions; ALTER TABLE community_state DROP COLUMN region; PRAGMA user_version=19;',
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
  it('gates daily rewards on errands and settles them exactly once', () => {
    const store = create();
    const date = new Date(2026, 11, 1);
    for (let i = 0; i < 3; i++) visit(store, i, date);
    expect(store.community.decorate('peach').homeTheme).toBe('peach');
    expect(store.community.getSnapshot(date).questsDone).toBe(0);
    expect(() => store.community.claim('daily', date)).toThrow('委托');
    runQuests(store, date);
    expect(store.community.getSnapshot(date).questsDone).toBe(3);
    const before = store.community.getSnapshot(date).balance;
    expect(store.community.claim('daily', date).snapshot.balance).toBe(before + 90);
    expect(() => store.community.claim('daily', date)).toThrow();
    expect(() => store.community.claim('pioneer', date)).toThrow();
    for (let i = 3; i < 6; i++) visit(store, i, date);
    expect(store.community.decorate('night').homeTheme).toBe('night');
    // 只看本次领奖的增量，避免把首访奖励写进断言。
    const beforePioneer = store.community.getSnapshot(date).balance;
    expect(store.community.claim('pioneer', date).snapshot.balance).toBe(beforePioneer + 120);
    expect(() => store.community.claim('pioneer', date)).toThrow();
    const tomorrow = new Date(2026, 11, 2);
    expect(store.community.getSnapshot(tomorrow)).toMatchObject({
      dailyVisits: 0,
      dailyClaimed: false,
      questsDone: 0,
      pioneerClaimed: true,
    });
    runQuests(store, tomorrow);
    expect(store.community.getSnapshot(tomorrow).questsDone).toBe(3);
    const beforeTomorrow = store.community.getSnapshot(tomorrow).balance;
    expect(store.community.claim('daily', tomorrow).snapshot.balance).toBe(beforeTomorrow + 90);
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
        'DROP TABLE garden_plots; DROP TABLE life_materials; DROP TABLE life_harvests; DROP TABLE fishing_runs; DROP TABLE fish_collection; DROP TABLE life_quest_claims; DROP TABLE habits; DROP TABLE habit_days; DROP TABLE community_souvenirs; DROP TABLE community_memory; DROP TABLE community_actions; DROP TABLE community_state; DROP TABLE community_visits; DROP TABLE community_rewards; PRAGMA user_version = 18;',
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
      const backup = new DatabaseSync(join(directory, `statistics.pre-v${SCHEMA_VERSION}.sqlite`), {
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
  it('records what the player did and pays each action once per day', () => {
    const store = create();
    const date = new Date(2026, 11, 1);
    const door = placeDoor(COMMUNITY_PLACES[0]);
    store.community.move(door.x, door.y);
    const first = store.community.act('home', 'rest', date);
    expect(first.message).toContain('+8');
    expect(first.snapshot.balance).toBe(8);
    expect(first.snapshot.memories).toEqual([
      { placeId: 'home', actionId: 'rest', date: '2026-12-01', count: 1 },
    ]);
    const second = store.community.act('home', 'rest', date);
    expect(second.snapshot.balance).toBe(8);
    expect(second.snapshot.memories[0].count).toBe(2);
    // 换一天重新计一次奖励，记忆更新为最近一次动作。
    const nextDay = new Date(2026, 11, 2);
    expect(store.community.act('home', 'rest', nextDay).snapshot.balance).toBe(16);
    const tidy = store.community.act('home', 'tidy', nextDay);
    expect(tidy.snapshot.balance).toBe(16);
    expect(tidy.snapshot.memories[0].actionId).toBe('tidy');
    expect(() => store.community.act('home', 'unknown', date)).toThrow('动作');
    expect(() => store.community.act('cafe', 'order', date)).toThrow('门口');
    expect(() => store.community.act('home', 1, date)).toThrow('无效');
  });
  it('keeps daily errands deterministic per date and varies across days', () => {
    const first = dailyQuests('2026-12-01');
    expect(dailyQuests('2026-12-01').map((q) => q.id)).toEqual(first.map((q) => q.id));
    expect(new Set(first.map((q) => q.placeId)).size).toBe(3);
    const days = new Set(
      Array.from({ length: 7 }, (_, i) =>
        dailyQuests(`2026-12-0${i + 1}`)
          .map((q) => q.id)
          .join('|'),
      ),
    );
    expect(days.size).toBeGreaterThan(3);
    for (const quest of first) {
      const place = COMMUNITY_PLACES.find((p) => p.id === quest.placeId)!;
      expect(place.actions.some((action) => action.id === quest.actionId)).toBe(true);
    }
  });
  it('pays familiar places more and hands out the old-friend gift once', () => {
    const store = create();
    const cafe = COMMUNITY_PLACES.find((place) => place.id === 'cafe')!;
    for (let day = 1; day <= 3; day++) visit(store, 1, new Date(2026, 11, day));
    const door = placeDoor(cafe);
    store.community.move(door.x, door.y);
    expect(store.community.act('cafe', 'order', new Date(2026, 11, 3)).message).toContain('+12');
    expect(() => store.community.claimGift('cafe', new Date(2026, 11, 3))).toThrow('七天');
    for (let day = 4; day <= 7; day++) visit(store, 1, new Date(2026, 11, day));
    const gift = store.community.claimGift('cafe', new Date(2026, 11, 7));
    expect(gift.message).toContain('巧克比');
    expect(gift.snapshot.giftsClaimed).toContain('cafe');
    expect(store.appearance.get().inventory).toEqual(
      expect.arrayContaining([{ itemId: 'chocobi', quantity: 1 }]),
    );
    expect(() => store.community.claimGift('cafe', new Date(2026, 11, 7))).toThrow();
    expect(() => store.community.claimGift('nowhere')).toThrow('地点');
  });
  it('sells each daily good once for coins and materials', () => {
    const store = create();
    const date = new Date(2026, 11, 1);
    // 六处首访共 90 星星币，足够买下最贵的一件货。
    for (let i = 0; i < 6; i++) visit(store, i, date);
    const market = COMMUNITY_PLACES.find((place) => place.id === 'market')!;
    store.community.travel('harbor');
    store.community.move(placeDoor(market).x, placeDoor(market).y);
    const good = store.community.getSnapshot(date).shop[0];
    const before = store.community.getSnapshot(date).balance;
    const result = store.community.buy(good.materialId, date);
    expect(result.snapshot.balance).toBe(before - good.cost);
    expect(
      result.snapshot.shop.find((item) => item.materialId === good.materialId)?.purchased,
    ).toBe(true);
    expect(store.life.snapshot(date).materials[good.materialId]).toBe(1);
    expect(() => store.community.buy(good.materialId, date)).toThrow('买过');
    expect(() => store.community.buy('unknown', date)).toThrow('货架');
  });
  it('refuses purchases away from the market stall', () => {
    const store = create();
    const date = new Date(2026, 11, 1);
    const good = store.community.getSnapshot(date).shop[0];
    expect(() => store.community.buy(good.materialId, date)).toThrow('海港');
  });
  it('keeps every street corner walkable and empties the streets at night', () => {
    for (const region of ['town', 'forest', 'harbor'] as const)
      for (const hour of [6, 8, 10, 12, 14, 16, 18, 20, 21]) {
        const street = streetResident(region, hour);
        if (!street) continue;
        expect(isWalkable({ x: street.x, y: street.y }, region)).toBe(true);
        expect(streetResident(region, hour)).toEqual(street);
      }
    expect(streetResident('town', 23)).toBeNull();
    expect(streetResident('forest', 3)).toBeNull();
  });
  it('lights up the forest fog around the player and keeps it after moving', () => {
    const store = create();
    const when = new Date(2026, 11, 1, 10);
    store.community.travel('forest');
    const explored = store.community.getSnapshot(when).explored;
    expect(explored).toHaveLength(9);
    expect(explored).toContain('12,13');
    store.community.move(3, 5);
    const after = store.community.getSnapshot(when).explored;
    expect(after.length).toBeGreaterThan(9);
    expect(after).toContain('4,5');
    store.community.travel('town');
    expect(store.community.getSnapshot(when).explored).not.toContain('4,5');
  });
  it('greets the resident on the street once per day', () => {
    const store = create();
    const when = new Date(2026, 11, 1, 10);
    const street = streetResident('town', 10)!;
    store.community.move(street.x, street.y);
    expect(store.community.meet(when).snapshot.balance).toBe(5);
    expect(store.community.getSnapshot(when).metToday).toBe(true);
    expect(store.community.meet(when).snapshot.balance).toBe(5);
    store.community.move(12, 13);
    expect(() => store.community.meet(when)).toThrow('走近');
    expect(() => store.community.meet(new Date(2026, 11, 1, 23))).toThrow('街上没有人');
  });
  it('unlocks the three-act story in order and pays each act once', () => {
    const store = create();
    const when = new Date(2026, 11, 1, 10);
    expect(store.community.getSnapshot(when).story.map((chapter) => chapter.unlocked)).toEqual([
      true,
      false,
      false,
    ]);
    expect(() => store.community.claimStory(2, when)).toThrow('上一幕');
    expect(() => store.community.claimStory(9, when)).toThrow('章节');
    for (let i = 0; i < 3; i++) visit(store, i, when);
    expect(store.community.getSnapshot(when).story[0].progress).toBe(3);
    expect(store.community.claimStory(1, when).message).toContain('第一幕');
    expect(() => store.community.claimStory(1, when)).toThrow('领过');
    expect(store.community.getSnapshot(when).story[1].unlocked).toBe(true);
    expect(store.community.getSnapshot(when).story[2].unlocked).toBe(false);
    expect(() => store.community.claimStory(3, when)).toThrow('上一幕');
    // 第二幕需要三张远行纪念卡，先补齐再领。
    for (const place of COMMUNITY_PLACES.filter((entry) => entry.region !== 'town').slice(0, 3)) {
      store.community.travel(place.region);
      store.community.move(placeDoor(place).x, placeDoor(place).y);
      store.community.visit(place.id, when);
      store.community.collect(place.id, when);
    }
    expect(store.community.getSnapshot(when).story[1].progress).toBe(3);
    expect(store.community.claimStory(2, when).message).toContain('第二幕');
    expect(store.community.getSnapshot(when).story[2].unlocked).toBe(true);
  });
  it('arranges the three home slots and rejects unknown furniture', () => {
    const store = create();
    expect(store.community.getSnapshot().home).toEqual([]);
    expect(store.community.arrangeHome(0, 'lamp').home).toEqual([{ slot: 0, art: 'lamp' }]);
    expect(store.community.arrangeHome(2, 'rug').home).toHaveLength(2);
    expect(store.community.arrangeHome(0, 'shelf').home).toContainEqual({ slot: 0, art: 'shelf' });
    expect(() => store.community.arrangeHome(3, 'lamp')).toThrow('位置');
    expect(() => store.community.arrangeHome(0.5, 'lamp')).toThrow('位置');
    expect(() => store.community.arrangeHome(0, 'castle')).toThrow('家具');
    store.resetUserData();
    expect(store.community.getSnapshot().home).toEqual([]);
  });
  it('switches dialogue by familiarity and night, and cites the last action', () => {
    const cafe = COMMUNITY_PLACES.find((place) => place.id === 'cafe')!;
    expect(resolveDialogue(cafe, 0, false)).not.toEqual(resolveDialogue(cafe, 4, false));
    expect(resolveDialogue(cafe, 4, false)).not.toEqual(resolveDialogue(cafe, 8, false));
    expect(resolveDialogue(cafe, 0, true)).not.toEqual(resolveDialogue(cafe, 0, false));
    expect(
      memoryNote(cafe, { placeId: 'cafe', actionId: 'order', date: '2026-12-01', count: 2 }),
    ).toContain('点了那杯');
    expect(memoryNote(cafe)).toBeNull();
    expect(memoryNote(cafe, { placeId: 'cafe', actionId: 'gone', date: 'x', count: 1 })).toBeNull();
  });
});
