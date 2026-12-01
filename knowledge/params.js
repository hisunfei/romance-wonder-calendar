/**
 * 浪漫定义参数 · 决定"哪些事算数"
 *
 * 这是产品从"日历告诉你会发生什么"转向"你决定日历怎么标记"的关键：
 * 每一条信息流、每一种派生浪漫（月相节点 / 临近奇观 / 背景氛围）都是开关。
 * 参数变化 → 定义重算 → 日历重新点亮。
 *
 * 本文件是纯函数，浏览器与 Node 都能用（不依赖 fs / crypto）。
 */

/** 8 条信息流开关 */
export const FLOW_OPTIONS = [
  { id: 'astronomy', label: '天象', hint: '月相、流星雨、日月食、行星合相' },
  { id: 'solar-term', label: '节气', hint: '二十四节气与七十二候' },
  { id: 'phenology', label: '物候', hint: '花开、鸟归、蝉鸣、叶黄' },
  { id: 'classic', label: '典籍', hint: '诗词神话按日索引' },
  { id: 'tide', label: '潮汐', hint: '大潮、钱塘潮、月亮牵引' },
  { id: 'city', label: '城市', hint: '樱花季、灯会、夜市、初雪' },
  { id: 'weather', label: '气象', hint: '蓝调时刻、彩虹、雾凇、银河季' },
  { id: 'personal', label: '个人时刻', hint: '你自己录入的纪念日' }
];

/** 3 种附加开关：前两种是派生浪漫，七十二候只作为平日志、不点亮日历 */
export const EXTRA_OPTIONS = [
  { id: 'moonNodes', label: '月相节点', hint: '满月 / 新月 / 上弦 / 下弦也算特别' },
  { id: 'nearby', label: '临近奇观', hint: '大事件前后一天算前夜 / 余韵' },
  { id: 'pentads', label: '七十二候', hint: '每一候写进平日志，有出处、不点亮日历' }
];

/** 6 条背景氛围开关：没有具体日子、但每天都能作为氛围的记录 */
export const AMBIENT_OPTIONS = [
  { id: 'classic:venus', label: '长庚转启明', hint: '《诗经》里的金星，黄昏与黎明是同一颗' },
  { id: 'classic:moon-poem', label: '月下心事', hint: '同一轮月，照过不同人的心事' },
  { id: 'tide:moon-pull', label: '月亮的牵引', hint: '月亮一直在拉扯地球，只是你感觉不到' },
  { id: 'city:night-market', label: '夜市', hint: '人间最实在的浪漫，在收摊前的灯火里' },
  { id: 'weather:blue-hour', label: '蓝调时刻', hint: '日落后二十分钟，天空短暂变成蓝色' },
  { id: 'weather:rainbow', label: '彩虹', hint: '雨后的一次光学巧合' }
];

/** 默认参数：8 流全开、派生全关、七十二候开、6 条背景全开（旧参数缺字段按原默认值处理） */
export const DEFAULT_PARAMS = Object.freeze({
  enabledFlows: Object.freeze(Object.fromEntries(FLOW_OPTIONS.map((f) => [f.id, true]))),
  moonNodes: false,
  nearby: false,
  pentads: true,
  ambientOptions: Object.freeze(Object.fromEntries(AMBIENT_OPTIONS.map((a) => [a.id, true])))
});

/** 归一化：补齐缺省、丢弃未知键，保证 hash 稳定 */
export function normalizeParams(input) {
  const src = input && typeof input === 'object' ? input : {};
  const flowsIn = src.enabledFlows && typeof src.enabledFlows === 'object' ? src.enabledFlows : {};
  const enabledFlows = {};
  for (const f of FLOW_OPTIONS) {
    enabledFlows[f.id] = flowsIn[f.id] !== false;
  }
  const extra = {};
  for (const e of EXTRA_OPTIONS) {
    // 七十二候默认开（旧参数缺字段也开）；月相节点 / 临近奇观默认关。
    extra[e.id] = e.id === 'pentads' ? src[e.id] !== false : (src[e.id] === true);
  }
  const ambientIn = src.ambientOptions && typeof src.ambientOptions === 'object' ? src.ambientOptions : {};
  const ambientOptions = {};
  for (const a of AMBIENT_OPTIONS) {
    ambientOptions[a.id] = ambientIn[a.id] !== false;
  }
  return { enabledFlows, ...extra, ambientOptions };
}

/** 稳定序列化：键固定顺序，浏览器与 Node 得到同一串 */
export function canonicalParams(params) {
  const p = normalizeParams(params);
  const flowKeys = FLOW_OPTIONS.map((f) => f.id);
  const ambientKeys = AMBIENT_OPTIONS.map((a) => a.id);
  return JSON.stringify({
    enabledFlows: Object.fromEntries(flowKeys.map((k) => [k, p.enabledFlows[k]])),
    moonNodes: p.moonNodes,
    nearby: p.nearby,
    pentads: p.pentads,
    ambientOptions: Object.fromEntries(ambientKeys.map((k) => [k, p.ambientOptions[k]]))
  });
}

/** 纯 JS 哈希（FNV-1a 变体），不依赖 crypto，浏览器可复算用于陈旧判断 */
export function hashParams(params) {
  const text = canonicalParams(params);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** 可读摘要：给状态条显示"当前几开几关" */
export function describeParams(params) {
  const p = normalizeParams(params);
  const on = FLOW_OPTIONS.filter((f) => p.enabledFlows[f.id]).map((f) => f.label);
  const extras = EXTRA_OPTIONS.filter((e) => p[e.id]).map((e) => e.label);
  const ambients = AMBIENT_OPTIONS.filter((a) => p.ambientOptions[a.id]).map((a) => a.label);
  return `信息流 ${on.length}/${FLOW_OPTIONS.length}（${on.join('、') || '无'}）`
    + ` · 派生 ${extras.length}/${EXTRA_OPTIONS.length}${extras.length ? '：' + extras.join('、') : ''}`
    + ` · 背景 ${ambients.length}/${AMBIENT_OPTIONS.length}${ambients.length ? '：' + ambients.join('、') : ''}`;
}
