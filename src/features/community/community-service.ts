import type { DatabaseSync } from 'node:sqlite';
import {
  COMMUNITY_PLACES,
  COMMUNITY_REGIONS,
  findTownPath,
  placeDoor,
} from '../../data/catalogs/community';
import type {
  CommunityResult,
  CommunitySnapshot,
  HomeTheme,
  CommunityRegion,
} from '../../shared/types/community';
import { localDate } from '../../shared/types/statistics';

export class CommunityService {
  constructor(private readonly db: DatabaseSync) {}

  getSnapshot(now = new Date()): CommunitySnapshot {
    const today = localDate(now);
    const state = this.db
      .prepare('SELECT x, y, region, home_theme FROM community_state WHERE id = 1')
      .get() as { x: number; y: number; region: CommunityRegion; home_theme: HomeTheme };
    const visits = COMMUNITY_PLACES.map((place) => {
      const row = this.db
        .prepare(
          'SELECT COUNT(*) AS days, MAX(date = ?) AS visited FROM community_visits WHERE place_id = ?',
        )
        .get(today, place.id) as { days: number; visited: number | null };
      return { placeId: place.id, days: row.days, visitedToday: row.visited === 1 };
    });
    return {
      region: state.region,
      souvenirs: (
        this.db.prepare('SELECT place_id FROM community_souvenirs ORDER BY obtained_at').all() as {
          place_id: string;
        }[]
      ).map((row) => row.place_id),
      travelerClaimed: !!this.db
        .prepare("SELECT 1 FROM community_rewards WHERE reward_key = 'traveler'")
        .get(),
      position: { x: state.x, y: state.y },
      homeTheme: state.home_theme,
      visits,
      dailyVisits: visits.filter((v) => v.visitedToday).length,
      dailyClaimed: !!this.db
        .prepare('SELECT 1 FROM community_rewards WHERE reward_key = ?')
        .get(`daily:${today}`),
      pioneerClaimed: !!this.db
        .prepare("SELECT 1 FROM community_rewards WHERE reward_key = 'pioneer'")
        .get(),
      balance: (
        this.db.prepare('SELECT balance FROM wallet WHERE id = 1').get() as { balance: number }
      ).balance,
    };
  }

  move(x: unknown, y: unknown): CommunitySnapshot {
    if (
      typeof x !== 'number' ||
      typeof y !== 'number' ||
      !findTownPath(this.getSnapshot().position, { x, y }, this.getSnapshot().region)
    )
      throw new Error('这里无法到达，请选择道路或草地');
    this.db.prepare('UPDATE community_state SET x = ?, y = ? WHERE id = 1').run(x, y);
    return this.getSnapshot();
  }

  visit(id: unknown, now = new Date()): CommunityResult {
    const place = COMMUNITY_PLACES.find((p) => p.id === id);
    if (!place) throw new Error('未知的小镇地点');
    const { position, region } = this.getSnapshot(now);
    if (place.region !== region) throw new Error('请先前往对应区域');
    const door = placeDoor(place);
    if (Math.abs(position.x - door.x) + Math.abs(position.y - door.y) > 1)
      throw new Error('请先走到门口再拜访');
    return this.transaction(() => {
      const first = !this.db
        .prepare('SELECT 1 FROM community_visits WHERE place_id = ? LIMIT 1')
        .get(place.id);
      const result = this.db
        .prepare('INSERT OR IGNORE INTO community_visits(place_id, date) VALUES (?, ?)')
        .run(place.id, localDate(now));
      if (first) this.award(`first:${place.id}`, 15, now);
      return {
        snapshot: this.getSnapshot(now),
        message: first
          ? `获得「${place.name}」印章与 15 星星币！`
          : result.changes
            ? `与${place.resident}的好感 +1，欢迎再来。`
            : `${place.resident}：今天见到你很开心，坐一会儿吧。`,
      };
    });
  }

  claim(kind: unknown, now = new Date()): CommunityResult {
    if (kind !== 'daily' && kind !== 'pioneer' && kind !== 'traveler')
      throw new Error('未知的社区奖励');
    return this.transaction(() => {
      const state = this.getSnapshot(now);
      if (kind === 'daily' && (state.dailyVisits < 3 || state.dailyClaimed))
        throw new Error('请拜访三个不同地点，且每天只能领取一次');
      if (
        kind === 'pioneer' &&
        (state.visits
          .filter((v) => COMMUNITY_PLACES.find((p) => p.id === v.placeId)?.region === 'town')
          .some((v) => v.days === 0) ||
          state.pioneerClaimed)
      )
        throw new Error('请先集齐六枚印章；探索家奖励只能领取一次');
      if (kind === 'traveler' && (state.souvenirs.length < 6 || state.travelerClaimed))
        throw new Error('请先收集六张远行纪念卡，奖励只能领取一次');
      const amount = kind === 'daily' ? 60 : kind === 'traveler' ? 180 : 120;
      this.award(kind === 'daily' ? `daily:${localDate(now)}` : kind, amount, now);
      return {
        snapshot: this.getSnapshot(now),
        message: `已领取 ${amount} 星星币${kind !== 'daily' ? '，新的旅程里程碑已达成！' : '，散步辛苦啦！'}`,
      };
    });
  }

  decorate(theme: unknown): CommunitySnapshot {
    if (theme !== 'mint' && theme !== 'peach' && theme !== 'night')
      throw new Error('未知的小屋主题');
    const state = this.getSnapshot();
    const stamps = state.visits.filter((v) => v.days > 0).length;
    if ((theme === 'peach' && stamps < 3) || (theme === 'night' && stamps < 6))
      throw new Error('探索印章不足');
    this.db.prepare('UPDATE community_state SET home_theme = ? WHERE id = 1').run(theme);
    return this.getSnapshot();
  }

  travel(region: unknown): CommunitySnapshot {
    if (!COMMUNITY_REGIONS.some((entry) => entry.id === region)) throw new Error('未知的旅行区域');
    this.db
      .prepare('UPDATE community_state SET region = ?, x = 12, y = 13 WHERE id = 1')
      .run(region as string);
    return this.getSnapshot();
  }

  collect(id: unknown, now = new Date()): CommunityResult {
    const place = COMMUNITY_PLACES.find((p) => p.id === id && p.region !== 'town');
    if (!place) throw new Error('这里没有旅行纪念卡');
    const state = this.getSnapshot(now),
      door = placeDoor(place);
    if (
      state.region !== place.region ||
      Math.abs(state.position.x - door.x) + Math.abs(state.position.y - door.y) > 1 ||
      !state.visits.find((v) => v.placeId === id)?.days
    )
      throw new Error('请先到访这里，与居民见面');
    const result = this.db
      .prepare('INSERT OR IGNORE INTO community_souvenirs VALUES (?, ?)')
      .run(place.id, now.getTime());
    return {
      snapshot: this.getSnapshot(now),
      message: result.changes
        ? '获得旅行纪念卡：' + place.furniture[0]
        : '这张纪念卡已经收进旅行册。',
    };
  }

  private award(key: string, amount: number, now: Date): void {
    // 唯一奖励键与钱包、经济流水同事务落库，重试或重启不会重复发奖。
    this.db.prepare('INSERT INTO community_rewards(reward_key) VALUES (?)').run(key);
    this.db.prepare('UPDATE wallet SET balance = balance + ? WHERE id = 1').run(amount);
    this.db
      .prepare(
        "INSERT INTO economy_transactions(kind, item_id, amount, created_at) VALUES ('community', NULL, ?, ?)",
      )
      .run(amount, now.getTime());
  }

  private transaction<T>(action: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = action();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}
