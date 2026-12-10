import type { ItemAdjustment, ItemSlot } from '../../shared/types/appearance';

// 饰品锚点以角色 256×256 原始画布为坐标，渲染时按显示尺寸等比缩放。
// V2 使用全角色合成预览逐个校准；基础锚点负责角色差异，ITEM_PLACEMENTS 负责单件造型差异。
// 负的 left/top 表示饰品允许超出立绘画布，渲染容器不得裁剪溢出。
export interface ItemAnchor {
  left: number;
  top: number;
  /** 饰品显示宽度（256 画布单位）。 */
  width: number;
  rotate?: number;
  flip?: boolean;
}

export type CharacterAnchors = {
  head: ItemAnchor;
  neck: ItemAnchor;
  face: ItemAnchor;
  hand: ItemAnchor;
  back: ItemAnchor;
};

export const ANCHORS: Readonly<Record<string, CharacterAnchors>> = {
  cat: {
    head: { left: 50, top: -5, width: 105 },
    neck: { left: 78, top: 105, width: 70 },
    face: { left: 50, top: 30, width: 85 },
    hand: { left: 140, top: 130, width: 75 },
    back: { left: 120, top: 80, width: 120 },
  },
  math_master: {
    head: { left: 88, top: 4, width: 80 },
    neck: { left: 101, top: 84, width: 55 },
    face: { left: 98, top: 42, width: 60 },
    hand: { left: 160, top: 132, width: 55 },
    back: { left: 118, top: 94, width: 108 },
  },
  dog: {
    head: { left: 55, top: -5, width: 105 },
    neck: { left: 78, top: 105, width: 70 },
    face: { left: 58, top: 30, width: 85 },
    hand: { left: 140, top: 135, width: 75 },
    back: { left: 120, top: 80, width: 120 },
  },
  rabbit: {
    head: { left: 70, top: 65, width: 85 },
    neck: { left: 78, top: 130, width: 65 },
    face: { left: 65, top: 75, width: 75 },
    hand: { left: 135, top: 150, width: 70 },
    back: { left: 125, top: 95, width: 110 },
  },
  penguin: {
    head: { left: 65, top: -10, width: 115 },
    neck: { left: 82, top: 105, width: 85 },
    face: { left: 65, top: 30, width: 105 },
    hand: { left: 150, top: 145, width: 70 },
    back: { left: 60, top: 75, width: 135 },
  },
  tiger: {
    head: { left: 52, top: -5, width: 100 },
    neck: { left: 76, top: 105, width: 68 },
    face: { left: 52, top: 30, width: 80 },
    hand: { left: 140, top: 135, width: 75 },
    back: { left: 120, top: 80, width: 115 },
  },
  turtle: {
    head: { left: 20, top: 10, width: 100 },
    neck: { left: 60, top: 120, width: 65 },
    face: { left: 30, top: 52, width: 80 },
    hand: { left: 150, top: 145, width: 70 },
    back: { left: 120, top: 80, width: 110 },
  },
  hedgehog: {
    head: { left: 55, top: 30, width: 90 },
    neck: { left: 82, top: 125, width: 65 },
    face: { left: 58, top: 55, width: 75 },
    hand: { left: 145, top: 150, width: 65 },
    back: { left: 125, top: 85, width: 115 },
  },
  chipmunk: {
    head: { left: 45, top: -5, width: 105 },
    neck: { left: 72, top: 105, width: 65 },
    face: { left: 45, top: 30, width: 80 },
    hand: { left: 135, top: 135, width: 70 },
    back: { left: 125, top: 80, width: 115 },
  },
  // V3 蜡笔小新伙伴：立绘占满 256 画布，锚点按实测比例手工校准。
  shin_chan: {
    head: { left: 52, top: -2, width: 150 },
    neck: { left: 88, top: 118, width: 80 },
    face: { left: 80, top: 52, width: 96 },
    hand: { left: 168, top: 150, width: 70 },
    back: { left: 58, top: 95, width: 140 },
  },
  yellow_shin: {
    head: { left: 68, top: 10, width: 120 },
    neck: { left: 88, top: 126, width: 62 },
    face: { left: 78, top: 52, width: 92 },
    hand: { left: 168, top: 168, width: 58 },
    back: { left: 70, top: 102, width: 118 },
  },
  smile_shin: {
    head: { left: 58, top: 6, width: 140 },
    neck: { left: 92, top: 128, width: 68 },
    face: { left: 76, top: 54, width: 100 },
    hand: { left: 172, top: 166, width: 62 },
    back: { left: 64, top: 104, width: 128 },
  },
  chicken_shin: {
    head: { left: 56, top: 32, width: 144 },
    neck: { left: 96, top: 146, width: 64 },
    face: { left: 76, top: 74, width: 106 },
    hand: { left: 170, top: 168, width: 60 },
    back: { left: 62, top: 118, width: 132 },
  },
  shiro: {
    head: { left: 53, top: 12, width: 150 },
    neck: { left: 93, top: 148, width: 70 },
    face: { left: 70, top: 62, width: 112 },
    hand: { left: 172, top: 170, width: 60 },
    back: { left: 70, top: 112, width: 130 },
  },
  pixel_shin: {
    head: { left: 80, top: 18, width: 100 },
    neck: { left: 96, top: 108, width: 74 },
    face: { left: 96, top: 44, width: 78 },
    hand: { left: 30, top: 98, width: 62 },
    back: { left: 62, top: 88, width: 116 },
  },
};

