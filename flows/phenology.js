import { RomanceFlow } from './base.js';
import { PENTADS_72 } from './pentads-72-data.js';

/**
 * 七十二候：平日志。
 * 每一候都有《月令七十二候集解》原文出处和完整叙事，但 role='ordinary'
 * 让它们只出现在"平常的一天"里，绝不进入 isSpecial 候选、绝不点亮日历。
 */
const ordinarySeed = PENTADS_72.map((p) => ({
  id: p.id,
  layer: 'earth',
  type: 'state',
  role: 'ordinary',
  date: p.date,
  recurrence: 'annual',
  title: `${p.solarTerm}·${p.name}`,
  name: p.name,
  shortTitle: p.name,
  hook: p.hook,
  narrative: p.narrative,
  provenance: p.provenance,
  poetry: p.poetry || [],
  emotion: p.emotion,
  weight: 1,
  tags: [...(p.tags || []), '七十二候', p.solarTerm],
  shareLine: p.shareLine
}));

/** 物候流：花信风、候鸟、虫鸣——大地自己的日历 */
const seed = [
  {
    id: 'pheno:plum', layer: 'earth', type: 'state',
    date: { year: 2026, month: 2, day: 10 }, recurrence: 'annual',
    title: '梅花 · 二十四番花信风的第一番', shortTitle: '梅花开',
    hook: '从小寒起，每五日一番花信，梅花排第一',
    narrative: '古人把从小寒到谷雨的八个节气分成二十四候，每候五日，对应一种花开，叫「二十四番花信风」。梅花是第一番。所谓"花信"，就是花带来的消息——风一吹，某种花就该开了。',
    provenance: { text: '小寒：一候梅花，二候山茶，三候水仙。', source: '《荆楚岁时记》花信风' },
    poetry: [{ line: '墙角数枝梅，凌寒独自开。', source: '王安石《梅花》' }],
    emotion: 'tenderness', weight: 7,
    tags: ['花信风', '梅花', '物候', '小寒'],
    shareLine: '梅花是二十四番花信风的第一番。中国人不看日历，看花。'
  },
  {
    id: 'pheno:peach', layer: 'earth', type: 'state',
    date: { year: 2026, month: 3, day: 25 }, recurrence: 'annual',
    title: '桃花 · 春天最铺张的那一周', shortTitle: '桃花汛',
    hook: '桃花一开，春天就藏不住了',
    narrative: '花信风里，桃花排在惊蛰三候。此时冰河解冻，河水上涨，正值桃花盛开，古人称这段时间的汛水为「桃花汛」。《诗经》里「桃之夭夭，灼灼其华」，写的就是这一刻。',
    provenance: { text: '桃之夭夭，灼灼其华。', source: '《诗经·周南·桃夭》' },
    poetry: [{ line: '桃之夭夭，灼灼其华。之子于归，宜其室家。', source: '《诗经·周南·桃夭》' }],
    emotion: 'joy', weight: 7,
    tags: ['桃花', '花信风', '诗经', '春天'],
    shareLine: '桃花开了。桃之夭夭，灼灼其华——春天藏不住了。'
  },
  {
    id: 'pheno:swallow', layer: 'earth', type: 'event',
    date: { year: 2026, month: 4, day: 5 }, recurrence: 'annual',
    title: '玄鸟至 · 燕子回来了', shortTitle: '燕子归来',
    hook: '春分三候的第一候，燕子从南方飞回',
    narrative: '《月令七十二候集解》记春分三候：「一候玄鸟至。」玄鸟就是燕子。古人观察到燕子每年春分前后归来，于是把它写进了历法。燕子认得路——去年在你家屋檐下筑巢的那一只，今年可能还回来。这是最古老的"约定"之一。',
    provenance: { text: '春分之日，玄鸟至。', source: '《月令七十二候集解》' },
    poetry: [{ line: '无可奈何花落去，似曾相识燕归来。', source: '晏殊《浣溪沙》' }],
    emotion: 'longing', weight: 7,
    tags: ['燕子', '候鸟', '春分', '归来'],
    shareLine: '燕子回来了。去年在你屋檐下筑巢的那只，今年可能还认得路。'
  },
  {
    id: 'pheno:cicada', layer: 'earth', type: 'state',
    date: { year: 2026, month: 6, day: 21 }, recurrence: 'annual',
    title: '蝉鸣 · 夏天的声音正式上线', shortTitle: '蝉始鸣',
    hook: '夏至三候的第二候，蝉开始叫了',
    narrative: '夏至三候：鹿角解，蜩始鸣，半夏生。蜩就是蝉。古人把蝉鸣当作夏天的声音标记——在此之前，春天是安静的；从此刻起，空气里有了持续的高频振动。你还记得童年某个午后，蝉声吵得人昏昏欲睡吗？那就是夏天最本真的样子。',
    provenance: { text: '夏至……又五日，蜩始鸣。', source: '《月令七十二候集解》' },
    poetry: [{ line: '垂緌饮清露，流响出疏桐。', source: '虞世南《蝉》' }],
    emotion: 'quiet', weight: 5,
    tags: ['蝉鸣', '夏至', '夏天', '声音'],
    shareLine: '蝉开始叫了。夏天从此有了声音。'
  },
  {
    id: 'pheno:lotus', layer: 'earth', type: 'state',
    date: { year: 2026, month: 7, day: 7 }, recurrence: 'annual',
    title: '荷花 · 小暑时节的水面', shortTitle: '荷花开',
    hook: '小暑三候：温风至，蟋蟀居宇，鹰始鸷',
    narrative: '小暑时节，荷花进入盛花期。此时温风已至，蟋蟀躲到屋檐下避暑，老鹰开始在高空盘旋——热气把万物都推向各自的生存策略。唯有荷花，越是炎热开得越好。周敦颐说它「出淤泥而不染」，其实它只是选择了一种最适合夏天的活法。',
    provenance: { text: '予独爱莲之出淤泥而不染，濯清涟而不妖。', source: '周敦颐《爱莲说》' },
    poetry: [{ line: '接天莲叶无穷碧，映日荷花别样红。', source: '杨万里《晓出净慈寺送林子方》' }],
    emotion: 'joy', weight: 6,
    tags: ['荷花', '小暑', '夏天', '水面'],
    shareLine: '荷花开得最好的时候，正是最热的时候。它只是选了最适合夏天的活法。'
  },
  {
    id: 'pheno:osmanthus', layer: 'earth', type: 'state',
    date: { year: 2026, month: 9, day: 23 }, recurrence: 'annual',
    title: '桂花 · 秋分前后的那一阵香', shortTitle: '桂花香',
    hook: '桂花不开则已，一开整座城都知道了',
    narrative: '桂花通常在秋分前后开放。它的花极小，藏在叶腋里，几乎看不见——但香气极浓，风一过，整条街都是甜的。这是植物界少有的"以味夺人"。中国人把月宫里的树定为桂树，大概就是因为这种看不见却无处不在的气质。',
    provenance: { text: '桂，江南之木，秋分而华。', source: '《花镜》物候记载' },
    poetry: [{ line: '桂子月中落，天香云外飘。', source: '宋之问《灵隐寺》' }],
    emotion: 'tenderness', weight: 7,
    tags: ['桂花', '秋分', '香气', '秋天'],
    shareLine: '桂花开了。花小得看不见，香气却让整座城都知道了。'
  },
  {
    id: 'pheno:geese', layer: 'earth', type: 'event',
    date: { year: 2026, month: 10, day: 8 }, recurrence: 'annual',
    title: '鸿雁来 · 候鸟南飞', shortTitle: '大雁南飞',
    hook: '寒露三候的第一候，大雁开始往南飞',
    narrative: '寒露三候：「一候鸿雁来宾。」大雁是候鸟，秋天南飞越冬。古人看见它们排成队列飞过天空，把它写进历法，也写进诗里。雁阵是一种很奇怪的美——每一只都在飞自己的路，但看起来像一个整体。',
    provenance: { text: '寒露……一候鸿雁来宾。', source: '《月令七十二候集解》' },
    poetry: [{ line: '乡书何处达？归雁洛阳边。', source: '王湾《次北固山下》' }],
    emotion: 'longing', weight: 6,
    tags: ['大雁', '候鸟', '寒露', '远方'],
    shareLine: '大雁往南飞了。每一只都在飞自己的路，看起来却像一个整体。'
  },
  {
    id: 'pheno:first-frost', layer: 'earth', type: 'state',
    date: { year: 2026, month: 10, day: 23 }, recurrence: 'annual',
    title: '菊有黄华 · 霜降时节的最后一朵', shortTitle: '菊花黄',
    hook: '霜降三候：豺乃祭兽，草木黄落，蛰虫咸俯',
    narrative: '霜降时节，草木黄落，万物准备过冬。但菊花偏偏在这个时候开。《月令七十二候集解》记「菊有黄华」——百花都谢了，它才登场。这种"反季节"的坚持，让菊花成了中国人的精神符号：不是不合时宜，是敢于在万物收场时，给出最后一点颜色。',
    provenance: { text: '霜降……三候菊有黄华。', source: '《月令七十二候集解》' },
    poetry: [{ line: '采菊东篱下，悠然见南山。', source: '陶渊明《饮酒》' }],
    emotion: 'quiet', weight: 6,
    tags: ['菊花', '霜降', '秋天', '坚持'],
    shareLine: '百花谢了，菊花才开。万物收场时，它给出最后一点颜色。'
  },
  {
    id: 'pheno:ginkgo', layer: 'earth', type: 'state',
    date: { year: 2026, month: 11, day: 22 }, recurrence: 'annual',
    title: '银杏金黄 · 小雪前后的街道', shortTitle: '银杏黄',
    hook: '一场霜之后，银杏会在几天内全部变黄',
    narrative: '银杏叶变黄不需要漫长的过程——一场霜之后，几天之内，整条街的银杏会同时换色。这种整齐划一让人怀疑它们之间是否通过气。其实它们只是在同一份低温指令下，同时启动了叶绿素分解。你不需要知道原理，只需要在那几天走过那条街。',
    provenance: { text: '小雪……虹藏不见，天气上升，地气下降。', source: '《月令七十二候集解》' },
    poetry: [{ line: '鸭脚半黄金，累累挂秋枝。', source: '欧阳修《和圣俞李侯家鸭脚子》' }],
    emotion: 'tenderness', weight: 5,
    tags: ['银杏', '小雪', '街道', '秋天'],
    shareLine: '银杏几天内全部变黄。不需要知道原理，只需要在那几天走过那条街。'
  }
];

export const phenologyFlow = new RomanceFlow({
  id: 'phenology',
  name: '物候流',
  layer: 'earth',
  description: '花信风、候鸟、虫鸣、叶色。大地自己写的日历。',
  source: '《月令七十二候集解》《荆楚岁时记》《花镜》',
  status: 'active',
  seed: [...seed, ...ordinarySeed]
});

export default phenologyFlow;
