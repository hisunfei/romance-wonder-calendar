import { ReminderChannel } from './base.js';

class InAppChannel extends ReminderChannel {
  constructor() {
    super({ id: 'in-app', name: '应用内', description: '打开产品时看到，不打扰' });
  }
  render(reminder) {
    return {
      eyebrow: `${reminder.definition.dateLabel} · ${reminder.timing}`,
      title: reminder.title,
      body: reminder.definition.definition,
      primary: reminder.definition.primary?.shortTitle || '平静的一天',
      action: reminder.action
    };
  }
}

class BrowserChannel extends ReminderChannel {
  constructor() {
    super({ id: 'browser', name: '浏览器通知', description: '系统级推送，需要用户授权' });
  }
  render(reminder) {
    return {
      title: reminder.title,
      body: reminder.definition.primary?.hook || reminder.definition.definition,
      tag: reminder.dedupeKey
    };
  }
  async send(reminder) {
    const rendered = this.render(reminder);
    if (typeof Notification === 'undefined') {
      return { channel: this.id, status: 'unsupported', rendered, sentAt: new Date().toISOString() };
    }
    if (Notification.permission !== 'granted') {
      return { channel: this.id, status: 'needs-permission', rendered, sentAt: new Date().toISOString() };
    }
    try {
      new Notification(rendered.title, { body: rendered.body, tag: rendered.tag });
      return { channel: this.id, status: 'sent', rendered, sentAt: new Date().toISOString() };
    } catch (e) {
      return { channel: this.id, status: 'failed', error: e.message, rendered, sentAt: new Date().toISOString() };
    }
  }
}

class ShareCardChannel extends ReminderChannel {
  constructor() {
    super({ id: 'share-card', name: '分享卡', description: '可以转给某个人，复刻共同在场' });
  }
  render(reminder) {
    const p = reminder.definition.primary;
    return {
      eyebrow: '一封来自天空的邀请',
      title: `今晚，一起看${p?.shortTitle || '月亮'}`,
      body: p?.shareLine || reminder.definition.definition,
      time: p?.viewing?.time || '日落后',
      direction: p?.viewing?.direction || '抬头',
      action: 'view-invite'
    };
  }
}

class CalendarChannel extends ReminderChannel {
  constructor() {
    super({ id: 'calendar', name: '日历订阅', description: '生成 .ics，导入系统日历' });
  }
  render(reminder) {
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//浪漫一点的事情//CN',
      'BEGIN:VEVENT',
      `UID:${reminder.dedupeKey}@romance.local`,
      `DTSTAMP:${reminder.triggerAt.replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
      `DTSTART:${reminder.triggerAt.replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
      `SUMMARY:${reminder.title}`,
      `DESCRIPTION:${reminder.definition.definition}`,
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    return { filename: `${reminder.date}.ics`, content: ics };
  }
}

class EmailChannel extends ReminderChannel {
  constructor() {
    super({ id: 'email', name: '邮件', description: '需要配置邮件服务', available: false });
  }
}

export const channels = [
  new InAppChannel(),
  new BrowserChannel(),
  new ShareCardChannel(),
  new CalendarChannel(),
  new EmailChannel()
];

export function getChannel(id) {
  return channels.find((c) => c.id === id) || null;
}

export { InAppChannel, BrowserChannel, ShareCardChannel, CalendarChannel, EmailChannel };
