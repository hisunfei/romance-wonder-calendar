/**
 * 知识库 · 每天浪漫点的定义者
 *
 * 上游：所有信息流规整后的 RomanceRecord
 * 下游：对任意一天，给出"今天浪漫在哪"的定义
 *
 * 知识库不生产浪漫，它负责判断：
 *   哪条记录定义今天、哪条只是背景、各层分别有什么。
 *
 * 参数化：define(date, params) 让用户决定哪些流、哪些派生浪漫算数。
 *   参数变化 → 命中集合变化 → 定义变化 → 日历重新点亮。
 */

import { LAYERS, recordMatchesDay, makeRecord } from '../flows/base.js';
import { moonPhase } from '../engine/romance-engine.js';
import { normalizeParams, DEFAULT_PARAMS, AMBIENT_OPTIONS } from './params.js';

function formatDate(date) {
  const week = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()];
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日 · 星期${week}`;
}

function toKey(date) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/** 会被当成"月相节点"的月相名 */
const MOON_NODE_NAMES = new Set(['满月', '新月', '上弦月', '下弦月']);

export class KnowledgeBase {
  constructor() {
    this.records = new Map();
    this.flows = new Map();
    this.ingestedAt = null;
  }

  /** 把所有记录的来源流登记进来 */
  registerFlows(flows) {
    flows.forEach((flow) => this.flows.set(flow.id, flow));
    return this;
  }

  /** 记录入库：同一个 id 覆盖，保证幂等 */
  addRecords(records) {
    let added = 0;
    for (const r of records) {
      if (!this.records.has(r.id)) added++;
      this.records.set(r.id, r);
    }
    this.ingestedAt = new Date().toISOString();
    return added;
  }

  /** 跑完所有流并入库 */
  async ingest(flows, context = {}) {
    let total = 0;
    for (const flow of flows) {
      const records = await flow.run(context);
      total += this.addRecords(records);
    }
    return total;
  }

  all() {
    return Array.from(this.records.values());
  }

  /** 某一天命中的记录（含跨天事件、每年重复） */
  recordsFor(dateInput) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    return this.all().filter((r) => recordMatchesDay(r, date));
  }

  /**
   * 背景记录：没有具体日期、但每天都可以作为氛围出现。
   * 只接受点亮的背景开关，且遵守信息流开关；顺序固定按 AMBIENT_OPTIONS，便于确定性轮换。
   */
  ambientFor(dateInput, paramsInput = DEFAULT_PARAMS) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const params = normalizeParams(paramsInput);
    const targetMonth = date.getMonth() + 1;
    const allowed = new Set(
      AMBIENT_OPTIONS.filter((a) => params.ambientOptions[a.id] !== false).map((a) => a.id)
    );
    const found = this.all().filter((r) => {
      if (!allowed.has(r.id)) return false;
      if (params.enabledFlows[r.flow] === false) return false;
      if (r.date) return false;
      if (r.recurrence === 'daily' || r.recurrence === 'universal' || r.recurrence === 'conditional') return true;
      if (r.recurrence === 'monthly' && r.date?.month === targetMonth) return true;
      return false;
    });
    return AMBIENT_OPTIONS
      .map((a) => found.find((r) => r.id === a.id))
      .filter(Boolean);
  }

  /**
   * 当天的候（七十二候平日志）。
   * 候以 2026 年的日期落库、recurrence='annual'，跨年时只比对月日，忽略年份；
   * 它们独立于信息流开关，只受 params.pentads 控制，且永远不参与点亮判定。
   */
  ordinaryFor(dateInput, paramsInput = DEFAULT_PARAMS) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const params = normalizeParams(paramsInput);
    if (params.pentads === false) return [];
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return this.all().filter((r) =>
      r.role === 'ordinary'
      && r.date?.month === month
      && r.date?.day === day
    );
  }

  /** 参数过滤后的当日记录 */
  _enabledRecordsFor(date, params) {
    return this.all().filter((r) =>
      params.enabledFlows[r.flow] !== false && recordMatchesDay(r, date)
    );
  }

  /** 月相节点 → 一条可点亮当天的虚拟记录（带出处，遵守硬约束） */
  _moonNodeRecord(date, phase) {
    return makeRecord('moon-node', {
      id: `moon-node:${toKey(date)}:${phase.name}`,
      layer: 'sky',
      type: 'node',
      date: { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() },
      recurrence: 'specific',
      title: phase.name,
      shortTitle: phase.name,
      hook: `今夜是${phase.name}`,
      narrative: `月亮走到${phase.name}的位置。${phase.desc}。照亮 ${phase.illumination}%。这是天空自己的节拍，不需要被写进日历也准时。`,
      provenance: { source: '天文历法 · 月相周期', text: '朔望月约 29.53 天，月相依次为朔、眉、弦、望。' },
      emotion: 'wonder',
      weight: 4,
      tags: ['月相', phase.name],
      shareLine: `${phase.name}，是天空写给今天的注脚。`
    });
  }

  /**
   * 临近奇观 → 前夜 / 余韵的虚拟记录。
   * 只处理真正"发生在一刻"的事件（流星雨、食、合相、大潮等）。
   * 状态型记录（七十二候、节气、花信）本就是一段日子，做"余韵"会变成
   * "昨天是闭塞而成冬"这种不通的句子，因此在这里挡掉。
   */
  _nearbyRecord(record, delta) {
    const isEve = delta < 0;
    const label = isEve ? '前夜' : '余韵';
    const name = record.shortTitle || record.title;
    const hook = String(record.hook || '').replace(/[。！？.!?]+$/, '');
    return makeRecord('nearby', {
      id: `nearby:${record.id}:${label}`,
      layer: record.layer,
      type: 'echo',
      date: record.date,
      recurrence: record.recurrence,
      title: `${name}·${label}`,
      shortTitle: `${name}·${label}`,
      hook: `${isEve ? '明夜' : '昨夜'}的${name}`,
      narrative: `${isEve ? '明夜' : '昨夜'}是${name}。${hook}。浪漫有时发生在事情的前后，而不只是当天。`,
      provenance: record.provenance,
      emotion: record.emotion,
      weight: 2,
      tags: [...(record.tags || []), label],
      shareLine: `${label}：${record.shareLine || record.hook}`
    });
  }

  /** 只有瞬时发生的事件才配拥有前夜/余韵；状态型记录不参与 */
  _isNearable(record) {
    if (record.role === 'ordinary') return false;
    if (record.flow === 'nearby' || record.flow === 'moon-node') return false;
    if (record.type === 'state' || record.type === 'node') return false;
    return record.type === 'event' || record.layer === 'sky' || record.flow === 'astronomy';
  }

  /**
   * 核心能力：定义某一天的浪漫点。
   * @param {Date|string} dateInput
   * @param {object} paramsInput 缺省为 DEFAULT_PARAMS（与历史行为一致）
   */
  define(dateInput = new Date(), paramsInput = DEFAULT_PARAMS) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const params = normalizeParams(paramsInput);
    const phase = moonPhase(date);
    const ambient = this.ambientFor(date, params);
    const ordinary = this.ordinaryFor(date, params);
    // 平日志（七十二候）绝不进入点亮候选；背景氛围同样只做氛围，不再提升为主定义。
    const records = this._enabledRecordsFor(date, params)
      .filter((r) => r.role !== 'ordinary');

    // 派生浪漫：月相节点 / 临近奇观
    const extras = [];
    if (params.moonNodes && MOON_NODE_NAMES.has(phase.name)) {
      extras.push(this._moonNodeRecord(date, phase));
    }
    if (params.nearby) {
      for (const delta of [-1, 1]) {
        const neighbor = new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
        const near = this._enabledRecordsFor(neighbor, params)
          .filter((r) => this._isNearable(r) && !records.some((x) => x.id === r.id));
        for (const r of near.slice(0, 2)) extras.push(this._nearbyRecord(r, delta));
      }
    }

    const candidates = [...records, ...extras];

    if (candidates.length === 0) {
      if (ordinary.length) return this._ordinaryDefinition(date, phase, ambient, ordinary);
      return this._quietDefinition(date, phase, ambient);
    }

    const sorted = candidates.slice().sort((a, b) => {
      const w = (b.weight || 5) - (a.weight || 5);
      if (w !== 0) return w;
      return (LAYERS[a.layer]?.order || 9) - (LAYERS[b.layer]?.order || 9);
    });

    const primary = sorted[0];
    const supporting = sorted.slice(1);

    const layerDefinitions = [];
    for (const [key, info] of Object.entries(LAYERS)) {
      const best = sorted.find((r) => r.layer === key);
      if (best) {
        layerDefinitions.push({ layer: key, label: info.label, record: best });
      }
    }

    const definition = primary.hook;
    const narrative = [
      primary.narrative,
      supporting.length ? `\n今天还有：${supporting.slice(0, 3).map((r) => r.hook).join('；')}。` : ''
    ].join('');

    const keywords = Array.from(new Set([
      ...(primary.tags || []),
      ...supporting.slice(0, 3).flatMap((r) => r.tags || [])
    ])).slice(0, 10);

    return {
      date: toKey(date),
      dateLabel: formatDate(date),
      isSpecial: true,
      definition,
      primary,
      supporting,
      layerDefinitions,
      ambient,
      ordinary,
      narrative,
      keywords,
      emotion: primary.emotion || 'wonder',
      moonPhase: phase,
      coverage: {
        streams: new Set(sorted.map((r) => r.flow)).size,
        records: sorted.length,
        layers: layerDefinitions.length,
        ambient: ambient.length,
        ordinary: ordinary.length
      }
    };
  }

  /** 没有特殊事件、但当天有一候：平日志——有内容、不点亮 */
  _ordinaryDefinition(date, phase, ambient, ordinary) {
    const p = ordinary[0];
    const definition = p.hook;
    return {
      date: toKey(date),
      dateLabel: formatDate(date),
      isSpecial: false,
      definition,
      primary: null,
      supporting: [],
      layerDefinitions: [],
      ambient,
      ordinary,
      narrative: p.narrative,
      keywords: Array.from(new Set([...(p.tags || []), phase.name])).slice(0, 10),
      emotion: p.emotion || 'quiet',
      moonPhase: phase,
      coverage: {
        streams: 0,
        records: 0,
        layers: 0,
        ambient: ambient.length,
        ordinary: ordinary.length
      }
    };
  }

  _quietDefinition(date, phase, ambient) {
    const definition = `今夜${phase.name}，照亮 ${phase.illumination}%`;
    const narrative = `${phase.desc}。`;
    return {
      date: toKey(date),
      dateLabel: formatDate(date),
      isSpecial: false,
      definition,
      primary: null,
      supporting: [],
      layerDefinitions: [],
      ambient,
      ordinary: [],
      narrative,
      keywords: ['平静', phase.name],
      emotion: 'quiet',
      moonPhase: phase,
      coverage: { streams: 0, records: 0, layers: 0, ambient: ambient.length, ordinary: 0 }
    };
  }

  /** 统计：给"流控制台"用 */
  stats() {
    const byFlow = {};
    const byLayer = {};
    for (const r of this.records.values()) {
      byFlow[r.flow] = (byFlow[r.flow] || 0) + 1;
      byLayer[r.layer] = (byLayer[r.layer] || 0) + 1;
    }
    return {
      total: this.records.size,
      byFlow,
      byLayer,
      ingestedAt: this.ingestedAt,
      flows: Array.from(this.flows.values()).map((f) => ({
        id: f.id,
        name: f.name,
        layer: f.layer,
        layerLabel: LAYERS[f.layer]?.label || f.layer,
        description: f.description,
        source: f.source,
        status: f.status,
        ingested: byFlow[f.id] || 0,
        lastRun: f.lastRun,
        errors: f.errors
      }))
    };
  }

  search(keyword) {
    const q = String(keyword || '').trim();
    if (!q) return [];
    return this.all().filter((r) => {
      const hay = [r.title, r.hook, r.narrative, r.provenance?.text, ...(r.tags || [])]
        .filter(Boolean).join(' ');
      return hay.includes(q);
    });
  }

  /** 未来 N 天被定义的浪漫 */
  upcoming(days = 60, fromDate = new Date(), params = DEFAULT_PARAMS) {
    const out = [];
    const cursor = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    for (let i = 1; i <= days; i++) {
      cursor.setDate(cursor.getDate() + 1);
      const def = this.define(cursor, params);
      if (def.isSpecial) out.push(def);
    }
    return out;
  }
}

export default KnowledgeBase;
