import { useLife } from './useLife';
import './life.css';

export function DailyQuests({ navigate }: { navigate: (page: 'community' | 'tools') => void }) {
  const { state, busy, error, message, act, refresh } = useLife();
  return (
    <section className="content-card daily-quests">
      <div className="life-heading">
        <div>
          <span className="eyebrow">A LITTLE EVERY DAY</span>
          <h2>今日生活委托</h2>
          <p>四件小事，让日常有一点收获。每天零点刷新。</p>
        </div>
        <span className="life-badge">
          {state?.quests.filter((q) => q.claimed).length ?? 0} / 4 已完成
        </span>
      </div>
      {error && (
        <p role="alert">
          {error} <button onClick={() => void refresh()}>重试</button>
        </p>
      )}
      <div className="quest-grid">
        {state?.quests.map((q) => (
          <article key={q.id} className={q.claimed ? 'quest-done' : ''}>
            <small>+{q.coins} 星星币</small>
            <h3>{q.name}</h3>
            <p>{q.description}</p>
            <progress max={q.target} value={Math.min(q.progress, q.target)} aria-label={q.name} />
            <div>
              <span>
                {Math.min(q.progress, q.target)} / {q.target}
              </span>
              <button
                disabled={busy || q.claimed}
                onClick={() =>
                  q.progress >= q.target
                    ? void act(() => window.desktopApi.claimDailyQuest(q.id))
                    : navigate(q.id === 'habit' ? 'tools' : 'community')
                }
              >
                {q.claimed ? '已领取' : q.progress >= q.target ? '领取奖励' : '去完成'}
              </button>
            </div>
          </article>
        )) ?? <p>正在读取委托…</p>}
      </div>
      <p role="status" className="life-message">
        {message}
      </p>
    </section>
  );
}
