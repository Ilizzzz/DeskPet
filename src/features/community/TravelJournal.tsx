import { useEffect, useState } from 'react';
import { COMMUNITY_PLACES, COMMUNITY_REGIONS } from '../../data/catalogs/community';
import type { CommunitySnapshot } from '../../shared/types/community';

export function TravelJournal({
  compact = false,
  onTravel,
}: {
  compact?: boolean;
  onTravel?: () => void;
}) {
  const [state, setState] = useState<CommunitySnapshot>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    const refresh = () =>
      void window.desktopApi
        .getCommunity()
        .then((s) => {
          if (active) {
            setState(s);
            setError(false);
          }
        })
        .catch(() => {
          if (active) setError(true);
        });
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  return (
    <section className="content-card travel-journal">
      <span className="eyebrow">YOUR LITTLE JOURNEY</span>
      <h2>{compact ? '今天，去哪里走走？' : '我的旅行档案'}</h2>
      {error ? (
        <p role="status">旅行档案暂时不可用，稍后自动重试。</p>
      ) : !state ? (
        <p>正在翻开旅行册…</p>
      ) : (
        <>
          <p>
            发现 {state.visits.filter((v) => v.days > 0).length}/12 个地点 · 收藏{' '}
            {state.souvenirs.length}/6 张纪念卡 · 今日委托 {state.questsDone}/{state.quests.length}
          </p>
          <div className="journey-regions">
            {COMMUNITY_REGIONS.map((region) => {
              const places = COMMUNITY_PLACES.filter((p) => p.region === region.id);
              const count = places.filter((p) =>
                state.visits.some((v) => v.placeId === p.id && v.days > 0),
              ).length;
              return (
                <article key={region.id}>
                  <strong>{region.name}</strong>
                  <progress
                    aria-label={region.name + '探索进度'}
                    max={places.length}
                    value={count}
                  />
                  <small>
                    {count}/{places.length} 已发现
                  </small>
                </article>
              );
            })}
          </div>
          {!compact && (
            <div className="journey-residents">
              {COMMUNITY_PLACES.map((place) => {
                const days = state.visits.find((v) => v.placeId === place.id)?.days ?? 0;
                return (
                  <article key={place.id}>
                    <b>
                      {place.icon} {place.resident}
                    </b>
                    <span>
                      {days >= 7
                        ? '老朋友'
                        : days >= 3
                          ? '熟悉的邻居'
                          : days
                            ? '初识的伙伴'
                            : '尚未相识'}{' '}
                      · {days} 次见面
                    </span>
                  </article>
                );
              })}
            </div>
          )}
          <p>
            {state.travelerClaimed
              ? '已达成远行收藏家'
              : state.pioneerClaimed
                ? '已达成星邻探索家'
                : '收集小镇六枚印章，成为星邻探索家'}{' '}
            · {state.dailyClaimed ? '今日委托奖励已领取' : '完成今日三条委托可领 90 星星币'}
          </p>
        </>
      )}
      {onTravel && (
        <button className="primary-button" onClick={onTravel}>
          打开旅行地图 →
        </button>
      )}
    </section>
  );
}
