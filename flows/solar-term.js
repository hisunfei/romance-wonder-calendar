import { RomanceFlow } from './base.js';

const seed = [
  {
    id: 'term:lichun',
    layer: 'time', type: 'event',
    date: { year: 2026, month: 2, day: 4 }, recurrence: 'annual',
    title: '立春 · 春天从这一天开始算', shortTitle: '立春',
    hook: '一年里的第一个节气，万物从此有了新的起点',
    narrative: '立春是二十四节气之首。这一天太阳到达黄经 315°，东风解冻，蛰虫始振，鱼陟负冰。《月令七十二候集解》说：「立，建始也；五行之气往者过来者续于此。」冬天并没有立刻走远，但春天已经拿到了名分。',
    provenance: { text: '立，建始也。', source: '《月令七十二候集解》' },
    poetry: [{ line: '律回岁晚冰霜少，春到人间草木知。', source: '张栻《立春偶成》' }],
    emotion: 'tenderness', weight: 8,
    tags: ['立春', '节气', '开始', '东风'],
    shareLine: '今天立春。世界还没变暖，但春天已经拿到了名分。'
  },
  {
    id: 'term:jingzhe',
    layer: 'time', type: 'event',
    date: { year: 2026, month: 3, day: 5 }, recurrence: 'annual',
    title: '惊蛰 · 一声雷叫醒所有虫子', shortTitle: '惊蛰',
    hook: '春雷响，万物长',
    narrative: '惊蛰的意思是：春雷乍动，惊醒了蛰伏在土中冬眠的动物。《月令七十二候集解》记：「蛰虫惊而出走矣。」古人相信雷声是天地的号令，一声之下，泥土里的生命纷纷出发。',
    provenance: { text: '蛰虫惊而出走矣。', source: '《月令七十二候集解》' },
    poetry: [{ line: '微雨众卉新，一雷惊蛰始。', source: '韦应物《观田家》' }],
    emotion: 'wonder', weight: 7,
    tags: ['惊蛰', '节气', '春雷', '苏醒'],
    shareLine: '今天惊蛰。一声雷，把泥土里的生命都叫醒了。'
  },
  {
    id: 'term:qingming',
    layer: 'time', type: 'event',
    date: { year: 2026, month: 4, day: 5 }, recurrence: 'annual',
    title: '清明 · 既是节气，也是节日', shortTitle: '清明',
    hook: '这一天，中国同时进行着告别和出发',
    narrative: '清明很特别——它既是节气，又是节日。作为节气，它意味着气清景明、万物皆显；作为节日，它是扫墓祭祖、踏青郊游的日子。中国人把最沉的思念和最轻的春光放在同一天：上午去墓前说说话，下午去草地上放风筝。',
    provenance: { text: '清明，三月节……物至此时皆以洁齐而清明矣。', source: '《月令七十二候集解》' },
    poetry: [{ line: '清明时节雨纷纷，路上行人欲断魂。', source: '杜牧《清明》' }],
    emotion: 'longing', weight: 9,
    tags: ['清明', '节气', '思念', '踏青'],
    shareLine: '今天清明。中国人把最沉的思念和最轻的春光，放在了同一天。'
  },
  {
    id: 'term:guyu',
    layer: 'time', type: 'event',
    date: { year: 2026, month: 4, day: 20 }, recurrence: 'annual',
    title: '谷雨 · 雨生百谷', shortTitle: '谷雨',
    hook: '春天最后一个节气，雨是它留下的信',
    narrative: '谷雨是春季最后一个节气。「雨生百谷」——此时的降雨对谷物生长最为重要。《夏小正》记「三月……时雨澍」，说的就是这场恰到好处的雨。再过半个月就是立夏，春天要把接力棒交出去了。它以一场雨的方式告别，让所有植物都记住它。',
    provenance: { text: '谷雨，三月中……雨生百谷。', source: '《月令七十二候集解》' },
    poetry: [{ line: '谷雨春光晓，山川黛色青。', source: '元稹《咏廿四气诗·谷雨三月中》' }],
    emotion: 'tenderness', weight: 6,
    tags: ['谷雨', '节气', '春雨', '告别'],
    shareLine: '今天谷雨，春天最后一个节气。它用一场雨跟我们告别。'
  },
  {
    id: 'term:lixia',
    layer: 'time', type: 'event',
    date: { year: 2026, month: 5, day: 5 }, recurrence: 'annual',
    title: '立夏 · 夏天正式登场', shortTitle: '立夏',
    hook: '蝼蝈鸣，蚯蚓出，王瓜生',
    narrative: '立夏这天，太阳到达黄经 45°，夏季开始。古人定下三候：蝼蝈鸣，蚯蚓出，王瓜生。你可以把它理解成一份夏天的清单——虫子开始叫，土壤里的生命往上钻，藤蔓植物开始结果。夏天不是突然热起来的，它是被这些细小的动静一点点推上台的。',
    provenance: { text: '立夏之日，蝼蝈鸣；又五日，蚯蚓出；又五日，王瓜生。', source: '《月令七十二候集解》' },
    poetry: [{ line: '绿树阴浓夏日长，楼台倒影入池塘。', source: '高骈《山亭夏日》' }],
    emotion: 'joy', weight: 6,
    tags: ['立夏', '节气', '夏天', '物候'],
    shareLine: '今天立夏。蝼蝈鸣，蚯蚓出，王瓜生——夏天是被这些小动静推上台的。'
  },
  {
    id: 'term:baidu',
    layer: 'time', type: 'event',
    date: { year: 2026, month: 9, day: 7 }, recurrence: 'annual',
    title: '白露 · 露水开始变白', shortTitle: '白露',
    hook: '一夜之间，草叶上有了白色的痕迹',
    narrative: '白露是秋天的第三个节气。此时昼夜温差变大，水汽在草木上凝成露珠。《月令七十二候集解》说：「阴气渐重，露凝而白也。」古人用"白"字形容露水的颜色——它其实是透明的，但因为清晨的光，看起来白。这是汉语里最美的一次误判，从此中国人对秋天有了具体的颜色。',
    provenance: { text: '阴气渐重，露凝而白也。', source: '《月令七十二候集解》' },
    poetry: [{ line: '蒹葭苍苍，白露为霜。所谓伊人，在水一方。', source: '《诗经·秦风·蒹葭》' }],
    emotion: 'longing', weight: 8,
    tags: ['白露', '节气', '秋天', '诗经'],
    shareLine: '今天白露。蒹葭苍苍，白露为霜——秋天从此有了具体的颜色。'
  },
  {
    id: 'term:shuangjiang',
    layer: 'time', type: 'event',
    date: { year: 2026, month: 10, day: 23 }, recurrence: 'annual',
    title: '霜降 · 秋天最后一个节气', shortTitle: '霜降',
    hook: '霜不是从天而降，是地面冷出来的',
    narrative: '霜降是秋季最后一个节气。古人以为霜是从天上降下来的，所以叫"降"；其实它是地面物体散热降温，水汽直接凝华而成。《月令七十二候集解》记「气肃而凝，露结为霜矣」。一个误解，命名了一个季节的结尾。今天之后，冬天就真的在门口了。',
    provenance: { text: '气肃而凝，露结为霜矣。', source: '《月令七十二候集解》' },
    poetry: [{ line: '停车坐爱枫林晚，霜叶红于二月花。', source: '杜牧《山行》' }],
    emotion: 'wonder', weight: 7,
    tags: ['霜降', '节气', '秋天', '红叶'],
    shareLine: '今天霜降，秋天最后一个节气。霜叶红于二月花。'
  },
  {
    id: 'term:lidong',
    layer: 'time', type: 'event',
    date: { year: 2026, month: 11, day: 7 }, recurrence: 'annual',
    title: '立冬 · 万物收藏', shortTitle: '立冬',
    hook: '冬天不是开始冷，是开始藏',
    narrative: '立冬，冬季第一个节气。「立，建始也；冬，终也，万物收藏也。」古人理解得很清楚：冬天不是单纯的寒冷，而是一次大规模的收藏——农作物归仓，动物冬眠，植物落叶，把能量收回到根里。这是一年的"存档时刻"。',
    provenance: { text: '冬，终也，万物收藏也。', source: '《月令七十二候集解》' },
    poetry: [{ line: '细雨生寒未有霜，庭前木叶半青黄。', source: '仇远《立冬即事》' }],
    emotion: 'quiet', weight: 7,
    tags: ['立冬', '节气', '收藏', '冬天'],
    shareLine: '今天立冬。冬天不是开始冷，是开始收藏。'
  },
  {
    id: 'term:xiaoxue',
    layer: 'time', type: 'event',
    date: { year: 2026, month: 11, day: 22 }, recurrence: 'annual',
    title: '小雪 · 天开始认真地下雪了', shortTitle: '小雪',
    hook: '虹藏不见，天气上升，地气下降',
    narrative: '小雪是冬天的第二个节气。《月令七十二候集解》说：「雨下而为寒气所薄，故凝而为雪。小者，未盛之辞。」雪下得还不大，所以叫小雪。古人观察到的三候是：虹藏不见，天气上升，地气下降——天地各自走开，冬天正式进入了它的秩序。',
    provenance: { text: '小者，未盛之辞。', source: '《月令七十二候集解》' },
    poetry: [{ line: '花雪随风不厌看，更多还肯失林峦。', source: '戴叔伦《小雪》' }],
    emotion: 'quiet', weight: 6,
    tags: ['小雪', '节气', '雪', '冬天'],
    shareLine: '今天小雪。雪下得还不大，所以叫小雪。天地各自走开，冬天开始了。'
  }
];

export const solarTermFlow = new RomanceFlow({
  id: 'solar-term',
  name: '节气流',
  layer: 'time',
  description: '二十四节气与七十二候。中国人给时间打的标记。',
  source: '《月令七十二候集解》《夏小正》',
  status: 'active',
  seed
});

export default solarTermFlow;
