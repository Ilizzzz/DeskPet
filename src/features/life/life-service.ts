import type { DatabaseSync } from 'node:sqlite';
import {
  CROPS,
  FISH,
  FISHING_DAILY_LIMIT,
  FISHING_DURATION,
  LIFE_RECIPES,
} from '../../data/catalogs/life';
import { localDate } from '../../shared/types/statistics';
import type { LifeResult, LifeSnapshot } from '../../shared/types/life';

export class LifeService {
  constructor(private readonly db: DatabaseSync) {}

  snapshot(now = new Date()): LifeSnapshot {
    const date = localDate(now);
    const quantities = (table: 'life_materials' | 'fish_collection') =>
      Object.fromEntries(
        (
          this.db.prepare(`SELECT id, quantity FROM ${table}`).all() as {
            id: string;
            quantity: number;
          }[]
        ).map((r) => [r.id, r.quantity]),
      );
    const count = (sql: string, ...args: string[]) =>
      (this.db.prepare(sql).get(...args) as { n: number }).n;
    const progress: Record<string, number> = {
      harvest: count('SELECT COUNT(*) AS n FROM life_harvests WHERE date = ?', date),
      fish: count(
        'SELECT COUNT(*) AS n FROM fishing_runs WHERE claimed_date = ? AND claimed = 1',
        date,
      ),
      habit: count('SELECT COUNT(*) AS n FROM habit_days WHERE date = ?', date),
      visit: count('SELECT COUNT(*) AS n FROM community_visits WHERE date = ?', date),
    };
    const quests = [
      {
        id: 'harvest',
        name: '花园的礼物',
        description: '收获一块成熟的菜地',
        target: 1,
        coins: 20,
      },
      { id: 'fish', name: '海风来信', description: '在海港完成一次垂钓', target: 1, coins: 20 },
      {
        id: 'habit',
        name: '给自己一点掌声',
        description: '完成一个今天的习惯',
        target: 1,
        coins: 20,
      },
      { id: 'visit', name: '邻里散步', description: '拜访三个不同地点', target: 3, coins: 25 },
    ].map((q) => ({
      ...q,
      progress: progress[q.id],
      claimed: !!this.db
        .prepare('SELECT 1 FROM life_quest_claims WHERE date = ? AND quest = ?')
        .get(date, q.id),
    }));
    return {
      now: now.getTime(),
      plots: this.db
        .prepare(
          'SELECT id, crop, planted_at AS plantedAt, ready_at AS readyAt, watered FROM garden_plots ORDER BY id',
        )
        .all()
        .map((r) => ({
          id: Number(r.id),
          crop: r.crop as string | null,
          plantedAt: Number(r.plantedAt),
          readyAt: Number(r.readyAt),
          watered: r.watered === 1,
        })),
      materials: quantities('life_materials'),
      fish: quantities('fish_collection'),
      fishing:
        (this.db
          .prepare('SELECT id, ready_at AS readyAt FROM fishing_runs WHERE claimed = 0')
          .get() as LifeSnapshot['fishing']) ?? null,
      fishingRemaining: Math.max(
        0,
        FISHING_DAILY_LIMIT - count('SELECT COUNT(*) AS n FROM fishing_runs WHERE date = ?', date),
      ),
      harvests: count('SELECT COUNT(*) AS n FROM life_harvests'),
      catches: count('SELECT COUNT(*) AS n FROM fishing_runs WHERE claimed = 1'),
      balance: (
        this.db.prepare('SELECT balance FROM wallet WHERE id = 1').get() as { balance: number }
      ).balance,
      quests,
    };
  }

  plant(plotId: unknown, cropId: unknown, now = new Date()): LifeResult {
    this.plotId(plotId);
    const crop = CROPS.find((c) => c.id === cropId);
    if (!crop) throw new Error('请选择有效的种子');
    return this.transaction(() => {
      const changed = this.db
        .prepare(
          'UPDATE garden_plots SET crop = ?, planted_at = ?, ready_at = ?, watered = 0 WHERE id = ? AND crop IS NULL',
        )
        .run(crop.id, now.getTime(), now.getTime() + crop.minutes * 60000, plotId);
      if (!changed.changes) throw new Error('这块地已经有作物了');
      return this.result(`播下${crop.name}，离线期间也会成长。`, now);
    });
  }

  water(plotId: unknown, now = new Date()): LifeResult {
    this.plotId(plotId);
    return this.transaction(() => {
      const plot = this.snapshot(now).plots.find((p) => p.id === plotId)!;
      if (!plot.crop || plot.watered || plot.readyAt <= now.getTime())
        throw new Error('每块生长中的作物只能浇水一次');
      // 缩短剩余等待时间，不回溯生长或发放额外收益。
      const ready = now.getTime() + Math.ceil((plot.readyAt - now.getTime()) * 0.75);
      this.db
        .prepare('UPDATE garden_plots SET watered = 1, ready_at = ? WHERE id = ?')
        .run(ready, plotId);
      return this.result('浇水完成，剩余生长时间缩短 25%。', now);
    });
  }

