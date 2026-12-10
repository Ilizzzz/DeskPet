import { beforeEach, describe, expect, it, vi } from 'vitest';
const exposeInMainWorld = vi.hoisted(() => vi.fn());
const invoke = vi.hoisted(() => vi.fn());
vi.mock('electron', () => ({
  contextBridge: { exposeInMainWorld },
  ipcRenderer: { invoke, on: vi.fn(), removeListener: vi.fn() },
}));
describe('preload bridge', () => {
  beforeEach(() => {
    vi.resetModules();
    exposeInMainWorld.mockClear();
    invoke.mockClear();
  });
  it('exposes only fixed desktop operations', async () => {
    await import('./index');
    const api = exposeInMainWorld.mock.calls[0][1];
    expect(Object.keys(api).sort()).toEqual(
      [
        'getLife',
        'plantCrop',
        'waterCrop',
        'harvestCrop',
        'startFishing',
        'catchFish',
        'craftLifeItem',
        'claimDailyQuest',
        'getHabits',
        'createHabit',
        'markHabit',
        'deleteHabit',
        'beginPetDrag',
        'checkIn',
        'claimAchievement',
        'claimCommunity',
        'claimAdventure',
        'clearStatistics',
        'configureSedentary',
        'configureWater',
        'convertFragments',
        'createAnniversary',
        'createCountdown',
        'createNote',
        'createTodo',
        'decorateCommunity',
        'deleteAnniversary',
        'deleteCountdown',
        'deleteNote',
        'deleteTodo',
        'dismantleItem',
        'drawGacha',
        'drinkWater',
        'endPetDrag',
        'exportStatistics',
        'getAdventure',
        'getAppInstallInfo',
        'getAppSettings',
        'getAppearance',
        'getCheckin',
        'getCommunity',
        'travelCommunity',
        'collectCommunity',
        'getDailySummary',
        'getFocus',
        'getNote',
        'getSedentary',
        'getStatistics',
        'getWater',
        'listAchievements',
        'listAnniversaries',
        'listCountdowns',
        'listNotes',
        'listTodos',
        'listTools',
        'moveCommunity',
        'onPetActivity',
        'openAppFolder',
        'openDashboard',
        'openNote',
        'openPetMenu',
        'pauseFocus',
        'platform',
        'purchaseItem',
        'resetAllData',
        'resetSedentary',
        'resumeFocus',
        'saveNote',
        'setAppearance',
        'setFocusSound',
        'setInputTracking',
        'setToolEnabled',
        'setWishlist',
        'snoozeSedentary',
        'startAdventure',
        'startFocus',
        'stopFocus',
        'uninstallApp',
        'updateAppPreference',
        'visitCommunity',
        'updateTodo',
      ].sort(),
    );
    api.getStatistics();
    api.clearStatistics();
    api.exportStatistics();
    expect(invoke.mock.calls).toEqual([
      ['statistics:get'],
      ['statistics:clear'],
      ['statistics:export'],
    ]);
  });
});
