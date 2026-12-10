import type {
  CommunityMemory,
  CommunityQuest,
  CommunityRegion,
  Familiarity,
  MapPoint,
  StreetResident,
} from '../../shared/types/community';

export const TOWN_WIDTH = 24;
export const TOWN_HEIGHT = 17;
export const TOWN_SPAWN: MapPoint = { x: 12, y: 13 };
/** 每日委托条数与单条奖励；奖励在服务层与钱包同事务写入。 */
export const DAILY_QUEST_COUNT = 3;
export const DAILY_QUEST_REWARD = 90;
export const COMMUNITY_REGIONS = [
  { id: 'town', name: '星邻小镇', description: '熟悉的街角，温暖的灯火' },
  { id: 'forest', name: '萤火森林', description: '沿溪而行，发现林间故事' },
  { id: 'harbor', name: '潮汐海港', description: '听海风，收集远方的来信' },
] as const;

/** 内景家具图形标识；渲染层据此取图，不再由数组下标决定用哪张 SVG。 */
export type FurnitureArtId =
  | 'shelf'
  | 'table'
  | 'plant'
  | 'counter'
  | 'lamp'
  | 'telescope'
  | 'net'
  | 'fire'
  | 'bed'
  | 'frame'
  | 'rug'
  | 'bench';

export interface CommunityInteriorItem {
  label: string;
  art: FurnitureArtId;
}

/** 老朋友礼物：7 天后可领取一次，直接进入背包。 */
export interface CommunityGift {
  itemId: string;
  label: string;
}

/** 集市每日货架；价格与刷新都按日期确定性生成。 */
export interface CommunityShopEntry {
  materialId: string;
  label: string;
  cost: number;
}

/**
 * 地点的专属动作。`gain` 为当日首次完成时发放的星星币，
 * `cost` 为消耗（当前均为 0，留给 6.0-2 的商店），`memory` 是居民下次提起的短语。
 */
export interface CommunityAction {
  id: string;
  label: string;
  cost: number;
  gain: number;
  memory: string;
}

