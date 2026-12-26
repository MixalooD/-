import extra from '../data/examContext.json';
import { HISTORICAL_FIGURES } from '../data/figures';
import { TIMELINE_EVENTS } from '../data/timeline';
import type { HistoricalFigure, TimelineEvent, FigureCategory } from '../types/compendium';

export const courseEvents: TimelineEvent[] = [
  ...TIMELINE_EVENTS,
  ...extra.events.map(e => ({...e, era:'course' as const, lectureId:''})),
];
export const courseFigures: HistoricalFigure[] = [
  ...HISTORICAL_FIGURES,
  ...extra.people.map(p => ({...p, category:p.category as FigureCategory})),
];

const byEvent = new Map(courseEvents.map(e => [e.id, e]));
const byPerson = new Map(courseFigures.map(f => [f.id, f]));

export const context = extra.topics.map(t => ({
  ...t,
  figures: t.figures.map(key => byPerson.get(key)!),
  events: t.events.map(key => byEvent.get(key)!).sort((a,b) => a.year-b.year),
}));

export function ticketRefs(kind: 'events' | 'figures', id: string) {
  return extra.topics.filter(t => t[kind].includes(id)).map(t => t.id);
}

