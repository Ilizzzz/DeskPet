import type { LifeSnapshot, LifeResult, HabitSnapshot } from './life';
import type { CommunitySnapshot, CommunityResult, HomeTheme } from './community';
import type { Note, NoteChange } from './note';
import type { FocusSnapshot } from './focus';
import type { Appearance, AppearanceChange } from './appearance';
import type { StatisticsSnapshot } from './statistics';
import type { ToolId, ToolState } from './tool';
import type { SedentarySettings, SedentarySnapshot } from './sedentary';
import type { DailySummary } from './summary';
import type { AppPreferenceChange, AppSettingsSnapshot } from './settings';
import type { AchievementState } from './achievement';
import type { CheckinStatus } from './checkin';
import type { AnniversaryView } from './anniversary';
import type { Countdown } from './countdown';
import type { Todo, TodoChange } from './todo';
import type { WaterSettings, WaterSnapshot } from './water';
import type { AppInstallInfo, UninstallStatus } from './app-install';
import type { PetActivityEvent, GachaOutcome } from './economy';
import type { AdventureClaim, AdventureSnapshot } from './adventure';
import type { CloudArchivePack } from './online';

/** 渲染进程可用的最小化平台能力集合，全部经 Preload 的 contextBridge 暴露。 */
export interface DesktopApi {
  getLife(): Promise<LifeSnapshot>;
  plantCrop(plot: number, crop: string): Promise<LifeResult>;
  waterCrop(plot: number): Promise<LifeResult>;
  harvestCrop(plot: number): Promise<LifeResult>;
  startFishing(): Promise<LifeResult>;
  catchFish(): Promise<LifeResult>;
  craftLifeItem(id: string): Promise<LifeResult>;
  claimDailyQuest(id: string): Promise<LifeResult>;
  getHabits(): Promise<HabitSnapshot>;
  createHabit(title: string): Promise<HabitSnapshot>;
  markHabit(id: number, done: boolean): Promise<HabitSnapshot>;
  deleteHabit(id: number): Promise<HabitSnapshot>;
  readonly platform: NodeJS.Platform;
  openDashboard(): Promise<void>;
  listNotes(): Promise<Note[]>;
  getNote(id: number): Promise<Note>;
  createNote(): Promise<Note[]>;
  saveNote(id: number, change: NoteChange): Promise<Note[]>;
  deleteNote(id: number): Promise<Note[]>;
  openNote(id: number): Promise<void>;
  getFocus(): Promise<FocusSnapshot>;
  startFocus(kind: 'focus' | 'break', minutes: number): Promise<FocusSnapshot>;
  pauseFocus(): Promise<FocusSnapshot>;
  resumeFocus(): Promise<FocusSnapshot>;
  stopFocus(): Promise<FocusSnapshot>;
  setFocusSound(enabled: boolean): Promise<FocusSnapshot>;
  getAppearance(): Promise<Appearance>;
  setAppearance(change: AppearanceChange): Promise<Appearance>;
  purchaseItem(itemId: string): Promise<Appearance>;
  dismantleItem(itemId: string, allowLast?: boolean): Promise<Appearance>;
  convertFragments(amount: number): Promise<Appearance>;
  setWishlist(itemId: string | null): Promise<Appearance>;
  /** 扭蛋机：消耗星星币随机获得一件装扮，重复装扮折算星光碎片。 */
  drawGacha(): Promise<GachaOutcome>;
  /** 春日部探险：派遣伙伴外出，限时归来后领取星星币、碎片或专属宝藏。 */
  travelCommunity(region: string): Promise<CommunitySnapshot>;
  collectCommunity(placeId: string): Promise<CommunityResult>;
  getCommunity(): Promise<CommunitySnapshot>;
  moveCommunity(x: number, y: number): Promise<CommunitySnapshot>;
  visitCommunity(placeId: string): Promise<CommunityResult>;
  /** 地点的专属动作：扣费、发奖、记忆与委托进度都由主进程校验后写入。 */
  actCommunity(placeId: string, actionId: string): Promise<CommunityResult>;
  /** 老朋友礼物：与居民熟悉 7 天后领取一次。 */
  claimCommunityGift(placeId: string): Promise<CommunityResult>;
  /** 集市每日货架：每天每件限购一次，扣星星币并写入生活材料。 */
  buyCommunityGood(entryId: string): Promise<CommunityResult>;
  /** 街头偶遇：走近当天出现的居民并打招呼。 */
  meetCommunity(): Promise<CommunityResult>;
  /** 三幕主线：按解锁顺序领取每幕奖励。 */
  claimCommunityStory(chapter: number): Promise<CommunityResult>;
  /** 小屋布置：三个位置各选一件家具。 */
  arrangeCommunityHome(slot: number, art: string): Promise<CommunitySnapshot>;
  claimCommunity(kind: 'daily' | 'pioneer' | 'traveler'): Promise<CommunityResult>;
  decorateCommunity(theme: HomeTheme): Promise<CommunitySnapshot>;
  getAdventure(): Promise<AdventureSnapshot>;
  startAdventure(characterId: string): Promise<AdventureSnapshot>;
  claimAdventure(): Promise<AdventureClaim>;
  listTools(): Promise<ToolState[]>;
  setToolEnabled(id: ToolId, enabled: boolean): Promise<ToolState[]>;
  getSedentary(): Promise<SedentarySnapshot>;
  configureSedentary(settings: SedentarySettings): Promise<SedentarySnapshot>;
  snoozeSedentary(minutes: number): Promise<SedentarySnapshot>;
  resetSedentary(): Promise<SedentarySnapshot>;
  getDailySummary(): Promise<DailySummary>;
  getCheckin(): Promise<CheckinStatus>;
  checkIn(): Promise<CheckinStatus>;
  listAchievements(): Promise<AchievementState[]>;
  claimAchievement(id: string): Promise<AchievementState[]>;
  listTodos(): Promise<Todo[]>;
  createTodo(content: string): Promise<Todo[]>;
  updateTodo(id: number, change: TodoChange): Promise<Todo[]>;
  deleteTodo(id: number): Promise<Todo[]>;
  listCountdowns(): Promise<Countdown[]>;
  createCountdown(label: string, minutes: number): Promise<Countdown[]>;
  deleteCountdown(id: number): Promise<Countdown[]>;
  listAnniversaries(): Promise<AnniversaryView[]>;
  createAnniversary(title: string, date: string, repeatYearly: boolean): Promise<AnniversaryView[]>;
  deleteAnniversary(id: number): Promise<AnniversaryView[]>;
  getWater(): Promise<WaterSnapshot>;
  configureWater(settings: WaterSettings): Promise<WaterSnapshot>;
  drinkWater(): Promise<WaterSnapshot>;
  getAppSettings(): Promise<AppSettingsSnapshot>;
  updateAppPreference(change: AppPreferenceChange): Promise<AppSettingsSnapshot>;
  setInputTracking(enabled: boolean): Promise<AppSettingsSnapshot>;
  resetAllData(): Promise<boolean>;
  getStatistics(): Promise<StatisticsSnapshot>;
  clearStatistics(): Promise<boolean>;
  exportStatistics(): Promise<boolean>;
  /** 桌宠拖动由主进程跟踪光标完成，避免拖拽与点击事件互相抢焦点。 */
  beginPetDrag(): Promise<void>;
  endPetDrag(): Promise<void>;
  openPetMenu(): Promise<void>;
  onPetActivity(listener: (event: PetActivityEvent) => void): () => void;
  getAppInstallInfo(): Promise<AppInstallInfo>;
  openAppFolder(target: 'install' | 'userData'): Promise<void>;
  /** 仅安装版可用；主进程负责确认对话框和调用 Squirrel Update.exe。 */
  uninstallApp(clearData: boolean): Promise<UninstallStatus>;
  /** 云存档：导出整份本地存档，供渲染进程上传；主进程不接触网络与账号。 */
  exportArchive(): Promise<CloudArchivePack>;
  /** 云存档：用下载的存档整份替换本地数据库，会保留 pre-cloud 备份。 */
  importArchive(archive: string): Promise<boolean>;
}
