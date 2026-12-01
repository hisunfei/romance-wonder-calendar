import { buildCalendar, buildEmail, buildAgentPrompt } from '../notify/subscriptions.js';
import {
  FLOW_OPTIONS, EXTRA_OPTIONS, AMBIENT_OPTIONS,
  normalizeParams, DEFAULT_PARAMS
} from '../knowledge/params.js';

const $ = (id) => document.getElementById(id);
const SUB_TOKEN_KEY = 'romance_subscription_token';
const REPO_URL = 'https://github.com/hisunfei/romance-wonder-calendar';
const AGENT_INSTALL_LINE = `请帮我安装「奇观日历」skill：从 ${REPO_URL} 下载 dist/romance-day.zip，解压到 ~/.workbuddy/skills/romance-day/ 后重启 WorkBuddy；然后每天早上 7:00 运行 node ~/.workbuddy/skills/romance-day/scripts/daily-brief.mjs，把输出作为当天的奇观播报给我。`;
const state = {
  selectedDate: new Date(),          // 详情当前看哪天
  calendarMonth: new Date(),         // 日历当前显示哪月
  view: 'calendar',                  // 'calendar' | 'detail'
  store: null,
  storeMeta: null,
  params: normalizeParams(DEFAULT_PARAMS)
};

function esc(s) {
  return String(s || '').replace(/[&<>"]/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'
  }[c]));
}

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

function sameMonth(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

function keyOf(date) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

function dateLabelOf(date) {
  const week = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()];
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日 · 星期${week}`;
}

/**
 * 取某天的定义：只读落盘定义库，绝不在浏览器里重算。
 * 库里没有（或参数已变、定义陈旧）时返回明确的"该日期未生成"占位，
 * 由用户显式点「重新生成」或改参数触发服务端重算后再拉库。
 */
function getDefinition(date) {
  if (state.store && state.store.has(date) && !state.store.isStale(date)) {
    return { def: state.store.get(date), cached: true };
  }
  return {
    def: {
      date: keyOf(date),
      dateLabel: dateLabelOf(date),
      isSpecial: false,
      definition: '该日期未生成',
      primary: null,
      supporting: [],
      layerDefinitions: [],
      ambient: [],
      ordinary: [],
      missing: true,
      narrative: '这一天还没有落盘定义。请运行 node content/build-definitions.mjs --days=365，或点上方「重新生成」只算这一天。',
      keywords: [],
      emotion: 'quiet',
      moonPhase: { name: '—', illumination: 0, desc: '' },
      coverage: { streams: 0, records: 0, layers: 0, ambient: 0 }
    },
    cached: false
  };
}

async function loadDefinitions() {
  const res = await fetch(`../data/definitions.json?t=${Date.now()}`).catch(() => null);
  if (!res || !res.ok) { state.store = null; state.storeMeta = null; return; }
  const payload = await res.json();
  const { DefinitionStore } = await import('../knowledge/definition-browser.js');
  state.store = new DefinitionStore({
    sourceHash: payload.meta?.sourceHash,
    paramsHash: payload.meta?.paramsHash,
    records: payload.definitions
  });
  state.storeMeta = payload.meta;
}

async function init() {
  try {
    const paramsRes = await fetch('../data/params.json').catch(() => null);
    if (paramsRes && paramsRes.ok) {
      state.params = normalizeParams(await paramsRes.json());
    }
    await loadDefinitions();
  } catch (e) {
    document.body.innerHTML = `<div class="wrap"><div class="today-card"><h2 class="definition">无法通过本地服务加载数据</h2><div class="meta">请运行 <code>python3 start.py</code> 启动后访问，不要直接用 file:// 打开。</div></div></div>`;
    return;
  }

  renderParams();
  renderActions();
  bind();
  renderAll();

  // 邮件末尾的退订链接：/site/index.html?unsubscribe=<token>
  const linkToken = new URLSearchParams(location.search).get('unsubscribe');
  if (linkToken) {
    try { localStorage.setItem(SUB_TOKEN_KEY, linkToken); } catch {}
    await unsubscribe();
    showView('detail');
    return;
  }
  await loadSubscription();
}


/* ---------------- 视图切换 ---------------- */

function showView(name) {
  state.view = name;
  $('calendarView').hidden = name !== 'calendar';
  $('detailView').hidden = name !== 'detail';
}

