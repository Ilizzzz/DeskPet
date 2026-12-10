import { useEffect, useRef, useState } from 'react';
import type { HabitSnapshot } from '../../shared/types/life';
import '../../features/life/life.css';

export function HabitsPanel() {
  const [state, setState] = useState<HabitSnapshot>();
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false),
    alive = useRef(false),
    generation = useRef(0);
  async function refresh() {
    const n = ++generation.current;
    try {
      const next = await window.desktopApi.getHabits();
      if (alive.current && n === generation.current) {
        setState(next);
        setError('');
      }
    } catch {
      if (alive.current) setError('无法读取习惯记录。');
    }
  }
  useEffect(() => {
    alive.current = true;
    void refresh();
    const timer = setInterval(() => {
      if (!lock.current) void refresh();
    }, 30000);
    return () => {
      alive.current = false;
      generation.current++;
      clearInterval(timer);
    };
  }, []);
  async function act(fn: () => Promise<HabitSnapshot>) {
    if (lock.current) return;
    lock.current = true;
    generation.current++;
    setBusy(true);
    try {
      const next = await fn();
      if (alive.current) {
        setState(next);
        setError('');
      }
    } catch (cause) {
      if (alive.current) setError(cause instanceof Error ? cause.message : '操作失败');
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  return (
    <section className="content-card habits-panel">
      <span className="eyebrow">SMALL STEPS, EVERY DAY</span>
      <h2>习惯花园</h2>
      <p>一次散步、读几页书、早点休息。记录自己的节奏，没有断签惩罚。</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void act(async () => {
            const next = await window.desktopApi.createHabit(title);
            setTitle('');
            return next;
          });
        }}
      >
        <label>
          新习惯
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={60}
            placeholder="例如：走到窗边看看远方"
          />
        </label>
        <button disabled={busy || !title.trim() || (state?.habits.length ?? 0) >= 12}>添加</button>
      </form>
      {error && (
        <p role="alert">
          {error} <button onClick={() => void refresh()}>重试</button>
        </p>
      )}
      {state && (
        <>
          <div className="habit-grid-heading">
            <span>我的习惯 · {state.habits.length}/12</span>
            <div>
              {state.dates.map((d) => (
                <small key={d}>{d.slice(5).replace('-', '/')}</small>
              ))}
            </div>
            <span>今天</span>
          </div>
          {state.habits.map((h) => (
            <div key={h.id} className="habit-row">
              <strong>{h.title}</strong>
              <div className="habit-week">
                {state.dates.map((d) => (
                  <span
                    key={d}
                    title={`${d}${h.days.includes(d) ? ' 已完成' : ' 未完成'}`}
                    aria-label={`${d}${h.days.includes(d) ? ' 已完成' : ' 未完成'}`}
                    className={h.days.includes(d) ? 'is-done' : ''}
                  >
                    {h.days.includes(d) ? '✓' : '·'}
                  </span>
                ))}
              </div>
              <button
                disabled={busy}
                aria-pressed={h.days.includes(state.today)}
                onClick={() =>
                  void act(() => window.desktopApi.markHabit(h.id, !h.days.includes(state.today)))
                }
              >
                {h.days.includes(state.today) ? '已完成' : '打卡'}
              </button>
              <button
                className="habit-remove"
                disabled={busy}
                aria-label={`删除习惯：${h.title}`}
                onClick={() => {
                  if (window.confirm(`删除「${h.title}」及其打卡记录？`))
                    void act(() => window.desktopApi.deleteHabit(h.id));
                }}
              >
                删除
              </button>
            </div>
          ))}
          {!state.habits.length && (
            <div className="habit-empty">种下一个小习惯，七天后回头看看。</div>
          )}
          <p className="life-hint">
            只记录本机的习惯；今天的打卡可以撤销。完成后可到首页领取每日委托奖励。
          </p>
        </>
      )}
    </section>
  );
}