/** 台词四档：初识 / 熟悉 / 老朋友，夜晚单独一档。 */
export interface CommunityLines {
  stranger: readonly string[];
  familiar: readonly string[];
  old: readonly string[];
  night: readonly string[];
}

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
  /** 该地点独有的一类动作，例如「点单」「借书」「观星」。 */
  verb: string;
  actions: readonly CommunityAction[];
  lines: CommunityLines;
  interior: readonly CommunityInteriorItem[];
  /** 7 天老朋友赠送的一次性礼物。 */
  gift: CommunityGift;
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
    gift: { itemId: 'ribbon_pink', label: '粉色缎带' },
    verb: '布置',
    actions: [
      { id: 'rest', label: '在窗边坐一会儿', cost: 0, gain: 8, memory: '在窗边坐了一会儿' },
      { id: 'tidy', label: '整理一下地毯', cost: 0, gain: 0, memory: '把地毯摆正了' },
      { id: 'letter', label: '翻看今日信件', cost: 0, gain: 0, memory: '读完了今天的信' },
    ],
    lines: {
      stranger: ['欢迎回家！这里永远为你亮着一盏灯。', '屋里还空着，慢慢添置就好。'],
      familiar: ['你又回来啦，我把灯都给你打开了。', '上次你摆的那盆绿植，今天精神多了。'],
      old: ['不用敲门，听到脚步声就知道是你。', '这里的东西你想怎么摆都行，本来就是你的。'],
      night: ['这么晚才回来？锅里还温着一碗汤。', '夜深了，把灯调暗一点，好好睡。'],
    },
    interior: [
      { label: '柔软沙发', art: 'bed' },
      { label: '圆形地毯', art: 'rug' },
      { label: '窗边绿植', art: 'plant' },
    ],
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
    gift: { itemId: 'chocobi', label: '巧克比零食' },
    verb: '点单',
    actions: [
      { id: 'order', label: '点一杯「慢慢来」', cost: 0, gain: 8, memory: '点了那杯「慢慢来」' },
      { id: 'chat', label: '和店长聊两句', cost: 0, gain: 0, memory: '在吧台边聊了会儿' },
      { id: 'menu', label: '看看今日菜单', cost: 0, gain: 0, memory: '研究了好久的菜单' },
    ],
    lines: {
      stranger: [
        '今天的特调叫「慢慢来」，喝完会想给自己放个小假。',
        '第一次来？靠窗那个位置光线最好。',
      ],
      familiar: ['老位置给你留着呢，还是不加糖？', '隔壁图书馆新来了一本关于星星的书，去看看吧。'],
      old: ['你今天来得正好，刚出炉的那批我偷偷留了一块。', '别客气，坐多久都行，杯子我晚点收。'],
      night: ['夜里的咖啡馆只开一盏小灯，特别适合发呆。', '最后一杯了，喝完我就要收摊啦。'],
    },
    interior: [
      { label: '手冲吧台', art: 'counter' },
      { label: '窗边茶桌', art: 'table' },
      { label: '烘焙书架', art: 'shelf' },
    ],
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
    gift: { itemId: 'glasses_round', label: '圆框眼镜' },
    verb: '借书',
    actions: [
      { id: 'borrow', label: '借一本《薄荷星图》', cost: 0, gain: 8, memory: '借走了《薄荷星图》' },
      { id: 'browse', label: '在书架间走走', cost: 0, gain: 0, memory: '在书架间转了一圈' },
      { id: 'desk', label: '在台灯下读一页', cost: 0, gain: 0, memory: '在台灯下读完一页' },
    ],
    lines: {
      stranger: ['这里的书不用按时读完。读一页，也是一段旅行。', '借书不用登记，记得还回来就好。'],
      familiar: [
        '上次那本还没还吧？不急，我只是问问。',
        '听说天文台能看见一颗薄荷色的星，你愿意去找找吗？',
      ],
      old: [
        '靠里那排我在整理，你可以随便翻，反正你比我熟。',
        '我这有本没上架的手抄本，只给老朋友看。',
      ],
      night: ['闭馆了，不过你可以留到把这章读完。', '夜里翻书的声音，比白天好听。'],
    },
    interior: [
      { label: '整墙书架', art: 'shelf' },
      { label: '阅读扶手椅', art: 'bed' },
      { label: '台灯', art: 'lamp' },
    ],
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
    gift: { itemId: 'flower_crown', label: '花冠' },
    verb: '领种子',
    actions: [
      { id: 'seeds', label: '领一包当季种子', cost: 0, gain: 8, memory: '领走了一包种子' },
      { id: 'water', label: '帮忙浇一轮水', cost: 0, gain: 0, memory: '帮忙浇了一轮水' },
      { id: 'bench', label: '在长椅上晒晒太阳', cost: 0, gain: 0, memory: '在长椅上晒了会儿太阳' },
    ],
    lines: {
      stranger: [
        '我给花浇水的时候，也会顺便给自己一点耐心。',
        '种子拿回去种，长不好也没关系，再来拿。',
      ],
      familiar: [
        '你那块地我看过，苗长得比我预期的好。',
        '今天的散步任务只要拜访三个不同地点，记得在护照里领取礼物。',
      ],
      old: ['最好的那包我给你留着呢，别声张。', '花开花落我都见过，倒是你，每次来都长高一点。'],
      night: ['夜里的花不吵，只有风在替它们说话。', '这个点还来，是睡不着吗？坐会儿吧。'],
    },
    interior: [
      { label: '育苗架', art: 'shelf' },
      { label: '花卉长桌', art: 'table' },
      { label: '小喷泉', art: 'plant' },
    ],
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
    gift: { itemId: 'shiro_plush', label: '小白玩偶' },
    verb: '带伙伴散步',
    actions: [
      { id: 'walk', label: '带小白出门散步', cost: 0, gain: 8, memory: '带着小白去散步了' },
      { id: 'pet', label: '摸摸它的头', cost: 0, gain: 0, memory: '摸了摸小白的头' },
      { id: 'snack', label: '打开零食柜', cost: 0, gain: 0, memory: '翻了一遍零食柜' },
    ],
    lines: {
      stranger: [
        '汪！欢迎来玩！我把最舒服的坐垫留给你啦。',
        '每天来打个招呼，我们就会更熟悉一点。',
      ],
      familiar: ['今天也来散步吗？我等你很久了！', '昨天走的那条路，我还想再走一次。'],
      old: ['不用叫，我听见你的脚步就过来了。', '你忙的时候我不打扰，记得吃饭就行。'],
      night: ['这么晚了，要不要在我这睡一觉再走？', '夜里散步也不错，星星比路灯亮。'],
    },
    interior: [
      { label: '骨头抱枕', art: 'bed' },
      { label: '伙伴相框', art: 'frame' },
      { label: '零食柜', art: 'shelf' },
    ],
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
    gift: { itemId: 'star_telescope', label: '星星望远镜' },
    verb: '观星',
    actions: [
      { id: 'stargaze', label: '看今晚的星象', cost: 0, gain: 8, memory: '看了一晚的星象' },
      { id: 'chart', label: '对照星图找一颗星', cost: 0, gain: 0, memory: '对着星图找了半天' },
      { id: 'lounge', label: '躺在观星椅上发呆', cost: 0, gain: 0, memory: '在观星椅上发了会儿呆' },
    ],
    lines: {
      stranger: ['无论今天走了多远，都可以在这里歇一会儿。', '抬头看的时候，别急着找答案。'],
      familiar: [
        '你常看的那颗星，今晚比昨天亮一点。',
        '集齐六枚小镇印章后，你会成为「星邻探索家」。',
      ],
      old: ['我把你那颗星记在册子上了，跑不掉的。', '有些星要走很远才看得见，有些人推门就来了。'],
      night: ['今晚云少，能看见整整一条银河。', '别看了，脖子会酸，坐我旁边吧。'],
    },
    interior: [
      { label: '天文望远镜', art: 'telescope' },
      { label: '星图挂画', art: 'frame' },
      { label: '观星躺椅', art: 'bed' },
    ],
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
    gift: { itemId: 'trail_compass', label: '远行指南针' },
    verb: '认年轮',
    actions: [
      { id: 'logging', label: '认一圈年轮', cost: 0, gain: 8, memory: '认了一圈年轮' },
      { id: 'diary', label: '翻两页巡林日记', cost: 0, gain: 0, memory: '翻了两页巡林日记' },
      { id: 'hearth', label: '在壁炉边烤烤手', cost: 0, gain: 0, memory: '在壁炉边烤了烤手' },
    ],
    lines: {
      stranger: ['每一圈年轮都藏着一个故事。', '去溪边的时候记得慢一点，也许能看见萤火虫。'],
      familiar: ['那棵树我看了二十年，你也开始认得它了。', '木屋里的松果标本，是送给旅人的纪念。'],
      old: ['你听，风从西边来，明天要下雨。', '这片林子认人了，你走夜路它不会为难你。'],
      night: ['夜里的林子不吓人，只是话少。', '壁炉还热着，坐近一点。'],
    },
    interior: [
      { label: '松果标本', art: 'shelf' },
      { label: '巡林日记', art: 'table' },
      { label: '壁炉', art: 'fire' },
    ],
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
    gift: { itemId: 'herb_sprig', label: '香草枝' },
    verb: '配茶',
    actions: [
      { id: 'brew', label: '配一壶薄荷山茶', cost: 0, gain: 8, memory: '配了一壶薄荷山茶' },
      { id: 'recipe', label: '翻一翻蘑菇图谱', cost: 0, gain: 0, memory: '翻了一遍蘑菇图谱' },
      { id: 'chair', label: '坐进藤编椅听雨', cost: 0, gain: 0, memory: '听着雨坐了一会儿' },
    ],
    lines: {
      stranger: [
        '茶壶里装着薄荷与清晨的露水。',
        '那本蘑菇图谱可以翻阅，不过野外蘑菇可不能随便吃哦。',
      ],
      familiar: ['你上次配的那壶太浓了，这次少放两片。', '山雨来得快，走的时候带把伞。'],
      old: ['配方我改了，你先尝，不好喝我重做。', '雨停之前别走，陪我说说话。'],
      night: ['夜里茶要淡一点，不然睡不着。', '雨声比人声好听，对吧？'],
    },
    interior: [
      { label: '蘑菇图谱', art: 'shelf' },
      { label: '薄荷茶壶', art: 'table' },
      { label: '藤编椅', art: 'bench' },
    ],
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
    gift: { itemId: 'lantern_star', label: '星形提灯' },
    verb: '篝火夜谈',
    actions: [
      { id: 'campfire', label: '往篝火里添根柴', cost: 0, gain: 8, memory: '在篝火边添了柴' },
      { id: 'tent', label: '钻进帐篷看星星', cost: 0, gain: 0, memory: '钻进帐篷看了会儿星星' },
      { id: 'story', label: '听一段营火故事', cost: 0, gain: 0, memory: '听了一段营火故事' },
    ],
    lines: {
      stranger: [
        '营灯已经点亮，一起听听风吹树叶的声音。',
        '旅行不必走得很远，认真看看身边也是探险。',
      ],
      familiar: ['给你留了靠火的位置，那里最暖。', '我讲的那个故事，你上次听到一半就睡着了。'],
      old: ['火我替你看着，你困就先躺下。', '这个故事我只讲给留下来的人听。'],
      night: ['火快灭了，但夜里还有萤火虫。', '你看那边，比星星近一点。'],
    },
    interior: [
      { label: '萤光灯笼', art: 'lamp' },
      { label: '旅行帐篷', art: 'bed' },
      { label: '篝火故事册', art: 'fire' },
    ],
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
    gift: { itemId: 'monocle_moon', label: '月相单片镜' },
    verb: '守夜',
    actions: [
      { id: 'watch', label: '替灯塔守一班夜', cost: 0, gain: 8, memory: '替灯塔守了一班夜' },
      { id: 'compass', label: '转一转旧罗盘', cost: 0, gain: 0, memory: '转了转旧罗盘' },
      { id: 'log', label: '写一行航行日志', cost: 0, gain: 0, memory: '写下一行航行日志' },
    ],
    lines: {
      stranger: ['海上的灯光，是写给归人的信。', '这枚旧航海罗盘陪我见过很多潮汐。'],
      familiar: ['今晚有三艘船经过，我都数了。', '你守夜的时候比我还认真，灯一次都没晃。'],
      old: ['灯交给你，我去煮点热的。', '海不会记得谁守过夜，但我记得。'],
      night: ['风大了，把窗关一半就好。', '远处那点光，是回港的船。'],
    },
    interior: [
      { label: '航海罗盘', art: 'table' },
      { label: '航行日志', art: 'shelf' },
      { label: '信号灯', art: 'lamp' },
    ],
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
    gift: { itemId: 'sunflower_bouquet', label: '向日葵花束' },
    verb: '寄明信片',
    actions: [
      { id: 'mail', label: '寄一张明信片', cost: 0, gain: 8, memory: '寄出了一张明信片' },
      { id: 'stamp', label: '挑一枚贝壳邮票', cost: 0, gain: 0, memory: '挑了一枚贝壳邮票' },
      { id: 'box', label: '看看旅行信箱', cost: 0, gain: 0, memory: '翻了翻旅行信箱' },
    ],
    lines: {
      stranger: ['今天也有来自远方的故事。', '这张贝壳邮票送给你，愿每次出发都有期待。'],
      familiar: ['你上次寄的那张，已经到对岸了。', '写信的时候不用想太多，写你现在的心情就好。'],
      old: ['我给你留了一个专属信箱，钥匙在抽屉里。', '有些信不用寄，你来了我就当面说。'],
      night: ['最后一班邮船开走了，明天再寄吧。', '夜里写信的人，多半是心里有人。'],
    },
    interior: [
      { label: '贝壳邮票', art: 'frame' },
      { label: '旅行信箱', art: 'shelf' },
      { label: '邮差背包', art: 'table' },
    ],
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
    gift: { itemId: 'crystal_ball', label: '水晶球' },
    verb: '淘货',
    actions: [
      { id: 'market', label: '在摊子前挑一件', cost: 0, gain: 8, memory: '在摊子前挑了半天' },
      { id: 'glass', label: '捡一片海玻璃', cost: 0, gain: 0, memory: '捡了一片海玻璃' },
      { id: 'net', label: '帮摊主理一理渔网', cost: 0, gain: 0, memory: '帮忙理了会儿渔网' },
    ],
    lines: {
      stranger: [
        '潮水退去后，沙滩上会留下亮晶晶的礼物。',
        '看看海玻璃吧，每一片都被海浪打磨得很温柔。',
      ],
      familiar: ['你要的那款，我给你留到退潮。', '摊子上的东西不贵，贵的是遇见。'],
      old: ['来来来，今天这批只给你先挑。', '别给钱了，拿去玩，回头请我喝茶。'],
      night: ['夜市刚支起来，灯比白天好看。', '收摊前最后一件，半价给你。'],
    },
    interior: [
      { label: '海玻璃', art: 'shelf' },
      { label: '贝壳风铃', art: 'frame' },
      { label: '渔网挂画', art: 'net' },
    ],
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

