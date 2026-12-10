import type { DatabaseSync } from 'node:sqlite';
import {
  FRAGMENT_TO_COINS_RATE,
  GACHA_COST,
  GACHA_DUPLICATE_FRAGMENTS,
  GACHA_RARITY_WEIGHTS,
  itemEconomy,
} from '../../data/catalogs/economy';
import { ITEMS, itemById } from '../../data/catalogs/appearance';
import { ITEM_SLOTS } from '../../shared/types/appearance';
import type { GachaResult } from '../../shared/types/economy';

type EquippedRow = Record<(typeof ITEM_SLOTS)[number], string | null>;

/** 扭蛋机可抽取的装扮：排除开局赠送与里程碑奖励，避免抽到永远重复的物品。 */
const GACHA_POOL = ITEMS.filter((item) => {
  const economy = itemEconomy(item.id);
  return economy && economy.source !== 'starter' && economy.source !== 'milestone';
}).map((item) => ({ item, weight: GACHA_RARITY_WEIGHTS[item.rarity] }));

/** Version 2 背包经济服务。 */
export class EconomyService {
  constructor(private readonly db: DatabaseSync) {}

  private equippedIds(): Set<string> {
    const row = this.db
      .prepare('SELECT head, neck, face, hand, back FROM appearance WHERE id = 1')
      .get() as unknown as EquippedRow;
    return new Set(ITEM_SLOTS.map((slot) => row[slot]).filter((id): id is string => Boolean(id)));
  }

