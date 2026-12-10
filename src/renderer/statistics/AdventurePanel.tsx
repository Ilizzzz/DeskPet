import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CHARACTERS, UI_ICONS } from '../../data/catalogs/appearance';
import type { AdventureSnapshot } from '../../shared/types/adventure';
import { CatalogIcon } from './CatalogIcon';
import { loadAppearance, useAppearance } from './appearance-store';

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/**
 * 春日部探险小游戏：派遣一位已解锁伙伴外出 5 分钟，
 * 归来后领取星星币、星光碎片或仅能通过探险获得的专属宝藏。
 */
export function AdventurePanel() {
  const appearance = useAppearance();
  const [snapshot, setSnapshot] = useState<AdventureSnapshot | null>(null);
  const [selected, setSelected] = useState('shin_chan');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const autoRefresh = useRef(false);

  const refresh = useCallback(async () => {
    try {
      setSnapshot(await window.desktopApi.getAdventure());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '探险状态读取失败');
    }
  }, []);

  useEffect(() => {
    if (!appearance) void loadAppearance();
    void refresh();
  }, [appearance, refresh]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const run = snapshot?.run ?? null;
  // 本地倒计时归零时先按可领取展示，再向后端确认最终状态，避免等待轮询。
  const ready = run ? run.status === 'ready' || now >= run.endsAt : false;
  useEffect(() => {
    if (!ready || autoRefresh.current) return;
    autoRefresh.current = true;
    void refresh();
  }, [ready, refresh]);

  const companions = useMemo(
    () =>
      CHARACTERS.filter(
        (character) =>
          appearance &&
          (appearance.unlocks.includes(character.id) || appearance.level >= character.unlockLevel),
      ),
    [appearance],
  );

  useEffect(() => {
    if (companions.length === 0) return;
    if (!companions.some((character) => character.id === selected)) setSelected(companions[0].id);
  }, [companions, selected]);

  const start = async () => {
    setBusy(true);
    setError('');
    setResult('');
    try {
      setSnapshot(await window.desktopApi.startAdventure(selected));
      autoRefresh.current = false;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '无法出发探险');
    } finally {
      setBusy(false);
    }
  };

  const claim = async () => {
    setBusy(true);
    setError('');
    try {
      const outcome = await window.desktopApi.claimAdventure();
      setSnapshot(outcome.snapshot);
      setResult(`带回 ${outcome.reward.label}`);
      autoRefresh.current = false;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '无法领取探险奖励');
    } finally {
      setBusy(false);
    }
  };

  const activeCharacter = run ? CHARACTERS.find((item) => item.id === run.characterId) : undefined;

  return (
    <section className="content-card adventure-card" aria-label="春日部探险">
      <div className="section-heading">
        <div>
          <span className="eyebrow">KASUKABE ADVENTURE</span>
          <h2>春日部探险</h2>
        </div>
        <span className="privacy-chip">
          宝藏 {snapshot?.treasuresOwned ?? 0}/{snapshot?.treasuresTotal ?? 0}
        </span>
      </div>
      <p className="adventure-note">
        派伙伴出门探险 5 分钟，回来可能带星星币、星光碎片，或只在这里出现的专属宝藏。
      </p>

      {run ? (
        <div className={`adventure-run ${ready ? 'is-ready' : ''}`}>
          <span className="adventure-avatar">
            <CatalogIcon src={activeCharacter?.asset} fallback={UI_ICONS.app} />
          </span>
          <div className="adventure-run-body">
            <strong>
              {run.characterName}
              {ready ? ' 带着战利品回来了！' : ' 正在春日部探险…'}
            </strong>
            <small>
              {ready
                ? '整理行囊，看看这次捡到了什么。'
                : `预计还需 ${formatRemaining(run.endsAt - now)}`}
            </small>
            <div className="adventure-track" aria-hidden="true">
              <i
                style={{
                  width: `${Math.min(100, Math.max(0, ((now - run.startedAt) / (run.endsAt - run.startedAt)) * 100))}%`,
                }}
              />
            </div>
          </div>
          <button className="primary-button" onClick={claim} disabled={!ready || busy}>
            {ready ? '整理行囊' : '探险中'}
          </button>
        </div>
      ) : (
        <div className="adventure-picker">
          {companions.map((character) => (
            <button
              key={character.id}
              className={`adventure-companion ${character.id === selected ? 'is-selected' : ''}`}
              onClick={() => setSelected(character.id)}
              title={character.description}
            >
              <CatalogIcon src={character.asset} fallback={UI_ICONS.app} />
              <span>{character.name}</span>
            </button>
          ))}
          <button className="primary-button adventure-start" onClick={start} disabled={busy}>
            出发探险 · 5 分钟
          </button>
        </div>
      )}

      {error && <small className="adventure-error">{error}</small>}
      {result && <small className="adventure-result">探险收获：{result}</small>}

      <div className="treasure-gallery" aria-label="专属宝藏图鉴">
        {snapshot?.treasures.map((treasure) => (
          <figure
            key={treasure.id}
            className={`treasure-item ${treasure.obtained ? 'is-owned' : 'is-locked'}`}
            title={treasure.obtained ? treasure.description : '尚未发现，派伙伴去探险吧'}
          >
            {treasure.obtained ? (
              <CatalogIcon src={treasure.asset} fallback={UI_ICONS.app} />
            ) : (
              <span className="treasure-locked">?</span>
            )}
            <figcaption>{treasure.obtained ? treasure.name : '未发现'}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