/** 熟悉度分档：0–2 天初识，3–6 天熟悉，7 天起老朋友。 */
export function familiarityOf(days: number): Familiarity {
  if (days >= 7) return 'old';
  if (days >= 3) return 'familiar';
  return 'stranger';
}
/** 台词选取：夜晚优先用夜档，其余按熟悉度；纯计算，便于测试。 */
export function resolveDialogue(place: CommunityPlace, days: number, night: boolean): string[] {
  const lines = night ? place.lines.night : place.lines[familiarityOf(days)];
  return [...lines];
}
/** 居民提起上次做过的事；没有记忆或动作已下线时返回 null。 */
export function memoryNote(place: CommunityPlace, memory?: CommunityMemory): string | null {
  if (!memory) return null;
  const action = place.actions.find((a) => a.id === memory.actionId);
  return action ? `上次你${action.memory}，我还记着呢。` : null;
}
/** 主专属动作：内景主按钮与每日委托都以它为准。 */
export function primaryAction(place: CommunityPlace): CommunityAction {
  return place.actions[0];
}

/**
 * 今日委托：用日期做确定性轮转，跨进程与重启结果一致。
 * 不使用随机数，避免同一台机器刷新后委托变化。
 */
export function dailyQuests(date: string): CommunityQuest[] {
  let seed = 7;
  for (let i = 0; i < date.length; i++) seed = (seed * 31 + date.charCodeAt(i)) % 100003;
  const picked: CommunityPlace[] = [];
  const used = new Set<number>();
  let cursor = seed;
  while (picked.length < DAILY_QUEST_COUNT) {
    cursor = (cursor * 7 + 11) % COMMUNITY_PLACES.length;
    if (used.has(cursor)) continue;
    used.add(cursor);
    picked.push(COMMUNITY_PLACES[cursor]);
  }
  return picked.map((place) => {
    const action = primaryAction(place);
    return {
      id: `${place.id}:${action.id}`,
      placeId: place.id,
      actionId: action.id,
      title: `${place.name} · ${action.label}`,
      reward: DAILY_QUEST_REWARD,
      done: false,
    };
  });
}

