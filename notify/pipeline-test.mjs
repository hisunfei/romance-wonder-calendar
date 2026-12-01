import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAllFlows } from '../flows/index.js';
import KnowledgeBase from '../knowledge/knowledge-base.js';
import { ReminderEngine, DEFAULT_PREFERENCES } from './index.js';
import { makeReminder } from './base.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataset = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/romance-events.json'), 'utf8'));

let pass = 0, fail = 0;
function check(label, cond, detail = '') {
  if (cond) { pass++; console.log(`  PASS  ${label}${detail ? ' — ' + detail : ''}`); }
  else { fail++; console.log(`  FAIL  ${label}${detail ? ' — ' + detail : ''}`); }
}

console.log('\n[1] 三部分各自独立');
const flows = createAllFlows(dataset);
const kb = new KnowledgeBase();
kb.registerFlows(flows);
await kb.ingest(flows);
const engine = new ReminderEngine();

check('第一部分产出记录', kb.all().length > 40, `${kb.all().length} 条`);
check('第二部分产出定义', kb.define('2026-11-25').isSpecial);
check('第三部分只消费定义', engine.plan(kb.define('2026-11-25')).length > 0);

console.log('\n[2] 时机策略');
const beaver = kb.define('2026-11-25');
const sunset = engine.triggerFor(beaver, 'sunset');
check('海狸月命中日落时机', !!sunset, sunset ? new Date(sunset).toISOString() : 'none');

const gemini = kb.define('2026-12-14');
const dawn = engine.triggerFor(gemini, 'dawn');
check('流星雨命中黎明时机', !!dawn, dawn ? new Date(dawn).toISOString() : 'none');

const quiet = kb.define('2026-11-27');
check('平静日子无特殊时机', !engine.triggerFor(quiet, 'sunset'));

const morning = engine.triggerFor(quiet, 'morning');
check('每日概览对任何日子都生效', !!morning);

console.log('\n[3] 提醒计划');
const plan = engine.plan(beaver);
check('计划非空', plan.length > 0, `${plan.length} 条`);
check('按时间排序', plan.every((r, i) => i === 0 || r.triggerAt >= plan[i - 1].triggerAt));
check('遵守每日上限', plan.length <= DEFAULT_PREFERENCES.maxPerDay);
check('去重键唯一', new Set(plan.map((r) => r.dedupeKey)).size === plan.length);
check('结构带定义快照', !!plan[0]?.definition?.primary, plan[0]?.definition?.primary?.shortTitle);

const noEnabled = new ReminderEngine({ enabled: false });
check('关闭后无提醒', noEnabled.plan(beaver).length === 0);

const oneChannel = new ReminderEngine({ channels: ['in-app'] });
check('渠道偏好生效', oneChannel.plan(beaver).every((r) => r.channel === 'in-app'));

console.log('\n[4] 渠道渲染与送达');
const preview = engine.preview(plan[0]);
check('应用内可渲染', !!preview['in-app'].rendered.title);
check('浏览器可渲染', !!preview.browser.rendered.body);
check('分享卡可渲染', !!preview['share-card'].rendered.body);
check('日历订阅产出 ics', preview.calendar.rendered.content.includes('BEGIN:VCALENDAR'));
check('邮件标记未配置', !preview.email.available);

const sent = await engine.send(plan[0]);
check('送达返回状态', !!sent.status, sent.status);
const dup = await engine.send(plan[0]);
check('重复发送被拦截', dup.status === 'duplicate');

console.log('\n[5] 未来计划');
const schedule = engine.schedule(kb, 7, new Date('2026-11-27'));
check('7 天计划非空', schedule.length > 0, `${schedule.length} 条`);
check('计划按时间排序', schedule.every((r, i) => i === 0 || r.triggerAt >= schedule[i - 1].triggerAt));

console.log('\n[6] 解耦验证：替换定义源');
const fakeDefinition = {
  date: '2026-11-25', dateLabel: '测试日', isSpecial: true,
  definition: '测试定义', emotion: 'wonder', moonPhase: { name: '满月' },
  primary: {
    title: '测试', shortTitle: '测试', hook: '测试钩子', shareLine: '分享',
    flow: 'test', layer: 'sky',
    viewing: { time: '18:00', direction: '东方' }
  }
};
const fakePlan = engine.plan(fakeDefinition);
check('提醒模块不依赖知识库实现', fakePlan.length > 0 && fakePlan[0].title.includes('测试'), fakePlan[0]?.title);

console.log(`\n结果：${pass} 通过 / ${fail} 失败\n`);
process.exit(fail ? 1 : 0);
