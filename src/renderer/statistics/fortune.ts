import { ITEMS } from '../../data/catalogs/appearance';

export interface Fortune {
  /** 用于 UI key 与测试的日期标识。 */
  dateKey: string;
  label: string;
  stars: number;
  message: string;
  luckyColor: { name: string; hex: string };
  luckyNumber: number;
  luckyItemId: string;
  luckyItemName: string;
}

interface FortuneTier {
  label: string;
  stars: number;
  weight: number;
  messages: readonly string[];
}

/**
 * 按日期确定性生成的“今日运势”。
 * 不走 SQLite：纯前端展示，刷新页面不会变化，跨天自动更新。
 */
const TIERS: readonly FortuneTier[] = [
  {
    label: '大吉',
    stars: 5,
    weight: 10,
    messages: [
      '今天你像动感超人一样闪闪发光，连青椒都会变得好吃。',
      '运气好到可以一边跳屁屁舞一边把待办全部划掉。',
      '适合把最想做的事放在今天，连小白都会摇着尾巴为你加油。',
    ],
  },
  {
    label: '中吉',
    stars: 4,
    weight: 25,
    messages: [
      '适合慢慢来：先吃一根巧克比，再去拯救世界。',
      '会遇到一件小确幸，记得把它记进今日总结。',
      '今天适合把拖了很久的小事做完，成就感刚刚好。',
    ],
  },
  {
    label: '小吉',
    stars: 3,
    weight: 35,
    messages: [
      '平平淡淡才是真，小白会在旁边安静陪你。',
      '今天适合整理桌面，说不定能翻出失踪很久的蜡笔。',
      '按自己的节奏走就好，偶尔发呆也是正经事。',
    ],
  },
  {
    label: '平',
    stars: 2,
    weight: 20,
    messages: [
      '普普通通也很好，至少还有巧克比可以吃。',
      '别急着长大，先当五分钟五岁小孩也没关系。',
      '今天不适合逞强，适合喝口水、伸个懒腰再继续。',
    ],
  },
  {
    label: '小凶',
    stars: 1,
    weight: 10,
    messages: [
      '今天别学小新跳屁屁舞，先保护好自己的尾巴。',
      '遇到青椒就绕道走，不丢人。',
      '说话前先数到三，避免不小心把真心话全说出来。',
    ],
  },
];

const LUCKY_COLORS = [
  { name: '动感红', hex: '#e84b3c' },
  { name: '小白白', hex: '#f7f5ef' },
  { name: '青椒绿', hex: '#6bbf4a' },
  { name: '巧克比棕', hex: '#7a4a2b' },
  { name: '春日部蓝', hex: '#4f8fd6' },
  { name: '小葵橘', hex: '#f0a63a' },
  { name: '动感超黄', hex: '#f4c542' },
] as const;

function hash(text: string): number {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function pick<T>(items: readonly T[], seed: number): T {
  return items[seed % items.length];
}

function dateKeyOf(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function fortuneFor(date = new Date()): Fortune {
  const dateKey = dateKeyOf(date);
  const seed = hash(`deskpet-${dateKey}`);
  const totalWeight = TIERS.reduce((sum, tier) => sum + tier.weight, 0);
  let roll = (seed % totalWeight) + 0.5;
  let tier = TIERS[TIERS.length - 1];
  for (const candidate of TIERS) {
    roll -= candidate.weight;
    if (roll <= 0) {
      tier = candidate;
      break;
    }
  }
  const luckyItem = pick(ITEMS, hash(`${dateKey}:item`));
  return {
    dateKey,
    label: tier.label,
    stars: tier.stars,
    message: pick(tier.messages, hash(`${dateKey}:message`)),
    luckyColor: pick(LUCKY_COLORS, hash(`${dateKey}:color`)),
    luckyNumber: (hash(`${dateKey}:number`) % 99) + 1,
    luckyItemId: luckyItem.id,
    luckyItemName: luckyItem.name,
  };
}
