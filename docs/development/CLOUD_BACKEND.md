# 云端后端（DashPet 云存档与好友）

联机能力使用 WorkBuddy 云服务，数据库是托管的 PostgreSQL。**云端状态不进代码仓库**，
这份文档是唯一来源：重建环境时按 §2、§3 重跑即可。

## 1. 环境

| 项       | 值                                                                    |
| -------- | --------------------------------------------------------------------- |
| 应用     | `wbapp_J9M48ndCBc29JEkfoNiMQD`（DeskPet 联机）                        |
| 域名前缀 | `deskpet-online`（创建时确定，不可改）                                |
| endpoint | `https://deskpet-online.app.workbuddy.host`                           |
| 公开配置 | 写在 `src/shared/constants/cloud.ts`，只含 endpoint 与 publishableKey |

publishableKey 只标识应用、本身不含权限，服务端按 Origin 归属校验。密钥永不进入前端。

## 2. 表

| 表             | 用途                                         | 客户端权限  |
| -------------- | -------------------------------------------- | ----------- |
| `accounts`     | 用户名、`crypt` 密码哈希、昵称               | 全部 REVOKE |
| `sessions`     | 会话令牌，30 天过期                          | 全部 REVOKE |
| `pet_saves`    | 每人一份整档（`payload` 内的 gzip+base64）   | 全部 REVOKE |
| `pet_profiles` | 好友可见的展示投影                           | 全部 REVOKE |
| `friendships`  | 好友关系，`pending` / `accepted` / `blocked` | 全部 REVOKE |
| `friend_notes` | 好友留言，1–60 字                            | 全部 REVOKE |

以上各表都不给 `anon` / `authenticated` 任何直接读写权限，客户端只能调用下面的函数。
实测直接 `from('accounts').select()` 与 `from('pet_saves').select()` 均返回 401
（`DATABASE_42501`）。

密码哈希使用 pgcrypto：

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
-- 注册
crypt(p_password, gen_salt('bf'))
-- 校验
crypt(p_password, password_hash) = password_hash
```

## 3. 函数

全部为 `SECURITY DEFINER` + `SET search_path = public`，身份由 `pet_auth(p_token)` 判定。
`pet_auth` 只允许内部调用，不授予客户端。

| 函数                                                | 作用                                          | 主要错误码                                          |
| --------------------------------------------------- | --------------------------------------------- | --------------------------------------------------- |
| `pet_register(username, password, nickname)`        | 注册，用户名 `^[a-z0-9_]{3,20}$`，密码 ≥ 6 位 | `invalid_username` `weak_password` `username_taken` |
| `pet_login(username, password)`                     | 校验密码并签发令牌                            | `bad_credentials`                                   |
| `pet_logout(token)`                                 | 删除会话                                      | —                                                   |
| `pet_save(token, payload, schema_version, profile)` | 覆盖存档同时刷新展示投影                      | `not_signed_in` `empty_payload`                     |
| `pet_load(token)`                                   | 取回本人存档                                  | `not_signed_in`                                     |
| `pet_profile(token, target)`                        | 看某人展示数据，**要求本人或已接受好友**      | `not_signed_in` `not_found` `not_friend`            |
| `pet_friends(token)`                                | 已接受好友的展示数据列表                      | `not_signed_in`                                     |
| `pet_friend_request(token, target)`                 | 发申请；对方已申请过则直接成为好友            | `invalid_target` `no_such_user` `blocked`           |
| `pet_friend_respond(token, from, accept)`           | 接受或拒绝收到的申请                          | `not_signed_in` `no_request`                        |
| `pet_friend_pending(token)`                         | 收到与发出的待处理申请                        | `not_signed_in`                                     |
| `pet_friend_remove(token, target)`                  | 删除好友关系                                  | `not_signed_in`                                     |
| `pet_note_leave(token, target, content)`            | 给好友留言，裁剪空格，超长截到 60 字          | `invalid_target` `empty_content` `not_friend`       |
| `pet_note_list(token, target)`                      | 读取某人墙上最近 20 条留言，本人或好友可读    | `not_signed_in` `not_friend`                        |

授权：

```sql
REVOKE EXECUTE ON FUNCTION pet_auth(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION
  pet_register(text, text, text),
  pet_login(text, text),
  pet_logout(text),
  pet_save(text, jsonb, integer, jsonb),
  pet_load(text),
  pet_profile(text, text),
  pet_friends(text),
  pet_friend_request(text, text),
  pet_friend_respond(text, text, boolean),
  pet_friend_pending(text),
  pet_friend_remove(text, text),
  pet_note_leave(text, text, text),
  pet_note_list(text, text)
TO anon, authenticated;
```

## 4. 存档形态

存档不走逐表迁移，而是整份 SQLite 快照，因此 `DeskPet.md` 里的 48 张表、迁移机制与
IPC 边界都不需要改。

- 导出：`VACUUM INTO` 生成一致性快照 → gzip（level 9）→ base64，前缀 `DESKPET-ARCHIVE-1:`
- 导入：校验魔数与 SQLite 文件头 → 只读连接跑 `PRAGMA integrity_check` → 关闭当前连接 →
  备份 `pre-cloud-<时间戳>.sqlite` → 删除 `-wal` / `-shm` → 替换 → 重新打开
- 实测 860 KB → 131 KB（6.6×），往返 SHA-256 一致

`payload` 形如 `{ "archive": "DESKPET-ARCHIVE-1:..." }`；`schema_version` 仅作记录，
真正的版本号在 SQLite 文件的 `user_version` 里。

## 5. 展示投影

好友只能看到 `pet_profiles`，完整存档只有本人可读。上传时由渲染进程汇总：

| 字段                                             | 来源                                   |
| ------------------------------------------------ | -------------------------------------- |
| `level`                                          | `desktopApi.getDailySummary()`         |
| `partner`                                        | `desktopApi.getAppearance().character` |
| `appearance.scene` / `.equipped` / `.discovered` | 同一份外观快照                         |
| `town.region` / `.souvenirs` / `.homeTheme`      | `desktopApi.getCommunity()`            |
| `achievements.unlocked` / `.total`               | `desktopApi.listAchievements()`        |

## 6. 已验证的行为

- `file://`（打包后）与 `http://localhost`（开发）两种 Origin 均可读写云数据库，
  `isSecureContext`、`crypto.subtle`、`localStorage` 均可用
- 注册、错误密码、登录、上传、读回、伪造令牌逐项通过
- 好友链路：申请 → 待处理 → 接受 → 双方列表 → 查看访客数据 → 删除
- 边界：加自己 `invalid_target`、加不存在的人 `no_such_user`、有存档但非好友 `not_friend`
- 留言：好友之间可写可读，空白内容 `empty_content`，超长自动截到 60 字；
  非好友留言或读取均 `not_friend`，给自己留言 `invalid_target`

## 7. 未做

- 好友的实时互动（留言、排行榜、串门动画），目前只有数据查看
- 密码找回（无邮箱/短信，忘了只能重建账号）
- 登录频率限制与防爆破
