import { beforeEach, describe, expect, it, vi } from 'vitest';

const readSession = vi.hoisted(() => vi.fn());
const uploadArchive = vi.hoisted(() => vi.fn());
const collectProfile = vi.hoisted(() => vi.fn());

vi.mock('./cloud-client', () => ({ readSession, uploadArchive }));
vi.mock('./profile', () => ({ collectProfile }));

const store = new Map<string, string>();

function installGlobals(onLine = true) {
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    },
    desktopApi: {
      exportArchive: vi.fn(async () => ({ archive: 'ARCHIVE', bytes: 10, packedBytes: 5 })),
    },
  });
  vi.stubGlobal('navigator', { onLine });
}

const SESSION = { token: 'token-1234567890', username: 'tester', nickname: '测试' };
const LAST_SYNC_KEY = 'deskpet.cloud.lastSyncAt';

describe('云存档自动同步', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
    store.clear();
    readSession.mockReset();
    uploadArchive.mockReset();
    collectProfile.mockReset();
    collectProfile.mockResolvedValue({ nickname: '测试', level: 3, partner: null });
  });

  it('未登录时跳过', async () => {
    installGlobals();
    readSession.mockReturnValue(null);
    const { syncNow } = await import('./auto-sync');
    expect(await syncNow()).toEqual({ status: 'skipped', reason: 'not_signed_in' });
  });

  it('离线时跳过', async () => {
    installGlobals(false);
    readSession.mockReturnValue(SESSION);
    const { syncNow } = await import('./auto-sync');
    expect(await syncNow()).toEqual({ status: 'skipped', reason: 'offline' });
  });

  it('24 小时内不重复上传', async () => {
    installGlobals();
    readSession.mockReturnValue(SESSION);
    store.set(LAST_SYNC_KEY, String(Date.now() - 60_000));
    const { syncNow } = await import('./auto-sync');
    expect(await syncNow()).toEqual({ status: 'skipped', reason: 'not_due' });
    expect(uploadArchive).not.toHaveBeenCalled();
  });

  it('超过 24 小时后上传并记录时间', async () => {
    installGlobals();
    readSession.mockReturnValue(SESSION);
    uploadArchive.mockResolvedValue({ ok: true, saveSeq: 7 });
    store.set(LAST_SYNC_KEY, String(Date.now() - 25 * 60 * 60 * 1000));
    const { syncNow, isSyncDue } = await import('./auto-sync');

    expect(await syncNow()).toEqual({ status: 'uploaded', saveSeq: 7 });
    expect(isSyncDue()).toBe(false);
    expect(uploadArchive).toHaveBeenCalledWith(SESSION.token, 'ARCHIVE', 0, {
      nickname: '测试',
      level: 3,
      partner: null,
    });
  });

  it('上传失败不记录时间，下一轮会重试', async () => {
    installGlobals();
    readSession.mockReturnValue(SESSION);
    uploadArchive.mockResolvedValue({ ok: false, error: 'network' });
    const { syncNow, isSyncDue } = await import('./auto-sync');

    expect(await syncNow()).toEqual({ status: 'failed', error: 'network' });
    expect(isSyncDue()).toBe(true);
  });

  it('首次使用（没有记录）就满足同步条件', async () => {
    installGlobals();
    readSession.mockReturnValue(SESSION);
    uploadArchive.mockResolvedValue({ ok: true, saveSeq: 1 });
    const { syncNow } = await import('./auto-sync');
    expect((await syncNow()).status).toBe('uploaded');
  });
});
