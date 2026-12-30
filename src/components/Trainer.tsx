import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, ExternalLink, RotateCcw, Search, X } from 'lucide-react';
import tickets from '../data/tickets.json';
import briefs from '../data/briefs.json';
import { ExamScope, SessionMark } from './ExamScope';
import { isSessionPath, isSessionTicket, topics, searchTickets, ticketSection, trainerHref } from '../utils/tickets';
import { bankFor, categories, defaults, kinds, makeRound, progressFor, readProgress, record, references, saveMode, seriesSizes, sessionDefaults, storageKey, tasks } from '../utils/trainer';
import type { Config, Item, Kind, Progress, SavedProgress, Task } from '../utils/trainer';
import './Trainer.css';

type Props={route:string;onPerson:(id:string)=>void};
const percent=(value:number,total:number)=>total?Math.round(100*value/total):0;
const toggle=<T,>(values:T[],x:T)=>values.includes(x)?values.filter(y=>y!==x):[...values,x];
const running=(p:Progress)=>p.round && p.round.index<p.round.items.length;
let memory:SavedProgress|undefined;

export function Trainer({route,onPerson}:Props) {
  const [saved,set]=useState(()=>memory??readProgress());
  const session=isSessionPath(route);
  const p=progressFor(saved,session);
  const root=trainerHref(session);
  const [failed,setFailed]=useState(!!memory);
  const path=route.slice(root.length+1);
  const n=Number(path);
  const training=path==='run'&&p.round;
  function save(next:Progress) {
    const updated=saveMode(saved,next,session);
    set(updated);
    try {localStorage.setItem(storageKey,JSON.stringify(updated));memory=undefined;setFailed(false)}
    catch {memory=updated;setFailed(true)}
  }
  function start(pool:Task[],config:Config,review=false){
    if(!pool.length)return;
    const round=makeRound(pool,review?pool.length:config.size,p.stats,review);
    save({...p,config,round});
    if(location.hash!==root+'/run')location.hash=root+'/run';
    else window.scrollTo({top:0,behavior:'instant'});
  }
  const round=p.round;
  const item=round?.items[round.index];
  return <div className="practice">
    {failed&&<p className="pr-warning" role="alert">Браузер не сохранил изменения. До перезагрузки страницы можно продолжать в этой вкладке.</p>}
    {!training||!round
      ? <Setup session={session} p={p} n={tickets[n-1]&&(!session||isSessionTicket(n))?n:0} save={save} start={start}/>
      : item
        ? <Exercise session={session} key={item.id+'-'+round.index} p={p} item={item} save={save} onPerson={onPerson}/>
        : <Results session={session} p={p} start={start}/>}
  </div>
}

