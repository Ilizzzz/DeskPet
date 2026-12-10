import { spawn } from 'node:child_process';
import { app } from 'electron';
import { resolveInstallInfo, type ResolvedInstallInfo } from './install-info';

/** 读取当前安装形态；Squirrel 安装版才有 Update.exe。 */
export function currentInstallInfo(): ResolvedInstallInfo {
  return resolveInstallInfo({
    isPackaged: app.isPackaged,
    executablePath: process.execPath,
    version: app.getVersion(),
    userDataPath: app.getPath('userData'),
  });
}

/**
 * 卸载后清理残留：Squirrel 的 Update.exe 会删除程序主体，但可能留下 Update.exe 和
 * `.dead` 目录；这里在应用退出后用独立进程重试删除，避免“卸载完还留一个文件夹”。
 * 只在用户确认卸载后调用，路径均来自主进程自身解析结果。
 */
export function scheduleRemoval(paths: string[]): void {
  if (paths.length === 0) return;
  const list = paths.map((target) => `'${target.replaceAll("'", "''")}'`).join(', ');
  const script = [
    'Start-Sleep -Seconds 5',
    `$paths = @(${list})`,
    'for ($attempt = 0; $attempt -lt 30; $attempt++) {',
    '  $remaining = @($paths | Where-Object { Test-Path -LiteralPath $_ })',
    '  if ($remaining.Count -eq 0) { break }',
    '  foreach ($path in $remaining) {',
    '    try { Remove-Item -LiteralPath $path -Recurse -Force -ErrorAction Stop } catch {}',
    '  }',
    '  Start-Sleep -Seconds 1',
    '}',
  ].join('; ');
  try {
    const child = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-WindowStyle',
        'Hidden',
        '-ExecutionPolicy',
        'Bypass',
        '-Command',
        script,
      ],
      { detached: true, stdio: 'ignore', windowsHide: true },
    );
    child.unref();
  } catch (error) {
    console.error('无法启动卸载清理进程。', error);
  }
}
