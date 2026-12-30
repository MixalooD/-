import tickets from '../data/tickets.json';
import briefs from '../data/briefs.json';
import answers from '../data/answers.json';
import chapters from '../data/analysisChapters.json';
import { works, research, extracts } from '../data/practice';
import { context } from './examContext';
import { answerParts, isSessionTicket, sessionIds, ticketHref, topics, ticketSection } from './tickets';
import { lectureTickets } from '../data/lectureTickets';

export const categories = {
  terms: 'Понятия', date: 'Даты', person: 'Персоналии', work: 'Произведения',
  research: 'Исследователи', lecture:'По лекциям', oral: 'Устный ответ',
};
export type Kind = keyof typeof categories;
export const kinds = Object.keys(categories) as Kind[];
export type Task = {
  id:string; n:number; kind:Kind; prompt:string; answer:string; pool:string[];
  explanation:string; part?:number|'study'; section?:string; person?:string; links?:string[][];
};

const unique=(values:string[])=>Array.from(new Set(values));
const cues: Record<string,string> = {
  '4-zhukovsky':'Адресат «Моих Пенатов», автор баллады «Светлана».',
  '4-vyazemsky':'Адресат «Моих Пенатов», автор «Старой записной книжки».',
  '14-napoleon':'Император-изгнанник в пушкинской элегии «К морю».',
  '19-mozart':'Композитор, чью гениальность Сальери воспринимает как несправедливость.',
  '19-salieri':'Композитор, который судит о гении другого и решается на убийство.',
  '22-virolainen':'Вместе с Н. В. Беляком исследовала культурный смысл болдинских трагедий.',
  '22-belyak':'Соавтор М. Н. Виролайнен в исследовании четырёх трагедий как единого цикла.',
  '37-markovich':'Автор исследования «Петербургские повести Н. В. Гоголя».',
  '39-markovich':'Автор исследования о петербургских повестях Гоголя и месте героя в петербургской среде.',
  '48-bakunin':'Участник московских философских споров, впоследствии деятель европейского революционного движения.',
};

function makeTasks(session=false): Task[] {
  const includes=(n:number)=>!session||isSessionTicket(n);
  const years=unique(briefs.flatMap(b=>includes(b.id)?b.dates.map(d=>d[0]):[]));
  const out:Task[]=[];
  for (const t of tickets) {
    if (!includes(t.id)) continue;
    const n=t.id, i=n-1, b=briefs[i], detail=context[i];
    out.push({id:'terms-'+n,n,kind:'terms',prompt:'Сопоставьте понятия с пояснениями',
      pool:b.terms.map(x=>x[0]),answer:'',explanation:t.summary});
    for(const [j,[answer,prompt]] of b.dates.entries()){
      const event=detail.events.find(e=>e.yearLabel===answer);
      // Use only dates already present in the course, of the same precision.
      const pool=years.filter(x=>/^\d/.test(x) && x.includes('–')===answer.includes('–'))
        .sort((a,b)=>Math.abs(parseInt(a)-parseInt(answer))-Math.abs(parseInt(b)-parseInt(answer)));
      // Keep the older 1831 question and its progress when adding December 1830.
      const slot=n===16 ? (answer==='1831'?1:answer==='1830'?2:j) : j;
      out.push({id:'date-'+n+'-'+slot,n,kind:'date',prompt,answer,pool:pool.slice(0,9),
        explanation:event ? event.title+'. '+event.description : b.dates.filter(x=>x[0]!==answer).map(x=>x.join(' — ')).join(' · ')});
    }
    for (const f of detail.figures) {
      const prompt=cues[n+'-'+f.id] ?? (b.people as Record<string,string|undefined>)[f.id]!;
      out.push({id:'person-'+n+'-'+f.id,n,kind:'person',person:f.id,prompt,answer:f.shortName,
        pool:detail.figures.map(p=>p.shortName),
        explanation:f.fullName+' ('+f.yearsLabel+'). '+f.contextInLectures});
    }
    out.push({id:'oral-'+n,n,kind:'oral',prompt:t.question,answer:'',pool:[],explanation:t.summary});
  }
  for (const kind of ['work','research'] as const) {
    const rows=(kind==='work'?works:research).filter(([n])=>includes(n));
    rows.forEach(([n,answer,prompt,part,k])=>{
      const i=n-1, t=tickets[i];
      const passage=part==='study'?t.studies[0].paragraphs:answerParts(n)[part-1].paragraphs;
      const topic=topics.find(([a,b])=>n>=a&&n<=b)!;
      const genres=[
        [1,43,45,46,48], [2,4,5,6,7,8,10,11,14,22,25,26,44],
        [3,12,13,17,18,20,28,29,30], [9,16,19,27,40],
        [21,23,24,31,32,33,34,35,36,37,38,39,41,42,47],
      ];
      const family=genres.find(g=>g.includes(n));
      const neighbours=rows.filter(([x])=>kind==='work'?family?.includes(x):x>=topic[0]&&x<=topic[1]);
      const pool=unique([...neighbours,...rows].map(row=>row[1]))
        .filter(x=>kind!=='research'||x===answer||(!x.includes(' и ')&&!answer.includes(x)));
      const external=[...(t.link?[t.link]:[]),...answers[i].links,...chapters[i].links];
      const links=external.filter(([label])=>{
        if(kind==='work')return /^(Баратынский · «Он близок|Лермонтов\. «(Маскарад|Песня про)|Одоевский\. «Импровизатор|Кольцов\. «Косарь)/.test(label);
        const surname=answer.split(' ').at(-1)!.replace('ё','е');
        return label.replaceAll('ё','е').includes(surname);
      }).slice(0,1);
      out.push({id:kind+'-'+n+(kind==='research'?'-'+answer:''),n,kind,answer,prompt,part,
        pool:kind==='work'&&neighbours.length>=4 ? unique(neighbours.map(row=>row[1])) : pool,explanation:passage[k-1],links});
    });
  }
  for(const [n,section,answer,wrong,from] of extracts){
    if (!includes(n)) continue;
    const blocks=ticketSection(section)?.section.blocks??[];
    const source=blocks.flatMap(block=>block.type==='paragraph'?[block.text]:
      block.type==='bullets'?block.items.map(i=>i.text):[])
      .find(text=>text.includes(answer))?.replaceAll('*','');
    if(!source || (from&&!source.includes(from)))continue;
    const passage=source.slice(from?source.indexOf(from):0);
    const after=passage.indexOf(answer)+answer.length;
    const stop=passage.slice(after).search(/(?<![А-ЯЁ])\.(?=\s|$)/u);
    const end=stop<0?-1:after+stop;
    const text=end<0?passage:passage.slice(0,end+1);
    out.push({n,id:'lecture-'+section,kind:'lecture',section,answer,pool:[answer,...wrong],
      prompt:text.replace(answer,'_____'),explanation:text});
  }
  return out;
}

