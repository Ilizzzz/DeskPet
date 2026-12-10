import { LifePanel } from '../life/LifePanel';
import { useEffect, useRef, useState } from 'react';
import { PixelBuilding, PixelLandscape, PixelPet } from './PixelArt';
import { FurnitureArt } from './FurnitureArt';
import {
  ART_LABELS,
  COMMUNITY_PLACES,
  COMMUNITY_REGIONS,
  FAMILIAR_DAYS,
  HOME_ARTS,
  giftUnlocked,
  memoryNote,
  regionPlaces,
  findTownPath,
  placeDoor,
  resolveDialogue,
  TOWN_HEIGHT,
  TOWN_WIDTH,
  type CommunityPlace,
  type FurnitureArtId,
} from '../../data/catalogs/community';
import type { Appearance } from '../../shared/types/appearance';
import type { LifeSnapshot } from '../../shared/types/life';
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
  const [life, setLife] = useState<LifeSnapshot>();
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
      const [town, pet, lifeSnapshot] = await Promise.all([
        window.desktopApi.getCommunity(),
        window.desktopApi.getAppearance(),
        window.desktopApi.getLife(),
      ]);
      if (!alive.current) return;
      setState(town);
      setPosition(town.position);
      setAppearance(pet);
      setLife(lifeSnapshot);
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
  async function act(placeId: string, actionId: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await window.desktopApi.actCommunity(placeId, actionId);
      setState(result.snapshot);
      setMessage(result.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : '动作失败');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function acceptGift(placeId: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await window.desktopApi.claimCommunityGift(placeId);
      setState(result.snapshot);
      setMessage(result.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : '礼物领取失败');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function buy(entryId: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await window.desktopApi.buyCommunityGood(entryId);
      setState(result.snapshot);
      setMessage(result.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : '购买失败');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function arrange(slot: number, art: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      setState(await window.desktopApi.arrangeCommunityHome(slot, art));
      setMessage('小屋换了新布置。');
    } catch (e) {
      setError(e instanceof Error ? e.message : '布置失败');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function claimStory(chapter: number) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await window.desktopApi.claimCommunityStory(chapter);
      setState(result.snapshot);
      setMessage(result.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : '领取失败');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function greet() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await window.desktopApi.meetCommunity();
      setState(result.snapshot);
      setMessage(result.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : '打招呼失败');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function fish(kind: 'start' | 'catch') {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const result =
        kind === 'start'
          ? await window.desktopApi.startFishing()
          : await window.desktopApi.catchFish();
      setLife(result.snapshot);
      setMessage(result.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : '垂钓失败');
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
  // 台词按熟悉度与时段取档；记忆只在该地点做过动作后出现。
  const interiorDays = interior
    ? (state.visits.find((v) => v.placeId === interior.id)?.days ?? 0)
    : 0;
  const interiorLines = interior ? resolveDialogue(interior, interiorDays, night) : [];
  const interiorNote = interior
    ? memoryNote(
        interior,
        state.memories.find((m) => m.placeId === interior.id),
      )
    : null;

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
            <>
              <div
                className={`town-interior theme-${interior.id === 'home' ? state.homeTheme : 'mint'}`}
              >
                <div className="room-window">
                  {night ? '☾' : '☀'}
                  <span>STARNEIGHBOR</span>
                </div>
                <h3>{interior.subtitle}</h3>
                <div className="room-furniture">
                  {(interior.id === 'home'
                    ? [0, 1, 2].map((slot) => {
                        const custom = state.home.find((entry) => entry.slot === slot);
                        return custom
                          ? {
                              art: custom.art as FurnitureArtId,
                              label: ART_LABELS[custom.art as FurnitureArtId],
                            }
                          : interior.interior[slot];
                      })
                    : interior.interior
                  ).map((item, i) => (
                    <button
                      key={item.label}
                      className={`furniture furniture-${i}`}
                      disabled={busy}
                      onClick={() =>
                        setMessage(
                          `${interior.resident}：${item.label}是这里最喜欢的小角落，欢迎慢慢欣赏。`,
                        )
                      }
                    >
                      <span>
                        <FurnitureArt art={item.art} />
                      </span>
                      {item.label}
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
                    {interiorDays >= 7 ? '老朋友' : interiorDays >= 3 ? '熟悉的邻居' : '初识的伙伴'}
                  </small>
                  <strong>{interior.resident}</strong>
                  {interiorNote && <p className="town-memory">{interiorNote}</p>}
                  <p>{interiorLines[line % interiorLines.length]}</p>
                  <button onClick={() => setLine((line + 1) % interiorLines.length)}>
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
                      : '收藏纪念卡 · ' + interior.interior[0].label}
                  </button>
                )}
              </div>
              <div className="town-interior-panel">
                <div className="room-actions" aria-label={`${interior.name}的专属动作`}>
                  <small>{interior.verb} · 每天第一次有额外收获</small>
                  {interior.actions.map((action, index) => (
                    <button
                      key={action.id}
                      className={index === 0 ? 'primary-button' : 'secondary-button'}
                      disabled={busy}
                      onClick={() => void act(interior.id, action.id)}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
                <div className="room-relations">
                  <small>
                    熟悉 {interiorDays} 天 ·{' '}
                    {interiorDays >= FAMILIAR_DAYS
                      ? '熟人价生效，主动作收益 +50%'
                      : `${FAMILIAR_DAYS - interiorDays} 天后有熟人价`}
                  </small>
                  {giftUnlocked(interiorDays) && !state.giftsClaimed.includes(interior.id) && (
                    <button
                      className="secondary-button"
                      disabled={busy}
                      onClick={() => void acceptGift(interior.id)}
                    >
                      收下「{interior.gift.label}」· 老朋友礼物
                    </button>
                  )}
                  {state.giftsClaimed.includes(interior.id) && (
                    <small>「{interior.gift.label}」已经收下</small>
                  )}
                </div>
                {interior.id === 'market' && (
                  <div className="room-shop" aria-label="今日货架">
                    <small>今日货架 · 每天每件限购一次</small>
                    {state.shop.map((good) => (
                      <button
                        key={good.materialId}
                        className="secondary-button"
                        disabled={busy || good.purchased || state.balance < good.cost}
                        onClick={() => void buy(good.materialId)}
                      >
                        {good.label} · {good.cost} 币{good.purchased ? ' · 今日已购' : ''}
                      </button>
                    ))}
                  </div>
                )}
                {interior.id === 'home' && (
                  <div className="room-layout" aria-label="小屋布置">
                    <small>布置小屋 · 三个位置自己挑</small>
                    {[0, 1, 2].map((slot) => {
                      const current =
                        state.home.find((entry) => entry.slot === slot)?.art ??
                        interior.interior[slot].art;
                      return (
                        <label key={slot}>
                          <span>位置 {slot + 1}</span>
                          <select
                            value={current}
                            disabled={busy}
                            onChange={(event) => void arrange(slot, event.target.value)}
                          >
                            {HOME_ARTS.map((art) => (
                              <option key={art} value={art}>
                                {ART_LABELS[art]}
                              </option>
                            ))}
                          </select>
                        </label>
                      );
                    })}
                  </div>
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
            </>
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
              {state.region === 'forest' &&
                Array.from({ length: TOWN_WIDTH * TOWN_HEIGHT }, (_, index) => {
                  const x = index % TOWN_WIDTH;
                  const y = Math.floor(index / TOWN_WIDTH);
                  if (state.explored.includes(`${x},${y}`)) return null;
                  return (
                    <span
                      key={index}
                      className="town-fog"
                      style={{
                        left: `${(x / TOWN_WIDTH) * 100}%`,
                        top: `${(y / TOWN_HEIGHT) * 100}%`,
                        width: `${(1 / TOWN_WIDTH) * 100}%`,
                        height: `${(1 / TOWN_HEIGHT) * 100}%`,
                      }}
                    />
                  );
                })}
              {state.street && (
                <button
                  className="town-street"
                  disabled={busy}
                  style={{
                    left: `${((state.street.x + 0.5) / TOWN_WIDTH) * 100}%`,
                    top: `${((state.street.y + 0.5) / TOWN_HEIGHT) * 100}%`,
                  }}
                  onClick={() => {
                    const street = state.street!;
                    const near =
                      Math.abs(position.x - street.x) + Math.abs(position.y - street.y) <= 1;
                    if (near) void greet();
                    else setMessage(`${street.name}在前面的路口，走近一点再打招呼。`);
                  }}
                  aria-label={`和${state.street.name}打招呼`}
                >
                  <PixelPet character={state.street.character} />
                  <span>
                    {state.street.name}
                    {state.metToday ? ' · 今天聊过了' : ''}
                  </span>
                </button>
              )}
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
                  <span>{state.souvenirs.includes(p.id) ? p.interior[0].label : '未发现'}</span>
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
          <section className="content-card town-story">
            <span className="eyebrow">A SMALL MAIN STORY</span>
            <h3>给天文台修一颗星</h3>
            <ol className="town-story-list">
              {state.story.map((chapter) => (
                <li
                  key={chapter.id}
                  className={chapter.claimed ? 'done' : chapter.unlocked ? '' : 'locked'}
                >
                  <strong>{chapter.title}</strong>
                  <span>{chapter.goal}</span>
                  <progress value={chapter.progress} max={chapter.requirement.target} />
                  <small>
                    {chapter.progress}/{chapter.requirement.target} · {chapter.requirement.text}
                  </small>
                  <button
                    className="secondary-button"
                    disabled={
                      busy ||
                      !chapter.unlocked ||
                      chapter.claimed ||
                      chapter.progress < chapter.requirement.target
                    }
                    onClick={() => void claimStory(chapter.id)}
                  >
                    {chapter.claimed ? '这一幕已完成' : `领取 ${chapter.coins} 星星币`}
                  </button>
                </li>
              ))}
            </ol>
          </section>
          {state.region === 'harbor' && life && (
            <section className="content-card town-fishing">
              <span className="eyebrow">HARBOR FISHING</span>
              <h3>海港垂钓</h3>
              <p>{life.fishing ? '有鱼咬钩了，等一会儿就能收。' : '借一根竿，把线抛进潮水里。'}</p>
              <small>已钓起 {life.catches} 条 · 每天最多 12 竿</small>
              <div className="town-fishing-actions">
                <button
                  className="primary-button"
                  disabled={busy || !!life.fishing}
                  onClick={() => void fish('start')}
                >
                  抛竿
                </button>
                <button
                  className="secondary-button"
                  disabled={busy || !life.fishing}
                  onClick={() => void fish('catch')}
                >
                  收竿
                </button>
              </div>
            </section>
          )}
          <section className="content-card town-daily">
            <span className="eyebrow">TODAY'S ERRANDS</span>
            <h3>
              今日委托 · {state.questsDone}/{state.quests.length}
            </h3>
            <p>每天三条，换个地点做点别的事。</p>
            <ul className="town-quests">
              {state.quests.map((quest) => {
                const place = COMMUNITY_PLACES.find((p) => p.id === quest.placeId)!;
                return (
                  <li key={quest.id} className={quest.done ? 'done' : ''}>
                    <button
                      disabled={busy || !!interior}
                      onClick={() => void walk(placeDoor(place), place)}
                      title={`前往${place.name}`}
                    >
                      <b>{place.icon}</b>
                      <span>{quest.title}</span>
                      <small>{quest.done ? '已完成' : '待完成'}</small>
                    </button>
                  </li>
                );
              })}
            </ul>
            <progress value={state.questsDone} max={state.quests.length} />
            <small>
              {state.questsDone} / {state.quests.length} · 全部完成领 90 星星币
            </small>
            <button
              className="primary-button"
              disabled={busy || state.questsDone < state.quests.length || state.dailyClaimed}
              onClick={() => void claim('daily')}
            >
              {state.dailyClaimed ? '今日已领取，明天见' : '领取委托奖励'}
            </button>
          </section>
          <p className="town-tip">
            随时离开，没有体力消耗。每个地点都有别处没有的动作，做完的第二天居民会主动提起。
            进度自动保存在本机。
          </p>
        </aside>
      </div>
      <LifePanel onChanged={load} />
    </div>
  );
}
