/**
 * 应用参数 · 保存用户选择并按新参数全量重算定义库
 *
 *   node content/apply-params.mjs --params='{"moonNodes":true,"nearby":false,...}'
 *   node content/apply-params.mjs --reset
 *
 * 参数变化 → paramsHash 变化 → 旧定义自动失效 → 全量重算落盘。
 * 这是"用户自定义参数重新生成"的唯一入口。
 */

import fs from 'node:fs';
import { loadStore, saveParams, arg, hasFlag, parseDate, STORE_FILE } from '../knowledge/store-loader.mjs';
import { normalizeParams, DEFAULT_PARAMS, describeParams, hashParams } from '../knowledge/params.js';

let params;
if (hasFlag('reset')) {
  params = normalizeParams(DEFAULT_PARAMS);
} else {
  const raw = arg('params', '');
  if (!raw) throw new Error('需要 --params=<JSON> 或 --reset');
  params = normalizeParams(typeof raw === 'string' ? JSON.parse(raw) : raw);
}

saveParams(params);
const days = Number(arg('days', 365));
const fromDate = parseDate(arg('from', ''));
const { store } = await loadStore({ date: fromDate, preloadDays: days, params, regenerate: true });
const clean = normalizeParams(params);
const st = store.stats();

console.log(JSON.stringify({
  ok: true,
  params: clean,
  paramsHash: hashParams(clean),
  description: describeParams(clean),
  stats: {
    count: st.count,
    special: store.all().filter((d) => d.isSpecial).length,
    sourceHash: st.sourceHash,
    paramsHash: st.paramsHash,
    updatedAt: st.updatedAt
  },
  storeFile: STORE_FILE
}, null, 2));