type Starter=(pool:Task[],config:Config,review?:boolean)=>void;
type Save=(p:Progress)=>void;
function Setup({p,n,save,start,session}:{p:Progress;n:number;save:Save;start:Starter;session:boolean}){
  const bank=bankFor(session);
  const initial=session ? sessionDefaults : defaults;
  const [config,setConfig]=useState<Config>(()=>n?{...p.config,ids:[n],types:kinds}:p.config);
  const [query,setQuery]=useState('');
  const [replace,setReplace]=useState<'all'|'missed'|'scope'|null>(null);
  const notice=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(replace)notice.current?.scrollIntoView({block:'center',behavior:'instant'})},[replace]);
  const {ids,types,size,write}=config;
  const matching=searchTickets(query,'',[],session);
  const filtered=bank.filter(q=>ids.includes(q.n));
  const selected=filtered.filter(q=>types.includes(q.kind));
  const missed=bank.filter(q=>p.stats[q.id]?.missed);
  const scoped=selected.filter(q=>p.stats[q.id]?.missed);
  const covered=new Set(selected.map(q=>q.n)).size;
  const done=bank.filter(q=>p.stats[q.id]&&!p.stats[q.id].missed).length;
  const count=Math.min(size,selected.length);
  const groups=topics.map(([a,b,label])=>({a,b,label,rows:matching.filter(t=>t.id>=a&&t.id<=b)})).filter(g=>g.rows.length);
  function update(patch:Partial<Config>){
    const next={...config,...patch};
    setReplace(null);setConfig(next);save({...p,config:next});
  }
  function choose(nums:number[],yes:boolean){
    update({ids:yes?Array.from(new Set([...ids,...nums])):ids.filter(x=>!nums.includes(x))});
  }
  function launch(mode:'all'|'missed'|'scope'){
    if(running(p)&&replace!==mode){setReplace(mode);return}
    start(mode==='all'?selected:mode==='missed'?missed:scoped,config,mode!=='all');
  }
  const round=p.round;
  const hint=!ids.length?'Выберите хотя бы один билет.'
    : !types.length?'Выберите вид заданий.'
    : !count?'Для этого сочетания нет заданий. Измените выбор.'
    : session&&count===covered&&covered>1?'По одному заданию на каждый из '+covered+' билетов'
    : 'Доступно заданий — '+selected.length+' · Билетов — '+covered;
  const actions=<>
    <p className="pr-pool" role="status">{hint}</p>
    {replace?<div className="pr-check" role="alert" ref={notice}>
      <p>Завершить прежнюю серию? Проверенные ответы останутся в статистике.</p>
      <button className="pr-primary" onClick={()=>launch(replace)}>Начать новую серию</button>
      <button className="pr-link" onClick={()=>setReplace(null)}>Отмена</button>
    </div>:<>
      <button className="pr-primary" disabled={!count} onClick={()=>launch('all')}>Начать серию{count?' · '+count:''} <ArrowRight size={18}/></button>
      {!!scoped.length&&<button type="button" className="pr-secondary" onClick={()=>launch('scope')}>Повторить ошибки по выбору · {scoped.length}</button>}
    </>}
    <a className="pr-jump pr-link" href="#pr-tickets" onClick={e=>{e.preventDefault();document.querySelector('.pr-index')?.scrollIntoView({block:'start'})}}>Выбрать билеты · {ids.length} <ChevronDown size={16}/></a>
  </>;
  return <>
    <header className="pr-header">
      <div><div className="pr-tag">Подготовка к экзамену · ИРЛ</div><h1>Тренажёр</h1></div>
      <div className="pr-stats">
        <span>Освоено <b>{done}</b> из {bank.length}</span>
        <button className="pr-link" type="button" disabled={!missed.length} onClick={()=>launch('missed')}><RotateCcw size={14}/> Все ошибки · {missed.length}</button>
        <progress value={done} max={bank.length} aria-label="Освоено заданий"/>
      </div>
    </header>
    <ExamScope session={session}/>
    {round&&running(p)&&<div className="pr-resume">
      <span>{round.review?'Повторение ошибок':'Незаконченная серия'} · {round.index+1} из {round.items.length}</span>
      <a className="pr-link" href={trainerHref(session)+'/run'}>Продолжить <ArrowRight size={17}/></a>
    </div>}
    {round&&!running(p)&&<a href={trainerHref(session)+'/run'} className="pr-link pr-last">Итоги последней серии <ArrowRight size={15}/></a>}
    <div className="pr-layout">
      <section id="pr-tickets" className="pr-index">
        <div className="pr-section-title"><h2>Темы и билеты</h2><span>Выбрано {ids.length} из {initial.ids.length}</span></div>
        <label className="pr-search"><Search size={17} aria-hidden="true"/>
          <input placeholder="Номер, автор или понятие" aria-label="Поиск билетов" type="search" value={query} onChange={e=>setQuery(e.target.value)}/>
        </label>
        <div className="pr-bulk">
          <button type="button" className="pr-link" onClick={()=>choose(matching.map(t=>t.id),true)}>{query?'Добавить найденные':'Выбрать все'}</button>
          <button type="button" className="pr-link" onClick={()=>update({ids:[]})}>Снять выбор</button>
        </div>
        {!matching.length&&<p>Нет подходящих билетов.</p>}
        {groups.map(({a,b,label,rows})=>{
          const nums=rows.map(t=>t.id);
          const total=nums.filter(i=>ids.includes(i)).length;
          return <Topic key={a+(query?'-search':'')} title={label} count={total} numbers={nums}
            open={session||!!query||!!(n&&n>=a&&n<=b)} select={v=>choose(nums,v)}>
            {rows.map(t=>{
              const pool=bank.filter(q=>q.n===t.id);
              const errors=pool.filter(q=>p.stats[q.id]?.missed).length;
              const correct=pool.filter(q=>p.stats[q.id]&&!p.stats[q.id].missed).length;
              return <div key={t.id} className="pr-ticket">
                <label><input type="checkbox" checked={ids.includes(t.id)} onChange={()=>update({ids:toggle(ids,t.id)})}/>
                  <span><span className="pr-n">{t.id}.</span> {t.title}{!session&&isSessionTicket(t.id)&&<SessionMark/>}
                    {(correct>0||errors>0)&&<small>Освоено {correct} из {pool.length}{errors?' · Повторить '+errors:''}</small>}
                  </span>
                </label>
                <button className="pr-link" type="button" aria-label={'Только билет № '+t.id} onClick={()=>update({ids:[t.id]})}>Только</button>
              </div>;
            })}
          </Topic>;
        })}
        <button className="pr-jump pr-secondary" onClick={()=>document.querySelector('.pr-config')?.scrollIntoView({block:'start'})}>К настройкам серии ↑</button>
      </section>
      <aside className="pr-config">
        <div className="pr-section-title">
          <h2>Серия заданий</h2>
          <button className="pr-link" type="button" onClick={()=>{setQuery('');update(initial)}}>Сбросить</button>
        </div>
        {ids.length===1&&<p className="pr-scope">№ {ids[0]} · {tickets[ids[0]-1].title}</p>}
        <div className="pr-range" role="group" aria-label="Размер серии">
          {seriesSizes(session).map(x=><button key={x} type="button" aria-pressed={size===x} onClick={()=>update({size:x})}>{x===999?'Все':x}</button>)}
        </div>
        {session && <div className="pr-session-tools">
          {ids.length!==initial.ids.length && <button className="pr-link" type="button"
            onClick={()=>{setQuery('');update({ids:initial.ids,size:initial.size})}}>Все {initial.ids.length} билетов</button>}
          <button type="button" className="pr-link" onClick={()=>update({
            types:types.length===1&&types[0]==='oral'?kinds:['oral'],size:initial.size,
          })}>{types.length===1&&types[0]==='oral'?'Все виды заданий':'Только устные ответы'}</button>
        </div>}
        {session&&actions}
        <div className="pr-section-title pr-formats"><h3>Виды заданий</h3>
          <button className="pr-link" onClick={()=>update({types:types.length===kinds.length?[]:kinds})}>{types.length===kinds.length?'Снять все':'Выбрать все'}</button>
        </div>
        {kinds.map(k=>{
          const available=filtered.filter(q=>q.kind===k).length;
          return <label className="pr-type" key={k}>
            <input type="checkbox" aria-label={categories[k]} checked={types.includes(k)} onChange={()=>update({types:toggle(types,k)})}/>
            {categories[k]}<span>{available}</span>
          </label>;
        })}
        {types.includes('date')&&<label className="pr-write"><input type="checkbox" checked={write} onChange={()=>update({write:!write})}/>Вписывать даты самостоятельно</label>}
        {!session&&actions}
      </aside>
    </div>
    <p className="pr-muted">Прогресс сохраняется в этом браузере. Задание считается освоенным, если последний ответ верный. Устные ответы вы оцениваете сами.</p>
  </>;
}

