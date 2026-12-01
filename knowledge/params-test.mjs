/**
 * 参数化定义测试
 * 验证：开关生效 / 虚拟记录带出处 / 参数指纹失效 / 定义可复现
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createAllFlows } from '../flows/index.js';
import KnowledgeBase from './knowledge-base.js';
import DefinitionStore, { compactDefinition } from './definition-store.js';
import {
  normalizeParams, DEFAULT_PARAMS, hashParams, describeParams,
  FLOW_OPTIONS, EXTRA_OPTIONS, AMBIENT_OPTIONS
} from './params.js';

let pass = 0;
function check(name, fn) {
  try { fn(); console.log(`  ✓ ${name}`); pass++; }
  catch (e) { console.error(`  ✗ ${name}: ${e.message}`); process.exitCode = 1; }
}

const dataset = JSON.parse(fs.readFileSync('data/romance-events.json', 'utf8'));
const flows = createAllFlows(dataset);
const kb = new KnowledgeBase();
kb.registerFlows(flows);
await kb.ingest(flows);

const date = new Date(2026, 11, 23); // 平安夜超级月亮
const quietDate = new Date(2026, 11, 3); // 大概率平静日
const base = normalizeParams(DEFAULT_PARAMS);
/** 关掉全部背景，用来隔离信息流 / 派生开关本身的效果 */
const noAmbient = Object.fromEntries(AMBIENT_OPTIONS.map((a) => [a.id, false]));
const baseQuiet = normalizeParams({ ...base, ambientOptions: noAmbient });

function countSpecial(params, days = 90, from = new Date(2026, 10, 27)) {
  let n = 0;
  for (let i = 0; i < days; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    if (kb.define(d, params).isSpecial) n++;
  }
  return n;
}

console.log('参数化定义测试\n');

check('默认参数：8 流全开、派生全关、七十二候开、6 条背景全亮', () => {
  assert.equal(base.moonNodes, false);
  assert.equal(base.nearby, false);
  assert.equal(base.pentads, true);
  assert.equal(AMBIENT_OPTIONS.every((a) => base.ambientOptions[a.id] === true), true);
  assert.equal(FLOW_OPTIONS.every((f) => base.enabledFlows[f.id] === true), true);
  assert.equal(kb.define(date, base).isSpecial, true);
  assert.equal(kb.define(date, base).primary.shortTitle.includes('超级月亮'), true);
});

check('归一化补齐缺省并丢弃未知键', () => {
  const p = normalizeParams({ moonNodes: true, unknown: 1, enabledFlows: { astronomy: false } });
  assert.equal(p.moonNodes, true);
  assert.equal(p.enabledFlows.astronomy, false);
  assert.equal(p.enabledFlows.classic, true);
  assert.equal('unknown' in p, false);
});

check('关掉天象流后超级月亮不再命中', () => {
  const p = normalizeParams({
    ...baseQuiet, enabledFlows: { ...base.enabledFlows, astronomy: false }
  });
  const def = kb.define(date, p);
  assert.equal(def.isSpecial, false);
  assert.equal(def.primary, null);
});

check('全部流关闭时无特殊日', () => {
  const p = normalizeParams({
    enabledFlows: Object.fromEntries(FLOW_OPTIONS.map((f) => [f.id, false]))
  });
  assert.equal(countSpecial(p), 0);
});

check('月相节点开关增加特殊日', () => {
  const plain = countSpecial(baseQuiet);
  const withNodes = countSpecial(normalizeParams({ ...baseQuiet, moonNodes: true }));
  assert.ok(withNodes > plain, `${withNodes} > ${plain}`);
  assert.ok(withNodes >= 20, `月相节点应显著增加，实际 ${withNodes}`);
});

check('临近奇观开关增加特殊日', () => {
  const plain = countSpecial(baseQuiet);
  const withNearby = countSpecial(normalizeParams({ ...baseQuiet, nearby: true }));
  assert.ok(withNearby > plain, `${withNearby} > ${plain}`);
});

