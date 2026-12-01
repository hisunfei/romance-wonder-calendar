/**
 * 内容出口测试：自媒体文案 + 三种订阅 + agent 简报脚本
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createAllFlows } from '../flows/index.js';
import KnowledgeBase from '../knowledge/knowledge-base.js';
import buildDailyPost, { buildPostBatch } from './daily-post.js';
import { buildCalendar, buildEmail, buildAgentPrompt } from '../notify/subscriptions.js';
import { normalizeParams, DEFAULT_PARAMS, AMBIENT_OPTIONS } from '../knowledge/params.js';

const noAmbientParams = normalizeParams({
  ...DEFAULT_PARAMS,
  ambientOptions: Object.fromEntries(AMBIENT_OPTIONS.map((a) => [a.id, false]))
});

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataset = JSON.parse(fs.readFileSync(path.join(root, 'data/romance-events.json'), 'utf8'));
const flows = createAllFlows(dataset);
const kb = new KnowledgeBase();
kb.registerFlows(flows);
await kb.ingest(flows);

let pass = 0;
function check(name, fn) {
  try {
    fn();
    pass++;
    console.log(`通过  ${name}`);
  } catch (e) {
    console.error(`失败  ${name}：${e.message}`);
    process.exitCode = 1;
  }
}

const special = new Date(2026, 11, 23);
const quiet = new Date(2026, 10, 27);

check('知识库正常入库', () => {
  // 57 条原有记录 + 72 条七十二候平日志
  assert.equal(kb.all().length, 129);
  assert.equal(kb.define(special).isSpecial, true);
  assert.equal(kb.define(quiet, noAmbientParams).isSpecial, false);
});

check('特殊日文案带标题候选与出处', () => {
  const post = buildDailyPost(kb, special);
  assert.equal(post.isSpecial, true);
  assert.equal(post.titles.length, 3);
  assert.match(post.title, /平安夜超级月亮/);
  assert.match(post.provenance, /2045/);
  assert.match(post.body, /#浪漫一点的事情/);
  assert.equal(post.sections[0].label, '开头');
});

check('平日志文案也有完整结构且保留出处', () => {
  const def = kb.define(quiet, noAmbientParams);
  const post = buildDailyPost(kb, quiet, { definition: def });
  assert.equal(post.isSpecial, false);
  assert.ok(def.ordinary.length > 0, '该日应有一候');
  assert.ok(post.title.includes(def.ordinary[0].shortTitle), post.title);
  assert.ok(post.provenance.includes('月令七十二候集解'), post.provenance);
  assert.match(post.body, /照亮/);
  assert.ok(post.sections.length >= 3);
  assert.ok(post.imageHint.length > 10);
});

check('批量文案日期连续', () => {
  const posts = buildPostBatch(kb, new Date(2026, 11, 21), 4);
  assert.equal(posts.length, 4);
  assert.deepEqual(posts.map((p) => p.date), ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']);
});

check('日历订阅包含 90 天内的奇观', () => {
  const cal = buildCalendar(kb, 90, new Date(2026, 10, 27));
  assert.ok(cal.count > 5, `实际 ${cal.count}`);
  assert.match(cal.content, /BEGIN:VCALENDAR/);
  assert.match(cal.content, /UID:romance-2026-12-23@romance\.local/);
  assert.match(cal.content, /平安夜超级月亮/);
  assert.equal(cal.filename, 'romance-90days.ics');
});

check('邮件订阅主题与正文来自同一定义', () => {
  const def = kb.define(special);
  const email = buildEmail(def);
  assert.match(email.subject, /^今天的奇观/);
  assert.match(email.subject, /2026-12-23/);
  assert.match(email.subject, /平安夜超级月亮/);
  assert.match(email.text, /年度最大满月/);
  assert.match(email.html, /<h1/);
  assert.equal(email.date, def.date);
});

check('平静日邮件用今天的天空且不说没有奇观', () => {
  const def = kb.define(quiet, noAmbientParams);
  const email = buildEmail(def);
  assert.match(email.subject, /^今天的天空/);
  assert.doesNotMatch(email.subject, /奇观/);
  assert.doesNotMatch(email.text, /没有奇观/);
  assert.match(email.text, /奇观日历/);
});

check('agent 指令包含可执行命令', () => {
  const prompt = buildAgentPrompt(kb.define(special));
  assert.match(prompt, /node content\/daily-brief\.mjs/);
  assert.match(prompt, /每天 07:00/);
  assert.match(prompt, /【今天的浪漫】/);
  assert.match(prompt, /不要改写/);
  assert.doesNotMatch(prompt, /没有奇观/);
});

check('agent 每日简报脚本可直接运行', () => {
  const out = execFileSync('node', ['content/daily-brief.mjs', '--date=2026-12-23'], {
    cwd: root, encoding: 'utf8'
  });
  assert.match(out, /【今天的浪漫】/);
  assert.match(out, /【出处】/, '简报里的每条叙事都要带出处');
  assert.ok(out.split('\n').length >= 4);
});

check('三种出口共享同一份定义', () => {
  const def = kb.define(special);
  const post = buildDailyPost(kb, special);
  const email = buildEmail(def);
  const prompt = buildAgentPrompt(def);
  assert.equal(post.date, email.date);
  assert.ok(prompt.includes(def.definition));
});

console.log(`\n${pass}/10 项通过`);