function Topic({title,count,numbers,open,select,children}:{title:string;count:number;numbers:number[];open:boolean;select:(v:boolean)=>void;children:React.ReactNode}){
  const ref=useRef<HTMLInputElement>(null);
  const [expanded,setExpanded]=useState(open);
  useEffect(()=>{if(ref.current)ref.current.indeterminate=count>0&&count<numbers.length},[count,numbers.length]);
  return <div className="pr-topic">
    <div>
      <label><input type="checkbox" aria-label={'Выбрать раздел «'+title+'»'} ref={ref} checked={count===numbers.length} onChange={e=>select(e.target.checked)}/></label>
      <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
        <span>{title}</span><small>{count}/{numbers.length}</small><ChevronDown size={17}/>
      </button>
    </div>
    {expanded&&<section>{children}</section>}
  </div>
}

function Exercise({p,item,save,onPerson,session}:{p:Progress;item:Item;save:Save;onPerson:Props['onPerson'];session:boolean}){
  const r=p.round!, q=tasks.get(item.id)!, ticket=tickets[q.n-1];
  const assessed=item.correct!==undefined;
  const answered=r.items.filter(x=>x.correct!==undefined).length;
  const last=r.index===r.items.length-1;
  const typed=q.kind==='date'&&(p.config.write||!item.choices.length);
  const choices=q.kind!=='terms'&&q.kind!=='oral'&&!typed;
  const picks=item.picked??[];
  const previousTerms=q.kind==='terms'&&assessed&&q.pool.some(x=>!item.choices.includes(x));
  const [message,setMessage]=useState('');
  const feedback=useRef<HTMLDivElement>(null);
  const previous=useRef(assessed);
  useEffect(()=>{
    if(assessed&&!previous.current){
      feedback.current?.focus({preventScroll:true});
      if(feedback.current&&feedback.current.getBoundingClientRect().top>window.innerHeight*.56)
        feedback.current.scrollIntoView({block:'start',behavior:'instant'});
    }
    previous.current=assessed;
  },[assessed]);
  function patch(data:Partial<Item>){
    const items=r.items.slice();items[r.index]={...item,...data};
    save({...p,round:{...r,items}});
  }
  function update(next:string[]){setMessage('');patch({picked:next})}
  function submit(){
    if(q.kind==='terms'&&picks.filter(Boolean).length!==q.pool.length){setMessage('Выберите понятие для каждой строки.');return}
    if(!picks[0]?.trim()){setMessage('Сначала дайте ответ.');return}
    save(record(p,picks));
  }
  function next(){
    save({...p,round:{...r,index:r.index+1}});
    window.scrollTo({top:0,behavior:'instant'});
    requestAnimationFrame(()=>document.querySelector<HTMLElement>('.pr-question h1, .pr-result h1')?.focus({preventScroll:true}));
  }
  const label:Record<Kind,string>={
    terms:'Соедините три пары',date:q.answer.includes('–')?'Укажите период':/^\d/.test(q.answer)?'Укажите год':'Укажите месяц и год',
    work:'Узнайте текст',research:'С чьим исследованием связан тезис?',lecture:'Восстановите пропуск в конспекте',oral:'Ответьте вслух',person:'О ком идёт речь?',
  };
  const isOral=q.kind==='oral';
  return <section className="pr-question">
    <div className="pr-nav">
      <a className="pr-link" href={trainerHref(session)}><ArrowLeft size={16}/> К настройкам</a>
      <span>{r.review?'Ошибки':'Серия'} · {r.index+1} из {r.items.length}</span>
    </div>
    <progress value={answered} max={r.items.length} aria-label="Проверено заданий"/>
    <div className="pr-tag">{session&&'Сессия · '}{categories[q.kind]} · Билет № {q.n}</div>
    {q.kind!=='work'&&!isOral&&<p className="pr-context">{ticket.title}</p>}
    <h1 tabIndex={-1}>{label[q.kind]}</h1>
    {q.kind!=='terms'&&<p className="pr-prompt">{q.prompt}</p>}
    {isOral&&!item.revealed&&<>
      <p className="pr-muted">Сначала восстановите план и подберите примеры. Затем сверьте ответ с материалами билета.</p>
      <button className="pr-primary" onClick={()=>patch({revealed:true})}>Показать план и разбор</button>
    </>}
    {isOral&&item.revealed&&<>
      <ol className="pr-plan">{ticket.plan.map(v=><li key={v}>{v}</li>)}</ol>
      <p>{ticket.summary}</p>
      <p className="pr-probe"><strong>Для самопроверки</strong> {ticket.check}</p>
      {!assessed&&<div className="pr-row">
        <button className="pr-secondary" onClick={()=>save(record(p,['no']))}>Нужно повторить</button>
        <button className="pr-primary" onClick={()=>save(record(p,['yes']))}>Смог объяснить <Check size={17}/></button>
      </div>}
    </>}
    {!isOral&&<form onSubmit={e=>{e.preventDefault();submit()}}>
      {choices&&<div className={'pr-choices '+(q.kind==='date'?'pr-years':'')}>
        {item.choices.map((value,i)=>{
          const chosen=picks[0]===value, right=value===q.answer;
          return <button type="button" key={value} aria-pressed={chosen} disabled={assessed}
            className={assessed?(right?'is-right':chosen?'is-wrong':''):''} onClick={()=>update([value])}>
            <span className="pr-key">{assessed&&right?<Check size={17}/>:assessed&&chosen?<X size={17}/>:i+1}</span>{value}
          </button>
        })}
      </div>}
      {typed&&<input className="pr-date" aria-label="Дата" autoComplete="off" maxLength={30}
        inputMode={/^\d{4}$/.test(q.answer)?'numeric':'text'} placeholder={q.answer.includes('–')?'Год начала – год окончания':/^\d/.test(q.answer)?'Год':'Месяц и год'}
        value={picks[0]??''} disabled={assessed} onChange={e=>update([e.target.value])}/>}
      {previousTerms&&<p>Формулировки понятий обновлены. Результат прежней попытки сохранён.</p>}
      {q.kind==='terms'&&!previousTerms&&<div className="pr-match">
        {briefs[q.n-1].terms.map(([word,meaning],i)=>{
          const right=picks[i]===word;
          return <div key={word} className={assessed?(right?'is-right':'is-wrong'):''}>
            <label><span>{meaning[0].toUpperCase()+meaning.slice(1)}</span>
              <select disabled={assessed} value={picks[i]||''} onChange={e=>{
                const arr=q.pool.map((_,j)=>picks[j]||'');
                const pos=arr.indexOf(e.target.value);
                if(pos!==-1&&e.target.value)arr[pos]=arr[i];
                arr[i]=e.target.value;update(arr);
              }}>
                <option value="">Выберите понятие</option>
                {item.choices.map(v=><option key={v} value={v}>{v}</option>)}
              </select>
            </label>
            {assessed&&<p>{right?<Check size={15}/>:<X size={15}/>}{right?'Верно':word}</p>}
          </div>
        })}
      </div>}
      {!assessed&&<>
        {message&&<p className="pr-warning" role="alert">{message}</p>}
        <div className="pr-row">
          <button type="button" className="pr-link" onClick={()=>save(record(p,[]))}>Не помню</button>
          <button className="pr-primary" type="submit">Проверить <ArrowRight size={17}/></button>
        </div>
      </>}
    </form>}
    {assessed&&<div className="pr-feedback" ref={feedback} tabIndex={-1}>
      <div className={'pr-verdict '+(item.correct?'is-right':'is-wrong')} role="status">
        {item.correct?<Check size={19}/>:<RotateCcw size={17}/>}
        {item.correct?(isOral?'Ответ освоен':'Верно'):'К повторению'}
        {q.kind==='terms'&&!previousTerms&&' · '+q.pool.filter((v,j)=>v===picks[j]).length+' из 3'}
      </div>
      {q.answer&&<h2>{q.answer}</h2>}
      {q.kind==='date'&&<div className="pr-context">Хронология по теме</div>}
      {q.kind==='terms'&&<div className="pr-context">Как связать понятия в ответе</div>}
      {!isOral&&<p>{q.explanation}</p>}
      <Materials session={session} q={q} onPerson={onPerson}/>
      <button type="button" className="pr-primary" onClick={next}>{last?'К итогам':'Дальше'} <ArrowRight size={18}/></button>
    </div>}
  </section>
}