  purchase(itemId: unknown, now = Date.now()): void {
    if (typeof itemId !== 'string' || !Number.isFinite(now)) throw new Error('无效装扮');
    const item = itemById(itemId);
    const economy = itemEconomy(itemId);
    if (!item || !economy) throw new Error('物品不存在');
    const existing = this.db
      .prepare('SELECT quantity FROM inventory WHERE item_id = ?')
      .get(itemId) as { quantity: number } | undefined;
    if ((existing?.quantity ?? 0) > 0) throw new Error('已经拥有该装扮');
    if (economy.source === 'milestone') {
      const discovered = this.db
        .prepare('SELECT 1 AS found FROM item_discoveries WHERE item_id = ?')
        .get(itemId);
      if (!discovered) throw new Error(`该装扮将在 Lv.${economy.milestoneLevel} 获得`);
    }
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const wallet = this.db.prepare('SELECT balance FROM wallet WHERE id = 1').get() as {
        balance: number;
      };
      if (wallet.balance < economy.price) throw new Error('星星币不足');
      this.db.prepare('UPDATE wallet SET balance = balance - ? WHERE id = 1').run(economy.price);
      this.db
        .prepare(
          'INSERT INTO inventory(item_id, quantity) VALUES (?, 1) ON CONFLICT(item_id) DO UPDATE SET quantity = 1',
        )
        .run(itemId);
      this.db
        .prepare('INSERT OR IGNORE INTO item_discoveries(item_id, first_acquired_at) VALUES (?, ?)')
        .run(itemId, now);
      this.db
        .prepare(
          "INSERT INTO economy_transactions(kind, item_id, amount, created_at) VALUES ('purchase', ?, ?, ?)",
        )
        .run(itemId, -economy.price, now);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  dismantle(itemId: unknown, allowLast: unknown = false, now = Date.now()): void {
    if (typeof itemId !== 'string' || typeof allowLast !== 'boolean' || !Number.isFinite(now))
      throw new Error('无效装扮');
    const item = ITEMS.find((entry) => entry.id === itemId);
    const economy = itemEconomy(itemId);
    if (!item || !economy) throw new Error('物品不存在');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const row = this.db
        .prepare('SELECT quantity FROM inventory WHERE item_id = ?')
        .get(itemId) as { quantity: number } | undefined;
      if (!row || row.quantity < 1) throw new Error('没有可分解的装扮');
      if (this.equippedIds().has(itemId) && row.quantity <= 1)
        throw new Error('请先卸下要分解的装扮');
      if (row.quantity === 1 && !allowLast) throw new Error('已保护最后一件装扮');
      this.db.prepare('UPDATE inventory SET quantity = quantity - 1 WHERE item_id = ?').run(itemId);
      this.db
        .prepare('UPDATE wallet SET balance = balance + ? WHERE id = 1')
        .run(economy.dismantleValue);
      this.db
        .prepare(
          "INSERT INTO economy_transactions(kind, item_id, amount, created_at) VALUES ('dismantle', ?, ?, ?)",
        )
        .run(itemId, economy.dismantleValue, now);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  convertFragments(amount: unknown, now = Date.now()): void {
    if (!Number.isSafeInteger(amount) || (amount as number) < 1 || !Number.isFinite(now))
      throw new Error('无效碎片数量');
    const parsedAmount = amount as number;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const wallet = this.db.prepare('SELECT fragments FROM wallet WHERE id = 1').get() as {
        fragments: number;
      };
      if (wallet.fragments < parsedAmount) throw new Error('星光碎片不足');
      const coins = parsedAmount * FRAGMENT_TO_COINS_RATE;
      if (!Number.isSafeInteger(coins)) throw new Error('碎片数量超出支持范围');
      this.db
        .prepare('UPDATE wallet SET fragments = fragments - ?, balance = balance + ? WHERE id = 1')
        .run(parsedAmount, coins);
      this.db
        .prepare(
          "INSERT INTO economy_transactions(kind, item_id, amount, created_at) VALUES ('fragment_conversion', NULL, ?, ?)",
        )
        .run(coins, now);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  setWishlist(itemId: unknown): void {
    if (itemId !== null && (typeof itemId !== 'string' || !itemById(itemId)))
      throw new Error('无效心愿装扮');
    this.db.prepare('UPDATE item_wishlist SET item_id = ? WHERE id = 1').run(itemId);
  }

  /** 扭蛋机：扣 100 星星币随机获得一件装扮，重复装扮折算为星光碎片。 */
  drawGacha(now = Date.now(), random: () => number = Math.random): GachaResult {
    if (!Number.isFinite(now)) throw new Error('无效时间');
    if (GACHA_POOL.length === 0) throw new Error('扭蛋机暂无可用装扮');
    const totalWeight = GACHA_POOL.reduce((sum, entry) => sum + entry.weight, 0);
    const roll = Math.min(0.999999999, Math.max(0, random())) * totalWeight;
    let cursor = roll;
    let picked = GACHA_POOL[GACHA_POOL.length - 1].item;
    for (const entry of GACHA_POOL) {
      cursor -= entry.weight;
      if (cursor < 0) {
        picked = entry.item;
        break;
      }
    }
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const wallet = this.db.prepare('SELECT balance FROM wallet WHERE id = 1').get() as {
        balance: number;
      };
      if (wallet.balance < GACHA_COST) throw new Error('星星币不足');
      const existing = this.db
        .prepare('SELECT quantity FROM inventory WHERE item_id = ?')
        .get(picked.id) as { quantity: number } | undefined;
      const duplicate = (existing?.quantity ?? 0) > 0;
      this.db.prepare('UPDATE wallet SET balance = balance - ? WHERE id = 1').run(GACHA_COST);
      this.db
        .prepare(
          "INSERT INTO economy_transactions(kind, item_id, amount, created_at) VALUES ('gacha', ?, ?, ?)",
        )
        .run(picked.id, -GACHA_COST, now);
      if (duplicate) {
        this.db
          .prepare('UPDATE wallet SET fragments = fragments + ? WHERE id = 1')
          .run(GACHA_DUPLICATE_FRAGMENTS);
        this.db
          .prepare(
            "INSERT INTO economy_transactions(kind, item_id, amount, created_at) VALUES ('gacha_duplicate', ?, ?, ?)",
          )
          .run(picked.id, GACHA_DUPLICATE_FRAGMENTS, now);
      } else {
        this.db
          .prepare(
            'INSERT INTO inventory(item_id, quantity) VALUES (?, 1) ON CONFLICT(item_id) DO UPDATE SET quantity = 1',
          )
          .run(picked.id);
        this.db
          .prepare(
            'INSERT OR IGNORE INTO item_discoveries(item_id, first_acquired_at) VALUES (?, ?)',
          )
          .run(picked.id, now);
      }
      this.db.exec('COMMIT');
      return {
        itemId: picked.id,
        name: picked.name,
        rarity: picked.rarity,
        duplicate,
        fragmentsAwarded: duplicate ? GACHA_DUPLICATE_FRAGMENTS : 0,
      };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}
