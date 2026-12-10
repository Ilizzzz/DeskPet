import type { MapPoint, CommunityRegion } from '../../shared/types/community';

export const TOWN_WIDTH = 24;
export const TOWN_HEIGHT = 17;
export const TOWN_SPAWN: MapPoint = { x: 12, y: 13 };
export const COMMUNITY_REGIONS = [
  { id: 'town', name: '星邻小镇', description: '熟悉的街角，温暖的灯火' },
  { id: 'forest', name: '萤火森林', description: '沿溪而行，发现林间故事' },
  { id: 'harbor', name: '潮汐海港', description: '听海风，收集远方的来信' },
] as const;
export interface CommunityPlace {
  id: string;
  region: CommunityRegion;
  name: string;
  resident: string;
  character: string;
  x: number;
  y: number;
  color: string;
  icon: string;
  subtitle: string;
  lines: readonly string[];
  furniture: readonly string[];
}
export const COMMUNITY_PLACES: readonly CommunityPlace[] = [
  {
    region: 'town',
    id: 'home',
    name: '我的小屋',
    resident: '小镇管家',
    character: 'cat',
    x: 2,
    y: 2,
    color: '#91bcb0',
    icon: '⌂',
    subtitle: '把日子过成喜欢的颜色',
    lines: [
      '欢迎回家！这里永远为你亮着一盏灯。',
      '收集三枚探索印章，就能换上蜜桃小屋；集齐六枚，可以点亮星夜小屋。',
    ],
    furniture: ['柔软沙发', '圆形地毯', '窗边绿植'],
  },
  {
    region: 'town',
    id: 'cafe',
    name: '暖阳咖啡馆',
    resident: '小兔店长',
    character: 'rabbit',
    x: 10,
    y: 2,
    color: '#dba477',
    icon: '☕',
    subtitle: '来一杯不赶时间的下午茶',
    lines: [
      '今天的特调叫「慢慢来」，喝完会想给自己放个小假。',
      '隔壁图书馆新来了一本关于星星的书，去看看吧。',
    ],
    furniture: ['手冲吧台', '窗边茶桌', '烘焙书架'],
  },
  {
    region: 'town',
    id: 'library',
    name: '风语图书馆',
    resident: '狐狸馆长',
    character: 'fox',
    x: 18,
    y: 2,
    color: '#9b9bc2',
    icon: '▤',
    subtitle: '故事从翻开第一页开始',
    lines: [
      '这里的书不用按时读完。读一页，也是一段旅行。',
      '听说天文台能看见一颗薄荷色的星，你愿意去找找吗？',
    ],
    furniture: ['整墙书架', '阅读扶手椅', '台灯'],
  },
  {
    region: 'town',
    id: 'garden',
    name: '四季花园',
    resident: '花园熊',
    character: 'bear',
    x: 2,
    y: 10,
    color: '#a6bc76',
    icon: '✿',
    subtitle: '每一朵花都有自己的花期',
    lines: [
      '我给花浇水的时候，也会顺便给自己一点耐心。',
      '今天的散步任务只要拜访三个不同地点，记得在护照里领取礼物。',
    ],
    furniture: ['育苗架', '花卉长桌', '小喷泉'],
  },
  {
    region: 'town',
    id: 'neighbor',
    name: '小白的家',
    resident: '小白',
    character: 'shiro',
    x: 10,
    y: 10,
    color: '#d1ac91',
    icon: '♡',
    subtitle: '敲敲门，认识一位新朋友',
    lines: [
      '汪！欢迎来玩！我把最舒服的坐垫留给你啦。',
      '每天来打个招呼，我们就会更熟悉一点。明天也来一起散步吧！',
    ],
    furniture: ['骨头抱枕', '伙伴相框', '零食柜'],
  },
  {
    region: 'town',
    id: 'observatory',
    name: '星光天文台',
    resident: '星星企鹅',
    character: 'penguin',
    x: 18,
    y: 10,
    color: '#809dc3',
    icon: '☆',
    subtitle: '给平凡的一天留一颗星',
    lines: [
      '无论今天走了多远，都可以在这里歇一会儿。',
      '集齐六枚小镇印章后，你会成为「星邻探索家」，还有一次额外奖励。',
    ],
    furniture: ['天文望远镜', '星图挂画', '观星躺椅'],
  },
  {
    id: 'ranger',
    region: 'forest',
    name: '守林人木屋',
    resident: '松果守林员',
    character: 'bear',
    x: 2,
    y: 2,
    color: '#8b9b62',
    icon: '♧',
    subtitle: '循着松香，走进森林',
    lines: [
      '每一圈年轮都藏着一个故事。木屋里的松果标本，是送给旅人的纪念。',
      '去溪边的时候记得慢一点，也许能看见萤火虫。',
    ],
    furniture: ['松果标本', '巡林日记', '壁炉'],
  },
  {
    id: 'mushroom',
    region: 'forest',
    name: '蘑菇茶屋',
    resident: '蘑菇小兔',
    character: 'rabbit',
    x: 18,
    y: 2,
    color: '#bd796c',
    icon: '☂',
    subtitle: '一杯热茶，一阵山雨',
    lines: ['茶壶里装着薄荷与清晨的露水。', '那本蘑菇图谱可以翻阅，不过野外蘑菇可不能随便吃哦。'],
    furniture: ['蘑菇图谱', '薄荷茶壶', '藤编椅'],
  },
  {
    id: 'firefly',
    region: 'forest',
    name: '萤火营地',
    resident: '露营狐狸',
    character: 'fox',
    x: 10,
    y: 10,
    color: '#bb985f',
    icon: '✧',
    subtitle: '今夜，把星空当作屋顶',
    lines: ['营灯已经点亮，一起听听风吹树叶的声音。', '旅行不必走得很远，认真看看身边也是探险。'],
    furniture: ['萤光灯笼', '旅行帐篷', '篝火故事册'],
  },
  {
    id: 'lighthouse',
    region: 'harbor',
    name: '白帆灯塔',
    resident: '灯塔企鹅',
    character: 'penguin',
    x: 18,
    y: 2,
    color: '#b1bac4',
    icon: '⚑',
    subtitle: '为每一艘晚归的船留灯',
    lines: ['海上的灯光，是写给归人的信。', '这枚旧航海罗盘陪我见过很多潮汐，现在让它陪你走一段。'],
    furniture: ['航海罗盘', '航行日志', '信号灯'],
  },
  {
    id: 'post',
    region: 'harbor',
    name: '海风邮局',
    resident: '邮差小白',
    character: 'shiro',
    x: 2,
    y: 2,
    color: '#739ea0',
    icon: '✉',
    subtitle: '把想念写在明信片上',
    lines: ['今天也有来自远方的故事。', '这张贝壳邮票送给你，愿每次出发都有期待。'],
    furniture: ['贝壳邮票', '旅行信箱', '邮差背包'],
  },
  {
    id: 'market',
    region: 'harbor',
    name: '潮汐集市',
    resident: '集市小猫',
    character: 'cat',
    x: 2,
    y: 10,
    color: '#bc9261',
    icon: '◇',
    subtitle: '海边的小摊，装满小小惊喜',
    lines: ['潮水退去后，沙滩上会留下亮晶晶的礼物。', '看看海玻璃吧，每一片都被海浪打磨得很温柔。'],
    furniture: ['海玻璃', '贝壳风铃', '渔网挂画'],
  },
];

