/**
 * 提醒引擎
 *
 * 输入：知识库定义 + 用户偏好
 * 输出：排好时间、生成好文案、指定好渠道的 Reminder
 *
 * 它不认识任何信息流，也不修改知识库。
 * 把知识库换成别的实现、把渠道换成短信/微信，都不影响这里。
 */

import { makeReminder, CHANNELS, TIMINGS } from './base.js';
import { timingStrategies, getTiming } from './timing.js';
import { channels, getChannel } from './channels.js';

export const DEFAULT_PREFERENCES = {
  enabled: true,
  timings: ['morning', 'sunset', 'dawn', 'moment'],
  channels: ['in-app', 'browser', 'share-card'],
  maxPerDay: 3,
  quietHours: { start: 23, end: 7 },
  morningHour: 8
};

function composeTitle(definition, timing) {
  const p = definition.primary;
  if (!p) return `今天，${definition.moonPhase.name}`;
  const words = {
    dawn: '天快亮了',
    sunset: '该抬头了',
    moment: '就是现在',
    morning: '今天有件事',
    custom: '提醒你'
  };
  return `${words[timing] || '提醒'}：${p.shortTitle}`;
}

function composeBody(definition, channel) {
  const p = definition.primary;
  if (channel === 'share-card') return p?.shareLine || definition.definition;
  if (channel === 'browser') return p?.hook || definition.definition;
  if (channel === 'calendar') return definition.definition;
  return definition.definition;
}

export class ReminderEngine {
  constructor(preferences = {}) {
    this.preferences = { ...DEFAULT_PREFERENCES, ...preferences };
    this.sent = new Map();
  }

  setPreferences(prefs) {
    this.preferences = { ...this.preferences, ...prefs };
    return this;
  }

  /** 某条定义是否适合某个时机 */
  triggerFor(definition, timingId) {
    const strategy = getTiming(timingId);
    if (!strategy) return null;
    return strategy.computeTrigger(definition, this.preferences);
  }

  /** 为某一天生成提醒计划 */
  plan(definition, preferences = {}) {
    const prefs = { ...this.preferences, ...preferences };
    if (!prefs.enabled || !definition) return [];

    const planned = [];
    const seen = new Set();

    for (const timingId of prefs.timings) {
      if (!TIMINGS[timingId]) continue;
      const triggerAt = this.triggerFor(definition, timingId);
      if (!triggerAt) continue;

      // 每日概览对平静的日子也有意义，其余时机只在有定义时触发
      if (!definition.isSpecial && timingId !== 'morning') continue;

      for (const channelId of prefs.channels) {
        if (!CHANNELS[channelId]) continue;
        const dedupeKey = `${definition.date}:${timingId}:${channelId}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        const reminder = makeReminder(definition, {
          timing: timingId,
          channel: channelId,
          triggerAt,
          title: composeTitle(definition, timingId),
          body: composeBody(definition, channelId),
          action: channelId === 'share-card' ? 'view-invite' : 'view-today',
          priority: definition.isSpecial ? 'high' : 'normal'
        });
        planned.push(reminder);
      }
    }

    return planned
      .filter((r) => this._notInQuietHours(r, prefs))
      .slice(0, prefs.maxPerDay)
      .sort((a, b) => a.triggerAt.localeCompare(b.triggerAt));
  }

  _notInQuietHours(reminder, prefs) {
    if (!prefs.quietHours) return true;
    const hour = new Date(reminder.triggerAt).getHours();
    const { start, end } = prefs.quietHours;
    // 跨午夜的静默时段（如 23:00–07:00）
    if (start > end) return !(hour >= start || hour < end);
    return !(hour >= start && hour < end);
  }

  /** 生成未来 N 天的提醒计划 */
  schedule(kb, days = 7, fromDate = new Date(), preferences = {}) {
    const out = [];
    const cursor = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    for (let i = 0; i <= days; i++) {
      const definition = kb.define(cursor);
      out.push(...this.plan(definition, preferences));
      cursor.setDate(cursor.getDate() + 1);
    }
    return out.sort((a, b) => a.triggerAt.localeCompare(b.triggerAt));
  }

  /** 送达一条提醒；同一条只发一次 */
  async send(reminder) {
    if (this.sent.has(reminder.dedupeKey)) {
      return { ...reminder, status: 'duplicate' };
    }
    const channel = getChannel(reminder.channel);
    if (!channel) return { ...reminder, status: 'unknown-channel' };
    const result = await channel.send(reminder);
    this.sent.set(reminder.dedupeKey, result.sentAt);
    return { ...reminder, status: result.status, result };
  }

  /** 渲染某条提醒在各渠道的样子 */
  preview(reminder) {
    const out = {};
    for (const channel of channels) {
      out[channel.id] = {
        name: channel.name,
        available: channel.available,
        rendered: channel.render(reminder)
      };
    }
    return out;
  }

  info() {
    return {
      timings: timingStrategies.map((t) => ({ id: t.id, name: t.name, description: t.description })),
      channels: channels.map((c) => ({ id: c.id, name: c.name, description: c.description, available: c.available })),
      preferences: this.preferences
    };
  }
}

export default ReminderEngine;
