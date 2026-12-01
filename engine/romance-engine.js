/**
 * 浪漫历 · 核心引擎
 *
 * 唯一的核心能力：把任意一个日子，翻译成一段有出处的浪漫叙事。
 *
 * 设计原则：
 * 1. 纯函数式，不依赖 DOM、不依赖网络，可在浏览器/Node/小程序中直接复用
 * 2. 数据源通过构造参数注入，未来可换成 API、数据库、LLM 生成结果
 * 3. 所有输出带 provenance（出处），这是产品的护城河
 */

const SYNODIC_MONTH = 29.530588853;
const KNOWN_NEW_MOON_UTC = Date.UTC(2000, 0, 6, 18, 14);

const MOON_NAMES = [
  { max: 0.03, name: '新月', desc: '月亮藏在太阳背后，几乎看不见' },
  { max: 0.22, name: '蛾眉月', desc: '一弯细眉，挂在日落后不久' },
  { max: 0.28, name: '上弦月', desc: '半月如弓，黄昏时已在头顶' },
  { max: 0.47, name: '盈凸月', desc: '接近圆满，光一点点满起来' },
  { max: 0.53, name: '满月', desc: '整夜可见，完整的圆' },
  { max: 0.72, name: '亏凸月', desc: '圆满之后，慢慢收起光' },
  { max: 0.78, name: '下弦月', desc: '后半夜的东天，另一半的月' },
  { max: 0.97, name: '残月', desc: '黎明前最后一弯，天快亮了' },
  { max: 1.01, name: '新月', desc: '又一轮开始' }
];

const EMOTION_LABELS = {
  wonder: '震撼',
  tenderness: '温柔',
  longing: '思念'
};

function pad(n) {
  return String(n).padStart(2, '0');
}

function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDateKey(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, m - 1, d);
}

function daysBetween(a, b) {
  const start = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const end = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((end - start) / 86400000);
}

