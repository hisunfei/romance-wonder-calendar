import { RomanceFlow } from './base.js';

/**
 * 气象流：蓝调时刻、彩虹、雾凇、银河季。
 * 这些是"状态型"浪漫——出现与否取决于实时天气，
 * 目前种子描述的是季节规律，接入天气 API 后可点亮为实时。
 */
const seed = [
  {
    id: 'weather:blue-hour', layer: 'earth', type: 'state',
    date: null, recurrence: 'daily',
    time: '日落后 20–30 分钟',
    title: '蓝调时刻 · 天空短暂地变成深蓝', shortTitle: '蓝调时刻',
    hook: '太阳落下后、天完全黑之前，有二十分钟天空是蓝色的',
    narrative: '日落后二十分钟左右，太阳已在地平线下，但余光仍能照亮高层大气，天空呈现出一种极深的蓝——摄影称之为 blue hour。它每天都有，却每天只有十几分钟，而且颜色因天气而异。',
    provenance: { text: '暮色苍茫，天色如蓝。', source: '天文暮光分级（民用暮光）' },
    poetry: [{ line: '落霞与孤鹜齐飞，秋水共长天一色。', source: '王勃《滕王阁序》' }],
    emotion: 'quiet', weight: 5,
    tags: ['蓝调时刻', '暮光', '天空', '摄影'],
    shareLine: '日落后有二十分钟，天空是深蓝色的。它每天都有，却很难撞见。'
  },
  {
    id: 'weather:rainbow', layer: 'earth', type: 'state',
    date: null, recurrence: 'conditional',
    title: '虹 · 雨后的一次光学巧合', shortTitle: '彩虹',
    hook: '背对太阳，雨幕里会出现七色圆弧',
    narrative: '彩虹需要三个条件同时满足：空气中有水滴、太阳在身后且高度较低、观察者站在合适的位置。所以它总是出现在雨后、清晨或傍晚。古人把虹当作一种预示，《诗经》里叫它「蝃蝀」——一种有性别、有脾气的存在。今天我们知道它是光的折射。',
    provenance: { text: '蝃蝀在东，莫之敢指。', source: '《诗经·鄘风·蝃蝀》' },
    poetry: [{ line: '蝃蝀在东，莫之敢指。', source: '《诗经·鄘风·蝃蝀》' }],
    emotion: 'wonder', weight: 5,
    tags: ['彩虹', '雨后', '诗经', '光学'],
    shareLine: '彩虹要三个条件同时满足才出现。看见时，还是像小时候一样想停下来。'
  },
  {
    id: 'weather:rime', layer: 'earth', type: 'state',
    date: { year: 2026, month: 12, day: 20 }, recurrence: 'annual',
    title: '雾凇 · 树开出了白色的花', shortTitle: '雾凇',
    hook: '低温加上雾气，树枝一夜之间挂满冰晶',
    narrative: '雾凇是低温时空气中水汽直接凝华在树枝上的白色冰晶。它不是雪，也不是霜，而是一种只在特定温差和湿度下才出现景象。一夜之间，整排树像开了白色的花。吉林人管它叫"树挂"，',
    provenance: { text: '雾凇，寒气凝结于木。', source: '《吉林通志》物候记载' },
    poetry: [{ line: '忽如一夜春风来，千树万树梨花开。', source: '岑参《白雪歌送武判官归京》' }],
    emotion: 'wonder', weight: 6,
    tags: ['雾凇', '冬天', '树挂', '物候'],
    shareLine: '雾凇一夜之间让整排树开出白花。忽如一夜春风来，千树万树梨花开。'
  },
  {
    id: 'weather:milky-way', layer: 'earth', type: 'state',
    date: { year: 2026, month: 7, day: 15 }, recurrence: 'annual',
    title: '银河季 · 夏天才看得见的星河', shortTitle: '银河季',
    hook: '夏季夜空，银河横贯天际',
    narrative: '夏夜的银河最为清晰——因为地球此时朝向银河系中心方向。在城市里需要去暗夜保护地，在光污染少的地方，肉眼就能看到那条横跨天际的乳白色光带。古人叫它「天河」，认为那是天上的河流。你看到的每一个光点，都是一颗遥远的恒星。',
    provenance: { text: '天河，亦曰银汉。', source: '《史记·天官书》' },
    poetry: [{ line: '星垂平野阔，月涌大江流。', source: '杜甫《旅夜书怀》' }],
    emotion: 'wonder', weight: 7,
    tags: ['银河', '夏天', '星空', '天河'],
    shareLine: '夏夜的银河横贯天际。你看到的每个光点，都是一颗遥远的恒星。'
  }
];

export const weatherFlow = new RomanceFlow({
  id: 'weather',
  name: '气象流',
  layer: 'earth',
  description: '蓝调时刻、彩虹、雾凇、银河季。看天吃饭的浪漫。',
  source: '天文暮光分级 / 地方物候志 / 待接入天气 API',
  status: 'seed',
  seed
});

export default weatherFlow;
