/**
 * 定义库 · 浏览器只读适配器
 *
 * 与 Node 版 definition-store.js 同构，但不碰 fs/crypto——
 * 记录由页面加载时从 definitions.json fetch 后注入。
 * 只实现网页需要的 get / has / isStale / put。
 */

function dateKey(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

export class DefinitionStore {
  constructor(options = {}) {
    this.sourceHash = options.sourceHash || '';
    this.paramsHash = options.paramsHash || '';
    this.records = new Map();
    for (const [key, record] of Object.entries(options.records || {})) {
      this.records.set(key, record);
    }
  }

  has(dateInput) {
    return this.records.has(dateKey(dateInput));
  }

  get(dateInput) {
    return this.records.get(dateKey(dateInput)) || null;
  }

  put(record) {
    this.records.set(record.date, record);
    return this;
  }

  isStale(dateInput) {
    const rec = this.get(dateInput);
    if (!rec) return true;
    if (!rec._meta) return false;
    if (this.sourceHash && rec._meta.sourceHash && rec._meta.sourceHash !== this.sourceHash) return true;
    if (this.paramsHash && rec._meta.paramsHash && rec._meta.paramsHash !== this.paramsHash) return true;
    return false;
  }
}

export default DefinitionStore;
