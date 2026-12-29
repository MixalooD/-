import histories from '../data/history.json';
import test from 'node:test';
import briefs from '../data/briefs.json';
import assert from 'node:assert/strict';
import { context, courseEvents, courseFigures, ticketRefs } from './examContext';
import tickets from '../data/tickets.json';
import answers from '../data/answers.json';
import chapters from '../data/analysisChapters.json';
import { LECTURES } from '../data/lectures';
import { lectureTickets } from '../data/lectureTickets';
import {conceptAnswer,sectionAnswers,answerParts, searchTickets, ticketFromHash, ticketSection, topics} from './tickets';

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

test('all course topics and sections have working links to the relevant answers', () => {
  const allTopics = LECTURES.flatMap(lecture => lecture.keyConcepts);
  assert.equal(allTopics.length,65);
  assert.deepEqual(lectureTickets.flatMap(row=>row[3]).sort(),[...allTopics].sort());
  for (const lecture of LECTURES) {
    for (const s of lecture.sections) assert.ok(sectionAnswers(s.number).length,s.title);
    for (const topic of lecture.keyConcepts) {
      const hit = conceptAnswer(topic);
      assert.ok(hit && hit.part && ticketSection(hit.section)?.lecture===lecture,topic);
      assert.ok(searchTickets(topic,'',[]).some(t=>t.id===hit.number),topic);
    }
  }
  for (const [section,number,part] of lectureTickets) {
    const t=tickets[number-1];
    assert.ok(t.sections.includes(section));
    const link=sectionAnswers(section).find(l => l.number===number && l.part===part);
    assert.ok(link?.title);
    const route=ticketFromHash(link.href);
    assert.equal(route?.number,number);
    assert.equal(route?.target,part ? 'answer-part-'+(part-1) : 'answer-sources');
  }
  for (const t of tickets) for (const s of t.sections) {
    assert.ok(sectionAnswers(s).some(link => link.number===t.id));
  }
});

test('diglossia is explained in the actual answer and searchable in both modes', () => {
  assert.equal(conceptAnswer('ДИГЛОССИЯ')?.href,'#tickets/1/part/2');
  const topic = answerParts(1)[1];
  assert.match(topic.title,/Диглоссия/);
  for (const s of [topic.paragraphs.join(' '),tickets[0].summary]){
    assert.match(s,/Диглоссия —/);
    assert.match(s,/повседневн/);
    assert.match(s,/церковнославянск/);
  }
  assert.match(tickets[0].check,/диглоссия/);
  assert.deepEqual(searchTickets('диглоссия','',[]).map(t=>t.id),[1]);
  assert.equal(ticketFromHash('#tickets/1/part/8')?.target,undefined);
});

test('48 summaries have dated cues and a reason for each linked name',()=>{
  assert.equal(briefs.length,tickets.length);
  briefs.forEach((brief,i)=>{
    assert.equal(brief.id,i+1);
    assert.deepEqual(Object.keys(brief.people),context[i].figures.map(p=>p.id));
    assert.ok(Object.values(brief.people).every(s=>s && s.length>9));
    assert.ok(brief.dates.length>=2 && brief.terms.length>=3);
    for (const pair of [...brief.dates,...brief.terms]) assert.ok(pair.length===2 && pair.every(Boolean));
    assert.equal(ticketFromHash('#tickets/'+brief.id+'/summary')?.summary,true);
  });
  assert.match(briefs[0].dates.flat().join(' '),/1811–1816/);
  assert.match(briefs[0].terms.flat().join(' '),/Диглоссия/);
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

test('Seminar comparisons and scene titles are searchable in their dictionary form',()=>{
  assert.deepEqual(searchTickets('разновидности элегии','',[]).map(t=>t.id),[2,4,7,11,14]);
  assert.ok(searchTickets('Ограда монастырская','',[]).some(t=>t.id===16));
  assert.match(answerParts(4)[0].paragraphs.join(' '),/Монументальная историческая элегия/);
  assert.match(answerParts(11)[0].paragraphs.join(' '),/Семенко.*Бочаров/);
  assert.match(answerParts(14)[2].paragraphs.join(' '),/Вацуро/);
});

test('all 48 historical introductions are distinct, searchable and directly addressable', () => {
  assert.deepEqual(histories.map(h=>h.id), tickets.map(t=>t.id));
  assert.equal(new Set(histories.flatMap(h=>h.paragraphs)).size,2*tickets.length);
  for(const h of histories) {
    assert.ok(h.period && h.title && h.source && h.paragraphs.length===2);
    if(h.url) assert.match(h.url,/^https:\/\//);
    assert.equal(ticketFromHash('#tickets/'+h.id+'/history')?.target,'answer-history');
    assert.ok(searchTickets(h.title,'',[]).some(t=>t.id===h.id));
  }
  assert.ok(searchTickets('Лористона','',[]).some(t=>t.id===8));
  assert.doesNotMatch(JSON.stringify(histories), /drive\.google|docs\.google|file:\/\//);
});
