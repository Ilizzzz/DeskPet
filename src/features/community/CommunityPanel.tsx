import { LifePanel } from '../life/LifePanel';
import { useEffect, useRef, useState } from 'react';
import { PixelBuilding, PixelLandscape, PixelPet } from './PixelArt';
import {
  COMMUNITY_PLACES,
  COMMUNITY_REGIONS,
  regionPlaces,
  findTownPath,
  placeDoor,
  TOWN_HEIGHT,
  TOWN_WIDTH,
  type CommunityPlace,
} from '../../data/catalogs/community';
import type { Appearance } from '../../shared/types/appearance';
import type { CommunitySnapshot, HomeTheme, MapPoint } from '../../shared/types/community';
import './community.css';

const THEMES: { id: HomeTheme; name: string; stamps: number }[] = [
  { id: 'mint', name: '薄荷日常', stamps: 0 },
  { id: 'peach', name: '蜜桃午后', stamps: 3 },
  { id: 'night', name: '星夜小屋', stamps: 6 },
];

export function CommunityPanel() {
  const [state, setState] = useState<CommunitySnapshot>();
  const [appearance, setAppearance] = useState<Appearance>();
  const [position, setPosition] = useState<MapPoint>();
  const [route, setRoute] = useState<MapPoint[]>([]);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const alive = useRef(true);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const [interior, setInterior] = useState<CommunityPlace>();
  const [line, setLine] = useState(0);
  const [message, setMessage] = useState('欢迎来到星邻小镇！点击建筑去拜访，或在草地上随意走走。');
  const [error, setError] = useState('');
  const mapRef = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const [town, pet] = await Promise.all([
        window.desktopApi.getCommunity(),
        window.desktopApi.getAppearance(),
      ]);
      if (!alive.current) return;
      setState(town);
      setPosition(town.position);
      setAppearance(pet);
      setError('');
    } catch {
      if (alive.current) setError('小镇暂时无法打开，请重试。');
    }
  }
  useEffect(() => {
    alive.current = true;
    void load();
    // 日期切换或从后台回到小镇时，重新读取每日任务。
    const refresh = () => {
      if (!lock.current && !document.hidden) void load();
    };
    document.addEventListener('visibilitychange', refresh);
    const dailyTimer = setInterval(refresh, 60000);
    return () => {
      alive.current = false;
      clearInterval(timer.current);
      clearInterval(dailyTimer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const stamps = state?.visits.filter((v) => v.days > 0).length ?? 0;
  const reducedMotion = () =>
    document.documentElement.classList.contains('animations-disabled') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  async function walk(target: MapPoint, destination?: CommunityPlace) {
    if (lock.current || !position || interior) return;
    const path = findTownPath(position, target, state?.region);
    if (!path) {
      setMessage('这里是建筑或水池，换一处草地试试。');
      return;
    }
    lock.current = true;
    setBusy(true);
    setError('');
    const finish = async () => {
      try {
        if (destination) {
          const result = await window.desktopApi.visitCommunity(destination.id);
          if (alive.current) {
            setState(result.snapshot);
            setInterior(destination);
            setLine(0);
            setMessage(result.message);
          }
        }
      } catch (e) {
        if (alive.current) setError(e instanceof Error ? e.message : '拜访失败，请重试');
      } finally {
        lock.current = false;
        if (alive.current) {
          setBusy(false);
          setRoute([]);
          mapRef.current?.focus();
        }
      }
    };
    try {
      const next = await window.desktopApi.moveCommunity(target.x, target.y);
      if (!alive.current) return;
      setState(next);
      if (!path.length || reducedMotion()) {
        setPosition(target);
        await finish();
        return;
      }
      setRoute(path);
      let index = 0;
      timer.current = setInterval(() => {
        setPosition(path[index]);
        index++;
        setRoute(path.slice(index));
        if (index >= path.length) {
          clearInterval(timer.current);
          void finish();
        }
      }, 85);
    } catch (e) {
      lock.current = false;
      setBusy(false);
      setRoute([]);
      setError(e instanceof Error ? e.message : '移动失败，请重试');
    }
  }

  async function claim(kind: 'daily' | 'pioneer' | 'traveler') {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await window.desktopApi.claimCommunity(kind);
      setState(result.snapshot);
      setMessage(result.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : '领取失败');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function decorate(theme: HomeTheme) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      setState(await window.desktopApi.decorateCommunity(theme));
      setMessage('小屋已经焕然一新，欢迎回家！');
    } catch (e) {
      setError(e instanceof Error ? e.message : '布置失败');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  if (!state || !appearance || !position)
    return (
      <section className="content-card">
        <p role="status">{error || '正在打开小镇…'}</p>
        <button onClick={() => void load()}>重新打开</button>
      </section>
    );
  const places = regionPlaces(state.region);
  const nearby = places.find((p) => {
    const d = placeDoor(p);
    return Math.abs(d.x - position.x) + Math.abs(d.y - position.y) <= 1;
  });
  const hour = new Date().getHours();
  const night = hour >= 19 || hour < 6;
  const exit = () => {
    setInterior(undefined);
    setTimeout(() => mapRef.current?.focus(), 0);
  };

  return (
    <div
      className="community"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && interior) {
          event.preventDefault();
          exit();
        }
      }}
    >
      <section className="town-header">
        <div>
          <span className="eyebrow">STARNEIGHBOR · PIXEL TOWN</span>
          <h2>
            星邻小镇 <span>{night ? '夜色温柔' : '今日宜散步'}</span>
          </h2>
          <p>带着你的伙伴，去过一点慢悠悠的小镇生活。像素 NPC 社区 · 随时来访</p>
          <button
            className="secondary-button"
            onClick={() =>
              document
                .getElementById('life-garden')
                ?.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth' })
            }
          >
            去花园与海港生活区
          </button>
        </div>
        <div className="town-wallet">
          <strong>{state.balance.toLocaleString()}</strong>
          <span>星星币</span>
        </div>
      </section>
      <div className="region-tabs" aria-label="旅行区域">
        {COMMUNITY_REGIONS.map((region) => (
          <button
            key={region.id}
            disabled={busy}
            aria-pressed={state.region === region.id}
            onClick={async () => {
              if (lock.current) return;
              lock.current = true;
              setBusy(true);
              setError('');
              try {
                const next = await window.desktopApi.travelCommunity(region.id);
                setState(next);
                setPosition(next.position);
                setInterior(undefined);
                setRoute([]);
                setMessage('抵达' + region.name + '，' + region.description + '。');
              } catch (e) {
                setError(e instanceof Error ? e.message : '旅行失败');
              } finally {
                lock.current = false;
                setBusy(false);
              }
            }}
          >
            <strong>{region.name}</strong>
            <small>{region.description}</small>
          </button>
        ))}
      </div>
      <div className="town-layout">
        <section className="town-stage-card">
          <div className="town-toolbar">
            <strong>{interior ? `${interior.icon} ${interior.name}` : '小镇全景'}</strong>
            <span>{busy ? '正在路上…' : '点击移动 · WASD / 方向键 · E 拜访'}</span>
            {interior && <button onClick={exit}>离开房间</button>}
          </div>
          {interior ? (
            <div
              className={`town-interior theme-${interior.id === 'home' ? state.homeTheme : 'mint'}`}
            >
              <div className="room-window">
                {night ? '☾' : '☀'}
                <span>STARNEIGHBOR</span>
              </div>
              <h3>{interior.subtitle}</h3>
              <div className="room-furniture">
                {interior.furniture.map((f, i) => (
                  <button
                    key={f}
                    className={`furniture furniture-${i}`}
                    disabled={busy}
                    onClick={() =>
                      setMessage(
                        interior.resident + '：' + f + '是这里最喜欢的小角落，欢迎你慢慢欣赏。',
                      )
                    }
                  >
                    <span>
                      <svg
                        viewBox="0 0 64 40"
                        width="64"
                        height="40"
                        shapeRendering="crispEdges"
                        aria-hidden="true"
                      >
                        {i === 0 ? (
                          <>
                            <path d="M8 4h48v32H8z" fill="#82694e" />
                            <path d="M12 8h40v24H12z" fill="#b69a70" />
                            <path
                              d="M14 10h6v10h-6zm9 0h5v10h-5zm9 0h8v10h-8zm11 0h6v10h-6z"
                              fill="#799681"
                            />
                            <path d="M12 22h40v3H12z" fill="#685940" />
                          </>
                        ) : i === 1 ? (
                          <>
                            <path d="M8 12h48v8H8zM14 20h5v16h-5zm32 0h5v16h-5z" fill="#9a7851" />
                            <path d="M24 4h12v8H24z" fill="#dfc895" />
                            <path d="M36 5h5v5h-5z" fill="#ac9f72" />
                          </>
                        ) : (
                          <>
                            <path d="M22 22h20v14H22z" fill="#b38760" />
                            <path d="M28 6h8v18h-8zM16 10h12v8H16zm20-8h12v12H36z" fill="#749562" />
                            <path d="M20 6h8v8h-8z" fill="#a3b57b" />
                          </>
                        )}
                      </svg>
                    </span>
                    {f}
                  </button>
                ))}
              </div>
              <div className="room-resident">
                <PixelPet character={interior.character} />
                <span>{interior.resident}</span>
              </div>
              <div className="room-player">
                <PixelPet character={appearance.character} walking={busy} />
              </div>
              <div className="town-dialogue">
                <small>
                  熟悉度 ·{' '}
                  {(() => {
                    const days = state.visits.find((v) => v.placeId === interior.id)?.days ?? 0;
                    return days >= 7 ? '老朋友' : days >= 3 ? '熟悉的邻居' : '初识的伙伴';
                  })()}
                </small>
                <strong>{interior.resident}</strong>
                <p>{interior.lines[line]}</p>
                <button onClick={() => setLine((line + 1) % interior.lines.length)}>
                  再聊一句
                </button>
                <button onClick={exit}>回到小镇</button>
              </div>
              {interior.region !== 'town' && (
                <button
                  className="secondary-button souvenir-collect"
                  disabled={busy || state.souvenirs.includes(interior.id)}
                  onClick={async () => {
                    if (lock.current) return;
                    lock.current = true;
                    setBusy(true);
                    try {
                      const result = await window.desktopApi.collectCommunity(interior.id);
                      setState(result.snapshot);
                      setMessage(result.message);
                      setError('');
                    } catch (e) {
                      setError(e instanceof Error ? e.message : '收藏失败');
                    } finally {
                      lock.current = false;
                      setBusy(false);
                    }
                  }}
                >
                  {state.souvenirs.includes(interior.id)
                    ? '纪念卡已收藏'
                    : '收藏纪念卡 · ' + interior.furniture[0]}
                </button>
              )}
              {interior.id === 'home' && (
                <div className="home-themes" aria-label="小屋主题">
                  {THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      disabled={busy || stamps < theme.stamps}
                      aria-pressed={state.homeTheme === theme.id}
                      onClick={() => void decorate(theme.id)}
                    >
                      {theme.name}
                      {stamps < theme.stamps
                        ? ` · ${theme.stamps} 枚印章解锁`
                        : state.homeTheme === theme.id
                          ? ' ✓'
                          : ''}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div
              ref={mapRef}
              className={`town-map region-${state.region} ${night ? 'is-night' : ''}`}
              tabIndex={0}
              role="group"
              aria-label="可探索的小镇地图。方向键或 WASD 移动，E 拜访附近建筑。"
              onKeyDown={(event) => {
                const directions: Record<string, number[]> = {
                  ArrowUp: [0, -1],
                  w: [0, -1],
                  ArrowDown: [0, 1],
                  s: [0, 1],
                  ArrowLeft: [-1, 0],
                  a: [-1, 0],
                  ArrowRight: [1, 0],
                  d: [1, 0],
                };
                const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
                if (event.target !== event.currentTarget) return;
                if (directions[key]) {
                  event.preventDefault();
                  const [dx, dy] = directions[key];
                  void walk({ x: position.x + dx, y: position.y + dy });
                } else if (key === 'e' && nearby) {
                  event.preventDefault();
                  void walk(placeDoor(nearby), nearby);
                }
              }}
              onClick={(event) => {
                if ((event.target as Element).closest('button')) return;
                mapRef.current?.focus();
                const rect = event.currentTarget.getBoundingClientRect();
                void walk({
                  x: Math.floor(((event.clientX - rect.left) / rect.width) * TOWN_WIDTH),
                  y: Math.floor(((event.clientY - rect.top) / rect.height) * TOWN_HEIGHT),
                });
              }}
            >
              <PixelLandscape route={route} region={state.region} />
              {places.map((place) => (
                <button
                  disabled={busy}
                  key={place.id}
                  className="town-building"
                  style={
                    {
                      left: `${(place.x / TOWN_WIDTH) * 100}%`,
                      top: `${((place.y - 0.3) / TOWN_HEIGHT) * 100}%`,
                      width: `${(4 / TOWN_WIDTH) * 100}%`,
                      height: `${(3.3 / TOWN_HEIGHT) * 100}%`,
                      '--building-color': place.color,
                    } as React.CSSProperties
                  }
                  onClick={() => void walk(placeDoor(place), place)}
                  aria-label={`前往${place.name}，拜访${place.resident}`}
                >
                  <PixelBuilding place={place} />
                  <span className="building-label">
                    {place.name}
                    {state.visits.find((v) => v.placeId === place.id)?.days ? ' ✓' : ''}
                  </span>
                </button>
              ))}
              <div
                className={`town-player ${busy ? 'is-walking' : ''}`}
                style={{
                  left: `${((position.x + 0.5) / TOWN_WIDTH) * 100}%`,
                  top: `${((position.y + 0.5) / TOWN_HEIGHT) * 100}%`,
                }}
              >
                <div className="town-player-art">
                  <PixelPet character={appearance.character} walking={busy} />
                </div>
                <span>我</span>
              </div>
              <span className="town-compass" aria-hidden="true">
                N ↑
              </span>
            </div>
          )}
          <div className="town-feedback" role="status">
            {message}
          </div>
          {error && (
            <p className="town-error" role="alert">
              {error}
            </p>
          )}
          {!interior && nearby && (
            <button
              className="primary-button town-enter"
              disabled={busy}
              onClick={() => void walk(placeDoor(nearby), nearby)}
            >
              拜访{nearby.name} · E
            </button>
          )}
        </section>
        <aside className="town-passport">
          <section className="content-card">
            <span className="eyebrow">TRAVEL ALBUM</span>
            <h3>远行纪念册 · {state.souvenirs.length}/6</h3>
            <div className="souvenir-grid">
              {COMMUNITY_PLACES.filter((p) => p.region !== 'town').map((p) => (
                <div key={p.id} className={state.souvenirs.includes(p.id) ? 'owned' : ''}>
                  <b>{p.icon}</b>
                  <span>{state.souvenirs.includes(p.id) ? p.furniture[0] : '未发现'}</span>
                </div>
              ))}
            </div>
            <button
              className="secondary-button"
              disabled={busy || state.souvenirs.length < 6 || state.travelerClaimed}
              onClick={() => void claim('traveler')}
            >
              {state.travelerClaimed ? '远行奖励已领取' : '集齐六张 · 领取 180 币'}
            </button>
          </section>
          <section className="content-card">
            <span className="eyebrow">TOWN PASSPORT</span>
            <h3>{state.pioneerClaimed ? '星邻探索家' : '我的探索护照'}</h3>
            <p>
              已发现 {stamps} / {COMMUNITY_PLACES.length} 个地点
            </p>
            <div className="town-stamps">
              {COMMUNITY_PLACES.map((place) => {
                const visit = state.visits.find((v) => v.placeId === place.id)!;
                return (
                  <button
                    disabled={busy || !!interior}
                    key={place.id}
                    className={visit.days ? 'collected' : ''}
                    onClick={() => void walk(placeDoor(place), place)}
                    title={`前往${place.name}`}
                  >
                    <b>{place.icon}</b>
                    <span>{place.name}</span>
                    <small>
                      {visit.days
                        ? `好感 ${visit.days} · ${visit.visitedToday ? '今日已见' : '等你来访'}`
                        : '首次拜访 +15 币'}
                    </small>
                  </button>
                );
              })}
            </div>
            <button
              className="secondary-button"
              disabled={
                busy ||
                state.visits.filter(
                  (v) =>
                    COMMUNITY_PLACES.find((p) => p.id === v.placeId)?.region === 'town' &&
                    v.days > 0,
                ).length < 6 ||
                state.pioneerClaimed
              }
              onClick={() => void claim('pioneer')}
            >
              {state.pioneerClaimed ? '已获得探索家称号' : '集齐印章 · 领取 120 币'}
            </button>
          </section>
          <section className="content-card town-daily">
            <span className="eyebrow">A LITTLE WALK</span>
            <h3>每日散步委托</h3>
            <p>今天拜访 3 个不同地点，和居民打个招呼。</p>
            <progress value={Math.min(state.dailyVisits, 3)} max={3} />
            <small>{Math.min(state.dailyVisits, 3)} / 3 · 每日奖励 60 星星币</small>
            <button
              className="primary-button"
              disabled={busy || state.dailyVisits < 3 || state.dailyClaimed}
              onClick={() => void claim('daily')}
            >
              {state.dailyClaimed ? '今日已领取，明天见' : '领取散步礼物'}
            </button>
          </section>
          <p className="town-tip">
            随时离开，没有体力消耗。每天首次拜访增加一次好感，小屋主题随印章解锁。进度自动保存在本机。
          </p>
        </aside>
      </div>
      <LifePanel onChanged={load} />
    </div>
  );
}