function formatDate(date) {
  const week = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()];
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日 · 星期${week}`;
}

/** 计算月相（精度约 1 天，足够产品叙事使用） */
export function moonPhase(date) {
  const days = (date.getTime() - KNOWN_NEW_MOON_UTC) / 86400000;
  const raw = ((days % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH / SYNODIC_MONTH;
  const info = MOON_NAMES.find((m) => raw < m.max) || MOON_NAMES[MOON_NAMES.length - 1];
  return {
    fraction: Math.round(raw * 100) / 100,
    name: info.name,
    desc: info.desc,
    illumination: Math.round((1 - Math.cos(raw * 2 * Math.PI)) / 2 * 100)
  };
}

export class RomanceEngine {
  constructor(dataset) {
    this.events = Array.isArray(dataset?.events) ? dataset.events.slice() : [];
    this.templates = Array.isArray(dataset?.templates) ? dataset.templates.slice() : [];
    this.meta = dataset?.meta || {};

    this.events.sort((a, b) => {
      const da = a.date ? Date.UTC(a.date.year, a.date.month - 1, a.date.day) : 0;
      const db = b.date ? Date.UTC(b.date.year, b.date.month - 1, b.date.day) : 0;
      return da - db;
    });
  }

  /** 运行时追加数据源——这是"可扩展"的入口 */
  addEvents(events) {
    this.events.push(...events);
    this.events.sort((a, b) => {
      const da = a.date ? Date.UTC(a.date.year, a.date.month - 1, a.date.day) : 0;
      const db = b.date ? Date.UTC(b.date.year, b.date.month - 1, b.date.day) : 0;
      return da - db;
    });
    return this;
  }

  /** 一个事件是否命中某一天 */
  matchesDay(event, date) {
    if (!event.date) return false;
    const y = date.getFullYear();
    const m = date.getMonth() + 1;
    const d = date.getDate();

    if (event.recurrence === 'annual') {
      if (event.date.month !== m || event.date.day !== d) return false;
      if (event.date.year && event.date.year !== y) return false;
      return true;
    }

    if (event.date.year !== y || event.date.month !== m) return false;
    if (event.date.day === d) return true;

    if (event.dateEnd) {
      const start = new Date(event.date.year, event.date.month - 1, event.date.day);
      const end = new Date(event.dateEnd.year, event.dateEnd.month - 1, event.dateEnd.day);
      return date >= start && date <= end;
    }
    return false;
  }

  /** 查找某天的全部事件，按权重排序 */
  findEvents(date) {
    return this.events
      .filter((event) => this.matchesDay(event, date))
      .sort((a, b) => (b.weight || 5) - (a.weight || 5));
  }

  /** 距离下一场奇观的倒计时 */
  nextEvent(fromDate = new Date()) {
    const today = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    const upcoming = this.events
      .filter((e) => e.date && e.recurrence !== 'annual')
      .map((e) => ({
        event: e,
        date: new Date(e.date.year, e.date.month - 1, e.date.day),
        value: Date.UTC(e.date.year, e.date.month - 1, e.date.day)
      }))
      .filter((x) => x.value >= today)
      .sort((a, b) => a.value - b.value)[0];

    if (!upcoming) return null;
    return {
      event: upcoming.event,
      date: upcoming.date,
      daysAway: daysBetween(fromDate, upcoming.date)
    };
  }

  /** 普通日子的叙事：连没有奇观的一天，也给出它自己的浪漫 */
  fallbackNarrative(date) {
    const phase = moonPhase(date);
    const next = this.nextEvent(date);
    const countdown = next && next.daysAway > 0
      ? `距离下一场「${next.event.shortTitle || next.event.title}」还有 ${next.daysAway} 天。`
      : '';

    return {
      headline: `${phase.name} · 一个安静的日子`,
      hook: `今夜${phase.name}，照亮 ${phase.illumination}%`,
      narrative: `${phase.desc}。${countdown}今天没有被写进任何天文日历。抬头看一眼，月亮是 ${phase.name}。`,
      poetry: [{ line: '今人不见古时月，今月曾经照古人。', source: '李白《把酒问月》' }],
      origin: null,
      viewing: null,
      shareLine: `今夜${phase.name}，照亮 ${phase.illumination}%。`,
      emotion: 'tenderness'
    };
  }

  /** 核心 API：日期 → 浪漫叙事 */
  getDayRomance(dateInput = new Date()) {
    const date = dateInput instanceof Date ? dateInput : parseDateKey(dateInput);
    const events = this.findEvents(date);
    const phase = moonPhase(date);

    if (events.length === 0) {
      return {
        date: toDateKey(date),
        dateLabel: formatDate(date),
        moonPhase: phase,
        isSpecial: false,
        ...this.fallbackNarrative(date)
      };
    }

    const primary = events[0];
    const others = events.slice(1);

    return {
      date: toDateKey(date),
      dateLabel: formatDate(date),
      moonPhase: phase,
      isSpecial: true,
      headline: primary.title,
      shortTitle: primary.shortTitle || primary.title,
      hook: primary.hook,
      narrative: primary.story,
      origin: primary.origin || null,
      poetry: primary.poetry || [],
      viewing: primary.viewing || null,
      shareLine: primary.shareLine,
      emotion: primary.emotion || 'wonder',
      emotionLabel: EMOTION_LABELS[primary.emotion] || '浪漫',
      type: primary.type,
      keywords: primary.keywords || [],
      alsoToday: others.map((e) => ({ title: e.title, shortTitle: e.shortTitle })),
      eventCount: events.length,
      _event: primary
    };
  }

  /** 延展 1：未来 N 天的浪漫预告 */
  getUpcoming(days = 30, fromDate = new Date()) {
    const out = [];
    const cursor = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    for (let i = 1; i <= days; i++) {
      cursor.setDate(cursor.getDate() + 1);
      const romance = this.getDayRomance(cursor);
      if (romance.isSpecial) out.push(romance);
    }
    return out;
  }

  /** 延展 2：人生时刻的天空档案 */
  getMomentRomance(dateInput, moment = {}) {
    const romance = this.getDayRomance(dateInput);
    const template = this.templates.find((t) => t.id === (moment.templateId || 'same-moon')) || this.templates[0];

    const title = moment.title || '那一天';
    const years = moment.date ? daysBetween(new Date(moment.date), new Date(romance.date)) : null;

    return {
      moment: title,
      yearsAgo: years !== null ? Math.round(years / 365.25) : null,
      date: romance.date,
      dateLabel: romance.dateLabel,
      headline: romance.isSpecial ? romance.headline : `${romance.moonPhase.name} · ${title}`,
      skyStory: romance.isSpecial ? romance.narrative : romance.narrative,
      humanStory: template?.story || '',
      origin: romance.origin || template?.origin || null,
      poetry: romance.poetry.length ? romance.poetry : template?.poetry || [],
      shareLine: `${title}那天的天空：${romance.shortTitle || romance.moonPhase.name}。${template?.hook || ''}`,
      emotion: romance.emotion || 'tenderness'
    };
  }

  /** 延展 3：邀约卡数据（共同在场） */
  createInvitation(romanceOrDate, from = '我', to = '你') {
    const romance = romanceOrDate?.date ? romanceOrDate : this.getDayRomance(romanceOrDate);
    const viewing = romance.viewing || {};

    return {
      type: 'invitation',
      title: `今晚，一起看${romance.shortTitle || '月亮'}`,
      from,
      to,
      date: romance.date,
      dateLabel: romance.dateLabel,
      time: viewing.time || '日落后',
      direction: viewing.direction || '抬头',
      hook: romance.hook,
      narrative: romance.narrative,
      shareLine: `${from}想和你一起看：${romance.shareLine || romance.hook}`,
      verse: romance.poetry?.[0] || null,
      actions: ['接受邀约', '换个时间', '发给另一个人']
    };
  }

  /** 延展 4：月历——每天是否有奇观，供日历视图使用 */
  getCalendar(year, month) {
    const days = new Date(year, month, 0).getDate();
    const result = [];
    for (let d = 1; d <= days; d++) {
      const date = new Date(year, month - 1, d);
      const events = this.findEvents(date);
      result.push({
        day: d,
        date: toDateKey(date),
        isSpecial: events.length > 0,
        primary: events[0]?.shortTitle || events[0]?.title || null,
        emotion: events[0]?.emotion || null,
        moonPhase: moonPhase(date).name
      });
    }
    return result;
  }

  /** 延展 5：搜索知识库 */
  search(keyword) {
    const q = String(keyword || '').trim();
    if (!q) return [];
    return this.events.filter((e) => {
      const haystack = [e.title, e.shortTitle, e.hook, e.story, e.origin?.text, ...(e.keywords || [])]
        .filter(Boolean)
        .join(' ');
      return haystack.includes(q);
    });
  }

  /** 全部事件，供知识库视图使用 */
  listEvents() {
    return this.events.map((e) => ({
      id: e.id,
      type: e.type,
      title: e.title,
      date: e.date,
      hook: e.hook,
      emotion: e.emotion,
      keywords: e.keywords || []
    }));
  }
}

export default RomanceEngine;
