import { dialog, ipcMain, shell, type BrowserWindow } from 'electron';
import { spawn } from 'node:child_process';
import { currentInstallInfo, scheduleRemoval } from '../uninstall';

export interface AppIpcContext {
  /** 只允许控制中心主框架调用的校验器，由主进程入口统一实现。 */
  verify(event: Electron.IpcMainInvokeEvent, args: unknown[]): void;
  dashboard(): BrowserWindow | undefined;
  clearLocalData(): void;
  /** 退出时机由入口决定：删除计划写入后还需给 Update.exe 留出启动时间。 */
  requestQuit(): void;
}

/**
 * 安装信息、打开目录与卸载相关 IPC。
 *
 * 删除顺序和退出时机留在主进程入口，这里只做参数校验与用户交互；
 * 卸载属于不可撤销操作，必须在使用系统卸载程序前二次确认。
 */
export function registerAppIpc(context: AppIpcContext): void {
  ipcMain.handle('app:install-info', (event, ...args: unknown[]) => {
    context.verify(event, args);
    return currentInstallInfo();
  });
  ipcMain.handle('app:open-folder', async (event, ...args: unknown[]) => {
    if (args.length !== 1 || (args[0] !== 'install' && args[0] !== 'userData'))
      throw new Error('无效的目录请求');
    context.verify(event, []);
    const info = currentInstallInfo();
    const target = args[0] === 'install' ? info.installPath : info.userDataPath;
    const error = await shell.openPath(target);
    if (error) throw new Error(`无法打开目录：${error}`);
  });
  ipcMain.handle('app:uninstall', (event, ...args: unknown[]) => {
    if (args.length !== 1 || typeof args[0] !== 'boolean') throw new Error('无效的卸载请求');
    context.verify(event, []);
    const clearData = args[0];
    const info = currentInstallInfo();
    if (info.kind === 'development') return 'development';
    if (info.kind === 'portable' || !info.updateExePath) return 'portable';
    const choice = dialog.showMessageBoxSync(context.dashboard()!, {
      type: 'warning',
      title: '卸载 DeskPet',
      message: '确定卸载 DeskPet？',
      detail: clearData
        ? '程序会被卸载，键鼠统计、成长、装扮、便签和设置都会被清除，且无法恢复。'
        : '程序会被卸载，但本地数据（等级、装扮、便签、设置等）会保留，重新安装后可继续使用。',
      buttons: ['取消', clearData ? '卸载并清除数据' : '卸载'],
      defaultId: 0,
      cancelId: 0,
      noLink: true,
    });
    if (choice !== 1) return 'cancelled';
    if (clearData) context.clearLocalData();
    try {
      // Squirrel 安装版在其安装根目录提供 Update.exe，卸载由它负责删除程序和快捷方式。
      const child = spawn(info.updateExePath, ['--uninstall'], {
        detached: true,
        stdio: 'ignore',
        cwd: info.installPath,
      });
      child.unref();
    } catch (error) {
      console.error('无法启动卸载程序。', error);
      dialog.showErrorBox(
        '卸载失败',
        '无法启动 Squirrel 卸载程序，请在 Windows“设置 → 应用 → 已安装的应用”中卸载 DeskPet。',
      );
      return 'failed';
    }
    // Update.exe 一般只删除 app-* 与快捷方式，这里彻底清掉安装目录；
    // 选择“卸载并清除数据”时同时删除用户数据目录。
    scheduleRemoval(clearData ? [info.installPath, info.userDataPath] : [info.installPath]);
    context.requestQuit();
    return 'started';
  });
}
