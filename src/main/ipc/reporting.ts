import { dialog, ipcMain, type BrowserWindow } from 'electron';
import fs from 'node:fs';
import type { StatisticsStore } from '../../services/statistics/statistics-store';

export interface ReportingIpcContext {
  store(): StatisticsStore;
  /** 只允许控制中心主框架调用的校验器，由主进程入口统一实现。 */
  verify(event: Electron.IpcMainInvokeEvent, args: unknown[]): void;
  /** 写入前先把内存中待落库的批次刷进数据库。 */
  flush(): void;
  dashboard(): BrowserWindow | undefined;
}

/**
 * 今日总结与统计的查询、清除和导出。
 *
 * 导出由主进程拼装 CSV 并直接写盘，渲染进程只拿到成功与否，避免开放文件句柄；
 * 清除只删除每日统计，成长、掉落进度和背包不在此处处理。
 */
export function registerReportingIpc(context: ReportingIpcContext): void {
  ipcMain.handle('summary:get', (event, ...args: unknown[]) => {
    context.verify(event, args);
    context.flush();
    return context.store().summary.get();
  });
  ipcMain.handle('statistics:get', (event, ...args: unknown[]) => {
    context.verify(event, args);
    context.flush();
    return context.store().snapshot();
  });
  ipcMain.handle('statistics:clear', (event, ...args: unknown[]) => {
    context.verify(event, args);
    const choice = dialog.showMessageBoxSync(context.dashboard()!, {
      type: 'warning',
      message: '清除全部键鼠统计？',
      detail: '此操作无法撤销；成长、装扮掉落进度和背包不会被清除。',
      buttons: ['取消', '清除'],
      defaultId: 0,
      cancelId: 0,
    });
    if (choice !== 1) return false;
    context.flush();
    context.store().clear();
    return true;
  });
  ipcMain.handle('statistics:export', (event, ...args: unknown[]) => {
    context.verify(event, args);
    context.flush();
    const file = dialog.showSaveDialogSync(context.dashboard()!, {
      title: '导出统计数据',
      defaultPath: 'deskpet-statistics.csv',
      filters: [{ name: 'CSV', extensions: ['csv'] }],
    });
    if (!file) return false;
    const rows = context
      .store()
      .all()
      .map(
        (row) =>
          `${row.date},${row.keyboardCount},${row.mouseCount},${row.activeSeconds.toFixed(1)}`,
      );
    fs.writeFileSync(
      file,
      '\ufeffdate,keyboard_count,mouse_count,active_seconds\r\n' + rows.join('\r\n') + '\r\n',
      'utf8',
    );
    return true;
  });
}