check('月相节点虚拟记录带出处', () => {
  const p = normalizeParams({ ...base, moonNodes: true });
  let found = null;
  for (let i = 0; i < 40 && !found; i++) {
    const d = new Date(2026, 10, 27 + i);
    const def = kb.define(d, p);
    if (def.primary?.flow === 'moon-node') found = def.primary;
  }
  assert.ok(found, '应找到月相节点记录');
  assert.ok(found.provenance?.source, '月相节点必须有出处');
  assert.ok(found.narrative.length > 10, '月相节点必须有叙事');
});

check('临近奇观虚拟记录带出处', () => {
  const p = normalizeParams({ ...base, nearby: true });
  let found = null;
  for (let i = 0; i < 40 && !found; i++) {
    const d = new Date(2026, 10, 27 + i);
    const def = kb.define(d, p);
    found = (def.supporting || []).find((r) => r.flow === 'nearby');
    if (!found && def.primary?.flow === 'nearby') found = def.primary;
  }
  assert.ok(found, '应找到临近奇观记录');
  assert.ok(found.provenance?.source, '临近奇观必须继承出处');
});

check('参数哈希稳定且随参数变化', () => {
  const h1 = hashParams(base);
  const h2 = hashParams(normalizeParams(base));
  assert.equal(h1, h2);
  assert.notEqual(h1, hashParams({ ...base, moonNodes: true }));
  assert.notEqual(h1, hashParams({ ...base, pentads: false }));
  assert.notEqual(h1, hashParams({ ...base, enabledFlows: { ...base.enabledFlows, astronomy: false } }));
});

check('参数描述可读', () => {
  const s = describeParams(normalizeParams({ ...base, moonNodes: true }));
  assert.ok(s.includes('月相节点'));
  assert.ok(s.includes('七十二候'));
  assert.ok(s.includes('天象'));
});

check('save 写回本次参数指纹而非加载时的旧值', () => {
  const tmp = path.join(os.tmpdir(), `romance-save-${Date.now()}.json`);
  const s1 = new DefinitionStore({ filePath: tmp, sourceHash: 'h', paramsHash: 'OLD' });
  s1.records.set('2026-12-23', compactDefinition(kb.define(date, base), 'h', 'NEW'));
  s1.setParamsHash('NEW');
  s1.save();
  const raw = JSON.parse(fs.readFileSync(tmp, 'utf8'));
  assert.equal(raw.meta.paramsHash, 'NEW', 'meta 必须是本次参数指纹');
  assert.equal(raw.definitions['2026-12-23']._meta.paramsHash, 'NEW');
  const s2 = new DefinitionStore({ filePath: tmp, sourceHash: 'h', paramsHash: 'NEW' }).load();
  assert.equal(s2.isStale(date), false, '重载后应为新鲜');
  fs.unlinkSync(tmp);
});

check('参数指纹变化使旧定义失效', () => {
  const def1 = kb.define(date, base);
  const rec1 = compactDefinition(def1, 'srchash', hashParams(base));
  const tmp = path.join(os.tmpdir(), `romance-params-${Date.now()}.json`);
  const store = new DefinitionStore({ filePath: tmp, sourceHash: 'srchash', paramsHash: hashParams(base) });
  store.records.set(rec1.date, rec1);
  assert.equal(store.isStale(date), false);
  store.setParamsHash(hashParams({ ...base, moonNodes: true }));
  assert.equal(store.isStale(date), true, '参数变化应判旧定义陈旧');
});

check('同一参数同一天定义可复现', () => {
  const p = normalizeParams({ ...base, moonNodes: true, nearby: true });
  const a = kb.define(date, p);
  const b = kb.define(date, p);
  assert.equal(a.definition, b.definition);
  assert.equal(a.isSpecial, b.isSpecial);
  assert.equal(a.primary.id, b.primary.id);
});

check('平静日在全派生与背景关闭时仍返回叙事', () => {
  const def = kb.define(quietDate, baseQuiet);
  assert.equal(def.isSpecial, false);
  assert.ok(def.definition.length > 10);
  assert.ok(def.narrative.length > 8);
});

check('背景全灭时不提升背景也不出现在余项', () => {
  const def = kb.define(quietDate, baseQuiet);
  assert.equal(def.isSpecial, false);
  assert.equal(def.ambient.length, 0);
  assert.equal(def.coverage.ambient, 0);
});

