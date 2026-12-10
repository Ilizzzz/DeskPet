/** 探险专属宝藏：不参与商店与扭蛋，只能通过春日部探险获得。 */
export interface TreasureDefinition {
  id: string;
  name: string;
  description: string;
  asset: string;
}

export const TREASURES: readonly TreasureDefinition[] = [
  {
    id: 'action_card',
    name: '动感超人闪卡',
    description: '春日部限定的闪亮卡片，据说集齐三张就能召唤动感超人。',
    asset: 'assets/treasures/action_card.png',
  },
  {
    id: 'chocobi_gold',
    name: '黄金巧克比礼盒',
    description: '小新梦寐以求的整箱巧克比，打开时会冒金光。',
    asset: 'assets/treasures/chocobi_gold.png',
  },
  {
    id: 'pepper_crown',
    name: '青椒王冠',
    description: '被小新嫌弃了无数次的青椒，居然在探险里加冕成王。',
    asset: 'assets/treasures/pepper_crown.png',
  },
  {
    id: 'kasukabe_map',
    name: '春日部藏宝图',
    description: '画着歪歪扭扭的路线，红叉处似乎还埋着什么。',
    asset: 'assets/treasures/kasukabe_map.png',
  },
  {
    id: 'shiro_medal',
    name: '小白功勋勋章',
    description: '表彰小白独自回家、顺便看管小新的卓越贡献。',
    asset: 'assets/treasures/shiro_medal.png',
  },
  {
    id: 'dino_egg',
    name: '恐龙蛋化石',
    description: '从春日部地下挖出的神秘蛋，夜深人静时好像会轻轻晃动。',
    asset: 'assets/treasures/dino_egg.png',
  },
] as const;

export function treasureById(id: string): TreasureDefinition | undefined {
  return TREASURES.find((treasure) => treasure.id === id);
}

export function treasureAssets(): string[] {
  return TREASURES.map((treasure) => treasure.asset);
}