export const bank=makeTasks();
export const tasks=new Map(bank.map(t=>[t.id,t]));

// Scope the alternatives as well as the questions, including retries.
let examBank: Task[] | undefined;
export const bankFor=(session:boolean)=>session ? (examBank ??= makeTasks(true)) : bank;

export function references(q:Task,session=false) {
  const root=ticketHref(q.n,session);
  const link=q.part==='study' ? '/study' : q.part ? '/part/'+q.part : '/summary';
  const lectures=lectureTickets.filter(([,n,p])=>n===q.n&&p===q.part);
  const section=q.section??lectures[0]?.[0]??(tickets[q.n-1].sections.length===1?tickets[q.n-1].sections[0]:undefined);
  return {main:root+link,root,section,lecture:section?root+'/'+section:undefined};
}

export function shuffle<T>(source:T[]):T[] {
  const values=source.slice();
  for(let i=values.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [values[i],values[j]]=[values[j],values[i]];
  }
  return values;
}
export function options(q:Task){
  if(q.kind==='oral') return [];
  if(q.kind==='terms')return shuffle(q.pool);
  if(q.kind==='date'&&!/^\d/.test(q.answer))return [];
  const others=q.pool.filter(x=>x!==q.answer);
  const nearby=q.kind==='date'?others.slice(0,8):others;
  const values=[q.answer,...shuffle(nearby).slice(0,3)];
  return q.kind==='date'?values.sort((a,b)=>parseInt(a)-parseInt(b)):shuffle(values);
}
export type Stat={tries:number; right:number; missed:boolean};
export type Stats=Record<string,Stat>;
export type Item={id:string; choices:string[]; picked?:string[]; correct?:boolean; revealed?:boolean};
export type Round={items:Item[]; index:number; review:boolean};
export type Config={ids:number[]; types:Kind[]; size:number; write:boolean};
type PracticeState={config:Config; round?:Round};
export type Progress=PracticeState & {stats:Stats};
export type SavedProgress=Progress & {session?:PracticeState};
export const defaults:Config={ids:tickets.map(t=>t.id),types:kinds,size:10,write:false};

export const sessionDefaults:Config={...defaults,ids:[...sessionIds],size:sessionIds.length};
export const seriesSizes=(session:boolean)=>[5,10,session ? sessionIds.length : 20,50,999];

// A task keeps its score across modes, while each mode owns its unfinished round.
export function progressFor(saved:SavedProgress,session:boolean):Progress {
  const {config,round}=session ? saved.session ?? {config:sessionDefaults} : saved;
  return {config,round,stats:saved.stats};
}

