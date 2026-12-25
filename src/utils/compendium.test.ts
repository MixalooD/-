import test from 'node:test';
import assert from 'node:assert/strict';
import { LECTURES } from '../data/lectures';
import { HISTORICAL_FIGURES } from '../data/figures';
import { TIMELINE_EVENTS } from '../data/timeline';
import {
  filterFigures,
  filterTimeline,
  parseInlineFormatting,
  searchLectures,
  stripInlineMarkers,
} from './lectureSearch';
import {
  buildExportBundle,
  buildExportFilename,
  buildMarkdownExport,
  buildPlainTextExport,
} from './exportBuilder';
import {
  isIOSUserAgent,
  isStandaloneDisplayMode,
  resolveInstallActionMode,
  resolveInstallPanelMode,
  resolveUpdateStatusCopy,
} from './pwaHelpers';

test('parseInlineFormatting splits bold, italic, and (доп!) tokens safely', () => {
  const tokens = parseInlineFormatting(
    'Филолог **С. С. Аверинцев** писал *«Ангел тишины»* (доп! из стихотворения «Мечта», 1834).'
  );
  assert.equal(tokens.some((t) => t.type === 'bold' && t.value === 'С. С. Аверинцев'), true);
  assert.equal(tokens.some((t) => t.type === 'italic' && t.value === '«Ангел тишины»'), true);
  assert.equal(
    tokens.some((t) => t.type === 'supplement' && t.value === '(доп! из стихотворения «Мечта», 1834)'),
    true
  );
});

test('stripInlineMarkers optionally removes editorial supplements', () => {
  const raw = 'Стихотворение **«Кассандра»** (1809, (доп!)) — *классический пример*.';
  const withSupplements = stripInlineMarkers(raw, true);
  const withoutSupplements = stripInlineMarkers(raw, false);
  assert.match(withSupplements, /\(доп!\)/);
  assert.equal(withoutSupplements.includes('доп!'), false);
  assert.equal(withoutSupplements.includes('**'), false);
});

test('searchLectures finds Cyrillic terms accurately across all 13 lectures', () => {
  assert.equal(LECTURES.length, 13);

  const introHits = searchLectures(LECTURES, 'диглоссии');
  assert.equal(introHits.length, 1);
  assert.equal(introHits[0].lectureId, 'lecture-intro-2');

  const hits = searchLectures(LECTURES, 'Тогенбург');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].lectureId, 'lecture-1');
  assert.ok(hits[0].matchCount >= 2);

  const southernHits = searchLectures(LECTURES, 'Погасло дневное светило');
  assert.equal(southernHits.length, 1);
  assert.equal(southernHits[0].lectureId, 'lecture-5');

  const pushkinHits = searchLectures(LECTURES, 'Алеко');
  assert.equal(pushkinHits.length, 1);
  assert.equal(pushkinHits[0].lectureId, 'lecture-6');

  const boldinoHits = searchLectures(LECTURES, 'Виролайнен');
  assert.ok(boldinoHits.some((h) => h.lectureId === 'lecture-7'));

  const tragediesHits = searchLectures(LECTURES, 'Сальери');
  assert.ok(tragediesHits.some((h) => h.lectureId === 'lecture-8'));

  const bronzeHorsemanHits = searchLectures(LECTURES, 'Архангельский');
  assert.equal(bronzeHorsemanHits.length, 1);
  assert.equal(bronzeHorsemanHits[0].lectureId, 'lecture-9');

  const captainsDaughterHits = searchLectures(LECTURES, 'Шванвич');
  assert.equal(captainsDaughterHits.length, 1);
  assert.equal(captainsDaughterHits[0].lectureId, 'lecture-10');

  const lateLyricHits = searchLectures(LECTURES, 'Пиндемонти');
  assert.equal(lateLyricHits.length, 1);
  assert.equal(lateLyricHits[0].lectureId, 'lecture-11');

  const emptyHits = searchLectures(LECTURES, '   ');
  assert.equal(emptyHits.length, 0);
});

