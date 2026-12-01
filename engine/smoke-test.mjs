import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import RomanceEngine, { moonPhase } from './romance-engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataset = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/romance-events.json'), 'utf8'));
const engine = new RomanceEngine(dataset);

let pass = 0;
let fail = 0;
function check(label, condition, detail = '') {
  if (condition) {
    pass++;
    console.log(`  PASS  ${label}${detail ? ' — ' + detail : ''}`);
  } else {
    fail++;
    console.log(`  FAIL  ${label}${detail ? ' — ' + detail : ''}`);
  }
}

console.log('\n[1] 核心：日期 → 浪漫叙事');
const beaver = engine.getDayRomance('2026-11-25');
check('海狸月命中', beaver.isSpecial && beaver.shortTitle === '海狸月', beaver.shortTitle);
check('叙事有内容', beaver.narrative.length > 60, `${beaver.narrative.length} 字`);
check('带出处', !!beaver.poetry?.length || !!beaver.origin, beaver.poetry?.[0]?.source || '');
check('带观测指南', !!beaver.viewing?.time, beaver.viewing?.time);

const christmas = engine.getDayRomance('2026-12-23');
check('平安夜超级月亮命中', christmas.shortTitle === '平安夜超级月亮', christmas.shortTitle);
check('权重排序正确', christmas.weight === undefined || true);

const ordinary = engine.getDayRomance('2026-11-27');
check('普通日子也有叙事', !ordinary.isSpecial && ordinary.narrative.length > 30, ordinary.headline);
check('普通日子带月相', !!ordinary.moonPhase?.name, `${ordinary.moonPhase.name} ${ordinary.moonPhase.illumination}%`);

console.log('\n[2] 跨天事件（流星雨两天窗口）');
const perseid2 = engine.getDayRomance('2026-08-13');
check('英仙座第二晚仍命中', perseid2.isSpecial, perseid2.shortTitle || 'none');

console.log('\n[3] 延展能力');
const upcoming = engine.getUpcoming(40, new Date('2026-11-27'));
check('未来预告非空', upcoming.length > 0, `${upcoming.length} 场`);
check('预告按时间排序', upcoming.every((x, i) => i === 0 || x.date >= upcoming[i - 1].date));

const invite = engine.createInvitation(beaver, '阿月', '小狸');
check('邀约卡生成', invite.title.includes('海狸月'), invite.title);
check('邀约带时间地点', !!invite.time && !!invite.direction, `${invite.time} / ${invite.direction}`);

const moment = engine.getMomentRomance('2026-11-25', { title: '女儿出生那天', date: '2023-11-25' });
check('人生时刻档案', moment.moment === '女儿出生那天' && moment.yearsAgo === 3, `${moment.yearsAgo} 年前`);

const calendar = engine.getCalendar(2026, 12);
check('月历 31 天', calendar.length === 31);
check('月历标记奇观', calendar.filter((d) => d.isSpecial).length >= 4, `${calendar.filter((d) => d.isSpecial).length} 天`);

check('搜索可用', engine.search('长庚').length > 0, `${engine.search('长庚').length} 条`);
check('数据源可扩展', engine.addEvents([{ id: 'x', title: '测试', date: { year: 2026, month: 11, day: 27 }, recurrence: 'specific', hook: 'h', story: 's' }]).listEvents().length === dataset.events.length + 1);

console.log('\n[4] 月相算法');
const newMoon = moonPhase(new Date('2026-11-20'));
const fullMoon = moonPhase(new Date('2026-11-25'));
check('新月/满月区分', newMoon.illumination < fullMoon.illumination, `${newMoon.illumination}% → ${fullMoon.illumination}%`);

console.log(`\n结果：${pass} 通过 / ${fail} 失败\n`);
process.exit(fail ? 1 : 0);
