/**
 * 重新生成某一天的定义（供网页按钮 / API 调用）
 *
 *   node content/regenerate.mjs --date=2026-12-23
 *
 * 强制重算并覆盖落盘定义，输出新的定义 JSON 到 stdout。
 * 这是"用户指定重新生成"的唯一入口——默认路径永远不重算。
 */

import { loadStore, arg, parseDate } from '../knowledge/store-loader.mjs';

const date = parseDate(arg('date', ''));
const { definition, store } = await loadStore({ date, regenerate: true });

console.log(JSON.stringify({
  ok: true,
  definition,
  stats: {
    regenerated: store.stats().regenerated,
    sourceHash: store.stats().sourceHash,
    updatedAt: store.stats().updatedAt
  }
}, null, 2));
