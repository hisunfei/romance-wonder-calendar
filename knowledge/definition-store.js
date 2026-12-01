/**
 * 定义物化存储 · 把每天的浪漫定义按固定字段落盘
 *
 * 为什么要落盘：
 *   define(date) 是确定性计算——同样的数据、同样的日期，结果永远一样。
 *   但它是纯函数，每次调用都要重跑 8 条流 + 遍历记录 + 排序。
 *   在 agent / 自媒体 / 定时提醒场景里，这被重复做了无数次，纯属浪费。
 *
 * 这一层做什么：
 *   1. 定义"落盘字段"（SCHEMA_FIELDS）——只存渲染需要的，不存引擎中间态
 *   2. resolve(date) —— 命中缓存直接返回，不再重算
 *   3. regenerate(date) —— 用户显式要求时才重算并覆盖
 *   4. sourceHash —— 数据变了自动失效，避免陈旧定义
 *
 * 存储是 JSON 文件（零依赖、可移植），接口像数据库：get/put/has/delete/stats。
 * 将来换成 SQLite 只需替换 _read/_write，业务代码不动。
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const SCHEMA_VERSION = 2;

/**
 * 落盘的固定字段。这是"定义"的数据契约：
 * 上游记录再怎么加字段，落盘的定义永远只有这些，消费方因此可以稳定。
 */
export const SCHEMA_FIELDS = [
  'date', 'dateLabel', 'isSpecial', 'definition', 'narrative',
  'primary', 'supporting', 'layerDefinitions', 'ambient', 'ordinary',
  'keywords', 'emotion', 'moonPhase', 'coverage'
];

/** 主记录裁剪：只保留下游（简报/文案/邮件/日历/网页）真正用到的字段 */
const PRIMARY_FIELDS = [
  'id', 'flow', 'layer', 'type', 'title', 'shortTitle', 'hook', 'narrative',
  'provenance', 'poetry', 'viewing', 'emotion', 'tags', 'shareLine', 'sourceUrl'
];

/**
 * 平日志（七十二候）只存必要字段：72 候 × 365 天库里会重复出现，
 * tags / viewing / sourceUrl 等可从原始流取，不进物化库。
 */
const ORDINARY_FIELDS = [
  'id', 'shortTitle', 'hook', 'narrative', 'provenance', 'poetry', 'emotion', 'shareLine'
];

/**
 * 背景氛围在 365 天里天天重复（6 条 × 365 = 2190 份全量叙事）。
 * 消费方（自媒体文案）只用 hook，网页已不渲染 ambient 详情。
 * 出处是硬约束，随 hook 一起保留，其余字段不进物化库。
 */
const AMBIENT_FIELDS = ['id', 'hook', 'provenance'];

function dateKey(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

function pick(source, fields) {
  const out = {};
  for (const f of fields) {
    if (source[f] !== undefined) out[f] = source[f];
  }
  return out;
}

/**
 * 把 KnowledgeBase.define() 的完整结果压成紧凑落盘记录。
 * 这是减少 token / 存储的核心：月度定义从此只有固定字段。
 */
export function compactDefinition(def, sourceHash = '', paramsHash = '') {
  const record = pick(def, SCHEMA_FIELDS);
  if (def.primary) record.primary = pick(def.primary, PRIMARY_FIELDS);
  if (def.supporting?.length) {
    record.supporting = def.supporting.map((r) => pick(r, PRIMARY_FIELDS));
  }
  if (def.layerDefinitions?.length) {
    record.layerDefinitions = def.layerDefinitions.map((l) => pick(l, ['layer', 'label', 'record']))
      .map((l) => ({ ...l, record: l.record ? pick(l.record, PRIMARY_FIELDS) : null }));
  }
  if (def.ambient?.length) {
    record.ambient = def.ambient.map((r) => pick(r, AMBIENT_FIELDS));
  }
  if (def.ordinary?.length) {
    record.ordinary = def.ordinary.map((r) => pick(r, ORDINARY_FIELDS));
  }
  const rawStreams = def.coverage?.streams;
  const streamCount = rawStreams instanceof Set || Array.isArray(rawStreams)
    ? rawStreams.size ?? rawStreams.length
    : (typeof rawStreams === 'number' ? rawStreams : 0);
  record.coverage = { ...def.coverage, streams: streamCount };
  record._meta = {
    version: SCHEMA_VERSION,
    sourceHash,
    paramsHash,
    generatedAt: new Date().toISOString(),
    regenerated: false
  };
  return record;
}

/** 数据源指纹：数据文件变了，缓存自动失效 */
export function hashSource(data) {
  const text = typeof data === 'string' ? data : JSON.stringify(data);
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 12);
}

