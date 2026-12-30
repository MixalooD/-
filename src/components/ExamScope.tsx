import { ArrowRight, Bookmark } from 'lucide-react';
import tickets from '../data/tickets.json';
import { sessionIds, trainerHref } from '../utils/tickets';
import './ExamScope.css';

export function SessionMark() {
  return <span className="session-mark"><Bookmark size={12} fill="currentColor" aria-hidden="true"/>К сессии</span>;
}

type ScopeProps = { session:boolean; changeTo?:string };

export function ExamScope({session,changeTo}:ScopeProps) {
  const other = changeTo ? trainerHref(session) : session ? '#tickets/session' : '#tickets';
  const label = changeTo ? (session ? 'Тренажёр сессии' : 'В тренажёр') : (session ? 'К билетам сессии' : 'К билетам');
  return <div className="exam-scope print:hidden">
    <nav aria-label="Набор билетов">
      {[true,false].map(s=>{
        const text = s ? 'Эта сессия · '+sessionIds.length : 'Весь курс · '+tickets.length;
        return s===session
          ? <span key={text} aria-current="page">{text}</span>
          : <a key={text} href={changeTo ?? trainerHref(s)}>{text}</a>;
      })}
    </nav>
    <a href={other}>{label} <ArrowRight size={16} aria-hidden="true"/></a>
  </div>;
}
