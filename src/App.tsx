import { useEffect, useState } from 'react';
import { LECTURES } from './data/lectures';
import { HISTORICAL_FIGURES } from './data/figures';
import { TIMELINE_EVENTS } from './data/timeline';
import type {
  AppSection,
  ExportOptions,
  MarginNote,
} from './types/compendium';
import { TopBar } from './components/TopBar';
import { Tickets } from './components/Tickets';
import { ticketFromHash, ticketSection } from './utils/tickets';
import { LectureReader } from './components/LectureReader';
import { FiguresRegistry } from './components/FiguresRegistry';
import { ChronologyView } from './components/ChronologyView';
import { ExportStudio } from './components/ExportStudio';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PWAUpdateBanner, PWAUpdateCenter } from './components/PWAUpdateCenter';
import { OfflineIndicator } from './components/OfflineIndicator';
import { usePWAUpdate } from './hooks/usePWAUpdate';

const NOTES_STORAGE_KEY = 'slovesnost_xix_margin_notes_v1';

const DEFAULT_NOTES: MarginNote[] = [
  {
    id: 'seed-note-1',
    lectureId: 'lecture-1',
    sectionTitle: '3.3. Триада переложений баллады «Ленора» Г. А. Бюргера',
    content:
      'Обратить внимание на контраст финалов: ропот Людмилы → гибель, смирение Светланы → пробуждение, народная прямота Ольги у Катенина.',
    createdAt: 'Архивная заметка',
  },
  {
    id: 'seed-note-2',
    lectureId: 'lecture-5',
    sectionTitle: '7.4. Петербургский период (1817–1820)',
    content:
      'Ключевое слово «пока» в послании «К Чаадаеву» отличает трезвый историзм Пушкина от риторики декабристов.',
    createdAt: 'Архивная заметка',
  },
];

