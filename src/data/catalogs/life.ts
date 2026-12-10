export const CROPS = [
  {
    id: 'daisy',
    name: '晨光雏菊',
    minutes: 2,
    yield: 2,
    coins: 8,
    color: '#ffe391',
    description: '短暂休息，就能等到花开。',
  },
  {
    id: 'tomato',
    name: '蜜糖番茄',
    minutes: 5,
    yield: 3,
    coins: 16,
    color: '#f98477',
    description: '一颗一颗，把生活染成暖红。',
  },
  {
    id: 'pumpkin',
    name: '月光南瓜',
    minutes: 10,
    yield: 4,
    coins: 30,
    color: '#efb364',
    description: '慢慢生长，收获一篮金色。',
  },
] as const;
export const FISH = [
  {
    id: 'silver',
    name: '银叶鱼',
    color: '#b8dbde',
    coins: 10,
    weight: 35,
    description: '随波闪动的小小银光。',
  },
  {
    id: 'coral',
    name: '珊瑚鱼',
    color: '#f4a297',
    coins: 15,
    weight: 25,
    description: '像把晚霞藏在了鳍间。',
  },
  {
    id: 'mint',
    name: '薄荷鲈',
    color: '#8ccbae',
    coins: 20,
    weight: 18,
    description: '躲在浅海水草里的好朋友。',
  },
  {
    id: 'sun',
    name: '日光鲷',
    color: '#edc266',
    coins: 25,
    weight: 12,
    description: '清晨的海面，偶尔有金色跃起。',
  },
  {
    id: 'moon',
    name: '月影鱼',
    color: '#aaa1d9',
    coins: 35,
    weight: 7,
    description: '安静地游过灯塔的倒影。',
  },
  {
    id: 'star',
    name: '星河锦鲤',
    color: '#e39bd5',
    coins: 50,
    weight: 3,
    description: '来自星河的稀有访客。',
  },
] as const;
export const LIFE_RECIPES = [
  { id: 'sunflower_bouquet', name: '向阳花束', item: 'sunflower_bouquet', cost: { daisy: 8 } },
  { id: 'hibiscus_pin', name: '海岛花饰', item: 'hibiscus_pin', cost: { daisy: 6, fish_token: 3 } },
  { id: 'fishing_rod', name: '悠闲钓竿', item: 'fishing_rod', cost: { tomato: 9, fish_token: 5 } },
  {
    id: 'star_telescope',
    name: '观星望远镜',
    item: 'star_telescope',
    cost: { pumpkin: 12, fish_token: 8 },
  },
] as const;
export const MATERIAL_NAMES: Record<string, string> = {
  daisy: '花瓣',
  tomato: '番茄',
  pumpkin: '南瓜',
  fish_token: '海洋晶片',
};
export const FISHING_DURATION = 20_000;
export const FISHING_DAILY_LIMIT = 12;
