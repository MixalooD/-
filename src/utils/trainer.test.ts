import test from 'node:test';
import assert from 'node:assert/strict';
import tickets from '../data/tickets.json';
import briefs from '../data/briefs.json';
import { bank, tasks, references, options, check, record, makeRound, defaults, readProgress, storageKey } from './trainer';
import { ticketFromHash, answerParts, ticketSection } from './tickets';
import type { Progress } from './trainer';

test('Each ticket supports dates, people, concepts, text recognition and oral recall',()=>{
  assert.equal(tasks.size,bank.length);
  for(const t of tickets){
    const group=bank.filter(q=>q.n===t.id);
    for(const kind of ['date','person','terms','work','oral']){
      assert.ok(group.some(q=>q.kind===kind),t.id+' '+kind);
    }
    assert.equal(group.filter(q=>q.kind==='person').length,Object.keys(briefs[t.id-1].people).length);
    assert.equal(group.filter(q=>q.kind==='date').length,briefs[t.id-1].dates.length);
  }
});

test('All prompts resolve to existing answers, lecture sections and current sources',()=>{
  const lectures=new Set<string>();
  for(const q of bank){
    const refs=references(q);
    assert.ok(q.prompt.trim()&&q.explanation.trim()&&!q.explanation.includes('undefined'),q.id);
    assert.equal(ticketFromHash(refs.main)?.number,q.n);
    if(refs.lecture){
      assert.ok(ticketSection(refs.section!));
      assert.equal(ticketFromHash(refs.lecture)?.section,refs.section,q.id);
    }
    if(q.kind==='lecture'){
      lectures.add(q.section!.split('.')[0]);
      assert.equal(q.prompt.replace('_____',q.answer),q.explanation);
      assert.ok(!q.explanation.endsWith('А.'));
    }
    if(q.part==='study'){
      assert.equal(ticketFromHash(refs.main)?.target,'answer-study');
      assert.ok(tickets[q.n-1].studies[0].paragraphs.includes(q.explanation));
    }else if(q.part){
      assert.equal(ticketFromHash(refs.main)?.target,'answer-part-'+(q.part-1));
      assert.ok(answerParts(q.n)[q.part-1].paragraphs.includes(q.explanation));
    }
    for(const [,url] of q.links??[])assert.match(url,/^https:\/\//);
  }
  assert.equal(lectures.size,13);
  assert.deepEqual(tasks.get('research-18-С. Г. Бочаров')?.links?.[0],tickets[17].link);
  assert.ok(tasks.get('research-18-С. Г. Бочаров')?.explanation.includes('Бочарова'));
  assert.equal(tasks.get('lecture-2.1')?.answer,'церковнославянского');
});

test('Answer keys, error marking, partial matches and Russian dash variants',()=>{
  for (const q of bank) {
    const values=options(q);
    assert.equal(values.length,new Set(values).size);
    const correct=q.kind==='terms'?q.pool:q.kind==='oral'?['yes']:[q.answer];
    assert.ok(check(q,correct),q.id);
    assert.ok(!check(q,[]),q.id);
    if(q.kind==='terms'){
      assert.equal(q.pool.length,3);
      assert.ok(!check(q,[correct[0],correct[2],correct[1]]));
    }else if(values.length){
      assert.ok(values.includes(q.answer)&&values.length>1,q.id);
      for(const x of values.filter(v=>v!==q.answer))assert.ok(!check(q,[x]),q.id);
    }
  }
  const dates=tasks.get('date-1-2')!;
  assert.ok(check(dates,['1811 - 1816 гг.']));
  assert.ok(!check(dates,['1811']));
  assert.ok(check(tasks.get('date-9-1')!,['декабрь 1824']));
});

test('Round respects selection, records once and clears an error after successful retry',()=>{
  const pool=bank.filter(q=>q.n===18&&q.kind==='research');
  const round=makeRound(pool,10,{});
  assert.equal(round.items.length,2);
  const first=round.items[0].id;
  const p:Progress={stats:{},round,config:defaults};
  const wrong=record(p,[]);
  assert.ok(wrong.stats[first].missed);
  assert.equal(record(wrong,[]),wrong);
  const repeat=makeRound(pool.filter(q=>wrong.stats[q.id]?.missed),10,wrong.stats,true);
  assert.deepEqual(repeat.items.map(q=>q.id),[first]);
  const result=record({...wrong,round:repeat},[tasks.get(first)!.answer]);
  assert.deepEqual(result.stats[first],{tries:2,right:1,missed:false});
  const mixed=makeRound(bank,10,{});
  assert.equal(new Set(mixed.items.map(i=>tasks.get(i.id)?.n)).size,10);
  assert.equal(new Set(mixed.items.map(i=>i.id)).size,10);
});

test('Trainer state round-trips in its own key, handles invalid storage',()=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const p=record({config:defaults,stats:{},round:makeRound(bank,5,{})},[]);
  let stored=JSON.stringify(p);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>k===storageKey?stored:null}});
  try{
    assert.deepEqual(readProgress(),p);
    stored='invalid';assert.equal(readProgress().round,undefined);
    stored=JSON.stringify({...p,round:{items:[{id:'missing'}],index:0}});
    assert.deepEqual(readProgress().stats,p.stats);assert.equal(readProgress().round,undefined);
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous);
    else Reflect.deleteProperty(globalThis,'localStorage');
  }
});
