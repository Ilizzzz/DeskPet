import { useEffect, useState } from 'react';
import {
  leaveNote,
  listFriends,
  listNotes,
  listPendingRequests,
  removeFriend,
  respondFriendRequest,
  sendFriendRequest,
  viewFriendProfile,
  USERNAME_PATTERN,
  type CloudProfile,
  type FriendNote,
  type PendingRequest,
} from './cloud-client';

const REGION_TEXT: Record<string, string> = {
  town: '星邻小镇',
  forest: '萤火森林',
  harbor: '潮汐海港',
};

const ERROR_TEXT: Record<string, string> = {
  no_such_user: '找不到这个用户名',
  invalid_target: '用户名不正确，或不能加自己',
  already_friends: '你们已经是好友了',
  not_signed_in: '登录已过期，请重新登录',
  not_friend: '你们还不是好友',
  no_request: '这条申请已经不在了',
};

function describe(error?: string): string {
  if (!error) return '操作失败';
  return ERROR_TEXT[error] ?? error;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function readNumber(record: Record<string, unknown>, key: string): number | null {
  const value = record[key];
  return typeof value === 'number' ? value : null;
}

function readText(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === 'string' ? value : null;
}

/**
 * 好友面板：申请、接受与访客视图。
 *
 * 只展示对方主动上传的投影数据（等级、伙伴、地毯、区域、收藏与成就计数），
 * 完整存档始终只有本人可读；非好友之间由云端函数直接拒绝。
 */
export function FriendSection({ token }: { token: string }) {
  const [friends, setFriends] = useState<CloudProfile[]>([]);
  const [incoming, setIncoming] = useState<PendingRequest[]>([]);
  const [outgoing, setOutgoing] = useState<PendingRequest[]>([]);
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<CloudProfile | null>(null);
  const [notes, setNotes] = useState<FriendNote[]>([]);
  const [noteText, setNoteText] = useState('');

  async function refresh() {
    const [friendResult, pendingResult] = await Promise.all([
      listFriends(token),
      listPendingRequests(token),
    ]);
    if (friendResult.ok) setFriends(friendResult.friends ?? []);
    if (pendingResult.ok) {
      setIncoming(pendingResult.incoming ?? []);
      setOutgoing(pendingResult.outgoing ?? []);
    }
  }

  useEffect(() => {
    void refresh();
    // token 变化说明换了账号，需要重新拉取。
  }, [token]);

  async function add() {
    if (busy) return;
    if (!USERNAME_PATTERN.test(target)) {
      setStatus('用户名只能用小写字母、数字和下划线，3–20 位');
      return;
    }
    setBusy(true);
    try {
      const result = await sendFriendRequest(token, target);
      if (!result.ok) {
        setStatus(describe(result.error));
        return;
      }
      setTarget('');
      setStatus(
        result.state === 'accepted'
          ? '对方之前就申请过你，已经直接成为好友'
          : result.state === 'already_friends'
            ? '你们已经是好友了'
            : '申请已发送，等对方同意',
      );
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function respond(from: string, accept: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await respondFriendRequest(token, from, accept);
      setStatus(result.ok ? (accept ? '已添加为好友' : '已拒绝') : describe(result.error));
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function openDetail(username: string) {
    const [result, wall] = await Promise.all([
      viewFriendProfile(token, username),
      listNotes(token, username),
    ]);
    if (!result.ok || !result.profile) {
      setStatus(describe(result.error));
      return;
    }
    setSelected(result.profile);
    setNotes(wall.ok ? (wall.notes ?? []) : []);
    setNoteText('');
    setStatus('');
  }

  async function submitNote() {
    if (!selected || busy) return;
    const content = noteText.trim();
    if (!content) {
      setStatus('先写点什么再留言');
      return;
    }
    setBusy(true);
    try {
      const result = await leaveNote(token, selected.username, content);
      if (!result.ok) {
        setStatus(describe(result.error));
        return;
      }
      setNoteText('');
      const wall = await listNotes(token, selected.username);
      if (wall.ok) setNotes(wall.notes ?? []);
      setStatus('留言已留下');
    } finally {
      setBusy(false);
    }
  }

  async function drop(username: string) {
    setBusy(true);
    try {
      const result = await removeFriend(token, username);
      if (result.ok) {
        setFriends(result.friends ?? []);
        if (selected?.username === username) {
          setSelected(null);
          setNotes([]);
        }
        setStatus('已删除好友');
      } else {
        setStatus(describe(result.error));
      }
    } finally {
      setBusy(false);
    }
  }

  const detail = selected
    ? {
        appearance: asRecord(selected.appearance),
        town: asRecord(selected.town),
        achievements: asRecord(selected.achievements),
      }
    : null;

  return (
    <div className="online-friends-block">
      <h3>好友</h3>
      <div className="online-friend-add">
        <input
          value={target}
          onChange={(event) => setTarget(event.target.value.toLowerCase())}
          placeholder="输入对方用户名"
          maxLength={20}
          aria-label="好友用户名"
        />
        <button className="secondary-button" onClick={() => void add()} disabled={busy}>
          添加好友
        </button>
      </div>

      {incoming.length > 0 && (
        <div className="online-friend-requests">
          <h4>收到的申请</h4>
          <ul>
            {incoming.map((request) => (
              <li key={request.username}>
                <span>{request.nickname}</span>
                <span className="online-handle">@{request.username}</span>
                <button
                  className="primary-button online-mini"
                  onClick={() => void respond(request.username, true)}
                  disabled={busy}
                >
                  接受
                </button>
                <button
                  className="secondary-button online-mini"
                  onClick={() => void respond(request.username, false)}
                  disabled={busy}
                >
                  拒绝
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {outgoing.length > 0 && (
        <p className="online-pending-note">
          等待对方同意：{outgoing.map((request) => request.nickname).join('、')}
        </p>
      )}

      {friends.length > 0 ? (
        <ul className="online-friend-list">
          {friends.map((friend) => (
            <li key={friend.username}>
              <button
                className="online-friend-card"
                onClick={() => void openDetail(friend.username)}
                aria-label={`查看 ${friend.nickname} 的数据`}
              >
                <strong>{friend.nickname}</strong>
                <span className="online-handle">Lv.{friend.level}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="online-pending-note">还没有好友，加一个试试。</p>
      )}

      {selected && detail && (
        <div className="online-visitor">
          <div className="online-visitor-head">
            <strong>{selected.nickname}</strong>
            <span className="online-handle">@{selected.username}</span>
            <button className="secondary-button online-mini" onClick={() => setSelected(null)}>
              收起
            </button>
          </div>
          <dl>
            <div>
              <dt>等级</dt>
              <dd>Lv.{selected.level}</dd>
            </div>
            <div>
              <dt>伙伴</dt>
              <dd>{selected.partner ?? '未选择'}</dd>
            </div>
            <div>
              <dt>地毯</dt>
              <dd>{readText(detail.appearance, 'scene') ?? '未选择'}</dd>
            </div>
            <div>
              <dt>所在区域</dt>
              <dd>{REGION_TEXT[readText(detail.town, 'region') ?? ''] ?? '未知'}</dd>
            </div>
            <div>
              <dt>远行纪念卡</dt>
              <dd>{readNumber(detail.town, 'souvenirs') ?? 0} 张</dd>
            </div>
            <div>
              <dt>成就</dt>
              <dd>
                {readNumber(detail.achievements, 'unlocked') ?? 0} /{' '}
                {readNumber(detail.achievements, 'total') ?? 0}
              </dd>
            </div>
            <div>
              <dt>图鉴</dt>
              <dd>{readNumber(detail.appearance, 'discovered') ?? 0} 件</dd>
            </div>
          </dl>
          <div className="online-notes">
            <h4>留言</h4>
            {notes.length > 0 ? (
              <ul>
                {notes.map((note) => (
                  <li key={`${note.author}-${note.createdAt}`}>
                    <span className="online-note-author">{note.nickname}</span>
                    <span>{note.content}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="online-pending-note">还没有留言，留一句打个招呼。</p>
            )}
            <div className="online-friend-add">
              <input
                value={noteText}
                onChange={(event) => setNoteText(event.target.value)}
                placeholder="留一句给 TA（最多 60 字）"
                maxLength={60}
                aria-label="留言内容"
              />
              <button
                className="secondary-button online-mini"
                onClick={() => void submitNote()}
                disabled={busy}
              >
                留言
              </button>
            </div>
          </div>
          <button
            className="secondary-button online-mini"
            onClick={() => void drop(selected.username)}
            disabled={busy}
          >
            删除好友
          </button>
        </div>
      )}

      {status && <p className="online-status">{status}</p>}
    </div>
  );
}
