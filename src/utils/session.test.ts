import test from 'node:test';
import assert from 'node:assert/strict';
import { searchTickets, ticketFromHash, ticketHref } from './tickets';
import { bank, bankFor, defaults, kinds, makeRound, options, progressFor, readProgress, record,
  references, saveMode, sessionDefaults, tasks } from './trainer';

const expected=[1,2,3,4,5,6,7,8,9,10,12,13,14,15,16,17,18,24,25];

test('Exam matches the 19 questions in course order, including both Onegin questions and the last two Pushkin topics',()=>{
  const list=(query='',group='')=>searchTickets(query,group,[1,11,18,19,24],true).map(t=>t.id);
  assert.deepEqual(list(),expected);
  assert.deepEqual(list('','13'),[13,14,15,16,17,18,24,25]);
  assert.deepEqual(list('','done'),[1,18,24]);
  assert.deepEqual(list('','pending'),expected.filter(n=>![1,18,24].includes(n)));
  assert.deepEqual(list('11'),[]);
  assert.deepEqual(list('диглоссия'),[1]);
  assert.equal(searchTickets('','',[]).length,48);
  assert.equal(ticketFromHash('#tickets/session')?.number,1);
  assert.equal(ticketFromHash('#tickets/session/11'),null);
  assert.equal(ticketHref(11,true),'#tickets/11');
  for (const n of expected) {
    for (const suffix of ['','/history','/summary','/part/1','/study','/sources','/short']) {
      assert.deepEqual(ticketFromHash(ticketHref(n,true)+suffix),
        {...ticketFromHash(ticketHref(n)+suffix),session:true});
    }
  }
});

test('The exam covers exactly the selected tasks and scopes question links and answer choices',()=>{
  const exam=bankFor(true);
  assert.deepEqual(exam.map(q=>q.id),bank.filter(q=>expected.includes(q.n)).map(q=>q.id));
  assert.deepEqual(new Set(exam.map(q=>q.kind)),new Set(kinds));
  for (const q of exam) {
    const ref=references(q,true);
    for(const href of [ref.root,ref.main,ref.lecture]){
      if(!href) continue;
      const route=ticketFromHash(href);
      assert.ok(route?.session && route.number===q.n,href);
      if(href===ref.lecture)assert.equal(route.section,ref.section);
    }
    const choices=options(q);
    if(choices.length && q.kind!=='terms'){
      assert.ok(choices.includes(q.answer) && choices.length>=2,q.id);
      if(['date','work','research'].includes(q.kind)){
        assert.ok(choices.every(x=>exam.some(t=>t.kind===q.kind&&t.answer===x)),q.id);
      }
    }
  }
});

test('A standard exam round reaches every question once, including in oral mode',()=>{
  const exam=bankFor(true);
  assert.deepEqual(sessionDefaults.ids,expected);
  for(const pool of [exam,exam.filter(q=>q.kind==='oral'),exam.filter(q=>q.kind==='work'||q.kind==='lecture')]){
    const round=makeRound(pool,sessionDefaults.size,{});
    assert.deepEqual(round.items.map(i=>tasks.get(i.id)!.n).sort((a,b)=>a-b),expected);
  }
});

test('Both unfinished rounds survive updates and reload, sharing scores while excluding unrelated errors',()=>{
  const full=record({config:defaults,stats:{},round:makeRound([tasks.get('oral-11')!],1,{})},['no']);
  const session=progressFor(full,true);
  assert.equal(session.round,undefined);
  const attempt=record({...session,round:makeRound([tasks.get('oral-24')!],1,session.stats)},['no']);
  const saved=saveMode(full,attempt,true);
  const changed=saveMode(saved,{...progressFor(saved,false),config:{...defaults,ids:[11]}},false);
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  let stored=JSON.stringify(changed);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>stored}});
  try{
    const restored=readProgress();
    assert.deepEqual(restored,changed);
    assert.deepEqual(progressFor(restored,true),attempt);
    assert.deepEqual(progressFor(restored,false).round,full.round);
    assert.deepEqual(bankFor(true).filter(q=>restored.stats[q.id]?.missed).map(q=>q.id),['oral-24']);
    stored=JSON.stringify({...changed,session:{config:{...sessionDefaults,ids:[11,24]},round:full.round}});
    const invalid=readProgress();
    assert.deepEqual(invalid.session?.config.ids,[24]);
    assert.equal(invalid.session?.round,undefined);
    assert.deepEqual(invalid.round,full.round);
  }finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old);
    else Reflect.deleteProperty(globalThis,'localStorage');
  }
});
