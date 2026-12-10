import { useCallback, useEffect, useRef, useState } from 'react';
import type { LifeResult, LifeSnapshot } from '../../shared/types/life';

export function useLife(onChanged?: () => Promise<void>) {
  const [state, setState] = useState<LifeSnapshot>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(Date.now());
  const locked = useRef(false),
    alive = useRef(false),
    generation = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++generation.current;
    try {
      const data = await window.desktopApi.getLife();
      if (alive.current && current === generation.current) {
        setState(data);
        setError('');
      }
    } catch {
      if (alive.current && current === generation.current)
        setError('生活记录暂时无法读取，请重试。');
    }
  }, []);
  useEffect(() => {
    alive.current = true;
    void refresh();
    let ticks = 0;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (++ticks % 5 === 0 && !locked.current && !document.hidden) void refresh();
    }, 1000);
    return () => {
      alive.current = false;
      generation.current++;
      clearInterval(timer);
    };
  }, [refresh]);
  async function act(action: () => Promise<LifeResult>) {
    if (locked.current) return;
    locked.current = true;
    generation.current++;
    setBusy(true);
    setError('');
    try {
      const result = await action();
      if (alive.current) {
        setState(result.snapshot);
        setMessage(result.message);
        setNow(Date.now());
        void onChanged?.().catch(() => undefined);
      }
    } catch (cause) {
      if (alive.current)
        setError(
          cause instanceof Error
            ? cause.message.replace(/^Error invoking remote method '[^']+': Error: /, '')
            : '操作未完成，请重试。',
        );
    } finally {
      locked.current = false;
      if (alive.current) setBusy(false);
    }
  }
  return { state, busy, error, message, now, act, refresh };
}