/** 熟悉 3 天后该地点的主动作收益提升 50%，由服务层按拜访天数计算。 */
export const FAMILIAR_GAIN_PERCENT = 150;
/** 7 天起可领取老朋友礼物。 */
export const OLD_FRIEND_DAYS = 7;
export const FAMILIAR_DAYS = 3;

/** 集市每日货架：四种生活材料，按日期抽三件。 */
export const MARKET_GOODS: readonly CommunityShopEntry[] = [
  { materialId: 'daisy', label: '花瓣', cost: 30 },
  { materialId: 'tomato', label: '番茄', cost: 26 },
  { materialId: 'pumpkin', label: '南瓜', cost: 34 },
  { materialId: 'fish_token', label: '海洋晶片', cost: 48 },
];

/** 每日货架与委托共用日期种子，保证刷新后货架不变。 */
export function dailyShop(date: string): CommunityShopEntry[] {
  let seed = 11;
  for (let i = 0; i < date.length; i++) seed = (seed * 17 + date.charCodeAt(i)) % 100019;
  const picked: CommunityShopEntry[] = [];
  const used = new Set<number>();
  let cursor = seed;
  while (picked.length < DAILY_QUEST_COUNT) {
    cursor = (cursor * 5 + 3) % MARKET_GOODS.length;
    if (used.has(cursor)) continue;
    used.add(cursor);
    picked.push(MARKET_GOODS[cursor]);
  }
  return picked;
}

