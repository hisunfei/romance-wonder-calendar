/**
 * 定义物化存储 · 闭环测试
 *
 * 验证四件事：
 *   1. 命中缓存时 defineFn 不被调用（零重算）
 *   2. 落盘字段固定且紧凑（不含引擎中间态）
 *   3. 显式 regenerate 会重算并覆盖
 *   4. 数据源指纹变化让旧定义失效
 */

import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import DefinitionStore, { compactDefinition, hashSource, SCHEMA_FIELDS } from './definition-store.js';


const keyOf = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

let pass = 0;
const ok = (name, fn) => {
  try { fn(); pass++; console.log(`  ✓ ${name}`); }
  catch (e) { console.error(`  ✗ ${name}\n    ${e.message}`); process.exitCode = 1; }
};

const fakeDef = (date, hook = '示例') => ({
  date,
  dateLabel: `${date} · 测试`,
  isSpecial: true,
  definition: `天上有一件事：${hook}`,
  narrative: '一段足够长的叙事内容用于测试裁剪逻辑是否正常工作。',
  primary: {
    id: 'astro:test', flow: 'astronomy', layer: 'sky', type: 'event',
    title: hook, shortTitle: hook, hook, narrative: '主叙事',
    provenance: { source: '《诗经》', text: '东有启明' },
    poetry: [{ line: '诗句', source: '出处' }],
    viewing: { time: '17:00', tip: '向西看' },
    emotion: 'wonder', tags: ['月亮'], shareLine: '金句',
    sourceUrl: 'https://example.com',
    weight: 9, recurrence: 'annual', date: { year: 2026, month: 12, day: 23 },
    collectedAt: '2026-01-01', raw: { huge: 'x'.repeat(5000) }
  },
  supporting: [],
  layerDefinitions: [{ layer: 'sky', label: '天空', record: { id: 'x', title: 'x', hook: 'x', raw: '大对象' } }],
  ambient: [],
  ordinary: [{
    id: 'pentad:test', flow: 'phenology', layer: 'earth', type: 'state',
    title: '测试候', name: '测试候', shortTitle: '测试候', hook: '候的钩子', narrative: '候的叙事',
    provenance: { source: '《月令七十二候集解》', text: '原文' },
    poetry: [{ line: '诗句', source: '出处' }],
    emotion: 'quiet', tags: ['候'], shareLine: '候的金句',
    weight: 1, recurrence: 'annual', collectedAt: '2026-01-01', raw: '大对象'
  }],
  keywords: ['月亮', '测试'],
  emotion: 'wonder',
  moonPhase: { name: '满月', illumination: 100, desc: '圆' },
  coverage: { streams: new Set(['astronomy']), records: 1, layers: 1, ambient: 0 }
});

console.log('定义物化存储测试');

ok('紧凑记录只保留固定字段', () => {
  const c = compactDefinition(fakeDef('2026-12-23'), 'hash123');
  for (const f of SCHEMA_FIELDS) assert.ok(f in c, `缺字段 ${f}`);
  assert.ok(!('raw' in c), '主记录不应带 raw');
  assert.ok(!('weight' in c), '主记录不应带 weight');
  assert.ok(!('recurrence' in c), '主记录不应带 recurrence');
  assert.ok(!('raw' in c.layerDefinitions[0].record), '层记录不应带 raw');
  assert.equal(c.ordinary[0].shortTitle, '测试候', '平日志应落盘');
  assert.equal(c.ordinary[0].shareLine, '候的金句', '平日志金句应落盘');
  assert.ok(c.ordinary[0].provenance?.source, '平日志出处必须落盘');
  assert.ok(!('raw' in c.ordinary[0]), '平日志不应带 raw');
  for (const f of ['flow', 'layer', 'type', 'title', 'tags', 'viewing', 'sourceUrl']) {
    assert.ok(!(f in c.ordinary[0]), `平日志不应落盘 ${f}`);
  }
  assert.equal(typeof c.coverage.streams, 'number', 'streams 应为数字而非 Set');
});

ok('命中缓存时 defineFn 零调用', () => {
  const s = new DefinitionStore({ sourceHash: 'h' });
  let calls = 0;
  const fn = (d) => { calls++; return fakeDef(keyOf(d)); };
  s.resolve('2026-12-23', fn);
  assert.equal(calls, 1);
  const got = s.resolve('2026-12-23', fn);
  assert.equal(calls, 1, '第二次不应再调用 defineFn');
  assert.equal(got.date, '2026-12-23');
});

ok('显式 regenerate 重算并覆盖', () => {
  const s = new DefinitionStore({ sourceHash: 'h' });
  let n = 0;
  const fn = (d) => fakeDef(keyOf(d), `第${++n}版`);
  s.resolve('2026-12-23', fn);
  assert.equal(s.get('2026-12-23').primary.hook, '第1版');
  s.resolve('2026-12-23', fn, { regenerate: true });
  assert.equal(s.get('2026-12-23').primary.hook, '第2版');
  assert.equal(s.get('2026-12-23')._meta.regenerated, true);
  assert.equal(s.stats().regenerated, 1);
});

ok('数据源指纹变化让旧定义失效', () => {
  const s = new DefinitionStore({ sourceHash: 'old' });
  const fn = (d) => fakeDef(keyOf(d));
  s.resolve('2026-12-23', fn);
  assert.equal(s.isStale('2026-12-23'), false);
  s.setSourceHash('new');
  assert.equal(s.isStale('2026-12-23'), true);
  s.resolve('2026-12-23', fn);
  assert.equal(s.isStale('2026-12-23'), false, '重算后应变新鲜');
  assert.equal(s.stats().invalidated, 1);
});

ok('落盘后重载命中（原子写）', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'romance-store-'));
  const file = path.join(dir, 'definitions.json');
  const fn = (d) => fakeDef(keyOf(d));
  const s1 = new DefinitionStore({ filePath: file, sourceHash: 'h' });
  s1.resolve('2026-12-23', fn);
  s1.save();
  assert.ok(fs.existsSync(file));
  const s2 = new DefinitionStore({ filePath: file, sourceHash: 'h' }).load();
  let calls = 0;
  s2.resolve('2026-12-23', () => { calls++; return fakeDef('x'); });
  assert.equal(calls, 0, '重载后应直接命中');
  assert.equal(s2.get('2026-12-23').date, '2026-12-23');
  fs.rmSync(dir, { recursive: true, force: true });
});

ok('批量物化按日递增', () => {
  const s = new DefinitionStore({ sourceHash: 'h' });
  const fn = (d) => fakeDef(keyOf(d));
  const out = s.resolveRange(3, new Date(2026, 11, 23), fn);
  assert.deepEqual(out.map((d) => d.date), ['2026-12-23', '2026-12-24', '2026-12-25']);
  assert.equal(s.stats().created, 3);
});

ok('hashSource 对同内容稳定、对不同内容变化', () => {
  assert.equal(hashSource({ a: 1 }), hashSource({ a: 1 }));
  assert.notEqual(hashSource({ a: 1 }), hashSource({ a: 2 }));
});

ok('invalidate 支持单日与全清', () => {
  const s = new DefinitionStore({ sourceHash: 'h' });
  const fn = (d) => fakeDef(keyOf(d));
  s.resolveRange(2, new Date(2026, 11, 23), fn);
  assert.equal(s.invalidate('2026-12-23'), 1);
  assert.equal(s.has('2026-12-23'), false);
  assert.equal(s.has('2026-12-24'), true);
  assert.equal(s.invalidate(), 1);
  assert.equal(s.records.size, 0);
});

console.log(`\n${pass}/8 通过`);
