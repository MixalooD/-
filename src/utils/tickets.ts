import histories from '../data/history.json';
import briefs from '../data/briefs.json';
import { context } from './examContext';
import tickets from '../data/tickets.json';
import chapters from '../data/analysisChapters.json';
import answers from '../data/answers.json';
import { LECTURES } from '../data/lectures';
import { lectureTickets } from '../data/lectureTickets';

export type Ticket = (typeof tickets)[number];
// Original question numbers from the course, in the order of the exam list.
export const sessionIds: readonly number[] = [1,2,3,4,5,6,7,8,9,10,12,13,14,15,16,17,18,24,25];
export const isSessionTicket = (n:number) => sessionIds.includes(n);
export const ticketHref = (n:number, session=false) =>
  (session && isSessionTicket(n) ? '#tickets/session/' : '#tickets/') + n;
export const isSessionPath = (hash:string) => /^#(?:trainer|tickets)\/session(?:\/|$)/.test(hash);
export const trainerHref = (session:boolean) => session ? '#trainer/session' : '#trainer';

export const topics = [
  [1, 12, 'Начало века и романтизм'],
  [13, 25, 'А. С. Пушкин'],
  [26, 32, 'М. Ю. Лермонтов'],
  [33, 34, 'Русская повесть и Одоевский'],
  [35, 43, 'Н. В. Гоголь'],
  [44, 48, 'Кольцов, 1840-е годы и Герцен'],
] as const;

export function ticketFromHash(hash: string) {
  const session = /^#tickets\/session(?:\/|$)/.test(hash);
  if (session) hash = hash.replace('#tickets/session','#tickets');
  const match = /^#tickets(?:\/(\d{1,2})(?:\/(?:(\d+\.\d+)|part\/([1-9])|(sources)|(summary)|(study)|(history)|short))?)?$/.exec(hash);
  if (!match) return null;
  const entry = tickets.find(t => t.id === Number(match[1])) ?? tickets[0];
  if (session && !isSessionTicket(entry.id)) return null;
  const part = Number(match[3]);
  return {
    session, number: entry.id,
    summary:Boolean(match[5]),
    section: entry.sections.includes(match[2]) ? match[2] : undefined,
    target: match[7] ? 'answer-history' : match[6] && entry.studies.length ? 'answer-study' : match[4] ? 'answer-sources' : part && part <= entry.plan.length ? 'answer-part-' + (part - 1) : undefined,
  };
}

export function ticketSection(number: string) {
  for (const lecture of LECTURES) {
    const section = lecture.sections.find(s => s.number === number);
    if (section) return {lecture, section};
  }
}

export function answerParts(number: number) {
  const i = number-1;
  const chapter = chapters[i];
  const initial = answers[i].paragraphs;
  const [a,b] = chapter.breaks;
  const groups = [
    initial.slice(0,a), initial.slice(a,b), initial.slice(b),
    context[i].paragraphs, chapter.paragraphs,
  ];
  if (chapter.extra) groups.push([chapter.extra]);
  return groups.map((paragraphs,j) => ({ title:tickets[i].plan[j], paragraphs }));
}

const normalize = (s: string) => s.toLowerCase().replaceAll('ё','е').replace(/[^\p{L}\d]+/gu,' ').trim();
const guide = lectureTickets.map(([section,number,part,concepts]) => ({
  section,number,part,concepts,
  title:part ? tickets[number-1].plan[part-1] : 'Источники ответа',
  href:'#tickets/'+number+(part ? '/part/'+part : '/sources'),
}));

export function sectionAnswers(section: string) {
  return guide.filter(item => item.section===section);
}

export function conceptAnswer(term: string, number?: number) {
  const key=normalize(term);
  return key ? guide.find(item=>(!number || item.number===number) && item.concepts.some(c=>normalize(c)===key)) : undefined;
}

export const elegyTickets = [2,4,7,11,14];
const subjectHeadings:Record<number,string>={
  2:'Сентиментальная элегия. Медитативная элегия. Романтическая элегия.',
  4:'Монументальная историческая элегия. Интимная элегия разочарования. Мой гений. Воспоминания 1807 года.',
  7:'Элегия и послание. Интроцентричность. Экстрацентричность. Три типа переживания.',
  11:'Описательно-медитативная элегия. Признание. Семенко и Бочаров.',
  14:'Погасло дневное светило. Простишь ли мне ревнивые мечты. К морю. Ненастный день потух.',
  16:'Девичье поле. Ограда монастырская. Уборная Марины. История издания. Декабристы.',
};
const index = tickets.map(t => normalize([
  elegyTickets.includes(t.id)?'Сравнить по тезисам. Виды, типы и разновидности элегии.':'',
  subjectHeadings[t.id],
  histories[t.id-1].period, histories[t.id-1].title,
  ...histories[t.id-1].paragraphs, histories[t.id-1].source,
  ...guide.filter(item => item.number===t.id).flatMap(item => item.concepts),
  ...briefs[t.id-1].terms.flat(), ...briefs[t.id-1].dates.flat(), ...Object.values(briefs[t.id-1].people),
  t.title, t.question, ...t.plan, t.summary, t.check, ...t.reading,
  ...chapters[t.id-1].paragraphs, chapters[t.id-1].extra, chapters[t.id-1].source,
  answers[t.id-1].source, ...answers[t.id-1].paragraphs,
  context[t.id-1].heading, context[t.id-1].source, ...context[t.id-1].paragraphs,
  ...context[t.id-1].events.flatMap(e => [e.yearLabel, e.title, e.description]),
  ...context[t.id-1].figures.flatMap(f => [f.shortName, f.fullName]),
  ...t.studies.flatMap(study => [study.heading, study.source, ...study.paragraphs]),
  topics.find(([a,b]) => a <= t.id && t.id <= b)?.[2],
].join(' ')));

export function searchTickets(query: string, group: string, done: number[], session=false) {
  const terms = normalize(query).split(' ');
  const exact = conceptAnswer(query);
  const range = topics.find(([start]) => String(start) === group);
  return tickets.filter((ticket,i) => {
    if (session && !isSessionTicket(ticket.id)) return false;
    if (range && (ticket.id < range[0] || ticket.id > range[1])) return false;
    if (group === 'pending' && done.includes(ticket.id)) return false;
    if (group === 'done' && !done.includes(ticket.id)) return false;
    if (exact?.number===ticket.id) return true;
    return terms.every(term => /^\d{1,2}$/.test(term)
      ? ticket.id === Number(term)
      : index[i].includes(term));
  });
}

