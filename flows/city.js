import { RomanceFlow } from './base.js';

/** 城市流：花讯、灯光、市集——人间烟火里的浪漫 */
const seed = [
  {
    id: 'city:sakura', layer: 'human', type: 'state',
    date: { year: 2026, month: 3, day: 20 }, recurrence: 'annual',
    title: '樱花 · 七天的花期', shortTitle: '樱花季',
    hook: '从开到落只有一周，所以人们才那么认真地看',
    narrative: '樱花从盛放到凋零通常只有一周左右。正因为短，赏花这件事才有了仪式感——人们算着日子去，带着相机去，在树下站很久。日本人叫它「物哀」：美之所以动人，恰恰因为它留不住。',
    provenance: { text: '樱花七日，物哀之美。', source: '日本物哀美学传统' },
    poetry: [{ line: '小园新种红樱树，闲绕花行便当游。', source: '白居易《酬韩侍郎张博士雨后游曲江见寄》' }],
    emotion: 'tenderness', weight: 7,
    tags: ['樱花', '城市', '花期', '物哀'],
    shareLine: '樱花只有七天。正因为短，人们才那么认真地看。'
  },
  {
    id: 'city:lantern', layer: 'human', type: 'event',
    date: { year: 2026, month: 3, day: 3 }, recurrence: 'annual',
    title: '元宵灯会 · 一夜的灯海', shortTitle: '元宵灯会',
    hook: '正月十五，全城点灯',
    narrative: '元宵燃灯的习俗始于汉代，到唐代已成盛事——唐玄宗曾下令在长安安置花灯三万盏。那一夜，宵禁解除，全城的人走上街头，看灯、猜谜、走百病。这是古代中国最像"狂欢节"的一晚。一年里，只有这一夜，夜晚比白天更亮。',
    provenance: { text: '正月十五日夜，劝灯……金吾驰禁。', source: '《旧唐书》元宵灯会记载' },
    poetry: [{ line: '东风夜放花千树，更吹落、星如雨。', source: '辛弃疾《青玉案·元夕》' }],
    emotion: 'joy', weight: 8,
    tags: ['元宵', '灯会', '城市', '狂欢'],
    shareLine: '今晚元宵。一年里只有这一夜，夜晚比白天更亮。'
  },
  {
    id: 'city:night-market', layer: 'human', type: 'story',
    date: null, recurrence: 'universal',
    title: '夜市 · 人间最实在的浪漫', shortTitle: '夜市',
    hook: '所有关于远大的话题，最后都会落到一串烤串上',
    narrative: '夜市是中国城市里最不被看见的浪漫。灯光、油烟、人声、讨价还价——它不美，但很真。两个人在夜市里并肩走着，分一串东西吃，聊一些无关紧要的话。',
    provenance: { text: '夜市灯火，人间烟火。', source: '城市生活观察' },
    poetry: [],
    emotion: 'joy', weight: 4,
    tags: ['夜市', '城市', '烟火气', '陪伴'],
    shareLine: '浪漫不一定在星空下，也可能在塑料凳上。'
  },
  {
    id: 'city:first-snow-city', layer: 'human', type: 'event',
    date: { year: 2026, month: 12, day: 5 }, recurrence: 'annual',
    title: '初雪 · 城市会突然安静下来', shortTitle: '初雪',
    hook: '第一场雪落下时，连车声都变轻了',
    narrative: '初雪的浪漫在于它改变了整个城市的声学——雪落在路面上、车顶上、树枝上，吸收了噪音。于是平时嘈杂的街道突然安静下来。人们纷纷拍下第一场雪，发朋友圈，像是在确认一件共同经历的事。雪把所有人的注意力，短暂地拉回了同一个频道。',
    provenance: { text: '初雪，冬之始见也。', source: '物候观测记录' },
    poetry: [{ line: '晚来天欲雪，能饮一杯无？', source: '白居易《问刘十九》' }],
    emotion: 'tenderness', weight: 7,
    tags: ['初雪', '城市', '冬天', '安静'],
    shareLine: '初雪落下时，连车声都变轻了。晚来天欲雪，能饮一杯无？'
  }
];

export const cityFlow = new RomanceFlow({
  id: 'city',
  name: '城市流',
  layer: 'human',
  description: '花讯、灯会、夜市、初雪。人间烟火里的浪漫。',
  source: '地方志 / 物候记录 / 城市观察',
  status: 'seed',
  seed
});

export default cityFlow;
