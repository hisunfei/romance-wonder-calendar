import { RomanceFlow } from './base.js';

/** 典籍流：按日子索引的古籍、诗词与神话 */
const seed = [
  {
    id: 'classic:venus', layer: 'culture', type: 'story',
    date: null, recurrence: 'universal',
    title: '长庚转启明 · 同一颗星的两种身份', shortTitle: '长庚转启明',
    hook: '黄昏它在西边叫长庚，黎明它在东边叫启明',
    narrative: '金星有两个名字。黄昏出现在西方，古人叫它长庚；黎明出现在东方，叫它启明。其实是同一颗星，绕太阳公转时变换了位置。《诗经》里那句「东有启明，西有长庚」，记的就是这个天文事实。今晚日落後往西边看，那颗最亮的星就是长庚。',
    provenance: { text: '东有启明，西有长庚。', source: '《诗经·小雅·大东》' },
    poetry: [
      { line: '东有启明，西有长庚。', source: '《诗经·小雅·大东》' },
      { line: '长庚，如一匹布著天。', source: '《史记·天官书》' }
    ],
    emotion: 'longing', weight: 9,
    tags: ['金星', '长庚', '启明', '诗经', '重逢'],
    shareLine: '黄昏的叫长庚，黎明的叫启明，其实是同一颗金星。'
  },
  {
    id: 'classic:qixi', layer: 'culture', type: 'event',
    date: { year: 2026, month: 8, day: 19 }, recurrence: 'annual',
    title: '七夕 · 一年一次的鹊桥', shortTitle: '七夕',
    hook: '天上一年一度的相会，要靠喜鹊搭桥',
    narrative: '农历七月初七，传说中牛郎织女在鹊桥相会的日子。《诗经·小雅·大东》里已有「跂彼织女，终日七襄」的记载——那时她还只是天上的一颗星。后来人们为她写了一整个故事：被银河隔开，每年只有这一天，千万只喜鹊飞来搭桥。',
    provenance: { text: '跂彼织女，终日七襄。', source: '《诗经·小雅·大东》' },
    poetry: [{ line: '盈盈一水间，脉脉不得语。', source: '《古诗十九首·迢迢牵牛星》' }],
    emotion: 'longing', weight: 9,
    tags: ['七夕', '牛郎织女', '鹊桥', '诗经'],
    shareLine: '今晚七夕，传说里牛郎织女在鹊桥相会。'
  },
  {
    id: 'classic:zhongqiu', layer: 'culture', type: 'event',
    date: { year: 2026, month: 9, day: 25 }, recurrence: 'annual',
    title: '中秋 · 月圆人团圆', shortTitle: '中秋',
    hook: '一年里最被期待的一轮圆月',
    narrative: '农历八月十五，秋天过半，月亮最圆。离家的人在这一晚抬头看同一轮月亮，就算团圆了。苏轼写「但愿人长久，千里共婵娟」，说的正是这件事。',
    provenance: { text: '但愿人长久，千里共婵娟。', source: '苏轼《水调歌头》' },
    poetry: [
      { line: '但愿人长久，千里共婵娟。', source: '苏轼《水调歌头》' },
      { line: '海上生明月，天涯共此时。', source: '张九龄《望月怀远》' }
    ],
    emotion: 'tenderness', weight: 10,
    tags: ['中秋', '团圆', '苏轼', '明月'],
    shareLine: '今晚中秋。距离无法跨越，但月光可以共享。'
  },
  {
    id: 'classic:chongyang', layer: 'culture', type: 'event',
    date: { year: 2026, month: 10, day: 18 }, recurrence: 'annual',
    title: '重阳 · 登高与思念', shortTitle: '重阳',
    hook: '九月初九，两个最大的阳数相遇',
    narrative: '农历九月初九，九为阳数之极，两九相重，故称重阳。古人在这一天登高、插茱萸、饮菊花酒——登高是为了看得更远，看得更远是为了想起远方的人。王维那首「遍插茱萸少一人」，写的就是这种"热闹里的缺席"。',
    provenance: { text: '独在异乡为异客，每逢佳节倍思亲。', source: '王维《九月九日忆山东兄弟》' },
    poetry: [{ line: '遥知兄弟登高处，遍插茱萸少一人。', source: '王维《九月九日忆山东兄弟》' }],
    emotion: 'longing', weight: 7,
    tags: ['重阳', '登高', '思念', '王维'],
    shareLine: '今天重阳。登高是为了看得更远，看得更远是为了想起远方的人。'
  },
  {
    id: 'classic:shangsi', layer: 'culture', type: 'event',
    date: { year: 2026, month: 4, day: 19 }, recurrence: 'annual',
    title: '上巳 · 水边的春日约会', shortTitle: '上巳',
    hook: '农历三月初三，古人去水边修禊、踏青',
    narrative: '上巳节在农历三月初三。这一天古人会到水边沐浴祓禊，除去不祥，后来渐渐变成春日踏青的节日。《论语》里描绘的「莫春者，春服既成，冠者五六人，童子六七人，浴乎沂，风乎舞雩，咏而归」——就是上巳前后的景象。这是中国最早的春游说明书。',
    provenance: { text: '浴乎沂，风乎舞雩，咏而归。', source: '《论语·先进》' },
    poetry: [{ line: '三月三日天气新，长安水边多丽人。', source: '杜甫《丽人行》' }],
    emotion: 'joy', weight: 6,
    tags: ['上巳', '踏青', '论语', '春游'],
    shareLine: '今天上巳。浴乎沂，风乎舞雩，咏而归——中国最早的春游说明书。'
  },
  {
    id: 'classic:hanshi', layer: 'culture', type: 'event',
    date: { year: 2026, month: 4, day: 4 }, recurrence: 'annual',
    title: '寒食 · 禁火吃冷食的一天', shortTitle: '寒食',
    hook: '清明前一两日，天下禁火',
    narrative: '寒食节在清明前一两日，习俗是禁火、吃冷食。传说与介子推有关——他隐居绵山，晋文公放火逼他出山，他却抱树而死。为纪念他，人们在这一天不生火。一个关于"不肯出来"的故事，变成了一个关于"记得"的节日。',
    provenance: { text: '寒食禁火，天下同一日。', source: '《荆楚岁时记》' },
    poetry: [{ line: '春城无处不飞花，寒食东风御柳斜。', source: '韩翃《寒食》' }],
    emotion: 'quiet', weight: 5,
    tags: ['寒食', '介子推', '禁火', '清明'],
    shareLine: '今天寒食。一个关于「不肯出来」的故事，变成了一个关于「记得」的节日。'
  },
  {
    id: 'classic:moon-poem', layer: 'culture', type: 'story',
    date: null, recurrence: 'universal',
    title: '同一轮月，不同人的心事', shortTitle: '月下心事',
    hook: '月亮从不挑人，谁抬头它都照',
    narrative: '中国人写月亮写了一两千年，但每一首都不一样。李白看见的是故乡，杜甫看见的是妻子，苏轼看见的是兄弟，张九龄看见的是天涯。月亮从不挑人，谁抬头它都照——变的从来不是月亮，是看月亮的人心里装着谁。',
    provenance: { text: '今人不见古时月，今月曾经照古人。', source: '李白《把酒问月》' },
    poetry: [
      { line: '今夜鄜州月，闺中只独看。', source: '杜甫《月夜》' },
      { line: '今人不见古时月，今月曾经照古人。', source: '李白《把酒问月》' }
    ],
    emotion: 'longing', weight: 6,
    tags: ['月亮', '诗词', '李白', '杜甫'],
    shareLine: '月亮从不挑人。变的从来不是月亮，是看月亮的人心里装着谁。'
  }
];

export const classicFlow = new RomanceFlow({
  id: 'classic',
  name: '典籍流',
  layer: 'culture',
  description: '古籍、诗词、神话。把文字里的浪漫按日子索引。',
  source: '《诗经》《论语》《史记》《荆楚岁时记》及唐宋诗词',
  status: 'active',
  seed
});

export default classicFlow;