/** 熟悉度加成后的动作收益；0 收益的动作保持为 0。 */
export function actionGain(place: CommunityPlace, action: CommunityAction, days: number): number {
  if (action.gain <= 0) return 0;
  return days >= FAMILIAR_DAYS
    ? Math.round((action.gain * FAMILIAR_GAIN_PERCENT) / 100)
    : action.gain;
}
/** 老朋友礼物是否已解锁。 */
export function giftUnlocked(days: number): boolean {
  return days >= OLD_FRIEND_DAYS;
}

/** 各区域的漫步点位，必须落在可通行格上；由测试保证。 */
const STREET_SPOTS: Record<CommunityRegion, MapPoint[]> = {
  town: [
    { x: 12, y: 6 },
    { x: 8, y: 8 },
    { x: 16, y: 8 },
    { x: 6, y: 13 },
    { x: 18, y: 14 },
  ],
  forest: [
    { x: 8, y: 6 },
    { x: 16, y: 6 },
    { x: 6, y: 12 },
    { x: 18, y: 12 },
  ],
  harbor: [
    { x: 6, y: 6 },
    { x: 14, y: 6 },
    { x: 6, y: 12 },
    { x: 14, y: 13 },
  ],
};

/**
 * 街头偶遇：按小时段与区域确定性选出居民和站位。
 * 夜间（22–6 点）街上没人，避免和「回家」的叙事冲突。
 */