check('背景永不被提升为定义，不会把日历全点亮', () => {
  const days = [1, 2, 3, 4, 5, 6].map((d) => new Date(2026, 10, d));
  for (const d of days) {
    const def = kb.define(d, base);
    assert.equal(def.isSpecial, false, `${def.date} 不应被背景点亮`);
    assert.equal(def.primary, null);
    assert.equal(def.ambient.length, 6);
  }
});

check('背景遵守信息流开关，全灭时为空', () => {
  const p = normalizeParams({
    ...base,
    enabledFlows: Object.fromEntries(FLOW_OPTIONS.map((f) => [f.id, false]))
  });
  const def = kb.define(new Date(2026, 10, 1), p);
  assert.equal(def.ambient.length, 0);
  assert.equal(def.isSpecial, false);
});

check('背景开关只决定 ambient 条数，不影响点亮', () => {
  const one = normalizeParams({
    ...base, ambientOptions: { ...noAmbient, 'classic:venus': true }
  });
  const def = kb.define(new Date(2026, 10, 1), one);
  assert.equal(def.ambient.length, 1);
  assert.equal(def.ambient[0].id, 'classic:venus');
  assert.equal(def.primary, null);
  assert.equal(kb.ambientFor(new Date(2026, 10, 1), one).length, 1);
});

check('七十二候默认开启，作为平日志进入 ordinary 而不点亮', () => {
  const def = kb.define(new Date(2026, 1, 4), base);
  assert.equal(def.isSpecial, true, '立春仍是特殊日');
  assert.ok(def.ordinary.some((r) => r.shortTitle === '东风解冻'), '当天的候应放进 ordinary');
  const plain = kb.define(new Date(2026, 10, 27), base);
  assert.equal(plain.isSpecial, false);
  assert.ok(plain.ordinary.length > 0, '平日志当天也有候');
  assert.ok(plain.ordinary[0].provenance?.source, '候必须带出处');
});

check('七十二候可关闭，且跨年按 annual 匹配', () => {
  const off = normalizeParams({ ...base, pentads: false });
  assert.equal(kb.ordinaryFor(new Date(2026, 1, 4), off).length, 0);
  assert.equal(kb.define(new Date(2026, 1, 4), off).ordinary.length, 0);

  // 候的 date.year 写的是 2027，但 annual 匹配只看月日：
  // 冬至三候 2027-01-01「水泉动」、小寒一候 2027-01-05「雁北乡」都必须命中。
  const winterSolstice = kb.ordinaryFor(new Date(2027, 0, 1), base);
  const lesserCold = kb.ordinaryFor(new Date(2027, 0, 5), base);
  assert.equal(winterSolstice.length, 1);
  assert.equal(winterSolstice[0].shortTitle, '水泉动');
  assert.equal(winterSolstice[0].provenance.source, '《月令七十二候集解》');
  assert.equal(lesserCold.length, 1);
  assert.equal(lesserCold[0].shortTitle, '雁北乡');
  assert.equal(kb.define(new Date(2027, 0, 1), base).ordinary[0].shortTitle, '水泉动');

  // 物化库（从今天起 365 天，覆盖到 2027 年）里同样要能查到这两候
  const store = JSON.parse(fs.readFileSync('data/definitions.json', 'utf8'));
  assert.equal(store.definitions['2027-01-01']?.ordinary?.[0]?.shortTitle, '水泉动');
  assert.equal(store.definitions['2027-01-05']?.ordinary?.[0]?.shortTitle, '雁北乡');
});

check('旧参数缺 ambientOptions 时按全亮处理', () => {
  const old = normalizeParams({ enabledFlows: base.enabledFlows, moonNodes: true });
  assert.equal(AMBIENT_OPTIONS.every((a) => old.ambientOptions[a.id] === true), true);
});

check('背景开关变化改变参数指纹与描述', () => {
  assert.notEqual(hashParams(base), hashParams(baseQuiet));
  assert.ok(describeParams(baseQuiet).includes('背景 0/6'));
  assert.ok(describeParams(base).includes('背景 6/6'));
});

console.log(`\n${pass}/22 项通过`);
