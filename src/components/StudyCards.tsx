import { useLayoutEffect, useRef } from 'react';
import briefs from '../data/briefs.json';
import tickets from '../data/tickets.json';
import { LECTURES } from '../data/lectures';
import { isSessionPath, isSessionTicket, ticketHref } from '../utils/tickets';
import { context, courseFigures, ticketRefs } from '../utils/examContext';

export function PersonCard({id,onClose}:{id:string;onClose:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  const person=courseFigures.find(p=>p.id===id);
  useLayoutEffect(()=>{
    const modal=ref.current;
    if(!modal)return;
    const trigger=document.activeElement;
    const root=document.documentElement;
    const y=window.scrollY;
    const original=root.style.overflow;
    const behavior=root.style.scrollBehavior;
    root.style.scrollBehavior='auto';
    modal.showModal();
    root.style.overflow='hidden';
    window.scrollTo({top:y,behavior:'instant'});
    return ()=>{
      modal.close();
      root.style.overflow=original;
      root.style.scrollBehavior=behavior;
      window.scrollTo({top:y,behavior:'instant'});
      if(trigger instanceof HTMLElement && trigger.isConnected)trigger.focus({preventScroll:true});
    };
  },[id]);
  if(!person)return null;
  const session=isSessionPath(location.hash);
  const refs=ticketRefs('figures',id).filter(n=>!session||isSessionTicket(n));
  return <dialog className="person-sheet" aria-labelledby="sheet-name" ref={ref}
    onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div>
      <div className="sheet-head">
        <span className="font-mono">{person.yearsLabel}</span>
        <button type="button" aria-label="Закрыть карточку" onClick={onClose}>×</button>
      </div>
      <div className="sheet-body">
        <h2 id="sheet-name" className="font-editorial">{person.fullName}</h2>
        <p className="mt-1 text-sm text-stone-600">{person.role}</p>
        <p className="mt-4 leading-relaxed">{person.contextInLectures}</p>
        {person.lectureIds.length>0 && <><h3>Лекции</h3>
          {LECTURES.filter(l=>person.lectureIds.includes(l.id)).map(l=>
            <a key={l.id} href={'#lectures/'+l.number} onClick={onClose}>{l.romanNumeral}. {l.shortTitle}</a>)}</>}
        {refs.length>0 && <><h3>В билетах</h3>
          {refs.map(n=><a key={n} href={ticketHref(n,session)+'/summary'} onClick={onClose}>
            № {n} · {tickets[n-1].title}
            <small>{(briefs[n-1].people as Record<string,string | undefined>)[id]}</small>
          </a>)}</>}
      </div>
    </div>
  </dialog>
}

export function StudyCard({number,onPerson}:{number:number;onPerson:(id:string)=>void}){
  const card=briefs[number-1];
  const people=context[number-1].figures;
  return <section className="study-sheet" aria-label={'Сводка по билету № '+number}>
    <h3>Даты и события</h3>
    <dl>{card.dates.map(([date,name])=><div key={date+name}><dt>{date}</dt><dd>{name}</dd></div>)}</dl>
    <h3>Ключевые понятия</h3>
    <ul>{card.terms.map(([word,meaning])=><li key={word}><strong>{word}</strong> — {meaning}</li>)}</ul>
    <h3>Персоналии</h3>
    {people.map(person=><button type="button" className="study-person" key={person.id}
      aria-haspopup="dialog" onClick={()=>onPerson(person.id)}>
      <span><b>{person.shortName}</b> <span className="study-years">{person.yearsLabel}</span>
        <small className="hidden print:block">{person.fullName}</small>
      </span>
      <span>{(card.people as Record<string,string | undefined>)[person.id]}</span>
      <span aria-hidden="true" className="print:hidden">›</span>
    </button>)}
  </section>
}
