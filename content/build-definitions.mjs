/**
 * 预生成定义库 · 一次性把未来 N 天的浪漫定义物化落盘
 *
 *   node content/build-definitions.mjs                    # 从今天起 365 天
 *   node content/build-definitions.mjs --days=180
 *   node content/build-definitions.mjs --from=2026-12-01
 *   node content/build-definitions.mjs --regenerate       # 强制全部重算覆盖
 *   node content/build-definitions.mjs --clear            # 清空定义库
 *
 * 生成后，所有出口（简报/文案/邮件/日历/网页）都直接读库，不再重算。
 */

import { loadStore, arg, hasFlag, parseDate, STORE_FILE } from '../knowledge/store-loader.mjs';

if (hasFlag('clear')) {
  const { loadStore: ls } = await import('../knowledge/store-loader.mjs');
  const fs = await import('node:fs');
  if (fs.existsSync(STORE_FILE)) {
    fs.unlinkSync(STORE_FILE);
    console.log('已清空定义库：' + STORE_FILE);
  } else {
    console.log('定义库本来就是空的。');
  }
  process.exit(0);
}

const days = Number(arg('days', 365));
const fromDate = parseDate(arg('from', ''));
const regenerate = hasFlag('regenerate');

const { store } = await loadStore({ date: fromDate, preloadDays: days, regenerate });
const st = store.stats();

console.log(`定义库已物化：${st.count} 天`);
console.log(`  数据指纹：${st.sourceHash}`);
console.log(`  首次物化：${st.created}，重新生成：${st.regenerated}，缓存命中：${st.hits}，失效重算：${st.invalidated}`);
console.log(`  落盘位置：${STORE_FILE}`);
const special = store.all().filter((d) => d.isSpecial).length;
console.log(`  其中值得标记的日子：${special} 天`);