test('filterFigures filters by category, Cyrillic query, and sorts reliably', () => {
  const decembrists = filterFigures(HISTORICAL_FIGURES, 'Пестель', 'decembrists_history', 'alpha');
  assert.equal(decembrists.length, 1);
  assert.equal(decembrists[0].id, 'pestel');

  const shishkov = filterFigures(HISTORICAL_FIGURES, 'Шишков', 'writers', 'alpha');
  assert.ok(shishkov.some((f) => f.id === 'shishkov'));

  const sedakova = filterFigures(HISTORICAL_FIGURES, 'Седакова', 'scholars', 'alpha');
  assert.equal(sedakova.length, 1);
  assert.equal(sedakova[0].id, 'sedakova');

  const petrunina = filterFigures(HISTORICAL_FIGURES, 'Петрунина', 'scholars', 'alpha');
  assert.equal(petrunina.length, 1);
  assert.equal(petrunina[0].fullName, 'Петрунина Нина Николаевна');
  assert.equal(petrunina[0].yearsLabel, '1932–2018');

  const almi = filterFigures(HISTORICAL_FIGURES, 'Альми', 'scholars', 'alpha');
  assert.equal(almi.length, 1);
  assert.equal(almi[0].yearsLabel, '1933–2016');

  const toibin = filterFigures(HISTORICAL_FIGURES, 'Тойбин', 'scholars', 'alpha');
  assert.equal(toibin.length, 1);
  assert.equal(toibin[0].fullName, 'Тойбин Иосиф Маркович');

  const taborisskaya = filterFigures(HISTORICAL_FIGURES, 'Таборисская', 'scholars', 'alpha');
  assert.equal(taborisskaya.length, 1);
  assert.equal(taborisskaya[0].fullName, 'Таборисская Евгения Михайловна');
  assert.equal(taborisskaya[0].yearsLabel, '1943–2014');

  const stark = filterFigures(HISTORICAL_FIGURES, 'Старк', 'scholars', 'alpha');
  assert.equal(stark.length, 1);
  assert.equal(stark[0].yearsLabel, '1945–2014');

  const sortedByBirth = filterFigures(HISTORICAL_FIGURES, '', 'all', 'birthYear');
  assert.equal(sortedByBirth[0].id, 'horace');
  assert.ok(sortedByBirth[0].birthYear < sortedByBirth[sortedByBirth.length - 1].birthYear);
});

test('filterTimeline filters by era and keeps chronological order', () => {
  const introEvents = filterTimeline(TIMELINE_EVENTS, 'intro');
  assert.ok(introEvents.length >= 6);
  for (let i = 1; i < introEvents.length; i += 1) {
    assert.ok(introEvents[i].year >= introEvents[i - 1].year);
  }

  const pushkinEvents = filterTimeline(TIMELINE_EVENTS, 'pushkin');
  assert.ok(pushkinEvents.length >= 8);
  for (let i = 1; i < pushkinEvents.length; i += 1) {
    assert.ok(pushkinEvents[i].year >= pushkinEvents[i - 1].year);
  }
});