function openDay(date) {
  state.selectedDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (!sameMonth(state.selectedDate, state.calendarMonth)) {
    state.calendarMonth = new Date(state.selectedDate.getFullYear(), state.selectedDate.getMonth(), 1);
  }
  showView('detail');
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function backToCalendar() {
  showView('calendar');
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------------- 日历 ---------------- */

function renderCalendar() {
  const cursor = state.calendarMonth;
  $('monthLabel').textContent = `${cursor.getFullYear()} 年 ${cursor.getMonth() + 1} 月`;

  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7;                 // 周一为第一列
  const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const today = new Date();
  const html = [];

  for (let i = 0; i < lead; i++) html.push('<div class="cal-cell empty"></div>');
  for (let d = 1; d <= days; d++) {
    const date = new Date(cursor.getFullYear(), cursor.getMonth(), d);
    const { def } = getDefinition(date);
    const lit = def.isSpecial;
    const isToday = sameDay(date, today);
    const selected = sameDay(date, state.selectedDate) && state.view === 'detail';
    const classes = ['cal-cell'];
    if (lit) classes.push('lit');
    if (isToday) classes.push('today');
    if (selected) classes.push('selected');
    const title = lit && def.primary?.shortTitle ? esc(def.primary.shortTitle) : '';
    html.push(
      `<button type="button" class="${classes.join(' ')}" data-date="${keyOf(date)}" title="${title || esc(def.definition)}">`
      + `<span class="cal-num">${d}</span>`
      + (title ? `<span class="cal-title">${title}</span>` : '')
      + (lit ? '<span class="cal-mark"></span>' : '')
      + '</button>'
    );
  }
  $('calendar').innerHTML = html.join('');

  $('calendar').querySelectorAll('.cal-cell[data-date]').forEach((el) => {
    el.addEventListener('click', () => {
      const [y, m, d] = el.dataset.date.split('-').map(Number);
      openDay(new Date(y, m - 1, d));
    });
  });
}

/* ---------------- 参数面板 ---------------- */

/** 只建一次 DOM；之后勾选只切 class，不重建，避免点击时元素被替换导致闪烁/点不上 */
function renderParams() {
  const makeChips = (options, kind) => options.map((o) =>
    `<label class="param-chip" data-hint="${esc(o.hint)}">`
    + `<input type="checkbox" data-${kind}="${esc(o.id)}">${esc(o.label)}</label>`
  ).join('');
  $('flowParams').innerHTML = makeChips(FLOW_OPTIONS, 'flow');
  $('extraParams').innerHTML = makeChips(EXTRA_OPTIONS, 'extra');
  $('ambientParams').innerHTML = makeChips(AMBIENT_OPTIONS, 'ambient');

  // 事件委托：容器不变，勾选与悬停都稳定
  ['flowParams', 'extraParams', 'ambientParams'].forEach((id) => {
    const box = $(id);
    box.onchange = onParamChange;
    box.onmouseover = (e) => {
      const chip = e.target.closest('.param-chip');
      if (chip) showParamHint(chip.dataset.hint);
    };
    box.onmouseout = (e) => {
      const chip = e.target.closest('.param-chip');
      if (chip && !chip.contains(e.relatedTarget)) showParamHint('');
    };
  });
  syncParamChips();
  showParamHint('');
}

/** 从 DOM 读取当前勾选状态 */
function readParamChips() {
  const flows = {};
  $('flowParams').querySelectorAll('input').forEach((el) => { flows[el.dataset.flow] = el.checked; });
  const extra = {};
  $('extraParams').querySelectorAll('input').forEach((el) => { extra[el.dataset.extra] = el.checked; });
  const ambientOptions = {};
  $('ambientParams').querySelectorAll('input').forEach((el) => { ambientOptions[el.dataset.ambient] = el.checked; });
  return normalizeParams({ enabledFlows: flows, ...extra, ambientOptions });
}

/** 只更新勾选态与高亮，不触碰 DOM 结构 */
function syncParamChips() {
  const p = state.params;
  $('flowParams').querySelectorAll('input').forEach((el) => {
    const on = p.enabledFlows[el.dataset.flow] !== false;
    el.checked = on;
    el.parentElement.classList.toggle('on', on);
  });
  $('extraParams').querySelectorAll('input').forEach((el) => {
    const on = p[el.dataset.extra] === true;
    el.checked = on;
    el.parentElement.classList.toggle('on', on);
  });
  $('ambientParams').querySelectorAll('input').forEach((el) => {
    const on = p.ambientOptions[el.dataset.ambient] !== false;
    el.checked = on;
    el.parentElement.classList.toggle('on', on);
  });
}

/** 状态区做悬停说明；无悬停时给一句提示 */
function showParamHint(text) {
  $('paramStatus').textContent = text || '悬停任一选项，查看它做什么';
}

function toggleParamPanel(force) {
  const panel = $('paramInline');
  const open = force === undefined ? panel.hidden : force;
  panel.hidden = !open;
  $('paramToggle').setAttribute('aria-expanded', String(open));
  $('paramToggleIcon').textContent = open ? '定义参数 ▴' : '定义参数 ▾';
}

let paramTimer = null;
let paramSeq = 0;          // 每次请求递增，只接受最后一次的响应

function onParamChange() {
  state.params = readParamChips();
  syncParamChips();
  clearTimeout(paramTimer);
  paramTimer = setTimeout(() => applyParams(false), 120);
}

async function applyParams(reset = false) {
  const seq = ++paramSeq;
  showParamHint(reset ? '正在恢复默认…' : '正在更新日历…');
  $('paramStatus').className = 'busy';
  try {
    const url = '/api/params';
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reset ? { reset: true } : state.params)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    if (!payload.ok) throw new Error(payload.error || '参数应用失败');
    if (seq !== paramSeq) return;   // 已有更新的请求，丢弃旧响应
    state.params = normalizeParams(payload.params);
    await loadDefinitions();
    renderAll();
    syncParamChips();
    showParamHint('');
  } catch (e) {
    if (seq === paramSeq) showParamHint(`更新失败：${e.message}`);
  } finally {
    if (seq === paramSeq) $('paramStatus').className = '';
  }
}

/* ---------------- 单日详情 ---------------- */

function renderToday() {
  const { def } = getDefinition(state.selectedDate);
  const p = def.primary;
  const badge = $('todayBadge');

  $('dateLabel').textContent = def.dateLabel;
  if (def.missing) {
    badge.textContent = '未生成';
    badge.className = 'badge quiet';
    $('todayDefinition').textContent = def.definition;
    $('todayMeta').innerHTML = `<p>${esc(def.narrative)}</p>`;
    $('todayLayers').innerHTML = '';
    $('todayAlso').textContent = '';
    return;
  }
  const ordinary = !def.isSpecial && def.ordinary?.length ? def.ordinary[0] : null;
  badge.textContent = def.isSpecial ? '那天的定义' : (ordinary ? '平常的一天' : '平静的一天');
  badge.className = def.isSpecial ? 'badge' : 'badge quiet';
  $('todayDefinition').textContent = ordinary ? ordinary.hook : def.definition;

  const meta = [];
  if (p) {
    meta.push(`<p>${esc(p.narrative)}</p>`);
    if (p.provenance?.source) {
      const text = p.provenance.text ? `「${esc(p.provenance.text)}」 —— ` : '出处：';
      meta.push(`<div class="source">${text}${esc(p.provenance.source)}</div>`);
    }
    if (p.poetry?.[0]) {
      meta.push(`<div class="poem">${esc(p.poetry[0].line)}<br><span class="source">—— ${esc(p.poetry[0].source)}</span></div>`);
    }
    if (p.viewing) {
      const parts = [p.viewing.time, p.viewing.direction, p.viewing.tip].filter(Boolean).map(esc);
      meta.push(`<div class="viewing">看的时候：${parts.join(' · ')}</div>`);
    }
  } else if (ordinary) {
    meta.push(`<p>${esc(ordinary.narrative)}</p>`);
    if (ordinary.provenance?.source) {
      const text = ordinary.provenance.text ? `「${esc(ordinary.provenance.text)}」 —— ` : '出处：';
      meta.push(`<div class="source">${text}${esc(ordinary.provenance.source)}</div>`);
    }
    if (ordinary.poetry?.[0]) {
      meta.push(`<div class="poem">${esc(ordinary.poetry[0].line)}<br><span class="source">—— ${esc(ordinary.poetry[0].source)}</span></div>`);
    }
    if (def.moonPhase?.name) {
      meta.push(`<div class="source">今晚${esc(def.moonPhase.name)}，照亮 ${def.moonPhase.illumination}%</div>`);
    }
  } else {
    meta.push(`<p>${esc(def.narrative)}</p>`);
    if (def.moonPhase?.name) {
      meta.push(`<div class="source">今晚${esc(def.moonPhase.name)}，照亮 ${def.moonPhase.illumination}%</div>`);
    }
  }
  $('todayMeta').innerHTML = meta.join('');

  $('todayLayers').innerHTML = def.layerDefinitions.map((l) =>
    `<span class="layer-chip">${esc(l.label)} · ${esc(l.record.shortTitle)}</span>`
  ).join('');

  $('todayAlso').textContent = def.supporting.length
    ? `今天还有：${def.supporting.slice(0, 3).map((r) => r.hook).join('；')}。`
    : '';
}

function renderSubscribe() {
  const { def } = getDefinition(state.selectedDate);
  const email = buildEmail(def);
  const cal = buildCalendar((date) => state.store?.get(date) || null, 90, new Date());
  $('subEmailSubject').textContent = email.subject;
  $('subCalendarCount').textContent = `未来 90 天共 ${cal.count} 个值得记录的日子`;
}


function renderAll() {
  renderCalendar();
  if (state.view === 'detail') {
    renderToday();
    renderSubscribe();
  }
}

/* ---------------- 订阅闭环 ---------------- */

function setSubStatus(text, kind = '') {
  $('subStatus').textContent = text;
  $('subStatus').className = `sub-status ${kind}`.trim();
}

async function loadSubscription() {
  let token = '';
  try { token = localStorage.getItem(SUB_TOKEN_KEY) || ''; } catch { return; }
  if (!token) return;
  $('subManage').hidden = true;
  try {
    const res = await fetch(`/api/subscriptions/me?token=${encodeURIComponent(token)}`);
    if (res.status === 404) {
      try { localStorage.removeItem(SUB_TOKEN_KEY); } catch {}
      return;
    }
    if (!res.ok) return;
    const payload = await res.json();
    const sub = payload.subscriber;
    if (!payload.ok || sub.status !== 'active') {
      try { localStorage.removeItem(SUB_TOKEN_KEY); } catch {}
      return;
    }
    $('subManageInfo').textContent = `已订阅：${sub.email} · 每天 ${sub.time || '07:00'} 投递`;
    $('subManage').hidden = false;
  } catch {
    // 本地服务不可用时静默：不影响日历浏览
  }
}

async function submitSubscription(event) {
  event.preventDefault();
  const btn = $('subSubmit');
  btn.disabled = true;
  btn.textContent = '提交中…';
  setSubStatus('');
  const payload = {
    email: $('subEmail').value.trim(),
    time: '07:00',
    channels: {
      email: $('subChannelEmail').checked,
      agent: $('subChannelAgent').checked
    },
    plan: 'free'
  };
  try {
    const res = await fetch('/api/subscriptions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || '订阅失败');
    try { localStorage.setItem(SUB_TOKEN_KEY, data.token); } catch {}
    const channelText = payload.channels.agent
      ? '邮件和 agent 渠道都已登记，每天早上 7:00 投递。'
      : '确认邮件会发到这个邮箱，每天早上 7:00 投递，退订链接在邮件末尾。';
    setSubStatus(`订阅成功。${channelText}`, 'ok');
    $('subEmail').value = '';
    await loadSubscription();
  } catch (e) {
    setSubStatus(e.message || '订阅失败，请稍后再试', 'err');
  } finally {
    btn.disabled = false;
    btn.textContent = '订阅到邮箱';
  }
}

function showAnnualPlaceholder() {
  setSubStatus('年付由付费 skill 开通，这里只登记免费订阅。付款入口不在这个页面里。', 'note');
}

async function unsubscribe() {
  let token = '';
  try { token = localStorage.getItem(SUB_TOKEN_KEY) || ''; } catch { return; }
  if (!token) return;
  const btn = $('subUnsubscribe');
  btn.disabled = true;
  btn.textContent = '处理中…';
  try {
    const res = await fetch('/api/subscriptions/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token })
    });
    if (!res.ok) throw new Error('退订失败');
    try { localStorage.removeItem(SUB_TOKEN_KEY); } catch {}
    $('subManage').hidden = true;
    setSubStatus('已退订，不会再收到每日邮件。', 'ok');
  } catch (e) {
    setSubStatus(e.message, 'err');
  } finally {
    btn.disabled = false;
    btn.textContent = '退订';
  }
}

/* ---------------- 三个行动按钮 ---------------- */

function renderActions() {
  $('agentInstallLine').textContent = AGENT_INSTALL_LINE;
  $('starLink').href = REPO_URL;
}

/** 只展开一个信息面板；传入 null 全部关闭 */
function toggleInfoPanel(which) {
  const panels = ['agentPanel', 'sponsorPanel'];
  for (const id of panels) {
    const panel = $(id);
    const open = id === which && panel.hidden;
    panel.hidden = !open;
    const trigger = id === 'agentPanel' ? $('btnSubscribeAgent') : $('btnSponsor');
    trigger.setAttribute('aria-expanded', String(open));
  }
  if (which) {
    $(which).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function focusEmailSubscribe() {
  // 两套视图都可能有订阅表单；确保切到详情再聚焦输入框。
  if (state.view !== 'detail') openDay(state.selectedDate);
  $('subEmail').scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => $('subEmail').focus({ preventScroll: true }), 320);
}

/* ---------------- 交互 ---------------- */

async function regenerateSelected() {
  const btn = $('navRegen');
  const key = keyOf(state.selectedDate);
  btn.disabled = true;
  btn.textContent = '生成中…';
  try {
    const res = await fetch(`/api/regenerate?date=${key}`, { method: 'POST' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    if (!payload.ok) throw new Error(payload.error || '生成失败');
    // 服务端已重算并落盘；前端重新拉库，仍然只读不重算。
    await loadDefinitions();
    renderAll();
    btn.textContent = '已重算';
  } catch (e) {
    btn.textContent = '失败';
  } finally {
    setTimeout(() => { btn.disabled = false; btn.textContent = '重新生成'; }, 1800);
  }
}

async function copyText(text, btn) {
  const old = btn.textContent;
  try {
    if (!navigator.clipboard?.writeText) throw new Error('unavailable');
    await navigator.clipboard.writeText(text);
    btn.textContent = '已复制';
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'absolute';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      btn.textContent = '已复制';
    } catch {
      btn.textContent = '请手动复制';
    }
    ta.remove();
  }
  setTimeout(() => { btn.textContent = old; }, 1800);
}

function downloadCalendar() {
  const cal = buildCalendar((date) => state.store?.get(date) || null, 90, new Date());
  const blob = new Blob([cal.content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = cal.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function bind() {
  // 日历翻月
  $('monthPrev').addEventListener('click', () => {
    state.calendarMonth = new Date(state.calendarMonth.getFullYear(), state.calendarMonth.getMonth() - 1, 1);
    renderCalendar();
  });
  $('monthNext').addEventListener('click', () => {
    state.calendarMonth = new Date(state.calendarMonth.getFullYear(), state.calendarMonth.getMonth() + 1, 1);
    renderCalendar();
  });
  $('monthToday').addEventListener('click', () => {
    const now = new Date();
    state.calendarMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    renderCalendar();
  });

  // 视图切换
  $('detailBack').addEventListener('click', backToCalendar);

  // 单日导航
  $('navRegen').addEventListener('click', regenerateSelected);
  $('navPrev').addEventListener('click', () => {
    state.selectedDate.setDate(state.selectedDate.getDate() - 1);
    renderAll();
  });
  $('navNext').addEventListener('click', () => {
    state.selectedDate.setDate(state.selectedDate.getDate() + 1);
    renderAll();
  });

  // 参数面板：日历上方展开/收起
  $('paramToggle').addEventListener('click', () => toggleParamPanel());
  $('paramReset').addEventListener('click', () => applyParams(true));
  $('paramOpenDetail').addEventListener('click', () => {
    backToCalendar();
    toggleParamPanel(true);
  });

  // 订阅与文案
  $('subEmailCopy').addEventListener('click', (e) => {
    const email = buildEmail(getDefinition(state.selectedDate).def);
    copyText(`${email.subject}\n\n${email.text}`, e.currentTarget);
  });
  $('subCalendarDownload').addEventListener('click', downloadCalendar);
  $('subAgentCopy').addEventListener('click', (e) => {
    const prompt = buildAgentPrompt(getDefinition(state.selectedDate).def);
    copyText(prompt, e.currentTarget);
  });

  // 订阅闭环
  $('subForm').addEventListener('submit', submitSubscription);
  $('subAnnual').addEventListener('click', showAnnualPlaceholder);
  $('subUnsubscribe').addEventListener('click', unsubscribe);

  // 三个行动按钮
  $('btnSubscribeEmail').addEventListener('click', focusEmailSubscribe);
  $('btnSubscribeAgent').addEventListener('click', () => {
    toggleInfoPanel('agentPanel');
    if (!$('agentPanel').hidden) copyText(AGENT_INSTALL_LINE, $('btnCopyInstall'));
  });
  $('btnCopyInstall').addEventListener('click', (e) => copyText(AGENT_INSTALL_LINE, e.currentTarget));
  $('btnSponsor').addEventListener('click', () => toggleInfoPanel('sponsorPanel'));

  // 面板关闭：关闭按钮 + Esc + 点击面板外部
  document.querySelectorAll('.panel-close').forEach((btn) => {
    btn.addEventListener('click', () => toggleInfoPanel(null));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') toggleInfoPanel(null);
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.info-panel') && !e.target.closest('.action-bar')) {
      toggleInfoPanel(null);
    }
  });

}

init();