function Materials({q,onPerson,session}:{q:Task;onPerson:Props['onPerson'];session:boolean}){
  const ref=references(q,session);
  const label=q.part==='study'?'Исследование':q.part?'Разбор · п. '+q.part:'Сводка';
  return <div className="pr-materials">
    {q.part==='study'&&<p className="pr-muted">{tickets[q.n-1].studies[0].source}</p>}
    <div>
      <a href={ref.main}>{label}</a>
      <a href={ref.root}>Билет № {q.n}</a>
      {ref.lecture&&<a href={ref.lecture}>Лекция · § {ref.section}</a>}
      {q.person&&<button className="pr-link" onClick={()=>onPerson(q.person!)}>Карточка</button>}
      <a href={ref.root+'/sources'}>Источники</a>
    </div>
    {!ref.lecture&&tickets[q.n-1].sections.length>1&&<details>
      <summary>Параграфы лекций к билету</summary>
      {tickets[q.n-1].sections.map(num=><a key={num} href={ref.root+'/'+num}>§ {num} · {ticketSection(num)?.section.title}</a>)}
    </details>}
    {q.links?.map(([title,href])=><a key={href} href={href} target="_blank" rel="noreferrer">{title} <ExternalLink size={14}/></a>)}
  </div>
}

function Results({p,start,session}:{p:Progress;start:Starter;session:boolean}){
  const bank=bankFor(session);
  const r=p.round!,correct=r.items.filter(x=>x.correct).length;
  const lookup=new Map(bank.map(q=>[q.id,q]));
  const errors=r.items.filter(x=>!x.correct).map(x=>lookup.get(x.id)!);
  const enabled=bank.filter(q=>p.config.ids.includes(q.n)&&p.config.types.includes(q.kind));
  const count=r.items.length;
  return <section className="pr-result">
    <div className="pr-tag">{session&&'Сессия · '}{r.review?'Повторение ошибок':'Тренажёр'} · Итоги</div>
    <h1 tabIndex={-1}>Верно {correct} из {count}</h1>
    <progress value={correct} max={count} aria-label="Правильные ответы"/>
    <p className="pr-context">{percent(correct,count)}% · {errors.length?'Осталось повторить — '+errors.length:'В этой серии ошибок нет'}</p>
    <div className="pr-breakdown">
      {kinds.map(k=>{
        const rows=r.items.filter(x=>tasks.get(x.id)!.kind===k);
        return rows.length?<div key={k}><span>{categories[k]}</span><b>{rows.filter(x=>x.correct).length} / {rows.length}</b></div>:null;
      })}
    </div>
    {errors.length>0&&<button type="button" className="pr-primary" onClick={()=>start(errors,p.config,true)}><RotateCcw size={16}/> Повторить ошибки · {errors.length}</button>}
    <div className="pr-row">
      <a href={trainerHref(session)} className="pr-link"><ArrowLeft size={16}/> К настройкам</a>
      {enabled.length>0&&<button className={errors.length?'pr-secondary':'pr-primary'} onClick={()=>start(enabled,p.config)}>Новая серия <ArrowRight size={16}/></button>}
    </div>
    {errors.length>0&&<><h2>Что повторить</h2>
      <ul>{errors.map(q=><li key={q.id}>
        <a className="pr-link" href={references(q,session).main}>№ {q.n} · {tickets[q.n-1].title}</a>
        <p>{q.kind==='terms'?q.pool.join(' · '):q.prompt}</p>
        {q.answer&&<strong>{q.answer}</strong>}
      </li>)}</ul>
    </>}
  </section>
}
