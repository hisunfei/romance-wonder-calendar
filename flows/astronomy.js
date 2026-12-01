import { RomanceFlow } from './base.js';

/** 天象流：复用已建好的天象库，把它转成统一记录 */
export function createAstronomyFlow(events = []) {
  const seed = events.map((e) => ({
    id: `astronomy:${e.id}`,
    layer: 'sky',
    type: e.subtype === 'fullmoon' || e.subtype === 'supermoon' ? 'state' : 'event',
    date: e.date,
    dateEnd: e.dateEnd || null,
    recurrence: e.recurrence || 'specific',
    time: e.peakTime || null,
    title: e.title,
    shortTitle: e.shortTitle || e.title,
    hook: e.hook,
    narrative: e.story,
    provenance: e.origin || { text: e.hook, source: e.keywords?.[0] || '天文观测' },
    poetry: e.poetry || [],
    viewing: e.viewing || null,
    emotion: e.emotion || 'wonder',
    weight: e.weight ?? 6,
    tags: [...(e.keywords || []), '天象'],
    shareLine: e.shareLine,
    sourceUrl: null,
    raw: { originalId: e.id, type: e.type, subtype: e.subtype }
  }));

  return new RomanceFlow({
    id: 'astronomy',
    name: '天象流',
    layer: 'sky',
    description: '月相、流星雨、日月食、行星合相。天空写给大地的信。',
    source: 'Star Walk 满月日历 / 中国天文学会科普',
    status: 'active',
    seed
  });
}

export default createAstronomyFlow;
