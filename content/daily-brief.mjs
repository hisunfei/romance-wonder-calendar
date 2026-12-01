/**
 * 每日简报 · 给 agent 定时提醒调用
 *
 *   node content/daily-brief.mjs
 *   node content/daily-brief.mjs --date=2026-12-23
 *   node content/daily-brief.mjs --regenerate       # 显式要求重新生成当天定义
 *
 * 默认读取物化定义库，不重算。只有带 --regenerate 才强制重算。
 * 输出一段可直接播报的纯文本。agent 只需原文念出，不需要理解项目结构。
 */

import { loadStore, arg, hasFlag, parseDate } from '../knowledge/store-loader.mjs';

const date = parseDate(arg('date', ''));
const regenerate = hasFlag('regenerate');
const { definition: def, store } = await loadStore({ date, regenerate });

const p = def.primary;
const ordinary = def.ordinary?.[0];   // 七十二候平日志：不点亮，但叙事带出处
const origin = p?.provenance?.source ? p.provenance : ordinary?.provenance;
const provenance = origin?.source
  ? (origin.text ? `${origin.text} —— ${origin.source}` : `出处：${origin.source}`)
  : '';

const lines = [
  def.dateLabel,
  '',
  `【今天的浪漫】${def.definition}`,
  p?.viewing?.time ? `【值得抬头】${p.viewing.time} ${p.viewing.tip || ''}` : '',
  provenance ? `【出处】${provenance}` : ''
].filter((line, i) => i < 2 || line);

console.log(lines.join('\n'));

if (process.env.ROMANCE_DEBUG) {
  const st = store.stats();
  console.error(`[store] hit=${st.hits} miss=${st.misses} regen=${st.regenerated}`);
}
