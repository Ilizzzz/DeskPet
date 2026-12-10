/** 春日部探险：伙伴外出探险、限时归来并带回奖励。 */

export type AdventureRewardKind = 'coins' | 'fragments' | 'treasure';

export interface AdventureReward {
  kind: AdventureRewardKind;
  /** 星星币/碎片数量；宝藏奖励固定为 1。 */
  amount: number;
  treasureId: string | null;
  label: string;
}

export interface AdventureRun {
  id: number;
  characterId: string;
  characterName: string;
  startedAt: number;
  endsAt: number;
  status: 'active' | 'ready' | 'claimed';
}

export interface AdventureTreasureView {
  id: string;
  name: string;
  description: string;
  asset: string;
  obtained: boolean;
  obtainedAt: number | null;
}

export interface AdventureSnapshot {
  run: AdventureRun | null;
  treasures: AdventureTreasureView[];
  treasuresOwned: number;
  treasuresTotal: number;
}

export interface AdventureClaim {
  reward: AdventureReward;
  snapshot: AdventureSnapshot;
}
