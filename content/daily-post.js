/**
 * 自媒体每日文案生成器
 *
 * 上游：KnowledgeBase.define(date) 产出的 DailyDefinition
 * 下游：可直接复制到小红书 / 公众号 / 微博的文案
 *
 * 这里不生产新的浪漫判断，只负责把"今天的定义"翻译成人话。
 * 换平台、换语气，只改模板，不动知识库。
 */

const IMAGE_HINTS = {
  sky: '抬头拍一张当天的天空：月亮、云层或城市天际线。越真实越好，不用修图。',
  earth: '找一张当季植物、候鸟或街景的实拍。物候类内容，读者更信自己的眼睛。',
  time: '用日历截图、节气字卡或当季风景，突出"时间节点"的仪式感。',
  culture: '配古籍书页、诗词书法或相关器物，强化出处的分量。',
  human: '拍城市夜景、灯会、餐桌或街道。人间烟火最接近生活。'
};

const BASE_TAGS = ['#浪漫一点的事情', '#今天为什么是好日子', '#抬头看看'];

function safeTags(def) {
  const fromRecord = [
    ...(def.primary?.tags || []),
    ...(def.ordinary?.[0]?.tags || [])
  ].slice(0, 4).map((t) => `#${t}`);
  return Array.from(new Set([...fromRecord, ...BASE_TAGS]));
}

function provenanceLine(record) {
  const p = record?.provenance;
  if (!p?.source) return '';
  return p.text ? `「${p.text}」 —— ${p.source}` : `出处：${p.source}`;
}

function poetryLine(record) {
  const poem = record?.poetry?.[0];
  if (!poem) return '';
  return `「${poem.line}」 —— ${poem.source}`;
}

function buildSpecial(def) {
  const p = def.primary;
  const short = p.shortTitle || p.title;
  const titles = [
    `今天，${short}`,
    `为什么今天是好日子？${p.hook}`,
    `${def.dateLabel}，${short}`
  ];

  const sections = [
    { label: '开头', text: `今天是好日子。因为${p.hook}。` },
    { label: '正文', text: p.narrative },
    { label: '出处', text: provenanceLine(p) },
    { label: '诗词', text: poetryLine(p) }
  ].filter((s) => s.text);

  if (def.supporting.length) {
    sections.push({
      label: '今天还有',
      text: `同一天还有：${def.supporting.slice(0, 3).map((r) => r.hook).join('；')}。`
    });
  }

  const golden = p.shareLine || p.hook;
  sections.push({ label: '结尾', text: `${golden}\n\n关注我，每天告诉你今天为什么是好日子。` });

  return { titles, sections, golden, layer: p.layer };
}

function buildQuiet(def) {
  const phase = def.moonPhase;
  const ordinary = def.ordinary?.[0];   // 七十二候平日志：有内容、不点亮
  const ambient = (def.ambient || []).slice(0, 2);
  const titles = ordinary
    ? [
      `${ordinary.shortTitle || ordinary.name}，今天的物候`,
      `今天是${ordinary.shortTitle || ordinary.name}`,
      ordinary.hook
    ]
    : [
      `今夜${phase?.name || '月亮照常升起'}`,
      '一个平静的日子',
      '今天没有什么特别的事'
    ];

  const sections = [
    {
      label: '开头',
      text: ordinary
        ? `今天是${ordinary.shortTitle || ordinary.name}。${ordinary.hook}。`
        : (def.definition || '')
    },
    { label: '正文', text: def.narrative },
    ...(ordinary && provenanceLine(ordinary)
      ? [{ label: '出处', text: provenanceLine(ordinary) }] : []),
    ...(ordinary && poetryLine(ordinary)
      ? [{ label: '诗词', text: poetryLine(ordinary) }] : []),
    ...(phase
      ? [{ label: '月相', text: `今晚${phase.name}，照亮 ${phase.illumination}%。${phase.desc}` }] : [])
  ].filter((s) => s.text);

  if (ambient.length) {
    sections.push({
      label: '今天可以留意',
      text: ambient.map((r) => r.hook).join('；') + '。'
    });
  }

  const golden = ordinary?.shareLine || `今夜${phase?.name || '月色如常'}。`;
  sections.push({ label: '结尾', text: `${golden}\n\n关注我，每天告诉你今天为什么是好日子。` });

  return { titles, sections, golden, layer: ordinary?.layer || 'quiet' };
}

function joinPlain(title, sections, tags) {
  return [title, '', ...sections.map((s) => s.text), '', tags.join(' ')].join('\n\n');
}

/**
 * 生成某一天的文案。
 * @param {KnowledgeBase} kb 已入库的知识库
 * @param {Date|string} dateInput 日期，默认今天
 * @param {object} options { tone: 'default', definition: 预先物化的定义（命中缓存时传入，避免重算） }
 */
export function buildDailyPost(kb, dateInput = new Date(), options = {}) {
  const def = options.definition || kb.define(dateInput);
  const built = def.isSpecial ? buildSpecial(def) : buildQuiet(def);
  const title = built.titles[0];
  const tags = safeTags(def);
  const body = joinPlain(title, built.sections, tags);

  return {
    date: def.date,
    dateLabel: def.dateLabel,
    isSpecial: def.isSpecial,
    title,
    titles: built.titles,
    golden: built.golden,
    sections: built.sections,
    tags,
    provenance: provenanceLine(def.primary) || provenanceLine(def.ordinary?.[0]),
    imageHint: IMAGE_HINTS[built.layer] || IMAGE_HINTS.sky,
    body,
    definition: def
  };
}

/** 批量生成未来 N 天的文案，供自媒体排期 */
export function buildPostBatch(kb, fromDate = new Date(), days = 7) {
  const cursor = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const posts = [];
  for (let i = 0; i < days; i++) {
    posts.push(buildDailyPost(kb, cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return posts;
}

export default buildDailyPost;