export const regionPlaces = (region: CommunityRegion) =>
  COMMUNITY_PLACES.filter((p) => p.region === region);
export function terrainBlocked(point: MapPoint, region: CommunityRegion): boolean {
  if (region === 'forest') return point.x === 12 && point.y < 10 && point.y !== 6;
  if (region === 'harbor') return point.x >= 10 && point.y >= 9 && point.y !== 13;
  return point.x >= 10 && point.x <= 13 && point.y === 7;
}
export function placeDoor(place: CommunityPlace): MapPoint {
  return { x: place.x + 1, y: place.y + 3 };
}
export function isWalkable(point: MapPoint, region: CommunityRegion = 'town'): boolean {
  if (
    !Number.isInteger(point.x) ||
    !Number.isInteger(point.y) ||
    point.x < 1 ||
    point.x >= TOWN_WIDTH - 1 ||
    point.y < 1 ||
    point.y >= TOWN_HEIGHT - 1
  )
    return false;
  // 建筑实体与中央水池不可穿过；门前一格始终保留为道路。
  if (
    regionPlaces(region).some(
      (p) => point.x >= p.x && point.x < p.x + 4 && point.y >= p.y && point.y < p.y + 3,
    )
  )
    return false;
  return !terrainBlocked(point, region);
}

/** 广度优先寻路：鼠标和键盘与主进程共用同一份碰撞规则。 */
export function findTownPath(
  from: MapPoint,
  to: MapPoint,
  region: CommunityRegion = 'town',
): MapPoint[] | null {
  if (!isWalkable(from, region) || !isWalkable(to, region)) return null;
  const key = (p: MapPoint) => `${p.x},${p.y}`;
  const queue: MapPoint[] = [from];
  const parents = new Map<string, MapPoint | null>([[key(from), null]]);
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    if (key(current) === key(to)) {
      const path: MapPoint[] = [];
      let step = current;
      while (key(step) !== key(from)) {
        path.unshift(step);
        step = parents.get(key(step))!;
      }
      return path;
    }
    for (const [dx, dy] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ]) {
      const next = { x: current.x + dx, y: current.y + dy };
      if (isWalkable(next, region) && !parents.has(key(next))) {
        parents.set(key(next), current);
        queue.push(next);
      }
    }
  }
  return null;
}
