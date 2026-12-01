/**
 * 订阅出口
 *
 * 三种订阅方式共用同一个 DailyDefinition：
 *   邮件提醒     buildEmail(def)
 *   添加日历     buildCalendar(kb, days, fromDate)
 *   agent 定时   buildAgentPrompt(def)
 *
 * 这里只生成"可投递物"——内容、文件、指令。
 * 真正的发送交给邮件服务、系统日历或 agent，本模块不依赖它们。
 */

const DEFAULT_WORKDIR = '/Users/sunfei/浪漫一点的事情';

function pad(n) {
  return String(n).padStart(2, '0');
}

function ymd(date) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

function utcStamp(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function esc(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

function originText(record) {
  const p = record?.provenance;
  if (!p?.source) return '';
  return p.text ? `${p.text} —— ${p.source}` : `出处：${p.source}`;
}

/**
 * 生成未来 N 天的日历订阅文件（.ics）。
 * 只放有浪漫定义的日子，平静的日子不占日历。
 * source 既可以是 KnowledgeBase（现场 define），也可以是取定义函数
 * (date) => definition|null（例如前端只读定义库；null 表示未生成，跳过）。
 */
export function buildCalendar(source, days = 90, fromDate = new Date()) {
  const define = typeof source === 'function'
    ? source
    : (date) => source?.define(date);
  const stamp = utcStamp(new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//奇观日历//每日奇观//CN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:奇观日历',
    'X-WR-CALDESC:预测和展示奇观'
  ];

  const cursor = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  let count = 0;

  for (let i = 0; i < days; i++) {
    const def = define(cursor);
    if (def?.isSpecial && def.primary) {
      const p = def.primary;
      const description = [
        def.definition,
        p.viewing?.time ? `时间：${p.viewing.time}` : '',
        p.viewing?.tip || '',
        originText(p)
      ].filter(Boolean).join(' / ');
      lines.push(
        'BEGIN:VEVENT',
        `UID:romance-${def.date}@romance.local`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${ymd(cursor)}T090000`,
        `DTEND:${ymd(cursor)}T093000`,
        `SUMMARY:${esc(p.shortTitle || p.title)} · 今天的奇观`,
        `DESCRIPTION:${esc(description)}`,
        'END:VEVENT'
      );
      count++;
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  lines.push('END:VCALENDAR');
  return {
    filename: `romance-${days}days.ics`,
    content: lines.join('\r\n'),
    count,
    days,
    from: ymd(fromDate)
  };
}

/** 生成一封每日邮件：主题 + 纯文本 + HTML */
export function buildEmail(def, options = {}) {
  const p = def.primary;
  const ordinary = def.ordinary?.[0];
  const name = p?.shortTitle || ordinary?.shortTitle || '平静的一天';
  const subject = `${def.isSpecial ? '今天的奇观' : '今天的天空'}｜${name}｜${def.date}`;
  const origin = originText(p) || originText(ordinary);
  const signup = options.unsubscribeUrl
    ? `退订：${options.unsubscribeUrl}`
    : `你订阅了「奇观日历」· 每天早上 7:00 投递`;

  const text = [
    def.dateLabel,
    '',
    def.definition,
    '',
    def.narrative,
    '',
    origin,
    '',
    '——',
    signup
  ].filter(Boolean).join('\n');

  const html = [
    '<div style="max-width:560px;margin:0 auto;font-family:serif;line-height:1.8;color:#2c2c2a">',
    `<p style="font-size:12px;color:#888">${def.dateLabel}</p>`,
    `<h1 style="font-size:20px;font-weight:500;color:#534ab7">${def.definition}</h1>`,
    `<p style="font-size:15px">${def.narrative.replace(/\n/g, '<br>')}</p>`,
    origin ? `<blockquote style="border-left:2px solid #afa9ec;padding-left:12px;color:#5f5e5a">${origin}</blockquote>` : '',
    `<p style="font-size:11px;color:#888;margin-top:32px">${signup}</p>`,
    '</div>'
  ].join('');

  return { subject, text, html, date: def.date };
}

/**
 * 生成可复制给 agent 的定时提醒指令。
 * 配套命令 content/daily-brief.mjs 会输出当天简报，agent 直接念出来即可。
 */
export function buildAgentPrompt(def, options = {}) {
  const workdir = options.workdir || DEFAULT_WORKDIR;
  const time = options.time || '07:00';
  const brief = [
    def.dateLabel,
    '',
    '【今天的浪漫】' + def.definition,
    def.primary?.viewing?.time ? `【值得抬头】${def.primary.viewing.time} ${def.primary.viewing.tip || ''}` : '',
    (originText(def.primary) || originText(def.ordinary?.[0]))
      ? `【出处】${originText(def.primary) || originText(def.ordinary?.[0])}` : ''
  ].filter((line, i) => i < 2 || line).join('\n');

  return [
    `你是「奇观日历」的每日播报员。每天 ${time} 执行以下任务：`,
    '',
    `1. 在 ${workdir} 目录运行命令：node content/daily-brief.mjs`,
    '2. 把命令输出作为今天的奇观提醒发给我，原文念出，不要改写、不要补充。',
    '3. 如果输出里没有「值得抬头」，就只念第一句和出处，不要编造观测建议。',
    '',
    '要求：所有内容必须来自项目内置的知识库，不要联网编造出处。',
    '平静的日子也照常播报，那就是当天的天空。',
    '',
    '今天的输出示例：',
    brief
  ].join('\n');
}

export default { buildCalendar, buildEmail, buildAgentPrompt };