export function saveMode(saved:SavedProgress,next:Progress,session:boolean):SavedProgress {
  const {config,round,stats}=next;
  return session ? {...saved,stats,session:{config,round}} : {...saved,stats,config,round};
}

// Rotate tickets and exercise formats. Prefer uncorrected mistakes, then new material.
export function makeRound(pool:Task[],size:number,stats:Stats,review=false):Round {
  const pending=shuffle(pool), items:Item[]=[];
  const byTicket=new Map<number,number>(),byType=new Map<Kind,number>();
  // Always cover the available tickets once before repeating any of them.
  const ticketWeight=(Math.min(size,pool.length)+1)*10;
  const score=(q:Task)=>{
    const s=stats[q.id];
    return (byTicket.get(q.n)??0)*ticketWeight+(byType.get(q.kind)??0)*10+
      (s?.missed?-2:Math.min(s?.tries??0,7));
  };
  while(pending.length && items.length<size) {
    const i=pending.reduce((best,q,j)=>score(q)<score(pending[best])?j:best,0);
    const [q]=pending.splice(i,1);
    byTicket.set(q.n,(byTicket.get(q.n)??0)+1);
    byType.set(q.kind,(byType.get(q.kind)??0)+1);
    items.push({id:q.id,choices:options(q)});
  }
  return {index:0,items,review};
}
export function check(q:Task,picked:string[]){
  if(q.kind==='terms')return briefs[q.n-1].terms.every(([word],i)=>word===picked[i]);
  if(q.kind==='oral')return picked[0]==='yes';
  if(q.kind==='date'){
    const clean=(v:string)=>v.trim().toLowerCase().replace(/[—−-]/g,'–').replace(/\s/g,'').replace(/гг?\.?$/,'');
    return !!picked[0] && clean(q.answer)===clean(picked[0]);
  }
  return q.answer===picked[0];
}
export function record(progress:Progress,picked:string[]):Progress{
  const round=progress.round!;
  const item=round.items[round.index];
  if(!item||item.correct!==undefined)return progress;
  const q=tasks.get(item.id)!;
  const correct=check(q,picked);
  const old=progress.stats[item.id];
  const stat={tries:(old?.tries??0)+1,right:(old?.right??0)+Number(correct),missed:!correct};
  const items=round.items.slice();
  items[round.index]={...item,picked,correct};
  return {...progress,round:{...round,items},stats:{...progress.stats,[q.id]:stat}};
}

export const storageKey='slovesnost_xix_practice_v1';
export function readProgress():SavedProgress {
  const base={config:defaults,stats:{}};
  try {
    const raw=JSON.parse(localStorage.getItem(storageKey)||'null');
    if(!raw)return base;
    const stats:Stats={};
    for(const [key,s] of Object.entries<Stat>(raw.stats??{})){
      if(tasks.has(key)&&Number.isInteger(s?.tries)&&s.tries>0&&Number.isInteger(s.right)&&s.right>=0&&s.right<=s.tries&&typeof s.missed==='boolean')stats[key]=s;
    }
    const saved:SavedProgress={stats,...readMode(raw,false)};
    if (raw.session) saved.session=readMode(raw.session,true);
    return saved;
  } catch {return base}
}

function readMode(raw:PracticeState,session:boolean):PracticeState {
  const initial=session ? sessionDefaults : defaults;
  const c=raw.config;
  const config:Config=c&&Array.isArray(c.ids)&&Array.isArray(c.types)&&seriesSizes(session).includes(c.size)
    ?{ids:initial.ids.filter(n=>c.ids.includes(n)),types:kinds.filter(x=>c.types.includes(x)),size:c.size,write:!!c.write}:initial;
  const r=raw.round;
  const valid=r&&Array.isArray(r.items)&&r.items.length&&Number.isInteger(r.index)&&r.index>=0&&r.index<=r.items.length&&r.items.every((v,i)=>{
    const q=tasks.get(v?.id);
    return q&&(!session || isSessionTicket(q.n))&&Array.isArray(v.choices)&&v.choices.every(x=>typeof x==='string')&&
      (q.kind==='oral'||q.kind==='terms'||!v.choices.length||v.choices.includes(q.answer))&&
      (i>=r.index||typeof v.correct==='boolean')&&(!v.picked||Array.isArray(v.picked)&&v.picked.every(x=>typeof x==='string'));
  });
  if(valid){
    for (const row of r.items) {
      const q=tasks.get(row.id)!;
      if(q.kind!=='terms'||q.pool.every(v=>row.choices.includes(v)))continue;
      // A revised set of terms must not leave an unfinished exercise unsolvable.
      if(row.correct!==undefined)continue;
      delete row.picked;
      row.choices=options(q);
    }
  }
  return {config,round:valid?r:undefined};
}
