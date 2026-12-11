import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWorkBuddyCloud } from './vendor/index.js';

/**
 * DeskPet 云存档只读管理页。
 *
 * 为什么要有这一层：云数据平面按来源校验，发布出来的站点域名与云服务应用不同域，
 * 浏览器直连会被跨域拦掉。因此由本服务在服务端调用云端函数，页面只与本服务同域通信，
 * 浏览器既不接触 publishableKey 的调用细节，也没有跨域问题。
 */

const root = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);

const cloud = createWorkBuddyCloud({
  endpoint: 'https://deskpet-online.app.workbuddy.host',
  oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
  publishableKey: 'wbpk_J9M48ndCBc29JEkfoNiMQD_NCkcsfABf4ADCklVmSQQhM56on4ij42a',
});

async function rpc(fn, params) {
  const { data, error } = await cloud.database.rpc(fn, params);
  if (error) throw new Error(error.message || '云端请求失败');
  return data;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 8192) throw new Error('请求体过大');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

// 登录尝试限速：同一来源 60 秒内最多 8 次，避免公网被逐个试密码。
const attempts = new Map();

function blocked(key) {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((time) => now - time < 60_000);
  attempts.set(key, recent);
  return recent.length >= 8;
}

function record(key) {
  const recent = attempts.get(key) ?? [];
  recent.push(Date.now());
  attempts.set(key, recent);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  try {
    if (url.pathname === '/api/login' && req.method === 'POST') {
      const key = req.socket.remoteAddress ?? 'unknown';
      if (blocked(key)) return sendJson(res, 429, { ok: false, error: '尝试过于频繁，请稍后再试' });

      const raw = await readBody(req);
      const { username, password } = JSON.parse(raw || '{}');
      if (typeof username !== 'string' || typeof password !== 'string')
        return sendJson(res, 400, { ok: false, error: '缺少账号或密码' });

      record(key);
      const login = await rpc('pet_login', {
        p_username: username.trim().toLowerCase(),
        p_password: password,
      });
      if (!login.ok) return sendJson(res, 200, { ok: false, error: login.error });

      // 只有管理员能进入后台，非管理员账号直接拒掉。
      const view = await rpc('pet_admin_overview', { p_token: login.token });
      if (!view.ok) return sendJson(res, 200, { ok: false, error: view.error });

      return sendJson(res, 200, { ok: true, token: login.token, nickname: login.nickname });
    }

    if (url.pathname === '/api/overview' && req.method === 'GET') {
      const header = req.headers['x-session-token'];
      const token = typeof header === 'string' ? header : url.searchParams.get('token');
      if (typeof token !== 'string' || token.length < 16)
        return sendJson(res, 401, { ok: false, error: 'not_signed_in' });
      return sendJson(res, 200, await rpc('pet_admin_overview', { p_token: token }));
    }

    const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
    const relative = normalize(pathname).replace(/^(\.\.[/\\])+/, '');
    const file = join(root, relative);
    if (!file.startsWith(root)) return sendJson(res, 403, { ok: false, error: 'forbidden' });

    const content = await readFile(file);
    res.writeHead(200, {
      'content-type': MIME[extname(file)] ?? 'application/octet-stream',
      'cache-control': 'no-cache',
    });
    res.end(content);
  } catch (error) {
    const message = error instanceof Error ? error.message : '服务异常';
    if (message.includes('ENOENT')) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    sendJson(res, 500, { ok: false, error: message });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`deskpet admin listening on ${PORT}`);
});
