import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

/**
 * 记录监听失败时的诊断信息，方便远程支持。
 *
 * 只写平台、架构、资源路径和错误栈，不记录任何按键内容。
 */
export function logInputFailure(error: unknown): string {
  const file = path.join(app.getPath('userData'), 'input-diagnostics.log');
  try {
    const header = [
      `time=${new Date().toISOString()}`,
      `version=${app.getVersion()}`,
      `platform=${process.platform}`,
      `arch=${process.arch}`,
      `packaged=${app.isPackaged}`,
      `resources=${process.resourcesPath}`,
      `userData=${app.getPath('userData')}`,
    ].join('\n');
    const detail = error instanceof Error ? (error.stack ?? error.message) : String(error);
    fs.appendFileSync(file, `${header}\nerror=${detail}\n\n`, 'utf8');
  } catch (logError) {
    console.error('无法写入监听诊断日志。', logError);
  }
  return file;
}
