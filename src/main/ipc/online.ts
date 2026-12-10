import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { gunzipSync, gzipSync } from 'node:zlib';
import { ipcMain } from 'electron';
import type { CloudArchivePack } from '../../shared/types/online';

/** 存档容器魔数，用来拒收非本应用产生的数据。 */
const ARCHIVE_MAGIC = 'DESKPET-ARCHIVE-1';
/** 解压后上限，避免异常数据撑爆内存。 */
const MAX_ARCHIVE_BYTES = 64 * 1024 * 1024;
/** SQLite 文件头，用来拒绝伪装成存档的文件。 */
const SQLITE_HEADER = 'SQLite format 3\u0000';

export interface OnlineIpcContext {
  /** 只允许控制中心主框架调用的校验器，由主进程入口统一实现。 */
  verify(event: Electron.IpcMainInvokeEvent, args: unknown[]): void;
  /** 把当前数据库导出为一致性快照；目标文件必须不存在。 */
  snapshotTo(target: string): void;
  /** 关闭连接、备份现有存档并用指定文件替换，随后重新打开数据库。 */
  replaceDatabase(file: string): void;
}

/**
 * 云存档的本地侧 IPC：只负责把整份数据库打包成可上传的字符串，以及把云端存档写回本地。
 *
 * 全部网络请求都在渲染进程完成，主进程不接触云端，也不持有账号凭据。
 * 导入属于不可撤销的数据替换，保留 pre-cloud 备份以便找回。
 */
export function registerOnlineIpc(context: OnlineIpcContext): void {
  ipcMain.handle('online:export-archive', async (event, ...args: unknown[]) => {
    context.verify(event, args);
    const target = join(tmpdir(), `deskpet-cloud-export-${Date.now()}.sqlite`);
    try {
      context.snapshotTo(target);
      const raw = readFileSync(target);
      const packed = gzipSync(raw, { level: 9 });
      return {
        archive: `${ARCHIVE_MAGIC}:${packed.toString('base64')}`,
        bytes: raw.length,
        packedBytes: packed.length,
      } satisfies CloudArchivePack;
    } finally {
      rmSync(target, { force: true });
    }
  });

  ipcMain.handle('online:import-archive', async (event, ...args: unknown[]) => {
    if (args.length !== 1 || typeof args[0] !== 'string') throw new Error('无效的存档数据');
    context.verify(event, []);
    const archive = args[0];
    if (!archive.startsWith(`${ARCHIVE_MAGIC}:`)) throw new Error('存档格式不正确');
    const raw = gunzipSync(Buffer.from(archive.slice(ARCHIVE_MAGIC.length + 1), 'base64'), {
      maxOutputLength: MAX_ARCHIVE_BYTES,
    });
    if (
      raw.length < SQLITE_HEADER.length ||
      raw.subarray(0, SQLITE_HEADER.length).toString('latin1') !== SQLITE_HEADER
    )
      throw new Error('存档内容不是有效的数据库');
    const staged = join(tmpdir(), `deskpet-cloud-import-${Date.now()}.sqlite`);
    writeFileSync(staged, raw);
    try {
      // 先用只读连接确认存档可打开且完整，再替换真实存档。
      const probe = new DatabaseSync(staged, { readOnly: true });
      const result = probe.prepare('PRAGMA integrity_check').get() as { integrity_check?: string };
      probe.close();
      if (result.integrity_check !== 'ok') throw new Error('存档完整性校验失败');
      context.replaceDatabase(staged);
      return true;
    } finally {
      rmSync(staged, { force: true });
    }
  });
}
