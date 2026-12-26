import test from 'node:test';
import assert from 'node:assert/strict';
import tickets from '../data/tickets.json';
import answers from '../data/answers.json';
import {searchTickets, ticketFromHash, ticketSection, topics} from './tickets';

test('48 questions in guide order with traceable reading and lecture sections', () => {
  assert.equal(tickets.length,48);
  tickets.forEach((t,i) => {
    assert.equal(t.id,i+1);
    assert.equal(topics.filter(([a,b]) => a <= t.id && t.id <= b).length,1);
    assert.equal(t.plan.length,3);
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

test('routing uses only referenced sections, including lecture XIII', () => {
  assert.equal(ticketFromHash('#tickets')?.number,1);
  assert.equal(ticketFromHash('#tickets/25/13.1')?.section,'13.1');
  assert.equal(ticketSection('13.1')?.lecture.number,13);
  assert.equal(ticketFromHash('#tickets/1/13.1')?.section,undefined);
  assert.equal(ticketFromHash('#lectures'),null);
});

test('search covers numbers, ё, scholarly sources and progress', () => {
  assert.deepEqual(searchTickets('№ 19','',[]).map(t=>t.id),[19]);
  assert.ok(searchTickets('мертвые души','35',[]).some(t=>t.id===41));
  assert.ok(searchTickets('Анненкова','35',[]).some(t=>t.id===35));
  assert.deepEqual(searchTickets('','done',[2,6]).map(t=>t.id),[2,6]);
  assert.equal(searchTickets('','pending',[2,6]).length,46);
});
