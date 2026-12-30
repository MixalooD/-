import histories from '../data/history.json';
import { useVisitValue } from '../utils/visits';
import { ElegyGuide } from './ElegyGuide';
import { StudyCard } from './StudyCards';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ExternalLink, List, Printer, Search, X } from 'lucide-react';
import tickets from '../data/tickets.json';
import chapters from '../data/analysisChapters.json';
import answers from '../data/answers.json';
import { context } from '../utils/examContext';
import { ExamScope, SessionMark } from './ExamScope';
import { answerParts, conceptAnswer, isSessionTicket, sessionIds, ticketHref, trainerHref, searchTickets, ticketFromHash, ticketSection, topics } from '../utils/tickets';
import './Tickets.css';

type StudyRecord = { done: number[]; notes: Record<string, string> };
const storageKey = 'slovesnost_xix_tickets_v1';

function readProgress(): StudyRecord {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (Array.isArray(saved?.done) && saved.notes && typeof saved.notes === 'object') {
      return {done: tickets.filter(t => saved.done.includes(t.id)).map(t => t.id), notes: saved.notes};
    }
  } catch { /* Private browsing may disable storage. */ }
  return {done: [], notes: {}};
}

export function Tickets({number,onPerson}: {number: number;onPerson:(id:string)=>void}) {
  const route=ticketFromHash(location.hash);
  const session=!!route?.session;
  const summary=route?.summary;
  const root=ticketHref(number,session);
  const total=session ? sessionIds.length : tickets.length;
  const suffix=summary ? '/summary' : '';

  const [study, setStudy] = useState(readProgress);
  const doneCount=session ? study.done.filter(isSessionTicket).length : study.done.length;
  const [unsaved, setUnsaved] = useState(false);
  const [query, setQuery] = useVisitValue("ticketSearch",'');
  const [group, setGroup] = useVisitValue("ticketGroup",'');
  const [browsing, setBrowsing] = useVisitValue("browsing",location.hash==='#tickets/session' && window.matchMedia('(max-width:900px)').matches);
  const [full, setFull] = useVisitValue("full",!location.hash.endsWith("/short"));
  const list = useRef<HTMLDivElement>(null);
  const ticket = tickets[number - 1];
  const answer = answers[number - 1];
  const chapter = chapters[number - 1];
  const parts = answerParts(number);
  const historyNote = histories[number - 1];
  function goToPart(index: number) {
    setFull(true);
    requestAnimationFrame(() => {
      const target = document.getElementById('answer-part-'+index);
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:'start'});
    });
  }
  const detail = context[number - 1];
  const topic = topics.find(([a,b]) => a <= number && number <= b);
  const results = searchTickets(query, group, study.done, session);
  const completed = study.done.includes(number);
  const note = study.notes[number] || '';
  const position = results.indexOf(ticket);
  const before = position > 0 ? results[position-1] : undefined;
  const after = results[position >= 0 ? position+1 : 0];

  function save(next: StudyRecord) {
    setStudy(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setUnsaved(false);
    } catch { setUnsaved(true); }
  }

  useEffect(() => {
    const panel = list.current;
    const active = panel?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!panel || !active) return;
    const y = active.getBoundingClientRect().top - panel.getBoundingClientRect().top;
    if (y < 0 || y + active.offsetHeight > panel.clientHeight) panel.scrollTop += y - panel.clientHeight/3;
  }, [number, browsing, group, query]);

  function browse(value: boolean) {
    setBrowsing(value);
    window.scrollTo({top: 0, behavior: 'instant'});
  }

  return (
    <div className={'exam mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 ' + (browsing ? 'browsing' : '')}>
      <div className="exam-head print:hidden">
        <h1>Билеты</h1>
        <div className="exam-meter">
          <span>Повторено {doneCount} из {total}</span>
          <progress max={total} value={doneCount} aria-label="Повторено вопросов" />
        </div>
        <button className="exam-list-toggle" onClick={() => browse(!browsing)} aria-expanded={browsing}>
          {browsing ? <X size={16}/> : <List size={16}/>} {browsing ? 'Закрыть' : 'К списку'}
        </button>
      </div>
      <ExamScope session={session} changeTo={session || isSessionTicket(number)
        ? ticketHref(number,!session)+suffix : '#tickets/session'}/>
      <div className="exam-layout">
        <aside className="exam-index print:hidden" aria-label="Указатель вопросов">
          <label className="exam-search">
            <Search size={17}/>
            <input type="search" placeholder="Номер, автор или тема" value={query}
              aria-label="Искать в билетах" onChange={e => setQuery(e.target.value)} />
          </label>
          <select aria-label="Раздел или статус" value={group} onChange={e => setGroup(e.target.value)}>
            <option value="">Все вопросы</option>
            <option value="pending">Осталось повторить</option>
            <option value="done">Повторённые</option>
            {topics.filter(([a,b])=>!session || sessionIds.some(n=>n>=a && n<=b))
              .map(([a,b,title]) => <option key={a} value={a}>{session ? title : a+'–'+b+' · '+title}</option>)}
          </select>
          <div className="exam-count"><span aria-live="polite">{results.length} из {total}</span>
            {(group || query) && <button onClick={() => {setQuery(''); setGroup('');}}>Сбросить</button>}
          </div>
          <div className="exam-items" ref={list}>
            {results.length === 0 && <p className="p-3 text-sm text-stone-600">Нет вопросов по выбранным условиям.</p>}
            {results.map(t => {
              const hit=conceptAnswer(query,t.id);
              const page=ticketHref(t.id,session);
              const href=summary ? page+suffix : hit?.href.replace(ticketHref(t.id),page) ?? page;
              return <a key={t.id} href={href} onClick={() => {
                if (location.hash===href) browse(false);
                if (!summary && hit && location.hash===href) goToPart(hit.part-1);
              }}
              aria-current={t.id === number ? 'page' : undefined}>
              <span className="font-mono">{String(t.id).padStart(2,'0')}</span>
              <span>{t.title}{!session && isSessionTicket(t.id) && <SessionMark/>}{!summary && hit && <small className="block mt-1 text-[#1E3A8A]">Пункт {hit.part} · {hit.title}</small>}</span>
              {study.done.includes(t.id) && <Check size={16} aria-label="Повторено"/>}
            </a>;
            })}
          </div>
        </aside>
        <article className="exam-paper" key={number}>
          <div className="exam-tools">
            <span className="exam-kicker">Вопрос № {number} · {topic?.[2]}{isSessionTicket(number) && <SessionMark/>}</span>
            <div className="flex gap-2 print:hidden">
              <button aria-pressed={completed} onClick={() => save({...study,done: completed
                ? study.done.filter(x => x !== number) : [...study.done,number]})}>
                <Check size={15}/>{completed ? 'Повторено' : 'Отметить пройденным'}
              </button>
              <button aria-label="Печать вопроса" title="Печать вопроса" onClick={() => window.print()}><Printer size={16}/></button>
            </div>
          </div>
          <h2>{ticket.question}</h2>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <p className="exam-caption">Формулировка из методички · II курс</p>
            <a className="text-sm text-[#1E3A8A] hover:underline print:hidden" href={trainerHref(session)+'/'+number}>Тренажёр по билету →</a>
          </div>
          <div className="exam-mode" role="group" aria-label="Режим ответа">
            <button type="button" aria-pressed={!summary && full} onClick={()=>{if(summary) location.hash=root; else setFull(true);}}>Развёрнутый ответ</button>
            <button type="button" aria-pressed={!summary && !full} onClick={()=>{if(summary) location.hash=root+'/short'; else setFull(false);}}>Кратко</button>
            <button type="button" aria-pressed={!!summary} onClick={()=>{if(!summary)location.hash=root+'/summary';}}>Сводка</button>
          </div>
          {!summary && full ? <section id="answer-history" tabIndex={-1} aria-labelledby="history-title" className="exam-history">
            <header>
              <h3 id="history-title">Исторический контекст</h3>
              <span className="exam-kicker">{historyNote.period}</span>
            </header>
            <h4>{historyNote.title}</h4>
            {historyNote.paragraphs.map(p => <p key={p} className="exam-body">{p}</p>)}
            <footer>
              <div>{historyNote.source} {historyNote.url && <a href={historyNote.url} target="_blank" rel="noreferrer">Источник <ExternalLink size={12}/></a>}</div>
              <button type="button" className="exam-top print:hidden" onClick={()=>{
                const plan=document.getElementById('answer-plan');
                plan?.focus({preventScroll:true});
                plan?.scrollIntoView({block:'start'});
              }}>К плану ↓</button>
            </footer>
          </section> : <a className="exam-history-link print:hidden" href={root+'/history'}
            onClick={()=>{if(location.hash.endsWith('/history')) setFull(true);}}>
            Исторический контекст · {historyNote.period} →</a>}
          <ElegyGuide number={number} session={session}/>
          {summary ? <StudyCard number={number} onPerson={onPerson}/> : <>
          <div className="exam-plan" id="answer-plan" tabIndex={-1}>
            <h3>План ответа</h3>
            <ol>{ticket.plan.map((item,i) => <li key={item}>
              <button type="button" onClick={()=>goToPart(i)}><span>0{i+1}</span>{item}</button>
            </li>)}</ol>
          </div>
          <div className="exam-aids" key={number}>
            <details>
              <summary>Хронология · {detail.events.length}</summary>
              {detail.events.map(e => <div key={e.id}>
                <strong>{e.yearLabel}</strong> · {e.title}
                <p>{e.description}</p>
              </div>)}
            </details>
            <details>
              <summary>Персоналии · {detail.figures.length}</summary>
              {detail.figures.map(f => <div key={f.id}>
                <button type="button" className="text-blue-900 text-left hover:underline" aria-haspopup="dialog" onClick={()=>onPerson(f.id)}>{f.fullName}</button> · {f.yearsLabel}
                <p>{f.role}</p>
                <p>{f.contextInLectures}</p>
              </div>)}
            </details>
          </div>
          {full ? <section className="exam-answer" aria-label="Развёрнутый ответ">
            {parts.map(({title,paragraphs},i) => <section key={title}>
              <h3 id={'answer-part-'+i} tabIndex={-1}><span className="exam-kicker">0{i+1}</span> {title}</h3>
              {paragraphs.map(p => <p className="exam-body" key={p}>{p}</p>)}
            </section>)}
            <button type="button" className="exam-top print:hidden" onClick={()=>{
              const plan=document.getElementById('answer-plan');
              plan?.focus({preventScroll:true});
              plan?.scrollIntoView({block:'start'});
            }}>↑ К плану ответа</button>
          </section> : <p className="exam-body">{ticket.summary}</p>}
          {full && ticket.studies.map((study,index) => <section id={index===0?'answer-study':undefined} tabIndex={-1} className="exam-study scroll-mt-24" key={study.source}>
            <h3>{study.heading}</h3>
            {study.paragraphs.map(p => <p className="exam-body" key={p}>{p}</p>)}
            <p className="exam-caption">По материалам издания · {study.source}</p>
          </section>)}
          <div className="exam-practice"><span className="exam-kicker">Для самопроверки</span><p>{ticket.check}</p></div>
          {ticket.sections.length > 0 && <section>
            <h3>В лекциях</h3>
            {ticket.sections.map(num => {
              const target = ticketSection(num);
              return target && <a key={num} className="exam-jump" href={root+'/'+num}>
                <span className="font-mono">{num}</span>{target.section.title}<ArrowRight size={15}/>
              </a>;
            })}
          </section>}
          <section className="exam-reading">
            <h3 id="answer-sources" tabIndex={-1} className="scroll-mt-24">На чём основан ответ</h3>
            <p className="exam-evidence">{answer.source} {detail.source}</p>
            <p className="exam-evidence exam-chapter-source">{chapter.source}</p>
            {chapter.links.length > 0 && <div className="exam-chapter-links print:hidden">
              {chapter.links.map(([text,url]) => <a key={url} href={url} className="exam-out" target="_blank" rel="noreferrer">{text} <ExternalLink size={13}/></a>)}
            </div>}
            {detail.link.length > 0 && <a className="exam-out print:hidden" href={detail.link[1]} target="_blank" rel="noreferrer">{detail.link[0]} <ExternalLink size={14}/></a>}
            {answer.links.map(([text,url]) => <a key={url} href={url} target="_blank" rel="noreferrer" className="exam-out print:hidden">{text} <ExternalLink size={14}/></a>)}
            {ticket.pages.length > 0 && <div className="exam-book">
              <BookOpen size={18}/>
              <div>История русской литературы XIX века. Под ред. Е. И. Анненковой и О. В. Евдокимовой, 2012.
                <strong>{ticket.pages.join('  ·  ')}</strong>
              </div>
            </div>}
            <h3>Литература из методички</h3>
            <p className="exam-caption">Подборка по теме вопроса из программы и семинаров. Использованные в ответе работы указаны выше.</p>
            <ul>{ticket.reading.map(ref => <li key={ref}>{ref}</li>)}</ul>
            {ticket.link && <a href={ticket.link[1]} target="_blank" rel="noreferrer" className="exam-out print:hidden">
              {ticket.link[0]} <ExternalLink size={14} />
            </a>}
          </section>
          </>}
          <details className="exam-note print:hidden" open={Boolean(note)}>
            <summary><ChevronDown size={16}/> Мои заметки</summary>
            <textarea rows={4} aria-label="Заметка к вопросу" value={note} placeholder="Эпизод, цитата или вопрос для повторения…"
              onChange={e => save({...study,notes: {...study.notes,[number]:e.target.value}})}/>
            <p className="exam-caption">Заметки и отметки сохраняются только в этом браузере.</p>
          </details>
          {unsaved && <p role="alert">Браузер не сохранил изменения. Скопируйте заметку перед выходом.</p>}
          {note && <p className="hidden print:block whitespace-pre-wrap">{note}</p>}
          <div className="exam-nav print:hidden">
            {before && <a href={ticketHref(before.id,session)+suffix}><ArrowLeft size={16}/> Вопрос {before.id}</a>}
            {after && <a className="ml-auto" href={ticketHref(after.id,session)+suffix}>Вопрос {after.id} <ArrowRight size={16}/></a>}
          </div>
          {!summary && <p className="exam-caption">В методичке дан перечень вопросов без распределения по парам. Планы и разборы подготовлены для повторения. В списке чтения приведены избранные работы. Страницы указаны по печатной нумерации соответствующих изданий.</p>}
        </article>
      </div>
    </div>
  );
}

