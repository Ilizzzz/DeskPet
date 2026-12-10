import { useState } from 'react';
import { CROPS, FISH, LIFE_RECIPES, MATERIAL_NAMES } from '../../data/catalogs/life';
import { itemById } from '../../data/catalogs/appearance';
import { AnglerArt, CropArt, FishArt } from './LifeArt';
import { useLife } from './useLife';
import './life.css';

const duration = (milliseconds: number) => {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export function LifePanel({
  workshopOnly = false,
  onChanged,
}: {
  workshopOnly?: boolean;
  onChanged?: () => Promise<void>;
}) {
  const { state, busy, error, message, now, act, refresh } = useLife(onChanged);
  const [tab, setTab] = useState<'garden' | 'fishing' | 'workshop'>(
    workshopOnly ? 'workshop' : 'garden',
  );
  const [seed, setSeed] = useState<string>(CROPS[0].id);
  return (
    <section
      className="life-panel content-card"
      id={workshopOnly ? 'life-workshop' : 'life-garden'}
    >
      <div className="life-heading">
        <div>
          <span className="eyebrow">GARDEN & LITTLE JOYS · 5.0</span>
          <h2>{workshopOnly ? '生活工坊' : '花园与生活'}</h2>
          <p>把闲暇种进泥土，带着收获去远行。</p>
        </div>
        {state && (
          <span className="life-badge">
            {state.harvests} 次收获 · {state.catches} 尾鱼
          </span>
        )}
      </div>
      {!workshopOnly && (
        <div className="life-tabs" aria-label="生活玩法">
          {(
            [
              ['garden', '共享花园'],
              ['fishing', '海港垂钓'],
              ['workshop', '生活工坊'],
            ] as const
          ).map(([id, name]) => (
            <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
              {name}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="error-text">
          {error} <button onClick={() => void refresh()}>重试</button>
        </p>
      )}
      <p role="status" className="life-message">
        {message || '种子免费，作物不会枯萎。按自己的节奏来就好。'}
      </p>
      {!state ? (
        <p>正在打开生活手记…</p>
      ) : (
        <>
          {tab === 'garden' && (
            <>
              <div className="seed-picker" aria-label="选择种子">
                {CROPS.map((c) => (
                  <button key={c.id} aria-pressed={seed === c.id} onClick={() => setSeed(c.id)}>
                    <CropArt color={c.color} stage={2} kind={c.id} />
                    <span>
                      <strong>{c.name}</strong>
                      <small>
                        {c.minutes} 分钟 · 材料 ×{c.yield} · {c.coins} 币
                      </small>
                    </span>
                  </button>
                ))}
              </div>
              <div className="garden-scene">
                <div className="garden-sign">星邻共享花园 · 四季常青</div>
                <div className="garden-plots">
                  {state.plots.map((plot) => {
                    const crop = CROPS.find((c) => c.id === plot.crop);
                    const ready = !!crop && plot.readyAt <= now;
                    return (
                      <article key={plot.id} className={`garden-plot ${ready ? 'is-ready' : ''}`}>
                        <span className="plot-number">0{plot.id}</span>
                        <CropArt
                          kind={crop?.id}
                          color={crop?.color ?? '#9ac481'}
                          stage={!crop ? 0 : ready ? 2 : 1}
                        />
                        <strong>{crop?.name ?? '一小块期待'}</strong>
                        <small>
                          {crop
                            ? ready
                              ? '成熟了，来收获吧'
                              : `${duration(plot.readyAt - now)} 后成熟${plot.watered ? ' · 已浇水' : ''}`
                            : '选择种子，开始种植'}
                        </small>
                        {crop && (
                          <progress
                            aria-label={`地块 ${plot.id} 生长进度`}
                            max={100}
                            value={Math.max(
                              0,
                              Math.min(
                                100,
                                ((now - plot.plantedAt) /
                                  Math.max(1, plot.readyAt - plot.plantedAt)) *
                                  100,
                              ),
                            )}
                          />
                        )}
                        {!crop ? (
                          <button
                            disabled={busy}
                            onClick={() =>
                              void act(() => window.desktopApi.plantCrop(plot.id, seed))
                            }
                          >
                            播种
                          </button>
                        ) : ready ? (
                          <button
                            disabled={busy}
                            onClick={() => void act(() => window.desktopApi.harvestCrop(plot.id))}
                          >
                            收获
                          </button>
                        ) : (
                          <button
                            disabled={busy || plot.watered}
                            onClick={() => void act(() => window.desktopApi.waterCrop(plot.id))}
                          >
                            {plot.watered ? '已浇水' : '浇水 · 加速 25%'}
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
              <p className="life-hint">
                关闭软件后继续成长，成熟后可以一直保留。每轮作物只能浇水一次。
              </p>
            </>
          )}
          {tab === 'fishing' && (
            <>
              <div className={`fishing-scene ${state.fishing ? 'is-fishing' : ''}`}>
                <div className="fishing-moon" />
                <div className="fishing-cloud" />
                <div className="fishing-pier" />
                <div className="fishing-angler">
                  <AnglerArt />
                </div>
                <div className="fishing-line" />
                <div className="fishing-float" />
                <div className="fishing-caption">
                  <span>海风停靠的地方</span>
                  <strong>
                    {state.fishing
                      ? state.fishing.readyAt <= now
                        ? '浮标动了，鱼儿在等你'
                        : `等候上钩 ${duration(state.fishing.readyAt - now)}`
                      : '听听海浪，抛一竿试试'}
                  </strong>
                  <button
                    disabled={
                      busy ||
                      (state.fishing ? state.fishing.readyAt > now : !state.fishingRemaining)
                    }
                    onClick={() =>
                      void act(() =>
                        state.fishing
                          ? window.desktopApi.catchFish()
                          : window.desktopApi.startFishing(),
                      )
                    }
                  >
                    {state.fishing ? '收竿' : '开始垂钓'}
                  </button>
                  <small>今日还可抛竿 {state.fishingRemaining} 次 · 上钩后随时领取</small>
                </div>
              </div>
              <div className="fish-collection">
                {FISH.map((f) => (
                  <article key={f.id} className={state.fish[f.id] ? '' : 'undiscovered'}>
                    <FishArt color={f.color} />
                    <strong>{state.fish[f.id] ? f.name : '未发现'}</strong>
                    <small>
                      {state.fish[f.id]
                        ? `${state.fish[f.id]} 尾 · ${f.description}`
                        : `发现概率 ${f.weight}%`}
                    </small>
                  </article>
                ))}
              </div>
            </>
          )}
          <div className="material-pouch">
            <strong>材料口袋</strong>
            {Object.entries(MATERIAL_NAMES).map(([id, name]) => (
              <span key={id}>
                {name} <b>{state.materials[id] ?? 0}</b>
              </span>
            ))}
          </div>
          {tab === 'workshop' && (
            <>
              <p className="life-hint">
                在社区的花园与海港收集材料，制作完成后到外观页穿戴。每次制作消耗下列材料。
              </p>
              <div className="recipe-grid">
                {LIFE_RECIPES.map((r) => {
                  const costs = Object.entries(r.cost);
                  const enough = costs.every(([id, n]) => (state.materials[id] ?? 0) >= n);
                  return (
                    <article key={r.id}>
                      <img src={itemById(r.item)?.asset} alt="" />
                      <div>
                        <h3>{r.name}</h3>
                        <p>
                          {costs
                            .map(
                              ([id, n]) => `${MATERIAL_NAMES[id]} ${state.materials[id] ?? 0}/${n}`,
                            )
                            .join(' · ')}
                        </p>
                        <button
                          disabled={busy || !enough}
                          onClick={() =>
                            void act(async () => {
                              const result = await window.desktopApi.craftLifeItem(r.id);
                              return result;
                            })
                          }
                        >
                          {enough ? '制作装扮' : '材料还差一点'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
