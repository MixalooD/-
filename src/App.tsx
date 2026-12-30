import { enterVisit, trackReading } from './utils/visits';
import { PersonCard } from './components/StudyCards';
import { useEffect, useLayoutEffect, useState } from 'react';
import { LECTURES } from './data/lectures';
import { courseFigures as HISTORICAL_FIGURES, courseEvents as TIMELINE_EVENTS } from './utils/examContext';
import type {
  AppSection,
  ExportOptions,
  MarginNote,
} from './types/compendium';
import { TopBar } from './components/TopBar';
import { Trainer } from './components/Trainer';
import { Tickets } from './components/Tickets';
import { isSessionPath, isSessionTicket, ticketFromHash, ticketHref, ticketSection, trainerHref } from './utils/tickets';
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
  const [person,setPerson]=useState('');
  const [entry,setEntry]=useState(enterVisit);
  useLayoutEffect(() => {
    const stop=trackReading();
    function openRoute(e?:HashChangeEvent) {
      const next=enterVisit();
      const route=ticketFromHash(location.hash);
      const target=route?.section ? ticketSection(route.section) : undefined;
      const page=location.hash.slice(1);
      const lecture=target?.lecture ?? LECTURES.find(l=>page==='lectures/'+l.number || l.sections.some(s=>s.id===page));
      if (lecture) setActiveLectureId(lecture.id);
      else if (!page || page==='lectures') setActiveLectureId(LECTURES[0].id);
      if (route) setTicketId(route.number);
      setReturnTo(target && route ? ticketHref(route.number, route.session) : '');
      setActiveSection(lecture ? 'lectures' : route ? 'tickets' : /^trainer(?:\/session)?(?:\/(?:run|[1-9]\d?))?$/.test(page) ? 'trainer' : page==='figures'||page==='chronology'||page==='export' ? page : 'lectures');
      setEntry(e ? next : {...next,restore:false});
      setPerson('');
    }
    openRoute();
    window.addEventListener('hashchange',openRoute);
    return ()=>{stop();window.removeEventListener('hashchange',openRoute)};
  },[]);
  useLayoutEffect(()=>{
    const {visit,restore}=entry;
    const route=ticketFromHash(visit.hash);
    const section=route?.section ? ticketSection(route.section)?.section.id : undefined;
    const anchor=section ?? route?.target ?? visit.hash.slice(1);
    const y=visit.y,railY=visit.rail;
    let cancelled=false;
    function position() {
      if(cancelled || location.hash!==visit.hash)return;
      const target=document.getElementById(anchor);
      if (restore) {
        window.scrollTo({top:y,behavior:'instant'});
        const rail=document.querySelector('[data-reading-rail]');
        if (rail && railY!==undefined) rail.scrollTop=railY;
      }
      else if (target && anchor) {
        if (route?.target) target.focus({preventScroll:true});
        target.scrollIntoView({behavior:'instant',block:'start'});
      } else window.scrollTo({top:0,behavior:'instant'});
    }
    if (restore && visit.open) {
      document.querySelectorAll<HTMLDetailsElement>('main details').forEach((el,i)=>{
        if(visit.open?.[i]!==undefined) el.open=visit.open[i];
      });
    }
    position();
    // A late font swap may change the anchor offset. Never rewind a reader
    // who has already started scrolling or opened a person card.
    const events=['pointerdown','touchstart','wheel','keydown'];
    const stop=()=>{ cancelled=true; };
    for(const type of events) window.addEventListener(type,stop,{passive:true,capture:true});
    const frame=requestAnimationFrame(()=>{document.fonts.ready.then(position);});
    return ()=>{
      stop();
      cancelAnimationFrame(frame);
      for(const type of events) window.removeEventListener(type,stop,true);
    };
  },[entry,activeSection,activeLectureId,ticketId]);
  function openHash(hash:string) {
    if(location.hash!==hash) location.hash=hash;
    else window.scrollTo({top:0,behavior:'instant'});
  }
  const jumpLecture=(id:string, sectionId?:string)=>{
    const lec=LECTURES.find(l=>l.id===id);
    if(lec) openHash(sectionId ? '#'+sectionId : '#lectures/'+lec.number);
  };
  const navigate=(page:AppSection)=>{
    const session = isSessionPath(location.hash);
    if(page==='lectures')jumpLecture(activeLectureId);
    else if(page==='tickets')openHash(session && !isSessionTicket(ticketId) ? '#tickets/session' : ticketHref(ticketId,session));
    else if(page==='trainer')openHash(trainerHref(session));
    else openHash('#'+page);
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

  };

  const handleQuickExport = () => {
    navigate('export');

  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917] print:bg-white">
      <TopBar
        activeSection={activeSection}
        onNavigate={navigate}
        canBack={entry.visit.depth>0}
        onQuickExport={handleQuickExport}
        onOpenUpdateCenter={() => setUpdateModalOpen(true)}
        hasAppUpdate={needRefresh}
      />

      <PWAUpdateBanner />
      <PWAInstallButton variant="banner" />

      {person && <PersonCard id={person} onClose={()=>setPerson('')}/>}
      <main key={entry.visit.key} className="flex-1">
        {activeSection === 'trainer' && <Trainer route={entry.visit.hash} onPerson={setPerson}/>}
        {activeSection === 'tickets' && <Tickets number={ticketId} onPerson={setPerson} />}
        {activeSection === 'lectures' && returnTo && (
          <a href={returnTo} onClick={e=>{ if(entry.visit.depth && history.state?.slovesnostVisit?.previous?.match(/^#tickets(?:\/session)?\/\d+(?:\/part\/\d+)?$/)) { e.preventDefault();history.back(); } }} className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 rounded-md bg-[#1E3A8A] text-white shadow-md px-4 py-3 text-sm whitespace-nowrap print:hidden">← К вопросу № {ticketId}</a>
        )}
        {activeSection === 'lectures' && (
          <LectureReader
            lectures={LECTURES}
            figures={HISTORICAL_FIGURES}
            activeLectureId={activeLectureId}
            onSelectLecture={jumpLecture}
            marginNotes={marginNotes}
            onAddNote={handleAddNote}
            onDeleteNote={handleDeleteNote}
            onExportLecture={handleExportLecture}
            onInspectFigure={setPerson}
          />
        )}

        {activeSection === 'figures' && (
          <FiguresRegistry
            figures={HISTORICAL_FIGURES}
            lectures={LECTURES}
            onJumpToLecture={jumpLecture}
          />
        )}

        {activeSection === 'chronology' && (
          <ChronologyView
            events={TIMELINE_EVENTS}
            lectures={LECTURES}
            onJumpToLecture={jumpLecture}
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
