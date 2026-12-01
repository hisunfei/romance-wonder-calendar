import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAllFlows } from '../flows/index.js';
import KnowledgeBase from './knowledge-base.js';
import { validateRecord, makeRecord } from '../flows/base.js';
import { normalizeParams, DEFAULT_PARAMS, AMBIENT_OPTIONS } from './params.js';

/** 平静日断言关掉背景， isolating 定义本身；背景现在只做氛围、不会点亮 */
const noAmbientParams = normalizeParams({
  ...DEFAULT_PARAMS,
  ambientOptions: Object.fromEntries(AMBIENT_OPTIONS.map((a) => [a.id, false]))
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataset = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/romance-events.json'), 'utf8'));

let pass = 0, fail = 0;
function check(label, cond, detail = '') {
  if (cond) { pass++; console.log(`  PASS  ${label}${detail ? ' — ' + detail : ''}`); }
  else { fail++; console.log(`  FAIL  ${label}${detail ? ' — ' + detail : ''}`); }
}

console.log('\n[1] 流协议');
const bad = makeRecord('test', { title: '无出处', narrative: '这是一段足够长的叙事文字用于测试校验逻辑', date: { year: 2026, month: 1, day: 1 } });
check('无出处的记录被拒绝', !validateRecord(bad).valid, validateRecord(bad).errors.join(','));
const good = makeRecord('test', { title: '有出处', narrative: '这是一段足够长的叙事文字用于测试校验逻辑', date: { year: 2026, month: 1, day: 1 }, provenance: { text: '出处', source: '测试' } });
check('有出处的记录被接受', validateRecord(good).valid);

console.log('\n[2] 所有流规整入库');
const flows = createAllFlows(dataset);
check('流数量', flows.length === 8, `${flows.length} 条`);
const kb = new KnowledgeBase();
kb.registerFlows(flows);
const count = await kb.ingest(flows);
check('入库记录数', count > 40, `${count} 条`);
const stats = kb.stats();
check('天象流有记录', stats.byFlow.astronomy === 21, `${stats.byFlow.astronomy} 条`);
check('节气流有记录', stats.byFlow['solar-term'] >= 9, `${stats.byFlow['solar-term']} 条`);
check('物候流有记录', stats.byFlow.phenology >= 9, `${stats.byFlow.phenology} 条`);
check('典籍流有记录', stats.byFlow.classic >= 7, `${stats.byFlow.classic} 条`);
check('无校验错误', flows.every((f) => f.errors.length === 0));

console.log('\n[3] 知识库定义每天');
const beaver = kb.define('2026-11-25');
check('海狸月成为主定义', beaver.primary?.flow === 'astronomy' && beaver.primary.shortTitle === '海狸月', beaver.primary?.shortTitle);
check('定义句可读', beaver.definition === beaver.primary.hook && beaver.definition.length > 4, beaver.definition.slice(0, 40));
check('有出处', !!beaver.primary?.provenance?.source, beaver.primary?.provenance?.source);

const midautumn = kb.define('2026-09-25');
check('中秋被定义', midautumn.primary?.shortTitle === '中秋', midautumn.primary?.shortTitle);

const lantern = kb.define('2026-03-03');
check('元宵血月压过灯会', lantern.primary?.shortTitle === '元宵血月', lantern.primary?.shortTitle);
check('同日多条记录', lantern.supporting.length > 0, `另有 ${lantern.supporting.length} 条`);

const layers = kb.define('2026-11-25').layerDefinitions;
check('层级定义产出', layers.length >= 1, layers.map((l) => l.label).join('/'));

const quiet = kb.define('2026-11-27', noAmbientParams);
check('普通日子也有定义', !quiet.isSpecial && quiet.definition.length > 10, quiet.definition.slice(0, 30));

console.log('\n[4] 上游扩展');
const before = kb.all().length;
const moments = [{ title: '女儿出生那天', date: new Date('2023-11-25'), note: '她出生的那天，天空有一颗星完成了它的轮回。' }];
await kb.ingest(flows, { moments });
check('个人流可注入', kb.all().length > before, `${kb.all().length - before} 条新增`);
const personal = kb.define('2026-11-25');
check('个人时刻不抢主定义', personal.primary?.flow !== 'personal', personal.primary?.flow);

const upcoming = kb.upcoming(60, new Date('2026-11-27'));
check('未来预告非空', upcoming.length > 0, `${upcoming.length} 天`);

console.log(`\n结果：${pass} 通过 / ${fail} 失败\n`);
process.exit(fail ? 1 : 0);
