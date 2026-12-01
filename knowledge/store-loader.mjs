/**
 * 物化定义的统一加载器（Node 侧）
 *
 * 所有脚本出口（简报 / 订阅 / 文案 / 预生成）共用它，
 * 保证同一进程里 define 只算一次，其余全部命中落盘定义。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAllFlows } from '../flows/index.js';
import KnowledgeBase from './knowledge-base.js';
import DefinitionStore, { hashSource } from './definition-store.js';
import { normalizeParams, hashParams, DEFAULT_PARAMS } from './params.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..');
export const DATA_FILE = path.join(ROOT, 'data/romance-events.json');
export const STORE_FILE = path.join(ROOT, 'data/definitions.json');
export const PARAMS_FILE = path.join(ROOT, 'data/params.json');

/** 读取当前参数（文件不存在时用默认值） */
export function loadParams(root) {
  const file = root ? path.join(root, 'data/params.json') : PARAMS_FILE;
  if (!fs.existsSync(file)) return normalizeParams(DEFAULT_PARAMS);
  try {
    return normalizeParams(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return normalizeParams(DEFAULT_PARAMS);
  }
}

/** 保存参数（原子写） */
export function saveParams(params, root) {
  const file = root ? path.join(root, 'data/params.json') : PARAMS_FILE;
  const clean = normalizeParams(params);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(clean, null, 2), 'utf8');
  fs.renameSync(tmp, file);
  return clean;
}

/**
 * 加载知识库 + 定义库。
 * @param {object} options
 *   regenerate {boolean} 本次是否强制重新生成当天
 *   preloadDays {number} >0 时预生成未来 N 天（一次性落盘）
 *   date {Date} 当天
 *   root {string} 自定义项目根（skill 场景指向 assets/romance-app）
 */
export async function loadStore(options = {}) {
  const dataFile = options.root ? path.join(options.root, 'data/romance-events.json') : DATA_FILE;
  const storeFile = options.root ? path.join(options.root, 'data/definitions.json') : STORE_FILE;
  const raw = fs.readFileSync(dataFile, 'utf8');
  const dataset = JSON.parse(raw);
  const sourceHash = hashSource(raw);

  const params = options.params || loadParams(options.root);
  const paramsHash = hashParams(params);

  const flows = createAllFlows(dataset);
  const kb = new KnowledgeBase();
  kb.registerFlows(flows);
  await kb.ingest(flows);

  const store = new DefinitionStore({ filePath: storeFile, sourceHash, paramsHash });
  store.load();

  const defineFn = (date) => kb.define(date, params);
  const date = options.date || new Date();

  if (options.preloadDays > 0) {
    store.resolveRange(options.preloadDays, date, defineFn, { regenerate: !!options.regenerate });
    store.save();
  } else {
    const def = store.resolve(date, defineFn, { regenerate: !!options.regenerate });
    if (store._dirty) store.save();
    return { kb, store, flows, date, definition: def, sourceHash, params, paramsHash };
  }

  return { kb, store, flows, date, definition: store.get(date), sourceHash, params, paramsHash };
}

/** skill 场景：显式传 root 的别名，语义更清楚 */
export function loadStoreWithRoot(options = {}) {
  return loadStore(options);
}

export function arg(name, fallback) {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (!hit) return fallback;
  const raw = hit.slice(name.length + 3);
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return raw;
}

export function hasFlag(name) {
  return process.argv.includes(`--${name}`);
}

export function parseDate(value) {
  if (!value) return new Date();
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) throw new Error(`日期格式应为 YYYY-MM-DD，收到：${value}`);
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) throw new Error(`无效日期：${value}`);
  return d;
}
