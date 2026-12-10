import type { DatabaseSync } from 'node:sqlite';
import {
  actionGain,
  COMMUNITY_PLACES,
  COMMUNITY_REGIONS,
  DAILY_QUEST_COUNT,
  DAILY_QUEST_REWARD,
  dailyQuests,
  dailyShop,
  findTownPath,
  giftUnlocked,
  HOME_ARTS,
  placeDoor,
  revealCells,
  STORY_CHAPTERS,
  streetResident,
  type CommunityAction,
  type CommunityPlace,
} from '../../data/catalogs/community';
import { grantReward } from '../../services/rewards/rewards';
import type {
  CommunityStoryChapter,
  MapPoint,
  CommunityMemory,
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
    const street = streetResident(state.region, now.getHours());
    const done = this.actionsToday(today);
    const souvenirs = (
      this.db.prepare('SELECT place_id FROM community_souvenirs ORDER BY obtained_at').all() as {
        place_id: string;
      }[]
    ).map((row) => row.place_id);
    const giftsClaimed = (
      this.db
        .prepare("SELECT reward_key FROM community_rewards WHERE reward_key LIKE 'gift:%'")
        .all() as { reward_key: string }[]
    ).map((row) => row.reward_key.slice('gift:'.length));
    const quests = dailyQuests(today).map((quest) => ({ ...quest, done: done.has(quest.id) }));
    return {
      region: state.region,
      souvenirs,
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
      memories: (
        this.db.prepare('SELECT place_id, action_id, date, count FROM community_memory').all() as {
          place_id: string;
          action_id: string;
          date: string;
          count: number;
        }[]
      ).map((row) => ({
        placeId: row.place_id,
        actionId: row.action_id,
        date: row.date,
        count: row.count,
      })),
      quests,
      questsDone: quests.filter((quest) => quest.done).length,
      shop: dailyShop(today).map((good) => ({
        ...good,
        purchased: !!this.db
          .prepare('SELECT 1 FROM community_purchases WHERE date = ? AND entry_id = ?')
          .get(today, good.materialId),
      })),
      giftsClaimed,
      explored: (
        this.db.prepare('SELECT x, y FROM community_fog WHERE region = ?').all(state.region) as {
          x: number;
          y: number;
        }[]
      ).map((cell) => `${cell.x},${cell.y}`),
      home: (
        this.db.prepare('SELECT slot, art FROM community_home_items ORDER BY slot').all() as {
          slot: number;
          art: string;
        }[]
      ).map((row) => ({ slot: row.slot, art: row.art })),
      story: this.storyChapters({
        visits: visits.filter((visit) => visit.days > 0).length,
        souvenirs: souvenirs.length,
      }),
      street: street,
      metToday: street
        ? Boolean(
            this.db
              .prepare('SELECT 1 FROM community_meetings WHERE date = ? AND place_id = ?')
              .get(today, street.placeId),
          )
        : false,
    };
  }

  move(x: unknown, y: unknown): CommunitySnapshot {
    if (
      typeof x !== 'number' ||
      typeof y !== 'number' ||
      !findTownPath(this.getSnapshot().position, { x, y }, this.getSnapshot().region)
    )
      throw new Error('这里无法到达，请选择道路或草地');
    const region = this.getSnapshot().region;
    this.db.prepare('UPDATE community_state SET x = ?, y = ? WHERE id = 1').run(x, y);
    this.reveal(region, { x, y });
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

  /**
   * 执行地点专属动作。扣费、发奖、当日动作记录与居民记忆在同一事务内完成，
   * 发奖使用唯一键，重复点击或重启都不会重复发放。
   */
  act(placeId: unknown, actionId: unknown, now = new Date()): CommunityResult {
    if (typeof placeId !== 'string' || typeof actionId !== 'string')
      throw new Error('无效的社区动作');
    const place = COMMUNITY_PLACES.find((p) => p.id === placeId);
    if (!place) throw new Error('未知的小镇地点');
    const action = place.actions.find((a) => a.id === actionId);
    if (!action) throw new Error('这里没有这个动作');
    const state = this.getSnapshot(now);
    if (place.region !== state.region) throw new Error('请先前往对应区域');
    const door = placeDoor(place);
    if (Math.abs(state.position.x - door.x) + Math.abs(state.position.y - door.y) > 1)
      throw new Error('请先走到门口再做这件事');

    const today = localDate(now);
    const days = state.visits.find((visit) => visit.placeId === place.id)?.days ?? 0;
    return this.transaction(() => {
      if (action.cost > 0) this.spend(action.cost, now);
      let gained = 0;
      const gainKey = `act:${place.id}:${action.id}:${today}`;
      const gain = actionGain(place, action, days);
      if (
        gain > 0 &&
        !this.db.prepare('SELECT 1 FROM community_rewards WHERE reward_key = ?').get(gainKey)
      ) {
        this.award(gainKey, gain, now);
        gained = gain;
      }
      this.db
        .prepare(
          'INSERT OR IGNORE INTO community_actions(place_id, action_id, date) VALUES (?, ?, ?)',
        )
        .run(place.id, action.id, today);
      this.db
        .prepare(
          `INSERT INTO community_memory(place_id, action_id, date, count) VALUES (?, ?, ?, 1)
           ON CONFLICT(place_id) DO UPDATE SET
             action_id = excluded.action_id,
             date = excluded.date,
             count = community_memory.count + 1`,
        )
        .run(place.id, action.id, today);
      return {
        snapshot: this.getSnapshot(now),
        message: `${place.name}：${action.label}。${gained ? ` +${gained} 星星币` : ''}`,
      };
    });
  }

  /** 老朋友礼物：7 天起可领一次，发放走统一奖励入口，唯一键防重复。 */
  claimGift(placeId: unknown, now = new Date()): CommunityResult {
    if (typeof placeId !== 'string') throw new Error('无效的礼物请求');
    const place = COMMUNITY_PLACES.find((p) => p.id === placeId);
    if (!place) throw new Error('未知的小镇地点');
    const state = this.getSnapshot(now);
    const days = state.visits.find((visit) => visit.placeId === place.id)?.days ?? 0;
    if (!giftUnlocked(days)) throw new Error('和这里熟悉七天以后，才会收到礼物');
    return this.transaction(() => {
      this.db
        .prepare('INSERT INTO community_rewards(reward_key) VALUES (?)')
        .run(`gift:${place.id}`);
      grantReward(this.db, { type: 'item', itemId: place.gift.itemId, quantity: 1 });
      return {
        snapshot: this.getSnapshot(now),
        message: `${place.resident}送你「${place.gift.label}」，已经放进背包。`,
      };
    });
  }

  /** 集市淘货：价格与货架都由日期决定，每天每件限购一次。 */
  buy(entryId: unknown, now = new Date()): CommunityResult {
    if (typeof entryId !== 'string') throw new Error('无效的购买请求');
    const date = localDate(now);
    const goods = dailyShop(date).find((good) => good.materialId === entryId);
    if (!goods) throw new Error('今天的货架上没有这件');
    const place = COMMUNITY_PLACES.find((p) => p.id === 'market')!;
    const state = this.getSnapshot(now);
    if (state.region !== 'harbor') throw new Error('请先前往潮汐海港');
    const door = placeDoor(place);
    if (Math.abs(state.position.x - door.x) + Math.abs(state.position.y - door.y) > 1)
      throw new Error('请先走到集市门口');
    return this.transaction(() => {
      if (
        this.db
          .prepare('SELECT 1 FROM community_purchases WHERE date = ? AND entry_id = ?')
          .get(date, goods.materialId)
      )
        throw new Error('今天这件已经买过了');
      this.spend(goods.cost, now);
      this.db
        .prepare(
          'INSERT INTO community_purchases(date, entry_id, cost, created_at) VALUES (?, ?, ?, ?)',
        )
        .run(date, goods.materialId, goods.cost, now.getTime());
      this.db
        .prepare(
          'INSERT INTO life_materials(id, quantity) VALUES (?, 1) ON CONFLICT(id) DO UPDATE SET quantity = quantity + 1',
        )
        .run(goods.materialId);
      return {
        snapshot: this.getSnapshot(now),
        message: `买下「${goods.label}」，-${goods.cost} 星星币，已放进材料工坊。`,
      };
    });
  }

  claim(kind: unknown, now = new Date()): CommunityResult {
    if (kind !== 'daily' && kind !== 'pioneer' && kind !== 'traveler')
      throw new Error('未知的社区奖励');
    return this.transaction(() => {
      const state = this.getSnapshot(now);
      if (kind === 'daily' && (state.questsDone < DAILY_QUEST_COUNT || state.dailyClaimed))
        throw new Error('请先完成今日委托，且每天只能领取一次');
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
      const amount = kind === 'daily' ? DAILY_QUEST_REWARD : kind === 'traveler' ? 180 : 120;
      this.award(kind === 'daily' ? `daily:${localDate(now)}` : kind, amount, now);
      return {
        snapshot: this.getSnapshot(now),
        message: `已领取 ${amount} 星星币${kind !== 'daily' ? '，新的旅程里程碑已达成！' : '，今天也辛苦啦！'}`,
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
    this.reveal(region as CommunityRegion, { x: 12, y: 13 });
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
        ? '获得旅行纪念卡：' + place.interior[0].label
        : '这张纪念卡已经收进旅行册。',
    };
  }

  /** 小屋布置：三个位置各选一件家具，图形取自内景图形集。 */
  arrangeHome(slot: unknown, art: unknown): CommunitySnapshot {
    if (typeof slot !== 'number' || !Number.isInteger(slot) || slot < 0 || slot > 2)
      throw new Error('无效的家具位置');
    if (typeof art !== 'string' || !HOME_ARTS.includes(art as (typeof HOME_ARTS)[number]))
      throw new Error('没有这件家具');
    this.db
      .prepare(
        'INSERT INTO community_home_items(slot, art) VALUES (?, ?) ON CONFLICT(slot) DO UPDATE SET art = excluded.art',
      )
      .run(slot, art);
    return this.getSnapshot();
  }

  /** 主线进度由既有数据推导；领取状态单独记录，避免重复发放。 */
  private storyChapters(summary: { visits: number; souvenirs: number }): CommunityStoryChapter[] {
    const claimed = new Set(
      (this.db.prepare('SELECT chapter FROM community_story').all() as { chapter: number }[]).map(
        (row) => row.chapter,
      ),
    );
    const totalActions = (
      this.db.prepare('SELECT COUNT(*) AS count FROM community_actions').get() as { count: number }
    ).count;
    return STORY_CHAPTERS.map((chapter, index) => {
      const value =
        chapter.requirement.kind === 'visits'
          ? summary.visits
          : chapter.requirement.kind === 'souvenirs'
            ? summary.souvenirs
            : totalActions;
      return {
        ...chapter,
        requirement: { ...chapter.requirement },
        progress: Math.min(value, chapter.requirement.target),
        unlocked: index === 0 || claimed.has(STORY_CHAPTERS[index - 1].id),
        claimed: claimed.has(chapter.id),
      };
    });
  }

  /** 领取主线奖励：必须已解锁且条件达成，每幕只能领一次。 */
  claimStory(chapterId: unknown, now = new Date()): CommunityResult {
    if (typeof chapterId !== 'number') throw new Error('无效的章节');
    const story = this.getSnapshot(now).story;
    const chapter = story.find((entry) => entry.id === chapterId);
    if (!chapter) throw new Error('未知的章节');
    if (chapter.claimed) throw new Error('这一幕已经领过了');
    if (!chapter.unlocked) throw new Error('上一幕还没完成');
    if (chapter.progress < chapter.requirement.target) throw new Error('这一幕的条件还没达成');
    return this.transaction(() => {
      this.db
        .prepare('INSERT INTO community_story(chapter, claimed_at) VALUES (?, ?)')
        .run(chapter.id, now.getTime());
      this.award(`story:${chapter.id}`, chapter.coins, now);
      return {
        snapshot: this.getSnapshot(now),
        message: `「${chapter.title}」完成，收下 ${chapter.coins} 星星币。`,
      };
    });
  }

  /** 街头偶遇：每天同一位居民只能拿一次小奖励，避免反复刷。 */
  meet(now = new Date()): CommunityResult {
    const state = this.getSnapshot(now);
    const street = state.street;
    if (!street) throw new Error('这个时间街上没有人');
    if (Math.abs(state.position.x - street.x) + Math.abs(state.position.y - street.y) > 1)
      throw new Error('请先走近一点再打招呼');
    const today = localDate(now);
    return this.transaction(() => {
      const inserted = this.db
        .prepare('INSERT OR IGNORE INTO community_meetings(date, place_id) VALUES (?, ?)')
        .run(today, street.placeId);
      let gained = 0;
      if (inserted.changes) {
        this.award(`meet:${today}:${street.placeId}`, 5, now);
        gained = 5;
      }
      return {
        snapshot: this.getSnapshot(now),
        message: `${street.name}在街上碰到你，${gained ? '聊了几句，收下 5 星星币。' : '又见面啦。'}`,
      };
    });
  }

  /** 点亮以目标格为中心的 3×3；重复点亮不会产生额外记录。 */
  private reveal(region: CommunityRegion, point: MapPoint): void {
    const statement = this.db.prepare(
      'INSERT OR IGNORE INTO community_fog(region, x, y) VALUES (?, ?, ?)',
    );
    for (const cell of revealCells(point)) statement.run(region, cell.x, cell.y);
  }

  private actionsToday(date: string): Set<string> {
    const rows = this.db
      .prepare('SELECT place_id, action_id FROM community_actions WHERE date = ?')
      .all(date) as { place_id: string; action_id: string }[];
    return new Set(rows.map((row) => `${row.place_id}:${row.action_id}`));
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

  /** 扣费与流水同事务；余额不足时抛错，由外层的 ROLLBACK 撤销整次动作。 */
  private spend(amount: number, now: Date): void {
    const { balance } = this.db.prepare('SELECT balance FROM wallet WHERE id = 1').get() as {
      balance: number;
    };
    if (balance < amount) throw new Error('星星币不够了');
    this.db.prepare('UPDATE wallet SET balance = balance - ? WHERE id = 1').run(amount);
    this.db
      .prepare(
        "INSERT INTO economy_transactions(kind, item_id, amount, created_at) VALUES ('community', NULL, ?, ?)",
      )
      .run(-amount, now.getTime());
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

export type { CommunityAction, CommunityMemory, CommunityPlace };