test('buildMarkdownExport outputs structured markdown with optional supplements, notes, and figures', () => {
  const md = buildMarkdownExport(
    {
      title: 'Экспорт лекций',
      selectedLectureIds: ['lecture-2'],
      includeEditorialSupplements: true,
      includeMarginNotes: true,
      includeFiguresAppendix: true,
    },
    LECTURES,
    HISTORICAL_FIGURES,
    [
      {
        id: 'note-1',
        lectureId: 'lecture-2',
        sectionTitle: '2.1. Введение',
        content: 'Сопоставить кружки начала века.',
        createdAt: '23.11.2026',
      },
    ]
  );
  assert.match(md, /^# Экспорт лекций/);
  assert.match(md, /## ЛЕКЦИЯ 4\./);
  assert.match(md, /#### Личные заметки на полях/);
  assert.match(md, /Сопоставить кружки начала века\./);
  assert.match(md, /## Приложение\. Указатель персоналий и дат/);
});

test('buildPlainTextExport strips markdown formatting and optionally omits supplements', () => {
  const txt = buildPlainTextExport(
    {
      title: 'Чистый текст',
      selectedLectureIds: ['lecture-3'],
      includeEditorialSupplements: false,
      includeMarginNotes: false,
      includeFiguresAppendix: false,
    },
    LECTURES,
    HISTORICAL_FIGURES,
    []
  );
  assert.equal(txt.includes('**'), false);
  assert.equal(txt.includes('(доп!)'), false);
  assert.match(txt, /ЛЕКЦИЯ 5\./);
});

test('buildExportBundle calculates accurate stats and sorted figures for selected lectures', () => {
  const bundle = buildExportBundle(
    {
      title: 'Подборка двух лекций',
      selectedLectureIds: ['lecture-1', 'lecture-5'],
      includeEditorialSupplements: true,
      includeMarginNotes: true,
      includeFiguresAppendix: true,
    },
    LECTURES,
    HISTORICAL_FIGURES,
    [
      {
        id: 'note-a',
        lectureId: 'lecture-1',
        content: 'Сравнить Людмилу и Светлану.',
        createdAt: '23.11.2026',
      },
      {
        id: 'note-b',
        lectureId: 'lecture-6',
        content: 'Не должна попасть в выборку.',
        createdAt: '23.11.2026',
      },
    ]
  );
  assert.equal(bundle.stats.lectureCount, 2);
  assert.equal(bundle.stats.noteCount, 1);
  assert.ok(bundle.stats.sectionCount >= 6);
  assert.ok(bundle.stats.figureCount > 5);
  assert.ok(bundle.stats.wordCount > 200);
});

test('buildExportFilename creates clean Cyrillic-safe filenames', () => {
  assert.equal(
    buildExportFilename('Лекция 1: Баллады / Жуковский?', 'md'),
    'Лекция-1-Баллады-Жуковский.md'
  );
  assert.equal(buildExportFilename('   ', 'txt'), 'slovesnost-xix-konspekt.txt');
});

test('pwaHelpers accurately resolves install action modes and device detection', () => {
  assert.equal(isIOSUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), true);
  assert.equal(isIOSUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0'), false);

  assert.equal(isStandaloneDisplayMode(true, false), true);
  assert.equal(isStandaloneDisplayMode(false, true), true);
  assert.equal(isStandaloneDisplayMode(false, false), false);

  assert.equal(
    resolveInstallActionMode({ isInstalled: true, hasDeferredPrompt: true, isIOS: false }),
    'hidden'
  );
  assert.equal(
    resolveInstallActionMode({ isInstalled: false, hasDeferredPrompt: true, isIOS: false }),
    'native'
  );
  assert.equal(
    resolveInstallActionMode({ isInstalled: false, hasDeferredPrompt: false, isIOS: true }),
    'ios-guide'
  );
  assert.equal(
    resolveInstallActionMode({ isInstalled: false, hasDeferredPrompt: false, isIOS: false }),
    'none'
  );

  assert.equal(
    resolveInstallPanelMode({ isInstalled: true, hasDeferredPrompt: false, isIOS: false }),
    'installed'
  );
  assert.equal(
    resolveInstallPanelMode({ isInstalled: false, hasDeferredPrompt: true, isIOS: false }),
    'native'
  );
  assert.equal(
    resolveInstallPanelMode({ isInstalled: false, hasDeferredPrompt: false, isIOS: true }),
    'ios-guide'
  );
  assert.equal(
    resolveInstallPanelMode({ isInstalled: false, hasDeferredPrompt: false, isIOS: false }),
    'browser-guide'
  );

  assert.equal(resolveUpdateStatusCopy('available').canApplyUpdate, true);
  assert.match(resolveUpdateStatusCopy('available').actionLabel, /Установить обновление/);
  assert.equal(resolveUpdateStatusCopy('up-to-date').canApplyUpdate, false);
  assert.match(resolveUpdateStatusCopy('up-to-date').headline, /актуальная версия/i);
  assert.match(resolveUpdateStatusCopy('offline').headline, /Нет подключения/);
});
