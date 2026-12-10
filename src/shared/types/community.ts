export interface MapPoint {
  x: number;
  y: number;
}
export type HomeTheme = 'mint' | 'peach' | 'night';
export type CommunityRegion = 'town' | 'forest' | 'harbor';

/** 熟悉度由累计拜访天数决定，只影响台词分档与关系出口。 */
export type Familiarity = 'stranger' | 'familiar' | 'old';

/** 居民对玩家上一次动作的记忆；只保存动作标识，文案由目录提供。 */
export interface CommunityMemory {
  placeId: string;
  actionId: string;
  date: string;
  count: number;
}

/** 今日委托：按日期确定性抽取，完成判定来自当日动作记录。 */
export interface CommunityQuest {
  id: string;
  placeId: string;
  actionId: string;
  title: string;
  reward: number;
  done: boolean;
}

/** 街上偶遇的居民：位置随小时段变化，每天首次打招呼有奖励。 */
export interface StreetResident {
  placeId: string;
  name: string;
  character: string;
  x: number;
  y: number;
}

/** 三幕主线：条件由既有进度推导，不额外记录玩家行为。 */
export type StoryRequirementKind = 'visits' | 'souvenirs' | 'actions' | 'gifts';

export interface CommunityStoryChapter {
  id: number;
  title: string;
  goal: string;
  requirement: { kind: StoryRequirementKind; target: number; text: string };
  coins: number;
  progress: number;
  unlocked: boolean;
  claimed: boolean;
}

/** 集市货架条目；`purchased` 表示今天这件已经买过。 */
export interface CommunityShopGood {
  materialId: string;
  label: string;
  cost: number;
  purchased: boolean;
}

export interface CommunitySnapshot {
  region: CommunityRegion;
  souvenirs: string[];
  travelerClaimed: boolean;
  position: MapPoint;
  homeTheme: HomeTheme;
  visits: { placeId: string; days: number; visitedToday: boolean }[];
  dailyVisits: number;
  dailyClaimed: boolean;
  pioneerClaimed: boolean;
  balance: number;
  memories: CommunityMemory[];
  quests: CommunityQuest[];
  questsDone: number;
  shop: CommunityShopGood[];
  giftsClaimed: string[];
  explored: string[];
  street: StreetResident | null;
  metToday: boolean;
  story: CommunityStoryChapter[];
  home: { slot: number; art: string }[];
}
export interface CommunityResult {
  snapshot: CommunitySnapshot;
  message: string;
}
