/**
 * 浪漫信息流 · 统一协议
 *
 * 每一类浪漫的事情，都必须被规整成同一种记录（RomanceRecord），
 * 才能流进知识库。这是整个系统的契约。
 *
 * 一条流的生命周期：
 *   collect(context)  →  raw[]        采集：从任何来源拿原始材料
 *   normalize(raw)    →  record[]     规整：压成统一格式，必须带出处
 *   validate(record)  →  boolean     校验：出处、日期、叙事缺一不可
 *   run(context)      →  record[]     完整跑一遍
 *
 * 来源可以换（API / 爬虫 / 人工录入 / LLM），但契约不变。
 */

export const LAYERS = {
  sky: { label: '天空', order: 1 },
  earth: { label: '大地', order: 2 },
  time: { label: '时间', order: 3 },
  culture: { label: '人文', order: 4 },
  human: { label: '人间', order: 5 }
};

export const EMOTIONS = ['wonder', 'tenderness', 'longing', 'quiet', 'joy'];

/**
 * 统一记录格式。
 * 必填：id, flow, layer, date, title, hook, narrative, provenance
 * 出处（provenance）是硬约束——没有出处的浪漫不进知识库。
 */
export function makeRecord(flow, fields) {
  const record = {
    id: fields.id || `${flow}:${fields.date?.year || 'any'}-${fields.date?.month || 0}-${fields.date?.day || 0}:${fields.title || ''}`,
    flow,
    layer: fields.layer || 'time',
    type: fields.type || 'event',
    date: fields.date || null,
    dateEnd: fields.dateEnd || null,
    recurrence: fields.recurrence || 'specific',
    role: fields.role || null,              // 'ordinary' = 平日志（有内容但不点亮），默认 null = 特殊候选
    time: fields.time || null,
    title: fields.title,
    name: fields.name || null,               // 七十二候的候名；普通记录为 null
    shortTitle: fields.shortTitle || fields.title,
    hook: fields.hook || '',
    narrative: fields.narrative || '',
    provenance: fields.provenance || null,
    poetry: fields.poetry || [],
    viewing: fields.viewing || null,
    emotion: fields.emotion || 'wonder',
    weight: fields.weight ?? 5,
    tags: fields.tags || [],
    shareLine: fields.shareLine || '',
    sourceUrl: fields.sourceUrl || null,
    collectedAt: fields.collectedAt || new Date().toISOString(),
    raw: fields.raw || null
  };
  return record;
}

export function validateRecord(record) {
  const errors = [];
  if (!record.id) errors.push('缺少 id');
  if (!record.flow) errors.push('缺少 flow');
  if (!record.title) errors.push('缺少 title');
  if (!record.narrative || record.narrative.length < 10) errors.push('叙事过短');
  if (!record.provenance || !record.provenance.source) errors.push('缺少出处');
  if (record.date && (!record.date.year || !record.date.month || !record.date.day)) {
    errors.push('日期格式不完整');
  }
  if (record.layer && !LAYERS[record.layer]) errors.push(`未知层级 ${record.layer}`);
  return { valid: errors.length === 0, errors };
}

export function recordMatchesDay(record, date) {
  if (!record.date) return false;
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();

  if (record.recurrence === 'annual') {
    if (record.date.month !== m || record.date.day !== d) return false;
    if (record.date.year && record.date.year !== y) return false;
    return true;
  }
  if (record.recurrence === 'monthly') {
    return record.date.day === d;
  }
  if (record.date.year !== y || record.date.month !== m) return false;
  if (record.date.day === d) return true;
  if (record.dateEnd) {
    const start = new Date(record.date.year, record.date.month - 1, record.date.day);
    const end = new Date(record.dateEnd.year, record.dateEnd.month - 1, record.dateEnd.day);
    return date >= start && date <= end;
  }
  return false;
}

/**
 * 所有流的基类。
 * 子类只需实现 collect() 与 normalize()，其余由基类保证。
 */
export class RomanceFlow {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.layer = config.layer;
    this.description = config.description || '';
    this.source = config.source || '内置种子数据';
    this.status = config.status || 'active';
    this.seed = config.seed || [];
    this.lastRun = null;
    this.lastCount = 0;
    this.errors = [];
  }

  /** 采集：默认读种子数据；子类可覆写为真实 API 拉取 */
  async collect(context = {}) {
    if (context.seedOnly) return this.seed;
    return this.seed;
  }

  /** 规整：默认直接构造 record；子类可覆写做字段映射 */
  normalize(rawItems) {
    return rawItems.map((item) => makeRecord(this.id, {
      ...item,
      layer: item.layer || this.layer
    }));
  }

  /** 校验：不合格的记录不会污染知识库 */
  validate(records) {
    const accepted = [];
    this.errors = [];
    for (const r of records) {
      const result = validateRecord(r);
      if (result.valid) {
        accepted.push(r);
      } else {
        this.errors.push({ id: r.id, errors: result.errors });
      }
    }
    return accepted;
  }

  async run(context = {}) {
    const raw = await this.collect(context);
    const normalized = this.normalize(raw);
    const accepted = this.validate(normalized);
    this.lastRun = new Date().toISOString();
    this.lastCount = accepted.length;
    return accepted;
  }

  info() {
    return {
      id: this.id,
      name: this.name,
      layer: this.layer,
      layerLabel: LAYERS[this.layer]?.label || this.layer,
      description: this.description,
      source: this.source,
      status: this.status,
      seedCount: this.seed.length,
      lastRun: this.lastRun,
      lastCount: this.lastCount,
      errors: this.errors
    };
  }
}

export default RomanceFlow;
