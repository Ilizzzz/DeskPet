import { createWorkBuddyCloud } from '@tencent-ai/workbuddy-cloud-sdk';
import { CLOUD_CONFIG } from '../../shared/constants/cloud';

/**
 * 云存档客户端。
 *
 * 所有云端能力都通过数据库里的 `pet_*` 函数完成：账号表与存档表本身不对客户端开放读写，
 * 身份由函数内部的会话令牌判定，因此前端拿不到密码哈希，也无法越权读取他人存档。
 * 这里只负责网络调用与本地会话缓存，不承担任何业务规则。
 */

export interface CloudProfile {
  username: string;
  nickname: string;
  level: number;
  partner: string | null;
  appearance: unknown;
  town: unknown;
  achievements: unknown;
  updated_at: string;
}

export interface RegisterOutcome {
  ok: boolean;
  error?: string;
}

export interface LoginOutcome {
  ok: boolean;
  error?: string;
  token?: string;
  username?: string;
  nickname?: string;
}

export interface SaveOutcome {
  ok: boolean;
  error?: string;
  saveSeq?: number;
}

export interface LoadOutcome {
  ok: boolean;
  error?: string;
  exists?: boolean;
  payload?: { archive?: string };
  schemaVersion?: number;
  savedAt?: string;
  saveSeq?: number;
}

export interface FriendsOutcome {
  ok: boolean;
  error?: string;
  friends?: CloudProfile[];
}

const SESSION_KEY = 'deskpet.cloud.session';
/** 云端账号只允许小写字母、数字和下划线，与数据库约束保持一致。 */
export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

const client = createWorkBuddyCloud({
  endpoint: CLOUD_CONFIG.endpoint,
  oauthRelayBaseUrl: CLOUD_CONFIG.oauthRelayBaseUrl,
  publishableKey: CLOUD_CONFIG.publishableKey,
});

/** rpc 的泛型依赖生成的数据库 schema；这里收窄成本模块实际使用的调用形态。 */
type RpcInvoker = (
  fn: string,
  params?: Record<string, unknown>,
) => Promise<{ data: unknown; error: { message?: string } | null }>;

const invoke = client.database.rpc.bind(client.database) as unknown as RpcInvoker;

async function rpc<T>(fn: string, params: Record<string, unknown>): Promise<T> {
  const { data, error } = await invoke(fn, params);
  if (error) throw new Error(error.message || '云端请求失败');
  return data as T;
}

/** 读取本地缓存的会话；令牌只存在本机，用于免去每次启动重新登录。 */
export function readSession(): { token: string; username: string; nickname: string } | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: unknown; username?: unknown; nickname?: unknown };
    if (typeof parsed.token !== 'string' || typeof parsed.username !== 'string') return null;
    return {
      token: parsed.token,
      username: parsed.username,
      nickname: typeof parsed.nickname === 'string' ? parsed.nickname : parsed.username,
    };
  } catch {
    return null;
  }
}

function writeSession(session: { token: string; username: string; nickname: string } | null): void {
  try {
    if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // 本地存储不可用时仅影响免登录，不影响本次会话。
  }
}

export async function register(
  username: string,
  password: string,
  nickname: string,
): Promise<RegisterOutcome> {
  try {
    return await rpc<RegisterOutcome>('pet_register', {
      p_username: username,
      p_password: password,
      p_nickname: nickname,
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : '无法连接云端' };
  }
}

export async function login(username: string, password: string): Promise<LoginOutcome> {
  try {
    const result = await rpc<LoginOutcome>('pet_login', {
      p_username: username,
      p_password: password,
    });
    if (result.ok && result.token) {
      writeSession({
        token: result.token,
        username: result.username ?? username,
        nickname: result.nickname ?? username,
      });
    }
    return result;
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : '无法连接云端' };
  }
}

export async function logout(token: string): Promise<void> {
  writeSession(null);
  try {
    await rpc('pet_logout', { p_token: token });
  } catch {
    // 云端会话到期后本地登出仍然有效，这里不向用户报错。
  }
}

export async function uploadArchive(
  token: string,
  archive: string,
  schemaVersion: number,
  profile: { nickname: string; level: number; partner: string | null },
): Promise<SaveOutcome> {
  try {
    return await rpc<SaveOutcome>('pet_save', {
      p_token: token,
      p_payload: { archive },
      p_schema_version: schemaVersion,
      p_profile: profile,
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : '无法连接云端' };
  }
}

export async function downloadArchive(token: string): Promise<LoadOutcome> {
  try {
    return await rpc<LoadOutcome>('pet_load', { p_token: token });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : '无法连接云端' };
  }
}

export async function listFriends(token: string): Promise<FriendsOutcome> {
  try {
    return await rpc<FriendsOutcome>('pet_friends', { p_token: token });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : '无法连接云端' };
  }
}
