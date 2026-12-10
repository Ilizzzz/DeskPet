// Version 2 场景只在宠物脚下绘制小范围地毯，不再使用方形背景遮挡桌面。
export interface SceneTheme {
  background: 'transparent';
  ground?: string;
  groundAccent?: string;
}

export interface SceneDecoration {
  asset: string;
  x: number;
  y: number;
  width: number;
  flip?: boolean;
  opacity?: number;
  z?: number;
}

export interface SceneDefinition {
  id: string;
  name: string;
  description: string;
  unlockLevel: number;
  theme: SceneTheme;
  background?: string;
  decorations: readonly SceneDecoration[];
}

export const SCENES: readonly SceneDefinition[] = [
  {
    id: 'transparent',
    name: '无地面装饰',
    description: '让伙伴直接待在桌面上。',
    unlockLevel: 1,
    theme: { background: 'transparent' },
    decorations: [],
  },
  {
    id: 'forest_home',
    name: '森野草垫',
    description: '柔软的草绿色圆垫。',
    unlockLevel: 3,
    theme: { background: 'transparent', ground: '#9bcf8b', groundAccent: '#d9efb6' },
    decorations: [],
  },
  {
    id: 'coffee_corner',
    name: '奶咖地毯',
    description: '暖暖的奶咖色编织地毯。',
    unlockLevel: 6,
    theme: { background: 'transparent', ground: '#e8c7a2', groundAccent: '#fff0d8' },
    decorations: [],
  },
  {
    id: 'starry_night',
    name: '星夜圆毯',
    description: '深蓝圆毯上散着小星星。',
    unlockLevel: 9,
    theme: { background: 'transparent', ground: '#46517e', groundAccent: '#f7d879' },
    decorations: [],
  },
  {
    id: 'sunset_beach',
    name: '海浪软垫',
    description: '像黄昏海浪一样柔软。',
    unlockLevel: 13,
    theme: { background: 'transparent', ground: '#78bdd0', groundAccent: '#ffd39b' },
    decorations: [],
  },
  {
    id: 'snowy_cabin',
    name: '雪花绒毯',
    description: '蓬松的浅蓝雪花绒毯。',
    unlockLevel: 17,
    theme: { background: 'transparent', ground: '#d9eafa', groundAccent: '#ffffff' },
    decorations: [],
  },
  {
    id: 'cozy_library',
    name: '书房木垫',
    description: '有细密木纹的椭圆地垫。',
    unlockLevel: 21,
    theme: { background: 'transparent', ground: '#b9825f', groundAccent: '#ecc6a2' },
    decorations: [],
  },
  {
    id: 'city_dusk',
    name: '暮色霓虹毯',
    description: '紫粉暮色铺成的小地毯。',
    unlockLevel: 25,
    theme: { background: 'transparent', ground: '#76577f', groundAccent: '#f4a7b9' },
    decorations: [],
  },
  // V3：蜡笔小新取景地。装饰坐标使用 220×220 桌宠舞台像素，z: 1 位于伙伴身后。
  {
    id: 'kasukabe_park',
    name: '春日部公园',
    description: '草地、秋千，还有一只在等你散步的小白。',
    unlockLevel: 30,
    theme: { background: 'transparent', ground: '#9ed36f', groundAccent: '#cbea9a' },
    decorations: [
      { asset: 'assets/items/shiro_plush.png', x: 152, y: 116, width: 56, z: 1 },
      { asset: 'assets/items/green_pepper.png', x: 6, y: 158, width: 34, z: 1 },
    ],
  },
  {
    id: 'noda_house',
    name: '野原家客厅',
    description: '暖木色地板，电视里永远在播动感超人。',
    unlockLevel: 32,
    theme: { background: 'transparent', ground: '#e7b98a', groundAccent: '#f6d8b2' },
    decorations: [{ asset: 'assets/items/chocobi.png', x: 8, y: 148, width: 46, z: 1 }],
  },
  {
    id: 'futaba_kg',
    name: '双叶幼儿园',
    description: '浅黄色的小操场，午睡时间禁止偷吃巧克比。',
    unlockLevel: 34,
    theme: { background: 'transparent', ground: '#f5dd8a', groundAccent: '#fff0b8' },
    decorations: [{ asset: 'assets/items/crayon_red.png', x: 154, y: 138, width: 38, z: 1 }],
  },
  {
    id: 'action_theater',
    name: '动感超人放映厅',
    description: '红蓝灯光亮起，正义的伙伴即将登场。',
    unlockLevel: 36,
    theme: { background: 'transparent', ground: '#3c3656', groundAccent: '#f45b5b' },
    decorations: [{ asset: 'assets/items/action_mask.png', x: 148, y: 112, width: 54, z: 1 }],
  },
  {
    id: 'garden_patch',
    name: '晨光花圃',
    description: '花园与生活系列的温柔地毯。',
    unlockLevel: 1,
    theme: { background: 'transparent', ground: '#88b798', groundAccent: '#d6ebbb' },
    decorations: [],
  },
  {
    id: 'harbor_sand',
    name: '海港沙滩',
    description: '花园与生活系列的温柔地毯。',
    unlockLevel: 3,
    theme: { background: 'transparent', ground: '#e3c48c', groundAccent: '#f6e3b9' },
    decorations: [],
  },
  {
    id: 'moon_pond',
    name: '月光池畔',
    description: '花园与生活系列的温柔地毯。',
    unlockLevel: 6,
    theme: { background: 'transparent', ground: '#7589ad', groundAccent: '#b9ceeb' },
    decorations: [],
  },
  {
    id: 'autumn_orchard',
    name: '秋日果园',
    description: '花园与生活系列的温柔地毯。',
    unlockLevel: 10,
    theme: { background: 'transparent', ground: '#c99468', groundAccent: '#f3d29b' },
    decorations: [],
  },
] as const;
