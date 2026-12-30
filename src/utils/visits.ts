import { useState } from 'react';

type Visit = {
  key: string;
  depth: number;
  hash: string;
  y: number;
  rail?: number;
  fields: Record<string, unknown>;
  open?: boolean[];
};
const visits = new Map<string, Visit>();
let current: Visit | undefined;

// Each browser entry has its own reading position, even when the address repeats.
export function enterVisit() {
  const tag = history.state?.slovesnostVisit;
  const old = tag && visits.get(tag.key) as Visit | undefined;
  if (old && old.hash===location.hash) {
    current = old;
    return {visit:old, restore:true};
  }
  const hash=location.hash;
  const fields: Record<string, unknown> = {};
  if (current?.hash.startsWith('#tickets') && hash.startsWith('#tickets') &&
      current.hash.startsWith('#tickets/session') === hash.startsWith('#tickets/session')) {
    for (const name of ['ticketSearch','ticketGroup']) fields[name]=current.fields[name];
  } else if (current?.hash.startsWith('#tickets') && hash.startsWith('#tickets') && current.fields.browsing) {
    fields.browsing=true;
  }
  const visit: Visit = {
    key: Date.now()+'-'+visits.size, hash, y:0, fields,
    depth:tag?.hash===hash ? tag.depth : current ? current.depth+1 : 0,
  };
  const previous=current?.hash;
  visits.set(visit.key,visit);
  current=visit;
  history.replaceState({...history.state,slovesnostVisit:{key:visit.key,depth:visit.depth,hash,previous}},'');
  return {visit, restore:false};
}

export function trackReading() {
  const previous=history.scrollRestoration;
  history.scrollRestoration='manual';
  function save() {
    if (!current || current.hash!==location.hash || document.querySelector('dialog[open]')) return;
    current.y=window.scrollY;
    current.rail=document.querySelector('[data-reading-rail]')?.scrollTop;
  }
  function remember() {
    save();
    if (current) current.open=Array.from(document.querySelectorAll('main details'), d=>(d as HTMLDetailsElement).open);
  }
  window.addEventListener('scroll',save,{passive:true,capture:true});
  document.addEventListener('click',remember,true);
  document.addEventListener('toggle',remember,true);
  return ()=>{
    window.removeEventListener('scroll',save,true);
    document.removeEventListener('click',remember,true);
    document.removeEventListener('toggle',remember,true);
    history.scrollRestoration=previous;
  };
}

export function useVisitValue<T>(name: string, initial: T) {
  const [owner] = useState(current);
  const [value, setValue] = useState<T>(() => (owner?.fields[name] as T | undefined) ?? initial);
  function update(v:T) {
    if (owner) owner.fields[name]=v;
    setValue(v);
  }
  return [value,update] as const;
}
