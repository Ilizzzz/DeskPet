import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BrowserWindow } from 'electron';
import { StatisticsStore } from '../../services/statistics/statistics-store';
const handlers = vi.hoisted(
  () => new Map<string, (event: Electron.IpcMainInvokeEvent, ...args: unknown[]) => unknown>(),
);
vi.mock('electron', () => ({
  ipcMain: {
    handle: (
      name: string,
      handler: (event: Electron.IpcMainInvokeEvent, ...args: unknown[]) => unknown,
    ) => handlers.set(name, handler),
  },
  Notification: class {
    static isSupported() {
      return false;
    }
  },
  BrowserWindow: class {},
}));
import { registerFeatureIpc } from './features';

afterEach(() => {
  vi.useRealTimers();
  handlers.clear();
});
describe('life IPC boundary', () => {
  it('rejects foreign windows, subframes and extra arguments before calling services', () => {
    vi.useFakeTimers();
    const store = new StatisticsStore(':memory:');
    try {
      const frame = {},
        contents = { mainFrame: frame };
      const dashboard = { webContents: contents } as unknown as BrowserWindow;
      registerFeatureIpc({
        store: () => store,
        dashboard: () => dashboard,
        pet: () => undefined,
        notify: vi.fn(),
      });
      const valid = {
        sender: contents,
        senderFrame: frame,
      } as unknown as Electron.IpcMainInvokeEvent;
      const cases: [string, unknown[]][] = [
        ['life:get', []],
        ['life:plant', [1, 'daisy']],
        ['life:water', [1]],
        ['life:harvest', [1]],
        ['life:fish-start', []],
        ['life:fish-catch', []],
        ['life:craft', ['sunflower_bouquet']],
        ['life:quest', ['habit']],
        ['habits:get', []],
        ['habits:create', ['散步']],
        ['habits:mark', [1, true]],
        ['habits:delete', [1]],
      ];
      for (const [channel, args] of cases) {
        const handler = handlers.get(channel)!;
        expect(() =>
          handler({ ...valid, sender: {} } as Electron.IpcMainInvokeEvent, ...args),
        ).toThrow('无效的请求');
        expect(() =>
          handler({ ...valid, senderFrame: {} } as Electron.IpcMainInvokeEvent, ...args),
        ).toThrow('无效的请求');
        expect(() => handler(valid, ...args, 'extra')).toThrow('无效的请求');
      }
      handlers.get('life:plant')!(valid, 1, 'daisy');
      expect(store.life.snapshot().plots[0].crop).toBe('daisy');
      expect(() => handlers.get('life:plant')!(valid, '1', 'daisy')).toThrow('地块');
      handlers.get('habits:create')!(valid, '散步');
      expect(store.habits.snapshot().habits).toHaveLength(1);
    } finally {
      store.close();
      vi.clearAllTimers();
    }
  });
});
