import type { ItemRarity } from './appearance';

export interface DropPoolEntry {
  itemId: string;
  weight: number;
}

export interface DropEvent {
  id: number;
  itemId: string;
  createdAt: number;
}

export interface DropProgress {
  keyboardRemainder: number;
  keyboardPerDrop: number;
  latestDrop: DropEvent | null;
}

export interface ItemEconomy {
  itemId: string;
  rarity: ItemRarity;
  price: number;
  dismantleValue: number;
  source: 'starter' | 'drop' | 'shop' | 'milestone';
  milestoneLevel?: number;
}

export interface PetActivityEvent {
  keyboard: number;
  mouse: number;
  drops: DropEvent[];
  edge?: 'free' | 'bottom' | 'left' | 'right';
  animationsEnabled?: boolean;
  inputReactionsEnabled?: boolean;
}

/** 扭蛋结果：重复装扮会折算为星光碎片。 */
export interface GachaResult {
  itemId: string;
  name: string;
  rarity: ItemRarity;
  duplicate: boolean;
  fragmentsAwarded: number;
}

export interface GachaOutcome {
  result: GachaResult;
  appearance: import('./appearance').Appearance;
}