  harvest(plotId: unknown, now = new Date()): LifeResult {
    this.plotId(plotId);
    return this.transaction(() => {
      const plot = this.snapshot(now).plots.find((p) => p.id === plotId)!;
      const crop = CROPS.find((c) => c.id === plot.crop);
      if (!crop || plot.readyAt > now.getTime()) throw new Error('作物还没有成熟');
      this.db
        .prepare(
          'UPDATE garden_plots SET crop = NULL, planted_at = 0, ready_at = 0, watered = 0 WHERE id = ?',
        )
        .run(plotId);
      this.db
        .prepare('INSERT INTO life_harvests(crop,date,created_at) VALUES (?,?,?)')
        .run(crop.id, localDate(now), now.getTime());
      this.material(crop.id, crop.yield);
      this.coins(crop.coins, 'harvest', now);
      return this.result(`收获${crop.name} ×${crop.yield}，获得 ${crop.coins} 星星币。`, now);
    });
  }

  startFishing(now = new Date(), random = Math.random): LifeResult {
    return this.transaction(() => {
      const state = this.snapshot(now);
      if (state.fishing) throw new Error('已经抛竿了，等鱼儿上钩吧');
      if (!state.fishingRemaining) throw new Error('今天已完成 12 次垂钓，明天再来看看吧');
      let roll = random() * 100;
      const fish = FISH.find((f) => (roll -= f.weight) < 0) ?? FISH[0];
      this.db
        .prepare('INSERT INTO fishing_runs(fish,date,ready_at) VALUES (?,?,?)')
        .run(fish.id, localDate(now), now.getTime() + FISHING_DURATION);
      return this.result('浮标轻轻晃动，20 秒后就可以收竿。', now);
    });
  }

  catchFish(now = new Date()): LifeResult {
    return this.transaction(() => {
      const run = this.db
        .prepare('SELECT id, fish, ready_at FROM fishing_runs WHERE claimed = 0')
        .get() as { id: number; fish: string; ready_at: number } | undefined;
      if (!run || run.ready_at > now.getTime()) throw new Error('还没有鱼儿上钩');
      const fish = FISH.find((f) => f.id === run.fish)!;
      this.db
        .prepare('UPDATE fishing_runs SET claimed = 1, claimed_date = ? WHERE id = ?')
        .run(localDate(now), run.id);
      this.db
        .prepare(
          'INSERT INTO fish_collection VALUES (?,1) ON CONFLICT(id) DO UPDATE SET quantity = quantity + 1',
        )
        .run(fish.id);
      this.material('fish_token', 1);
      this.coins(fish.coins, 'fishing', now);
      return this.result(`钓到了${fish.name}！获得海洋晶片 ×1 与 ${fish.coins} 星星币。`, now);
    });
  }

  craft(id: unknown, now = new Date()): LifeResult {
    const recipe = LIFE_RECIPES.find((r) => r.id === id);
    if (!recipe) throw new Error('未知制作配方');
    return this.transaction(() => {
      const materials = this.snapshot(now).materials;
      if (Object.entries(recipe.cost).some(([key, count]) => (materials[key] ?? 0) < count))
        throw new Error('材料不足，去花园或海港收集一些吧');
      for (const [key, count] of Object.entries(recipe.cost))
        this.db
          .prepare('UPDATE life_materials SET quantity = quantity - ? WHERE id = ?')
          .run(count, key);
      this.db
        .prepare(
          'INSERT INTO inventory(item_id,quantity) VALUES (?,1) ON CONFLICT(item_id) DO UPDATE SET quantity = quantity + 1',
        )
        .run(recipe.item);
      this.db
        .prepare('INSERT OR IGNORE INTO item_discoveries(item_id,first_acquired_at) VALUES (?,?)')
        .run(recipe.item, now.getTime());
      this.db
        .prepare(
          'INSERT INTO crafting_transactions(recipe_id,spent_currency,created_at) VALUES (?,0,?)',
        )
        .run('life:' + recipe.id, now.getTime());
      return this.result(`制作完成：${recipe.name}，已放入装扮背包。`, now);
    });
  }

  claimQuest(id: unknown, now = new Date()): LifeResult {
    return this.transaction(() => {
      const quest = this.snapshot(now).quests.find((q) => q.id === id);
      if (!quest || quest.claimed || quest.progress < quest.target)
        throw new Error('委托尚未完成，或今天已经领取过了');
      this.db.prepare('INSERT INTO life_quest_claims VALUES (?,?)').run(localDate(now), quest.id);
      this.coins(quest.coins, 'quest', now);
      return this.result(`「${quest.name}」完成，获得 ${quest.coins} 星星币。`, now);
    });
  }

  private plotId(id: unknown): asserts id is number {
    if (typeof id !== 'number' || !Number.isInteger(id) || id < 1 || id > 4)
      throw new Error('未知的花园地块');
  }
  private material(id: string, quantity: number) {
    this.db
      .prepare(
        'INSERT INTO life_materials VALUES (?,?) ON CONFLICT(id) DO UPDATE SET quantity = quantity + excluded.quantity',
      )
      .run(id, quantity);
  }
  private coins(amount: number, kind: string, now: Date) {
    this.db.prepare('UPDATE wallet SET balance = balance + ? WHERE id = 1').run(amount);
    this.db
      .prepare(
        'INSERT INTO economy_transactions(kind,item_id,amount,created_at) VALUES (?,NULL,?,?)',
      )
      .run(kind, amount, now.getTime());
  }
  private result(message: string, now: Date): LifeResult {
    return { message, snapshot: this.snapshot(now) };
  }
  private transaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}
