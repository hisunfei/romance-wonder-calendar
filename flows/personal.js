import { RomanceFlow, makeRecord } from './base.js';

/**
 * 个人流：用户自己的浪漫时刻。
 * 这是唯一一条"数据来自用户"的流，也是留存的核心——
 * 知识库里积累的"我们的天空"，用户搬不走。
 */
class PersonalFlow extends RomanceFlow {
  constructor() {
    super({
      id: 'personal',
      name: '个人流',
      layer: 'human',
      description: '生日、纪念日、第一次见面。每个人自己的浪漫。',
      source: '用户录入（需授权）',
      status: 'active',
      seed: []
    });
  }

  /** 从用户时刻生成一条记录 */
  addMoment({ title, date, note = '', emotion = 'tenderness' }) {
    const year = date.getFullYear();
    const record = makeRecord('personal', {
      id: `personal:${title}:${year}-${date.getMonth() + 1}-${date.getDate()}`,
      layer: 'human',
      type: 'moment',
      date: { year, month: date.getMonth() + 1, day: date.getDate() },
      recurrence: 'annual',
      title: `${title} · 我们的日子`,
      shortTitle: title,
      hook: '这一天因为某个人而不同',
      narrative: note || `${title}。这一天，天空照常运转，但对某个人来说，它是独一无二的。知识库会记住它，并在每一年到来时提起。`,
      provenance: { text: note || title, source: '用户自己写下的时刻' },
      emotion,
      weight: 10,
      tags: ['个人', '纪念日', title],
      shareLine: `${title}。这一天的天空，我记得。`
    });
    this.seed.push(record);
    return record;
  }

  async collect(context = {}) {
    if (context.moments) {
      return context.moments.map((m) => this.addMoment(m));
    }
    return this.seed;
  }
}

export const personalFlow = new PersonalFlow();
export default personalFlow;
