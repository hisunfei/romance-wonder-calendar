import { RomanceFlow } from './base.js';

/**
 * 潮汐流：朔望大潮。
 * 现在的种子是规律性的（农历初一/十五后两三天），
 * 将来接入潮汐 API 后，覆盖 collect() 即可点亮真实数据。
 */
const seed = [
  {
    id: 'tide:spring', layer: 'earth', type: 'state',
    date: { year: 2026, month: 11, day: 25 }, recurrence: 'monthly',
    title: '朔望大潮 · 月亮在拉扯海水', shortTitle: '大潮',
    hook: '每逢朔望，日地月连成一线，潮水涨得最高',
    narrative: '农历初一和十五前后，太阳、地球、月亮几乎排成一条线，引潮力叠加，海水涨落幅度最大，称为大潮。站在江边看到的那道水位线，是三十八万公里外的月亮拉出来的。',
    provenance: { text: '潮有朝夕，月之盈虚应之。', source: '《海潮赋》传统潮汐观' },
    poetry: [{ line: '海上生明月，天涯共此时。', source: '张九龄《望月怀远》' }],
    emotion: 'wonder', weight: 6,
    tags: ['潮汐', '大潮', '月亮', '海洋'],
    shareLine: '今天大潮。你看到的那道水位线，是三十八万公里外的月亮拉出来的。'
  },
  {
    id: 'tide:qiantang', layer: 'earth', type: 'event',
    date: { year: 2026, month: 9, day: 27 }, recurrence: 'annual',
    title: '钱塘潮 · 一线潮横贯江面', shortTitle: '钱塘潮',
    hook: '农历八月十八前后，潮水像一道白线推进',
    narrative: '农历八月十八前后是钱塘江大潮最盛的时候。杭州湾喇叭形的地形把潮水挤压成一道立起来的白线，从远处推进，声如千军万马。苏轼写「八月十八潮，壮观天下无」——中国人观潮的历史，比观月的热情一点也不少。',
    provenance: { text: '八月十八潮，壮观天下无。', source: '苏轼《观浙江涛》' },
    poetry: [{ line: '八月十八潮，壮观天下无。', source: '苏轼《观浙江涛》' }],
    emotion: 'wonder', weight: 7,
    tags: ['钱塘潮', '潮汐', '秋天', '苏轼'],
    shareLine: '钱塘潮要来了。八月十八潮，壮观天下无。'
  },
  {
    id: 'tide:moon-pull', layer: 'earth', type: 'story',
    date: null, recurrence: 'universal',
    title: '月亮在拉扯地球', shortTitle: '月亮的牵引',
    hook: '每一天的潮汐，都是月亮写的回执',
    narrative: '月亮绕地球运行，引力使海水周期性涨落。它让海岸线每天呼吸两次，让某些滩涂在特定时刻露出水面，让候鸟有了觅食的时钟。我们仰望月亮的时候，脚下的海水正在回应它。',
    provenance: { text: '月者，阴之精，故潮随月而盛衰。', source: '《博物志》潮汐说' },
    poetry: [],
    emotion: 'wonder', weight: 5,
    tags: ['潮汐', '月亮', '引力', '海洋'],
    shareLine: '我们仰望月亮的时候，脚下的海水正在回应它。'
  }
];

export const tideFlow = new RomanceFlow({
  id: 'tide',
  name: '潮汐流',
  layer: 'earth',
  description: '朔望大潮、钱塘潮、海岸线的呼吸。',
  source: '传统潮汐观测 / 待接入潮汐 API',
  status: 'seed',
  seed
});

export default tideFlow;
