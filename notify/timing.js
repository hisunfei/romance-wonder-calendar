import { TimingStrategy } from './base.js';

/** 从叙事里的自然时间描述推断具体时刻 */
function parseTimeHint(viewing = {}) {
  const text = `${viewing.time || ''} ${viewing.tip || ''}`;
  const match = text.match(/(\d{1,2})[:：](\d{2})/);
  if (match) return { hour: Number(match[1]), minute: Number(match[2]) };
  if (/黎明|凌晨|日出前|后半夜/.test(text)) return { hour: 5, minute: 0 };
  if (/日落|傍晚|月升|黄昏/.test(text)) return { hour: 17, minute: 30 };
  if (/正午|中午/.test(text)) return { hour: 12, minute: 0 };
  if (/整夜|全天/.test(text)) return { hour: 20, minute: 0 };
  return null;
}

function at(dateKey, hour, minute) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d, hour, minute, 0);
  return date.toISOString();
}

class DawnTiming extends TimingStrategy {
  constructor() {
    super({ id: 'dawn', name: '黎明前', description: '流星雨、行星连珠等后半夜天象' });
  }
  computeTrigger(definition) {
    const r = definition.primary;
    if (!r) return null;
    const text = `${r.title || ''} ${r.hook || ''} ${r.time || ''} ${r.viewing?.time || ''} ${r.viewing?.tip || ''}`;
    if (!/黎明|凌晨|日出前|后半夜|流星|行星连珠/.test(text)) return null;
    const t = parseTimeHint(r.viewing || {});
    // 黎明时机锁定在凌晨，不要被正文里的 20:00 之类带偏
    const hour = t && t.hour >= 0 && t.hour < 7 ? t.hour : 5;
    return at(definition.date, hour, t?.minute ?? 0);
  }
}

class SunsetTiming extends TimingStrategy {
  constructor() {
    super({ id: 'sunset', name: '日落时分', description: '月升、超级月亮等暮色天象' });
  }
  computeTrigger(definition) {
    const r = definition.primary;
    if (!r?.viewing) return null;
    const text = `${r.viewing.time || ''} ${r.viewing.tip || ''}`;
    if (!/日落|傍晚|月升|黄昏|暮色/.test(text)) return null;
    const t = parseTimeHint(r.viewing);
    return at(definition.date, t?.hour ?? 17, t?.minute ?? 30);
  }
}

class MomentTiming extends TimingStrategy {
  constructor() {
    super({ id: 'moment', name: '事件时刻', description: '食甚、极大期等精确时刻' });
  }
  computeTrigger(definition) {
    const r = definition.primary;
    if (!r?.viewing) return null;
    const t = parseTimeHint(r.viewing);
    if (!t) return null;
    const text = `${r.viewing.time || ''}`;
    if (!/\d{1,2}[:：]\d{2}|食甚|食既|极大/.test(text)) return null;
    return at(definition.date, t.hour, t.minute);
  }
}

class MorningTiming extends TimingStrategy {
  constructor() {
    super({ id: 'morning', name: '每日概览', description: '早上给一句当天的浪漫定义' });
  }
  computeTrigger(definition, context = {}) {
    const hour = context.morningHour ?? 8;
    return at(definition.date, hour, 0);
  }
}

class CustomTiming extends TimingStrategy {
  constructor() {
    super({ id: 'custom', name: '自定义', description: '用户指定的时间' });
  }
  computeTrigger(definition, context = {}) {
    if (!context.customTime) return null;
    const [h, m] = context.customTime.split(':').map(Number);
    return at(definition.date, h ?? 9, m ?? 0);
  }
}

export const timingStrategies = [
  new DawnTiming(),
  new SunsetTiming(),
  new MomentTiming(),
  new MorningTiming(),
  new CustomTiming()
];

export function getTiming(id) {
  return timingStrategies.find((t) => t.id === id) || null;
}

export { parseTimeHint };
