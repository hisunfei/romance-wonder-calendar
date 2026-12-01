/**
 * 提醒模块 · 统一协议
 *
 * 这是产品的第三部分，与前两部分完全解耦：
 *   1. 信息收集  flows/        → RomanceRecord
 *   2. 每日定义  knowledge/    → DailyDefinition
 *   3. 如何提醒  notify/       → Reminder
 *
 * 提醒模块只消费 DailyDefinition，不认识任何流，也不改知识库。
 *
 * 两个可替换的扩展点：
 *   TimingStrategy  决定「什么时候提醒」
 *   ReminderChannel 决定「通过什么渠道送达」
 */

export const CHANNELS = {
  'in-app': { label: '应用内', available: true },
  browser: { label: '浏览器通知', available: true },
  'share-card': { label: '分享卡', available: true },
  calendar: { label: '日历订阅', available: true },
  email: { label: '邮件', available: false }
};

export const TIMINGS = {
  dawn: { label: '黎明前', desc: '流星雨、行星连珠等后半夜天象' },
  sunset: { label: '日落时分', desc: '月升、超级月亮等暮色天象' },
  moment: { label: '事件时刻', desc: '食甚、极大期等精确时刻' },
  morning: { label: '每日概览', desc: '早上给一句当天的浪漫定义' },
  custom: { label: '自定义', desc: '用户指定的时间' }
};

/**
 * 统一提醒结构。
 * 内容来自知识库定义，提醒模块自己不生产叙事。
 */
export function makeReminder(definition, fields = {}) {
  return {
    id: fields.id || `reminder:${definition.date}:${fields.timing || 'morning'}:${fields.channel || 'in-app'}`,
    date: definition.date,
    timing: fields.timing || 'morning',
    channel: fields.channel || 'in-app',
    triggerAt: fields.triggerAt || null,
    title: fields.title || '',
    body: fields.body || '',
    action: fields.action || 'view-today',
    priority: fields.priority || 'normal',
    dedupeKey: `${definition.date}:${fields.timing || 'morning'}:${fields.channel || 'in-app'}`,
    definition: {
      date: definition.date,
      dateLabel: definition.dateLabel,
      definition: definition.definition,
      isSpecial: definition.isSpecial,
      primary: definition.primary ? {
        title: definition.primary.title,
        shortTitle: definition.primary.shortTitle,
        hook: definition.primary.hook,
        shareLine: definition.primary.shareLine,
        flow: definition.primary.flow,
        layer: definition.primary.layer,
        viewing: definition.primary.viewing
      } : null,
      emotion: definition.emotion
    },
    createdAt: new Date().toISOString()
  };
}

/** 时机策略基类：决定某条定义该在什么时候提醒 */
export class TimingStrategy {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.description = config.description || '';
  }

  /** 返回 Date 或 null（表示该定义不适合这个时机） */
  computeTrigger(definition, context = {}) {
    return null;
  }
}

/** 渠道基类：决定提醒怎么送达 */
export class ReminderChannel {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.description = config.description || '';
    this.available = config.available !== false;
  }

  /** 把 Reminder 渲染成该渠道需要的格式 */
  render(reminder) {
    return { title: reminder.title, body: reminder.body };
  }

  /** 实际送达。默认返回预览结果，真渠道由子类覆写 */
  async send(reminder) {
    return {
      channel: this.id,
      status: this.available ? 'preview' : 'unavailable',
      rendered: this.render(reminder),
      sentAt: new Date().toISOString()
    };
  }
}

export default makeReminder;