export class DefinitionStore {
  /**
   * @param {object} options
   *   filePath   落盘路径，默认 data/definitions.json
   *   sourceHash 数据指纹；传入后 resolve 会自动检测陈旧
   *   paramsHash 参数指纹；参数一变，所有旧定义自动失效
   */
  constructor(options = {}) {
    this.filePath = options.filePath || null;
    this.sourceHash = options.sourceHash || '';
    this.paramsHash = options.paramsHash || '';
    this.records = new Map();
    this.meta = {
      version: SCHEMA_VERSION, sourceHash: this.sourceHash, paramsHash: this.paramsHash,
      createdAt: null, updatedAt: null
    };
    this.stats_ = { hits: 0, misses: 0, regenerated: 0, invalidated: 0, created: 0 };
    this._dirty = false;
  }

  /** 从磁盘加载；文件不存在时视为空库 */
  load() {
    if (!this.filePath || !fs.existsSync(this.filePath)) return this;
    try {
      const data = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      this.meta = { ...this.meta, ...(data.meta || {}) };
      for (const [key, record] of Object.entries(data.definitions || {})) {
        this.records.set(key, record);
      }
    } catch (e) {
      throw new Error(`定义库读取失败：${e.message}`);
    }
    return this;
  }

  /** 持久化到磁盘（原子写，避免半截文件） */
  save() {
    if (!this.filePath) return this;
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const payload = {
      meta: {
        version: SCHEMA_VERSION,
        sourceHash: this.sourceHash,
        paramsHash: this.paramsHash,
        createdAt: this.meta.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        schemaFields: SCHEMA_FIELDS,
        count: this.records.size
      },
      definitions: Object.fromEntries(
        Array.from(this.records.entries()).sort(([a], [b]) => a.localeCompare(b))
      )
    };
    const tmp = `${this.filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmp, this.filePath);
    this._dirty = false;
    return this;
  }

  has(dateInput) {
    return this.records.has(dateKey(dateInput));
  }

  get(dateInput) {
    return this.records.get(dateKey(dateInput)) || null;
  }

  /** 缓存是否因数据源或参数变化而陈旧 */
  isStale(dateInput) {
    const rec = this.get(dateInput);
    if (!rec) return true;
    if (!rec._meta) return false;
    if (this.sourceHash && rec._meta.sourceHash && rec._meta.sourceHash !== this.sourceHash) return true;
    if (this.paramsHash && rec._meta.paramsHash && rec._meta.paramsHash !== this.paramsHash) return true;
    return false;
  }

  /**
   * 核心：取某天的定义。
   * 命中且新鲜 → 直接返回（零重算）；否则调用 defineFn 计算并落盘。
   * @param {Date|string} dateInput
   * @param {Function} defineFn (date) => DailyDefinition
   * @param {object} options { regenerate: true 强制重算覆盖 }
   */
  resolve(dateInput, defineFn, options = {}) {
    const key = dateKey(dateInput);
    const force = !!options.regenerate;
    const stale = this.isStale(dateInput);

    if (!force && this.records.has(key) && !stale) {
      this.stats_.hits++;
      return this.records.get(key);
    }

    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const definition = defineFn(date);
    const record = compactDefinition(definition, this.sourceHash, this.paramsHash);
    if (force) {
      record._meta.regenerated = true;
      this.stats_.regenerated++;
    } else if (!this.records.has(key)) {
      this.stats_.created++;
    } else if (stale) {
      this.stats_.invalidated++;
    } else {
      this.stats_.misses++;
    }
    this.records.set(key, record);
    this._dirty = true;
    return record;
  }

  /** 批量物化：未来 N 天一次性落盘，避免逐日重算 */
  resolveRange(days, fromDate, defineFn, options = {}) {
    const out = [];
    const cursor = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    for (let i = 0; i < days; i++) {
      out.push(this.resolve(cursor, defineFn, options));
      cursor.setDate(cursor.getDate() + 1);
    }
    return out;
  }

  /** 显式失效某一天；不传 date 则清空全部 */
  invalidate(dateInput) {
    if (dateInput === undefined) {
      const n = this.records.size;
      this.records.clear();
      this.stats_.invalidated += n;
      return n;
    }
    const key = dateKey(dateInput);
    const existed = this.records.delete(key);
    if (existed) this.stats_.invalidated++;
    return existed ? 1 : 0;
  }

  /** 刷新数据源指纹：会导致所有旧定义被判定为陈旧 */
  setSourceHash(hash) {
    this.sourceHash = hash;
    this.meta.sourceHash = hash;
    return this;
  }

  /** 刷新参数指纹：参数一变，所有旧定义被判定为陈旧 */
  setParamsHash(hash) {
    this.paramsHash = hash;
    this.meta.paramsHash = hash;
    return this;
  }

  stats() {
    return {
      count: this.records.size,
      version: SCHEMA_VERSION,
      sourceHash: this.sourceHash,
      paramsHash: this.paramsHash,
      createdAt: this.meta.createdAt,
      updatedAt: this.meta.updatedAt,
      ...this.stats_,
      storedKeys: Array.from(this.records.keys()).sort()
    };
  }

  /** 导出全部（供网页/脚本批量消费） */
  all() {
    return Array.from(this.records.values()).sort((a, b) => a.date.localeCompare(b.date));
  }
}

export default DefinitionStore;
