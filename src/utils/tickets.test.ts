import test from 'node:test';
import assert from 'node:assert/strict';
import { context, courseEvents, courseFigures, ticketRefs } from './examContext';
import tickets from '../data/tickets.json';
import answers from '../data/answers.json';
import chapters from '../data/analysisChapters.json';
import {answerParts, searchTickets, ticketFromHash, ticketSection, topics} from './tickets';

test('48 questions in guide order with traceable reading and lecture sections', () => {
  assert.equal(tickets.length,48);
  tickets.forEach((t,i) => {
    assert.equal(t.id,i+1);
    assert.equal(topics.filter(([a,b]) => a <= t.id && t.id <= b).length,1);
    assert.ok(t.plan.length>=5 && t.plan.length<=7);
    assert.ok(t.question && t.summary && t.reading.length && t.check);
    for (const n of t.sections) assert.ok(ticketSection(n),n);
    for (const s of t.studies) assert.ok(s.source && s.paragraphs.length);
  });
  assert.doesNotMatch(JSON.stringify(tickets), /drive\.google|docs\.google|file:\/\//);
});

test('one extended answer per question, searchable and safe for publication', () => {
  assert.equal(answers.length,tickets.length);
  answers.forEach((a,i) => {
    assert.equal(a.id,tickets[i].id);
    assert.ok(a.source && a.paragraphs.length >= 5);
    assert.ok(a.paragraphs.join(' ').length > 1200);
    for (const [label,url] of a.links) assert.ok(label && url.startsWith('https://'));
  });
  assert.doesNotMatch(JSON.stringify(answers), /drive\.google|docs\.google|file:\/\//);
  assert.ok(searchTickets('черешни','',[]).some(t=>t.id===21));
});

test('full answers fit the agreed range without plans, names, dates or bibliography', () => {
  assert.equal(chapters.length,48);
  for (const t of tickets) {
    const c=chapters[t.id-1];
    assert.equal(c.id,t.id);
    assert.ok(c.source);
    const parts=answerParts(t.id);
    assert.deepEqual(parts.map(p => p.title),t.plan);
    assert.ok(parts.every(p => p.paragraphs.length>0));
    const body=[...parts,...t.studies].flatMap(p => p.paragraphs);
    assert.equal(new Set(body).size,body.length);
    const words=body.join(' ').trim().split(/\s+/).length;
    assert.ok(words>=650 && words<=800, 'Ticket '+t.id+' has '+words+' words');
    for (const [name,url] of c.links) assert.ok(name && url.startsWith('https://'));
  }
  assert.doesNotMatch(JSON.stringify(chapters), /drive\.google|docs\.google|file:\/\//);
  assert.ok(searchTickets('Экономиста','',[]).some(t => t.id===34));
});

test('routing uses only referenced sections, including lecture XIII', () => {
  assert.equal(ticketFromHash('#tickets')?.number,1);
  assert.equal(ticketFromHash('#tickets/25/13.1')?.section,'13.1');
  assert.equal(ticketSection('13.1')?.lecture.number,13);
  assert.equal(ticketFromHash('#tickets/1/13.1')?.section,undefined);
  assert.equal(ticketFromHash('#lectures'),null);
});

test('all questions have a second reading, dated events and people with bidirectional links', () => {
  assert.equal(context.length, tickets.length);
  for (const list of [courseEvents,courseFigures]) {
    assert.equal(new Set(list.map(x => x.id)).size,list.length);
  }
  for (const [i,t] of context.entries()) {
    assert.equal(t.id, tickets[i].id);
    assert.ok(t.heading && t.paragraphs.length >= 2);
    for (const kind of ['events','figures'] as const) {
      const ids = t[kind].map(x => x.id);
      assert.ok(ids.length >= 2);
      assert.equal(new Set(ids).size, ids.length);
      for (const id of ids) assert.ok(ticketRefs(kind,id).includes(t.id));
    }
  }
  assert.ok(searchTickets('Соллогуб','',[]).some(t => t.id === 33));
  assert.ok(searchTickets('Кольцов 1835','',[]).some(t => t.id === 44));
});

test('search covers numbers, ё, scholarly sources and progress', () => {
  assert.deepEqual(searchTickets('№ 19','',[]).map(t=>t.id),[19]);
  assert.ok(searchTickets('мертвые души','35',[]).some(t=>t.id===41));
  assert.ok(searchTickets('Анненкова','35',[]).some(t=>t.id===35));
  assert.deepEqual(searchTickets('','done',[2,6]).map(t=>t.id),[2,6]);
  assert.equal(searchTickets('','pending',[2,6]).length,46);
});