function loadInitialNotes(): MarginNote[] {
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return DEFAULT_NOTES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_NOTES;
  } catch {
    return DEFAULT_NOTES;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('lectures');
  const [ticketId, setTicketId] = useState(1);
  const [returnTo, setReturnTo] = useState('');
  const [activeLectureId, setActiveLectureId] = useState<string>(LECTURES[0].id);
  const [figureSearchSeed, setFigureSearchSeed] = useState<string>('');
  useEffect(() => {
    function openRoute() {
      const route = ticketFromHash(location.hash);
      const origin = route?.number ? '#tickets/' + route.number : '';
      const target = route?.section && ticketSection(route.section);
      setReturnTo(target ? origin : '');
      if (route) setTicketId(route.number);
      if (target) {
        setActiveLectureId(target.lecture.id);
        setActiveSection('lectures');
      } else {
        const page = location.hash.slice(1);
        setActiveSection(route ? 'tickets' : page === 'figures' || page === 'chronology' || page === 'export' ? page : 'lectures');
        window.scrollTo({top: 0, behavior: 'instant'});
      }
    }
    openRoute();
    window.addEventListener('hashchange', openRoute);
    return () => window.removeEventListener('hashchange', openRoute);
  }, []);

  useEffect(() => {
    if (!returnTo || activeSection !== 'lectures') return;
    const route = ticketFromHash(location.hash);
    const target = route?.section && ticketSection(route.section);
    if (!target) return;
    let cancelled = false;
    const frame = requestAnimationFrame(async () => {
      await document.fonts.ready;
      if (!cancelled) document.getElementById(target.section.id)?.scrollIntoView({behavior: 'instant'});
    });
    return () => {cancelled = true; cancelAnimationFrame(frame)};
  }, [returnTo, activeSection, activeLectureId]);

  const navigate = (page: AppSection) => {
    const hash = page === 'tickets' ? '#tickets/' + ticketId : '#' + page;
    if (location.hash !== hash) location.hash = hash;
    else window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const { needRefresh } = usePWAUpdate();

  const [marginNotes, setMarginNotes] = useState<MarginNote[]>(loadInitialNotes);

  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    title: 'Конспект лекций: История русской литературы I половины XIX века',
    selectedLectureIds: LECTURES.map((l) => l.id),
    includeEditorialSupplements: true,
    includeMarginNotes: true,
    includeFiguresAppendix: true,
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        NOTES_STORAGE_KEY,
        JSON.stringify(marginNotes)
      );
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [marginNotes]);

  const handleAddNote = (
    lectureId: string,
    content: string,
    sectionTitle?: string
  ) => {
    const newNote: MarginNote = {
      id: `note-${Date.now()}`,
      lectureId,
      sectionTitle,
      content,
      createdAt: new Date().toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
    };
    setMarginNotes((prev) => [newNote, ...prev]);
  };

  const handleDeleteNote = (noteId: string) => {
    setMarginNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  const handleExportLecture = (lectureId: string) => {
    const lecture = LECTURES.find((l) => l.id === lectureId);
    setExportOptions((prev) => ({
      ...prev,
      title: lecture
        ? `Лекция ${lecture.number}. ${lecture.title}`
        : prev.title,
      selectedLectureIds: [lectureId],
    }));
    navigate('export');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToLecture = (lectureId: string) => {
    setActiveLectureId(lectureId);
    navigate('lectures');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspectFigure = (figureSortKey: string) => {
    setFigureSearchSeed(figureSortKey);
    navigate('figures');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickExport = () => {
    navigate('export');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917] print:bg-white">
      <TopBar
        activeSection={activeSection}
        onNavigate={(section) => {
          if (section === 'figures') {
            setFigureSearchSeed('');
          }
          navigate(section);
        }}
        onQuickExport={handleQuickExport}
        onOpenUpdateCenter={() => setUpdateModalOpen(true)}
        hasAppUpdate={needRefresh}
      />

      <PWAUpdateBanner />
      <PWAInstallButton variant="banner" />

      <main className="flex-1">
        {activeSection === 'tickets' && <Tickets number={ticketId} />}
        {activeSection === 'lectures' && returnTo && (
          <a href={returnTo} className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 rounded-md bg-[#1E3A8A] text-white shadow-md px-4 py-3 text-sm whitespace-nowrap print:hidden">← К вопросу № {ticketId}</a>
        )}
        {activeSection === 'lectures' && (
          <LectureReader
            lectures={LECTURES}
            figures={HISTORICAL_FIGURES}
            activeLectureId={activeLectureId}
            onSelectLecture={(id) => {
              if (returnTo) {
                history.replaceState(null, '', '#lectures');
                setReturnTo('');
              }
              setActiveLectureId(id);
            }}
            marginNotes={marginNotes}
            onAddNote={handleAddNote}
            onDeleteNote={handleDeleteNote}
            onExportLecture={handleExportLecture}
            onInspectFigure={handleInspectFigure}
          />
        )}

        {activeSection === 'figures' && (
          <FiguresRegistry
            key={figureSearchSeed || 'all-figures'}
            figures={HISTORICAL_FIGURES}
            lectures={LECTURES}
            initialSearch={figureSearchSeed}
            onJumpToLecture={handleJumpToLecture}
          />
        )}

        {activeSection === 'chronology' && (
          <ChronologyView
            events={TIMELINE_EVENTS}
            lectures={LECTURES}
            onJumpToLecture={handleJumpToLecture}
          />
        )}

        {activeSection === 'export' && (
          <ExportStudio
            lectures={LECTURES}
            figures={HISTORICAL_FIGURES}
            marginNotes={marginNotes}
            exportOptions={exportOptions}
            onUpdateExportOptions={setExportOptions}
          />
        )}
      </main>

      <footer className="border-t border-[#E6DFD3] bg-[#FBF9F5] py-6 print:hidden">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#57534E]">
          <p>
            Словесность XIX · Конспект лекций по истории русской литературы
            первой половины XIX века
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <PWAInstallButton variant="inline" />
            <button
              type="button"
              onClick={() => setUpdateModalOpen(true)}
              className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap cursor-pointer"
            >
              {needRefresh ? 'Установить обновление' : 'Обновления и установка'}
            </button>
            <p className="font-mono tabular-nums">
              Тетрадь (4, 8 сент.) · Лист «Южная лирика П.» · Записи № 86–103 · Вопросы № 20, 24, 25
            </p>
          </div>
        </div>
      </footer>

      <PWAUpdateCenter
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        lectureCount={LECTURES.length}
      />
      <OfflineIndicator />
    </div>
  );
}
