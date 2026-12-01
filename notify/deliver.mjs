/**
 * 每日投递编排（本地闭环）
 *
 * 读取 data/definitions.json 的当天定义 + data/subscriptions.json 的活跃订阅：
 *   email 渠道 → notify/send-mail.py（没有授权码时写 outbox，不假装发出）
 *   agent 渠道 → data/agent-briefs/ 写当天简报，并打印给定时任务里的 agent 播报
 * 每次投递都写 data/delivery-log.json。
 *
 * 用法：node notify/deliver.mjs [YYYY-MM-DD]
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildEmail, buildAgentPrompt } from './subscriptions.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEF_FILE = path.join(ROOT, 'data', 'definitions.json');
const SUB_FILE = path.join(ROOT, 'data', 'subscriptions.json');
const BRIEF_DIR = path.join(ROOT, 'data', 'agent-briefs');
const SEND_MAIL = path.join(ROOT, 'notify', 'send-mail.py');
const LOCAL_STORE = path.join(ROOT, 'notify', 'local_store.py');
const PYTHON = process.env.PYTHON || 'python3';
const BASE_URL = process.env.ROMANCE_BASE_URL || 'http://127.0.0.1:8765';

function pad(n) {
  return String(n).padStart(2, '0');
}

function keyOf(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`读取 ${path.relative(ROOT, file)} 失败：${e.message}`);
  }
}

function mark(subId, channel, date, ok, detail) {
  const payload = JSON.stringify({
    subscriberId: subId, channel, date, ok, detail
  });
  const result = spawnSync(PYTHON, [LOCAL_STORE, '--mark', payload], {
    cwd: ROOT, encoding: 'utf8'
  });
  return result.status === 0;
}

function sendMail(mail) {
  const result = spawnSync(PYTHON, [SEND_MAIL], {
    cwd: ROOT, encoding: 'utf8', input: JSON.stringify(mail), timeout: 60000
  });
  if (result.error) return { ok: false, error: result.error.message };
  try {
    return JSON.parse(result.stdout.trim());
  } catch {
    return { ok: false, error: (result.stderr || result.stdout || '发信脚本无输出').trim().slice(0, 200) };
  }
}

function main() {
  const date = process.argv.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) || keyOf(new Date());
  const slotArg = process.argv.find((a) => a.startsWith('--slot='));
  const slot = slotArg ? slotArg.slice(7) : null;
  const defs = readJson(DEF_FILE);
  const def = defs.definitions?.[date];
  if (!def) {
    console.log(JSON.stringify({ ok: false, error: `${date} 没有落盘定义，请先运行 node content/build-definitions.mjs --days=365` }, null, 2));
    process.exit(1);
  }

  let subscribers = [];
  try { subscribers = readJson(SUB_FILE).subscribers || []; } catch { /* 还没有人订阅 */ }
  const active = subscribers.filter((s) => s.status === 'active'
    && (!slot || (s.time || '07:00') === slot));
  const summary = {
    ok: true, date, slot: slot || 'all', active: active.length,
    emailSent: 0, emailDryRun: 0, agentBriefs: 0, failures: []
  };
  mkdirSync(BRIEF_DIR, { recursive: true });

  for (const sub of active) {
    if (sub.channels?.email) {
      const unsubscribeUrl = `${BASE_URL}/site/index.html?unsubscribe=${encodeURIComponent(sub.token || '')}`;
      const built = buildEmail(def, { unsubscribeUrl });
      const result = sendMail({ ...built, to: sub.email });
      if (result.ok) {
        if (result.dryRun) summary.emailDryRun++;
        else summary.emailSent++;
        mark(sub.id, 'email', date, true, result.dryRun ? 'dryRun' : 'sent');
      } else {
        summary.failures.push({ channel: 'email', id: sub.id, error: result.error });
        mark(sub.id, 'email', date, false, result.error);
      }
    }

    if (sub.channels?.agent) {
      try {
        const prompt = buildAgentPrompt(def, { time: sub.time || '07:00', workdir: ROOT });
        const file = path.join(BRIEF_DIR, `${date}-${sub.id}.txt`);
        writeFileSync(file, prompt, 'utf8');
        summary.agentBriefs++;
        mark(sub.id, 'agent', date, true, path.relative(ROOT, file));
      } catch (e) {
        summary.failures.push({ channel: 'agent', id: sub.id, error: e.message });
        mark(sub.id, 'agent', date, false, e.message);
      }
    }
  }

  console.log(JSON.stringify(summary, null, 2));
}

main();
