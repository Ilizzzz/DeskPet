import type { DatabaseSync } from 'node:sqlite';
import { characterById } from '../../data/catalogs/appearance';
import { TREASURES } from '../../data/catalogs/treasures';
import type {
  AdventureClaim,
  AdventureReward,
  AdventureRun,
  AdventureSnapshot,
} from '../../shared/types/adventure';

/** 一次探险的固定时长：5 分钟后伙伴带着战利品回来。 */
export const ADVENTURE_DURATION_MS = 5 * 60 * 1000;
/** 触发专属宝藏的概率；未集齐时优先从尚未获得的宝藏里抽。 */
const TREASURE_CHANCE = 0.35;

interface RunRow {
  id: number;
  character_id: string;
  started_at: number;
  ends_at: number;
}

interface TreasureRow {
  treasure_id: string;
  obtained_at: number;
}

/**
 * 春日部探险服务。
 *
 * 规则：同一时间只允许一支探险队；归来后由用户手动领取奖励。
 * 奖励分为星星币、星光碎片和专属宝藏，宝藏仅能通过探险收集。
 */
export class AdventureService {
  constructor(private readonly db: DatabaseSync) {}

  private runOf(row: RunRow, now: number): AdventureRun {
    const character = characterById(row.character_id);
    return {
      id: row.id,
      characterId: row.character_id,
      characterName: character?.name ?? '神秘伙伴',
      startedAt: row.started_at,
      endsAt: row.ends_at,
      status: now >= row.ends_at ? 'ready' : 'active',
    };
  }

  private treasureSnapshot(): AdventureSnapshot['treasures'] {
    const owned = new Map(
      (
        this.db
          .prepare('SELECT treasure_id, obtained_at FROM adventure_treasures')
          .all() as unknown as TreasureRow[]
      ).map((row) => [row.treasure_id, row.obtained_at] as const),
    );
    return TREASURES.map((treasure) => ({
      ...treasure,
      obtained: owned.has(treasure.id),
      obtainedAt: owned.get(treasure.id) ?? null,
    }));
  }

  getSnapshot(now = Date.now()): AdventureSnapshot {
    if (!Number.isFinite(now)) throw new Error('无效时间');
    const row = this.db
      .prepare(
        'SELECT id, character_id, started_at, ends_at FROM adventure_runs WHERE status = ? ORDER BY id DESC LIMIT 1',
      )
      .get('active') as RunRow | undefined;
    const treasures = this.treasureSnapshot();
    return {
      run: row ? this.runOf(row, now) : null,
      treasures,
      treasuresOwned: treasures.filter((treasure) => treasure.obtained).length,
      treasuresTotal: treasures.length,
    };
  }

  start(characterId: unknown, now = Date.now()): AdventureSnapshot {
    if (typeof characterId !== 'string' || !Number.isFinite(now)) throw new Error('无效的探险伙伴');
    const character = characterById(characterId);
    if (!character) throw new Error('无效的探险伙伴');
    if (!this.isUnlocked(character.id, character.unlockLevel)) throw new Error('伙伴尚未解锁');
    const active = this.db
      .prepare('SELECT id FROM adventure_runs WHERE status = ? LIMIT 1')
      .get('active');
    if (active) throw new Error('已有进行中的探险');
    this.db
      .prepare(
        "INSERT INTO adventure_runs(character_id, started_at, ends_at, status) VALUES (?, ?, ?, 'active')",
      )
      .run(character.id, now, now + ADVENTURE_DURATION_MS);
    return this.getSnapshot(now);
  }

  claim(now = Date.now(), random: () => number = Math.random): AdventureClaim {
    if (!Number.isFinite(now)) throw new Error('无效时间');
    const row = this.db
      .prepare(
        'SELECT id, character_id, started_at, ends_at FROM adventure_runs WHERE status = ? ORDER BY id DESC LIMIT 1',
      )
      .get('active') as RunRow | undefined;
    if (!row) throw new Error('没有进行中的探险');
    if (now < row.ends_at) throw new Error('探险还在进行中');
    const reward = this.rollReward(random);
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db
        .prepare(
          "UPDATE adventure_runs SET status = 'claimed', reward_kind = ?, reward_amount = ?, treasure_id = ?, claimed_at = ? WHERE id = ?",
        )
        .run(reward.kind, reward.amount, reward.treasureId, now, row.id);
      if (reward.kind === 'treasure' && reward.treasureId) {
        this.db
          .prepare(
            'INSERT OR IGNORE INTO adventure_treasures(treasure_id, obtained_at) VALUES (?, ?)',
          )
          .run(reward.treasureId, now);
      } else if (reward.kind === 'coins') {
        this.db.prepare('UPDATE wallet SET balance = balance + ? WHERE id = 1').run(reward.amount);
        this.db
          .prepare(
            "INSERT INTO economy_transactions(kind, item_id, amount, created_at) VALUES ('adventure', NULL, ?, ?)",
          )
          .run(reward.amount, now);
      } else {
        this.db
          .prepare('UPDATE wallet SET fragments = fragments + ? WHERE id = 1')
          .run(reward.amount);
        this.db
          .prepare(
            "INSERT INTO economy_transactions(kind, item_id, amount, created_at) VALUES ('adventure', NULL, ?, ?)",
          )
          .run(reward.amount, now);
      }
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    return { reward, snapshot: this.getSnapshot(now) };
  }

  private isUnlocked(characterId: string, unlockLevel: number): boolean {
    if (unlockLevel <= 1) return true;
    const unlocked = this.db
      .prepare('SELECT 1 AS found FROM unlocks WHERE id = ?')
      .get(characterId);
    if (unlocked) return true;
    const growth = this.db.prepare('SELECT level FROM growth_state WHERE id = 1').get() as
      { level: number } | undefined;
    return (growth?.level ?? 1) >= unlockLevel;
  }

  private rollReward(random: () => number): AdventureReward {
    const roll = Math.min(0.999999999, Math.max(0, random()));
    const missing = TREASURES.filter((treasure) => {
      const owned = this.db
        .prepare('SELECT 1 AS found FROM adventure_treasures WHERE treasure_id = ?')
        .get(treasure.id);
      return !owned;
    });
    if (roll < TREASURE_CHANCE && missing.length > 0) {
      const picked = missing[Math.min(missing.length - 1, Math.floor(random() * missing.length))];
      return { kind: 'treasure', amount: 1, treasureId: picked.id, label: picked.name };
    }
    if (roll < 0.7) {
      const amount = 40 + Math.floor(random() * 5) * 20;
      return { kind: 'coins', amount, treasureId: null, label: `${amount} 星星币` };
    }
    const amount = 1 + Math.floor(random() * 3);
    return { kind: 'fragments', amount, treasureId: null, label: `${amount} 星光碎片` };
  }
}
