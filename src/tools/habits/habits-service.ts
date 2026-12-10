import type { DatabaseSync } from 'node:sqlite';
import { localDate } from '../../shared/types/statistics';
import type { HabitSnapshot } from '../../shared/types/life';

export class HabitsService {
  constructor(private readonly db: DatabaseSync) {}
  snapshot(now = new Date()): HabitSnapshot {
    const dates = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(now);
      day.setDate(day.getDate() - 6 + i);
      return localDate(day);
    });
    return {
      today: localDate(now),
      dates,
      habits: (
        this.db.prepare('SELECT id,title FROM habits ORDER BY id').all() as {
          id: number;
          title: string;
        }[]
      ).map((h) => ({
        ...h,
        days: (
          this.db
            .prepare('SELECT date FROM habit_days WHERE habit_id = ? AND date >= ? ORDER BY date')
            .all(h.id, dates[0]) as { date: string }[]
        ).map((r) => r.date),
      })),
    };
  }
  create(title: unknown): HabitSnapshot {
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 60)
      throw new Error('习惯名称需为 1–60 个字');
    if (this.snapshot().habits.length >= 12) throw new Error('最多记录 12 个习惯，慢慢来就好');
    this.db.prepare('INSERT INTO habits(title) VALUES (?)').run(title.trim());
    return this.snapshot();
  }
  mark(id: unknown, done: unknown, now = new Date()): HabitSnapshot {
    this.validate(id);
    if (typeof done !== 'boolean') throw new Error('无效的完成状态');
    if (done)
      this.db.prepare('INSERT OR IGNORE INTO habit_days VALUES (?,?)').run(id, localDate(now));
    else
      this.db
        .prepare('DELETE FROM habit_days WHERE habit_id = ? AND date = ?')
        .run(id, localDate(now));
    return this.snapshot(now);
  }
  remove(id: unknown): HabitSnapshot {
    this.validate(id);
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db.prepare('DELETE FROM habit_days WHERE habit_id = ?').run(id);
      this.db.prepare('DELETE FROM habits WHERE id = ?').run(id);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    return this.snapshot();
  }
  private validate(id: unknown): asserts id is number {
    if (
      typeof id !== 'number' ||
      !Number.isSafeInteger(id) ||
      !this.db.prepare('SELECT 1 FROM habits WHERE id = ?').get(id)
    )
      throw new Error('习惯不存在');
  }
}
