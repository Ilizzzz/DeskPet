import { useState } from 'react';
import {
  downloadArchive,
  login,
  logout,
  readSession,
  register,
  uploadArchive,
  USERNAME_PATTERN,
  type CloudProfilePayload,
} from './cloud-client';
import { FriendSection } from './FriendSection';
import './online.css';

/** 汇总本地进度作为好友可见的展示投影；任一接口失败时降级为最小信息。 */
async function collectProfile(nickname: string): Promise<CloudProfilePayload> {
  try {
    const [appearance, summary, community, achievements] = await Promise.all([
      window.desktopApi.getAppearance(),
      window.desktopApi.getDailySummary(),
      window.desktopApi.getCommunity(),
      window.desktopApi.listAchievements(),
    ]);
    return {
      nickname,
      level: summary.level,
      partner: appearance.character,
      appearance: {
        scene: appearance.scene,
        equipped: appearance.equipped,
        discovered: appearance.discoveredItemIds.length,
      },
      town: {
        region: community.region,
        souvenirs: community.souvenirs.length,
        homeTheme: community.homeTheme,
      },
      achievements: {
        unlocked: achievements.filter((item) => item.claimed).length,
        total: achievements.length,
      },
    };
  } catch {
    return { nickname, level: 1, partner: null };
  }
}

/** 云端函数的错误码转成用户能理解的提示。 */
const ERROR_TEXT: Record<string, string> = {
  bad_credentials: '账号或密码不正确',
  username_taken: '这个用户名已被占用',
  invalid_username: '用户名只能用小写字母、数字和下划线，3–20 位',
  weak_password: '密码至少 6 位',
  not_signed_in: '登录已过期，请重新登录',
  not_found: '云端还没有这个存档',
  empty_payload: '存档内容为空',
};

function describe(error?: string): string {
  if (!error) return '操作失败';
  return ERROR_TEXT[error] ?? error;
}

function formatKb(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * 云存档面板：登录后把整份存档上传或恢复。
 *
 * 界面上不出现账号凭据之外的任何云端细节；下载会整份替换本地数据库，
 * 因此按钮点击后先给出明确说明，恢复完成后由父组件刷新统计。
 */
export function OnlinePanel({ onDataChanged }: { onDataChanged: () => void }) {
  const [session, setSession] = useState(() => readSession());
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  async function submit() {
    if (busy) return;
    if (!USERNAME_PATTERN.test(username)) {
      setStatus(describe('invalid_username'));
      return;
    }
    if (password.length < 6) {
      setStatus(describe('weak_password'));
      return;
    }
    setBusy(true);
    setStatus('');
    try {
      if (mode === 'register') {
        const created = await register(username, password, nickname.trim() || username);
        if (!created.ok) {
          setStatus(describe(created.error));
          return;
        }
      }
      const result = await login(username, password);
      if (!result.ok || !result.token) {
        setStatus(describe(result.error));
        return;
      }
      setSession({
        token: result.token,
        username: result.username ?? username,
        nickname: result.nickname ?? username,
      });
      setPassword('');
      setStatus(
        `${mode === 'register' ? '注册成功' : '已登录'}，欢迎 ${result.nickname ?? username}`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function upload() {
    if (!session || busy) return;
    setBusy(true);
    try {
      setStatus('正在打包本地存档…');
      const pack = await window.desktopApi.exportArchive();
      setStatus(`正在上传 ${formatKb(pack.packedBytes)}（原始 ${formatKb(pack.bytes)}）…`);
      const profile = await collectProfile(session.nickname);
      const result = await uploadArchive(session.token, pack.archive, 0, profile);
      setStatus(
        result.ok
          ? `已上传第 ${result.saveSeq ?? 1} 版存档`
          : `上传失败：${describe(result.error)}`,
      );
    } catch (error) {
      setStatus(error instanceof Error ? `上传失败：${error.message}` : '上传失败');
    } finally {
      setBusy(false);
    }
  }

  async function download() {
    if (!session || busy) return;
    setBusy(true);
    try {
      setStatus('正在读取云端存档…');
      const result = await downloadArchive(session.token);
      if (!result.ok) {
        setStatus(`读取失败：${describe(result.error)}`);
        return;
      }
      if (!result.exists || !result.payload?.archive) {
        setStatus('云端还没有存档，先上传一次。');
        return;
      }
      setStatus('正在覆盖本地存档…');
      await window.desktopApi.importArchive(result.payload.archive);
      setStatus('已恢复云端存档；原存档已备份为 pre-cloud 文件。');
      onDataChanged();
    } catch (error) {
      setStatus(error instanceof Error ? `恢复失败：${error.message}` : '恢复失败');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    const token = session?.token;
    setSession(null);
    setStatus('已退出登录');
    if (token) await logout(token);
  }

  return (
    <section className="content-card settings-section" aria-label="云存档">
      <div className="section-heading">
        <div>
          <span className="eyebrow">CLOUD SAVE</span>
          <h2>云存档</h2>
        </div>
        <p className="online-hint">
          登录后把整份存档传到云端，换电脑或重装后一键恢复。恢复会整份覆盖本地存档， 原文件会另存为
          pre-cloud 备份。
        </p>
      </div>

      {session ? (
        <>
          <div className="online-account">
            <span className="online-avatar">{session.nickname.slice(0, 1).toUpperCase()}</span>
            <div>
              <strong>{session.nickname}</strong>
              <span className="online-handle">@{session.username}</span>
            </div>
          </div>
          <div className="online-actions">
            <button className="primary-button" onClick={() => void upload()} disabled={busy}>
              上传当前存档
            </button>
            <button className="secondary-button" onClick={() => void download()} disabled={busy}>
              恢复云端存档
            </button>
            <button className="secondary-button" onClick={() => void signOut()} disabled={busy}>
              退出登录
            </button>
          </div>
          <FriendSection token={session.token} />
        </>
      ) : (
        <div className="online-form">
          <label>
            <span>用户名</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value.toLowerCase())}
              placeholder="小写字母、数字和下划线"
              autoComplete="username"
              maxLength={20}
            />
          </label>
          {mode === 'register' && (
            <label>
              <span>昵称</span>
              <input
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                placeholder="好友看到的名字"
                maxLength={12}
              />
            </label>
          )}
          <label>
            <span>密码</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="至少 6 位"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>
          <div className="online-actions">
            <button className="primary-button" onClick={() => void submit()} disabled={busy}>
              {mode === 'login' ? '登录' : '注册并登录'}
            </button>
            <button
              className="secondary-button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setStatus('');
              }}
              disabled={busy}
            >
              {mode === 'login' ? '还没有账号' : '已有账号'}
            </button>
          </div>
        </div>
      )}

      {status && <p className="online-status">{status}</p>}
    </section>
  );
}
