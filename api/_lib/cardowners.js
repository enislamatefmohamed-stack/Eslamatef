// api/_lib/cardowners.js — صاحب كل كارت على اللوحة، من مكان واحد.
// لكل slug كارت إيميل حساب الوكيل اللي بيكتب الكارت ده هو بس.
// الاستثناءات اللي ماشية بالاسم مش بالسلاج: كريم → karim، بلال → bilal،
// وكارت تليجرام مستنده agentCards/telegram فسلاجه telegram.
const AGENT_CARD_OWNERS = {
  // السوشيال
  kareem: 'agent.karim@codeai.local',
  belal: 'agent.bilal@codeai.local',
  amr: 'agent.amr@codeai.local',
  telegram: 'agent.amr@codeai.local',
  // الفريلانسر
  mahmoud: 'agent.mahmoud@codeai.local',
  medhat: 'agent.medhat@codeai.local',
  hesham: 'agent.hesham@codeai.local',
  ziad: 'agent.ziad@codeai.local',
  // الموقع
  sara: 'agent.sara@codeai.local',
  omar: 'agent.omar@codeai.local',
  yassin: 'agent.yassin@codeai.local',
  // التعليم
  hoda: 'agent.hoda@codeai.local',
  dina: 'agent.dina@codeai.local',
  tarek: 'agent.tarek@codeai.local',
  nour: 'agent.nour@codeai.local',
  ramy: 'agent.ramy@codeai.local',
  // منشئ المحتوى
  laila: 'agent.laila@codeai.local',
  sameh: 'agent.sameh@codeai.local',
  hossam: 'agent.hossam@codeai.local',
  maryam: 'agent.maryam@codeai.local',
  youssef: 'agent.youssef@codeai.local',
  // IT
  khaled: 'agent.khaled@codeai.local',
  ibrahim: 'agent.ibrahim@codeai.local',
  fady: 'agent.fady@codeai.local',
  // الوكلاء الجداد (٢٣ ديسمبر ٢٠٢٦)
  tamer: 'agent.tamer@codeai.local',
  ytfixes: 'agent.ytfixes@codeai.local',
  competitors: 'agent.competitors@codeai.local',
  lectures: 'agent.lectures@codeai.local',
  community: 'agent.community@codeai.local',
  threed: 'agent.threed@codeai.local',
  portfolio: 'agent.portfolio@codeai.local',
  health: 'agent.health@codeai.local',
  films: 'agent.films@codeai.local',
  loay: 'agent.loay@codeai.local',
  // وكلاء آدم اللي صفحاتهم لسه فاضية
  jobs: 'agent.jobs@codeai.local',
  taha: 'agent.taha@codeai.local',
  ahmed: 'agent.ahmed@codeai.local',
  mina: 'agent.mina@codeai.local',
};

function agentCardOwner(slug) {
  return AGENT_CARD_OWNERS[String(slug || '')] || '';
}

module.exports = { agentCardOwner: agentCardOwner, AGENT_CARD_OWNERS: AGENT_CARD_OWNERS };
