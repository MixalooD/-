import tickets from '../data/tickets.json';
import { ticketRefs } from '../utils/examContext';

export function TicketLinks({kind,id}: {kind:'events'|'figures'; id:string}) {
  const refs = ticketRefs(kind,id);
  if (!refs.length) return null;
  return <div className="w-full flex items-center flex-wrap md:justify-end gap-1 mt-1 text-xs">
    <span className="text-[#57534E] mr-1">{refs.length === 1 ? 'Билет' : 'Билеты'}</span>
    {refs.map(n => <a key={n} href={'#tickets/'+n} title={tickets[n-1].title}
      aria-label={'Билет № '+n+'. '+tickets[n-1].title}
      className="px-2 py-1.5 rounded text-[#1E3A8A] bg-[#F2EDE4] hover:underline">№ {n}</a>)}
  </div>;
}