interface ItemPlacement {
  scale?: number;
  /** 相对基础锚点宽度的偏移。 */
  x?: number;
  y?: number;
}

const ITEM_PLACEMENTS: Readonly<Record<string, ItemPlacement>> = {
  flower_crown: { scale: 0.9, y: 0.16 },
  headphone_music: { scale: 1.05, y: 0.12 },
  crown_gold: { scale: 0.82, y: 0.2 },
  cap_graduate: { scale: 1.05, y: -0.04 },
  scarf_red: { scale: 1.25, y: -0.08 },
  bell_collar: { scale: 0.82, y: 0.08 },
  ribbon_pink: { scale: 0.9, y: 0.04 },
  tie_necktie: { scale: 0.86, y: 0.1 },
  ribbon_reminder: { scale: 0.9, y: 0.04 },
  collar_starlight: { scale: 0.85 },
  goggles_sky: { scale: 1.08 },
  monocle_moon: { scale: 0.66, x: 0.22 },
  balloon_red: { scale: 0.92, y: -0.1 },
  wand_magic: { scale: 0.82 },
  crystal_ball: { scale: 0.9 },
  lantern_star: { scale: 0.9 },
  handbag_fashion: { scale: 0.88 },
  umbrella_closed: { scale: 0.84, x: 0.1 },
  rocket_jet: { scale: 1.08 },
  wing_angel: { scale: 1.45, x: -0.2, y: -0.12 },
  cape_night: { scale: 1.15, x: -0.16, y: 0.08 },
  // V3 蜡笔小新主题装扮。
  shin_brows: { scale: 0.98, y: -0.05 },
  action_mask: { scale: 1.05, y: -0.02 },
  crayon_red: { scale: 0.8, x: 0.08, y: -0.05 },
  chocobi: { scale: 0.86, y: 0.02 },
  green_pepper: { scale: 0.82, y: 0.02 },
  shiro_plush: { scale: 0.92, y: 0.06 },
  defense_badge: { scale: 0.78, y: 0.06 },
  sunflower_bouquet: { scale: 0.85, x: 0.02, y: 0.02 },
  hibiscus_pin: { scale: 0.55, x: 0.18, y: 0.12 },
  fishing_rod: { scale: 1.15, x: 0.08, y: -0.1 },
  star_telescope: { scale: 0.9, x: 0.04, y: 0.02 },
  trail_compass: { scale: 0.6, x: 0, y: 0.02 },
  herb_sprig: { scale: 0.75, x: 0.04, y: 0.02 },
  action_cape: { scale: 1.3, x: -0.12, y: -0.06 },
};

export function anchorsFor(characterId: string): CharacterAnchors {
  return ANCHORS[characterId] ?? ANCHORS.cat;
}

/** 组合角色基础锚点与单件装扮微调，桌宠和控制中心预览共用。 */
export function resolvedAnchor(
  characterId: string,
  slot: ItemSlot,
  itemId: string,
  adjustment?: ItemAdjustment,
): ItemAnchor {
  const base = anchorsFor(characterId)[slot];
  const placement = ITEM_PLACEMENTS[itemId];
  const placedWidth = base.width * (placement?.scale ?? 1);
  const placementCenterOffset = (base.width - placedWidth) / 2;
  const placed: ItemAnchor = {
    ...base,
    left: base.left + placementCenterOffset + base.width * (placement?.x ?? 0),
    top: base.top + placementCenterOffset + base.width * (placement?.y ?? 0),
    width: placedWidth,
  };
  if (!adjustment || adjustment.characterId !== characterId || adjustment.itemId !== itemId)
    return placed;
  const width = placed.width * (adjustment.scalePercent / 100);
  const adjustmentCenterOffset = (placed.width - width) / 2;
  return {
    ...placed,
    left: placed.left + adjustment.offsetX + adjustmentCenterOffset,
    top: placed.top + adjustment.offsetY + adjustmentCenterOffset,
    width,
  };
}
