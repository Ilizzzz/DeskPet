import { readSession, uploadArchive } from './cloud-client';
import { collectProfile } from './profile';

/**
 * 云存档自动同步。
 *
 * 本地数据库始终是实际使用的那份；云端只作兜底，联网时每 24 小时把本地覆盖上去一次，
 * 这样换机器或重装可以从云端取回。同步失败不打扰用户，等下一轮再试。
 */

/** 两次上传之间的最小间隔。 */
const SYNC_INTERVAL_MS = 24 * 60 * 60 * 1000;
/** 检查间隔：比同步间隔短，保证开机后不久就能补上。 */
const CHECK_INTERVAL_MS = 30 * 60 * 1000;
/** 启动后延迟一段时间，避开窗口初始化和数据库迁移。 */
const START_DELAY_MS = 30 * 1000;
/** 记录上次成功上传时间的键，存在 localStorage 以便跨会话。 */
const LAST_SYNC_KEY = 'deskpet.cloud.lastSyncAt';

export type SyncOutcome =
  | { status: 'uploaded'; saveSeq?: number }
  | { status: 'skipped'; reason: 'not_signed_in' | 'not_due' | 'offline' }
  | { status: 'failed'; error: string };

function lastSyncAt(): number {
  try {
    const value = Number(window.localStorage.getItem(LAST_SYNC_KEY));
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

function markSynced(): void {
  try {
    window.localStorage.setItem(LAST_SYNC_KEY, String(Date.now()));
  } catch {
    // 本地存储不可用时只是下次会重复上传，不影响数据。
  }
}

/** 距离上次成功同步是否已满 24 小时。 */
export function isSyncDue(): boolean {
  return Date.now() - lastSyncAt() >= SYNC_INTERVAL_MS;
}

/** 上次成功同步的时间戳，供界面展示。 */
export function lastSyncedAt(): number {
  return lastSyncAt();
}

/**
 * 立即尝试一次同步。
 *
 * 只有已登录、在线且距上次成功上传满 24 小时才会真正上传，
 * 其余情况返回 skipped，调用方不需要区分处理。
 */
export async function syncNow(): Promise<SyncOutcome> {
  const session = readSession();
  if (!session) return { status: 'skipped', reason: 'not_signed_in' };
  if (typeof navigator !== 'undefined' && navigator.onLine === false)
    return { status: 'skipped', reason: 'offline' };
  if (!isSyncDue()) return { status: 'skipped', reason: 'not_due' };

  const pack = await window.desktopApi.exportArchive();
  const profile = await collectProfile(session.nickname);
  const result = await uploadArchive(session.token, pack.archive, 0, profile);
  if (!result.ok) return { status: 'failed', error: result.error ?? '上传失败' };

  markSynced();
  return { status: 'uploaded', saveSeq: result.saveSeq };
}

/**
 * 启动后台同步循环，返回停止函数。
 *
 * 只应由桌宠窗口调用：它常驻，而控制中心是临时窗口。
 */
export function startAutoSync(): () => void {
  let stopped = false;

  const run = async () => {
    if (stopped) return;
    try {
      const outcome = await syncNow();
      if (outcome.status === 'uploaded') console.info('云存档已自动同步。');
      else if (outcome.status === 'failed')
        console.warn('云存档自动同步失败，稍后重试。', outcome.error);
    } catch (error) {
      console.warn('云存档自动同步异常。', error);
    }
  };

  const kickoff = setTimeout(() => void run(), START_DELAY_MS);
  const timer = setInterval(() => void run(), CHECK_INTERVAL_MS);

  return () => {
    stopped = true;
    clearTimeout(kickoff);
    clearInterval(timer);
  };
}
