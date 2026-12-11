# DeskPet 云存档管理页

只读后台，用于查看云端账号、存档与好友留言。

访问地址（需分享码）：`https://deskpet-admin.app.workbuddy.host/?sharecode=4HB2NCR4FN`
管理员账号：`admin` / `123456`

## 为什么不是一个纯静态页

云数据平面按来源校验，站点域名（`deskpet-admin`）与云服务应用域名（`deskpet-online`）不同，
浏览器直连会被跨域拦掉（表现为 `TypeError: Failed to fetch`）。

因此这里是一个 Node 服务：浏览器只与本服务同域通信，由服务端调用云端函数。
好处是浏览器既不接触凭据，也没有跨域问题；代价是页面本身无法纯静态托管。

## 本地运行

```bash
cd admin
PORT=3100 node server.js
```

然后打开 `http://localhost:3100`。

## 目录

| 文件         | 说明                                                            |
| ------------ | --------------------------------------------------------------- |
| `server.js`  | HTTP 服务：`/api/login`、`/api/overview` 与静态文件             |
| `index.html` | 单文件页面，原生 JS，无构建步骤                                 |
| `vendor/`    | `@tencent-ai/workbuddy-cloud-sdk` 的 `lib` 产物副本，零外部依赖 |

`vendor` 是 SDK 的运行时副本，不在 `package.json` 里声明依赖，因此部署时不需要联网安装。

**它不进版本库**：SDK 产物里含有内置的小程序 AppID 常量，公开仓库会被 secret scanning 误报。
从仓库克隆后需要先复制一份再部署：

```bash
mkdir -p admin/vendor
cp ../node_modules/@tencent-ai/workbuddy-cloud-sdk/lib/index.js admin/vendor/
cp ../node_modules/@tencent-ai/workbuddy-cloud-sdk/lib/chunk-*.js admin/vendor/
```

## 安全边界

- 只读：不提供任何写入或删除接口，即使密码外泄也不会损坏数据
- 登录由云端 `pet_login` 校验，服务端再确认账号具备管理员标记，非管理员直接拒绝
- 同一来源 60 秒内最多尝试 8 次，超出返回 429
- 页面不含密码，也不含可直接调用的云端凭据
- 分享码由站点平台管理，属于访问入口的第二道门槛

## 已知限制

- 密码为弱口令，只适合本人使用；如需多人使用应改为独立账号体系
- 分享码失效后链接不可访问，需在应用管理里重新获取
