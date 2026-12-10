import { useState } from 'react';
import { SHIN_QUOTES } from '../../data/catalogs/quotes';

function nextIndex(current: number): number {
  if (SHIN_QUOTES.length < 2) return 0;
  let next = Math.floor(Math.random() * SHIN_QUOTES.length);
  if (next === current) next = (next + 1) % SHIN_QUOTES.length;
  return next;
}

/** 小新语录：轻量娱乐工具，点击即可换一句。 */
export function ShinQuotesPanel() {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * SHIN_QUOTES.length));
  return (
    <section className="content-card quote-panel" aria-label="小新语录">
      <div className="section-heading">
        <div>
          <span className="eyebrow">SHIN CHAN QUOTES</span>
          <h2>小新语录</h2>
          <p>一句小新式人生哲学，给忙碌按个暂停键。</p>
        </div>
        <span className="privacy-chip">本地随机</span>
      </div>
      <blockquote className="quote-bubble">{SHIN_QUOTES[index]}</blockquote>
      <div className="card-actions">
        <button className="secondary-button" onClick={() => setIndex(nextIndex)}>
          换一句
        </button>
      </div>
    </section>
  );
}