export function streetResident(region: CommunityRegion, hour: number): StreetResident | null {
  if (hour >= 22 || hour < 6) return null;
  const spots = STREET_SPOTS[region];
  const places = regionPlaces(region);
  const index =
    (Math.floor(hour / 2) + (region === 'town' ? 0 : region === 'forest' ? 1 : 2)) % spots.length;
  const place = places[index % places.length];
  const spot = spots[index];
  return {
    placeId: place.id,
    name: place.resident,
    character: place.character,
    x: spot.x,
    y: spot.y,
  };
}

/** 迷雾点亮范围：以玩家所在格为中心的 3×3。 */
export function revealCells(point: MapPoint): MapPoint[] {
  const cells: MapPoint[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const x = point.x + dx;
      const y = point.y + dy;
      if (x >= 0 && x < TOWN_WIDTH && y >= 0 && y < TOWN_HEIGHT) cells.push({ x, y });
    }
  return cells;
}

/** 三幕主线「给天文台修一颗星」；条件全部来自既有进度，避免另记一套数据。 */
export const STORY_CHAPTERS = [
  {
    id: 1,
    title: '第一幕 · 点亮第一盏灯',
    goal: '和镇上三处不同的人打过招呼，才算真正搬进来。',
    requirement: { kind: 'visits' as const, target: 3, text: '拜访 3 处地点' },
    coins: 150,
  },
  {
    id: 2,
    title: '第二幕 · 远方的信',
    goal: '把森林和海港的纪念卡收齐一半，星图才有坐标。',
    requirement: { kind: 'souvenirs' as const, target: 3, text: '收集 3 张远行纪念卡' },
    coins: 200,
  },
  {
    id: 3,
    title: '第三幕 · 给天文台修一颗星',
    goal: '替镇上做满十二件事，把那颗松了的星重新挂回去。',
    requirement: { kind: 'actions' as const, target: 12, text: '完成 12 次地点动作' },
    coins: 300,
  },
] as const;

/** 小屋可自由摆放的家具图形，复用内景图形集，不引入新美术。 */
export const HOME_ARTS: readonly FurnitureArtId[] = [
  'shelf',
  'table',
  'plant',
  'counter',
  'lamp',
  'bed',
  'frame',
  'rug',
  'bench',
  'fire',
  'telescope',
  'net',
];
export const ART_LABELS: Record<FurnitureArtId, string> = {
  shelf: '书架',
  table: '长桌',
  plant: '绿植',
  counter: '吧台',
  lamp: '灯',
  telescope: '望远镜',
  net: '渔网',
  fire: '壁炉',
  bed: '软榻',
  frame: '挂画',
  rug: '地毯',
  bench: '长椅',
};
