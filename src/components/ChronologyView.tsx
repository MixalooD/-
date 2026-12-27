import { useVisitValue } from '../utils/visits';
import { TicketLinks } from './TicketLinks';
import { useMemo } from 'react';
import type { Lecture, TimelineEra, TimelineEvent } from '../types/compendium';
import {
  BRONZE_HORSEMAN_INTERPRETATIONS,
  BYRON_VS_PUSHKIN,
  CAPTAINS_DAUGHTER_POLARITIES,
  LATE_PUSHKIN_SANCTUARIES,
  LENORA_TRIAD,
  LITTLE_TRAGEDIES_MODELS,
  PUSHKIN_PERIODIZATION,
} from '../data/timeline';
import { filterTimeline } from '../utils/lectureSearch';

interface ChronologyViewProps {
  events: TimelineEvent[];
  lectures: Lecture[];
  onJumpToLecture: (lectureId: string) => void;
}

const ERA_FILTERS: Array<{ id: TimelineEra | 'all'; label: string }> = [
  { id: 'all', label: 'Вся эпоха (1773–1880)' },
  { id: 'course', label: 'Дополнения к билетам' },
  { id: 'intro', label: 'Рубеж веков и спор о языке' },
  { id: 'ballad', label: 'Баллада и романтизм' },
  { id: 'salon', label: 'Литературный быт и Вяземский' },
  { id: 'decembrism', label: 'Декабризм' },
  { id: 'pushkin', label: 'Пушкинский путь' },
];

export function ChronologyView({
  events,
  lectures,
  onJumpToLecture,
}: ChronologyViewProps) {
  const [selectedEra, setSelectedEra] = useVisitValue<TimelineEra | 'all'>('era','all');

  const lectureMap = useMemo(() => {
    const map = new Map<string, Lecture>();
    for (const l of lectures) map.set(l.id, l);
    return map;
  }, [lectures]);

  const filteredEvents = useMemo(
    () => filterTimeline(events, selectedEra),
    [events, selectedEra]
  );

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-10 pb-20 space-y-16">
      {/* Header */}
      <header className="pb-6 border-b border-[#D6CEBE]">
        <p className="font-mono text-xs tracking-wider text-[#57534E] tabular-nums">
          1773–1880 · Хронология произведений, полемик и филологических сопоставлений
        </p>
        <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917]">
          Хронология эпохи и сравнительные схемы
        </h1>
        <p className="mt-2.5 text-sm text-[#57534E] max-w-2xl leading-relaxed">
          Ключевые даты литературного процесса от реформ начала XIX века до
          «Медного всадника», «Капитанской дочки» и Пушкинской речи, периодизация
          «трёх семилетий» А. С. Пушкина и опорные филологические схемы к экзамену.
        </p>
        <button type="button" className="mt-4 text-sm text-[#1E3A8A] hover:underline cursor-pointer"
          onClick={() => document.getElementById('timeline-heading')?.scrollIntoView()}>
          К ленте дат и билетам ↓
        </button>
      </header>

      {/* Section 1: Pushkin's Three Seven-Year Periods */}
      <section aria-labelledby="pushkin-periods-heading">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[#E6DFD3]">
          <h2
            id="pushkin-periods-heading"
            className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917]"
          >
            Периодизация «трёх семилетий» А. С. Пушкина
          </h2>
          <span className="text-xs text-[#57534E]">
            По концепции В. С. Непомнящего · Лекция VII
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {PUSHKIN_PERIODIZATION.map((item, idx) => (
            <div
              key={item.stage}
              className="p-5 bg-[#F2EDE4]/60 border border-[#E6DFD3] rounded-md flex flex-col justify-between"
            >
              <div>
                <p className="font-mono text-xs text-[#78350F] tabular-nums">
                  0{idx + 1} · {item.years}
                </p>
                <h3 className="mt-2 font-editorial text-2xl font-semibold text-[#1C1917]">
                  {item.stage}
                </h3>
                <p className="mt-1 text-xs font-medium text-[#1E3A8A]">
                  {item.question}
                </p>
                <p className="mt-3 text-sm text-[#292524] leading-relaxed">
                  {item.summary}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Comparative Philological Tables */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-10">
        {/* Triad of Lenora */}
        <div>
          <div className="pb-3 border-b border-[#E6DFD3] flex items-baseline justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
              Триада переложений «Леноры» Г. А. Бюргера
            </h2>
            <button
              type="button"
              onClick={() => onJumpToLecture('lecture-1')}
              className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap cursor-pointer"
            >
              К лекции III
            </button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#D6CEBE] text-xs font-mono text-[#57534E]">
                  <th className="py-2.5 pr-4 font-medium">Произведение</th>
                  <th className="py-2.5 pr-4 font-medium">Поэтика и стиль</th>
                  <th className="py-2.5 font-medium">Характер и финал</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD3]">
                {LENORA_TRIAD.map((row) => (
                  <tr key={row.work} className="align-top">
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-[#1C1917]">{row.work}</p>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        {row.author}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-[#292524] leading-relaxed">
                      {row.style}
                    </td>
                    <td className="py-3.5 text-[#292524] leading-relaxed">
                      <p>{row.heroine}</p>
                      <p className="mt-1 text-xs text-[#57534E]">{row.finale}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Byron vs Pushkin */}
        <div>
          <div className="pb-3 border-b border-[#E6DFD3] flex items-baseline justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
              Байрон и южные поэмы Пушкина
            </h2>
            <button
              type="button"
              onClick={() => onJumpToLecture('lecture-6')}
              className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap cursor-pointer"
            >
              К лекции VIII
            </button>
          </div>
          <p className="mt-2.5 text-xs text-[#57534E]">
            По труду В. М. Жирмунского «Байрон и Пушкин» (1924): три отступления
            Пушкина от байронического канона.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#D6CEBE] text-xs font-mono text-[#57534E]">
                  <th className="py-2.5 pr-4 font-medium">Критерий</th>
                  <th className="py-2.5 pr-4 font-medium">Дж. Г. Байрон</th>
                  <th className="py-2.5 font-medium">А. С. Пушкин</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD3]">
                {BYRON_VS_PUSHKIN.map((row) => (
                  <tr key={row.criterion} className="align-top">
                    <td className="py-3.5 pr-4 font-medium text-[#1C1917]">
                      {row.criterion}
                    </td>
                    <td className="py-3.5 pr-4 text-[#57534E] leading-relaxed">
                      {row.byron}
                    </td>
                    <td className="py-3.5 text-[#292524] leading-relaxed">
                      {row.pushkin}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 2b: Little Tragedies as Historical Models */}
      <section aria-labelledby="tragedies-models-heading">
        <div className="pb-3 border-b border-[#E6DFD3] flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2
              id="tragedies-models-heading"
              className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917]"
            >
              «Маленькие трагедии» как исторические модели
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              По концепции Н. В. Беляка и М. Н. Виролайнен: культурный эпос
              новоевропейской истории (исторический порядок отличается от
              привычного порядка цикла).
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs whitespace-nowrap">
            <button
              type="button"
              onClick={() => onJumpToLecture('lecture-7')}
              className="font-medium text-[#1E3A8A] hover:underline cursor-pointer"
            >
              К лекции IX
            </button>
            <span className="text-[#D6CEBE]" aria-hidden="true">
              /
            </span>
            <button
              type="button"
              onClick={() => onJumpToLecture('lecture-8')}
              className="font-medium text-[#1E3A8A] hover:underline cursor-pointer"
            >
              К лекции X
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#D6CEBE] text-xs font-mono text-[#57534E]">
                <th className="py-2.5 pr-4 font-medium">Истор. порядок</th>
                <th className="py-2.5 pr-4 font-medium">Трагедия</th>
                <th className="py-2.5 pr-4 font-medium">Историческая модель</th>
                <th className="py-2.5 font-medium">Столкновение начал</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD3]">
              {LITTLE_TRAGEDIES_MODELS.map((row) => (
                <tr key={row.play} className="align-top">
                  <td className="py-3.5 pr-4 font-mono text-xs text-[#78350F] tabular-nums whitespace-nowrap">
                    {row.historicalOrder} ·{' '}
                    <span className="text-[#57534E]">{row.cycleOrder}</span>
                  </td>
                  <td className="py-3.5 pr-4 font-semibold text-[#1C1917] whitespace-nowrap">
                    {row.play}
                  </td>
                  <td className="py-3.5 pr-4 font-medium text-[#1E3A8A]">
                    {row.model}
                  </td>
                  <td className="py-3.5 text-[#292524] leading-relaxed">
                    {row.conflict}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2c: Late Pushkin Comparative Tables (Lectures XI & XII) */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-10">
        {/* The Bronze Horseman */}
        <div>
          <div className="pb-3 border-b border-[#E6DFD3] flex items-baseline justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
              «Медный всадник»: интерпретации конфликта
            </h2>
            <button
              type="button"
              onClick={() => onJumpToLecture('lecture-9')}
              className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap cursor-pointer"
            >
              К лекции XI
            </button>
          </div>
          <p className="mt-2.5 text-xs text-[#57534E]">
            Экзаменационный вопрос № 20 · сопоставление подходов А. П. Платонова,
            А. Н. Архангельского, Б. М. Гаспарова и И. Л. Альми.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#D6CEBE] text-xs font-mono text-[#57534E]">
                  <th className="py-2.5 pr-4 font-medium">Аспект</th>
                  <th className="py-2.5 pr-4 font-medium">Исследователь</th>
                  <th className="py-2.5 font-medium">Ключевой тезис</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD3]">
                {BRONZE_HORSEMAN_INTERPRETATIONS.map((row) => (
                  <tr key={row.aspect} className="align-top">
                    <td className="py-3.5 pr-4 font-medium text-[#1C1917]">
                      {row.aspect}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs text-[#78350F] whitespace-nowrap">
                      {row.researcher}
                    </td>
                    <td className="py-3.5 text-[#292524] leading-relaxed">
                      {row.thesis}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* The Captain's Daughter */}
        <div>
          <div className="pb-3 border-b border-[#E6DFD3] flex items-baseline justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
              «Капитанская дочка»: два мира и два типа поведения
            </h2>
            <button
              type="button"
              onClick={() => onJumpToLecture('lecture-10')}
              className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap cursor-pointer"
            >
              К лекции XII
            </button>
          </div>
          <p className="mt-2.5 text-xs text-[#57534E]">
            Экзаменационный вопрос № 24 · по статье Ю. М. Лотмана «Идейная
            структура "Капитанской дочки"» (1962 / 1988).
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#D6CEBE] text-xs font-mono text-[#57534E]">
                  <th className="py-2.5 pr-4 font-medium">Уровень</th>
                  <th className="py-2.5 pr-4 font-medium">Дворянско-правовой мир</th>
                  <th className="py-2.5 font-medium">Народно-дарственный мир</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD3]">
                {CAPTAINS_DAUGHTER_POLARITIES.map((row) => (
                  <tr key={row.dimension} className="align-top">
                    <td className="py-3.5 pr-4 font-medium text-[#1C1917]">
                      {row.dimension}
                    </td>
                    <td className="py-3.5 pr-4 text-[#57534E] leading-relaxed">
                      {row.nobleWorld}
                    </td>
                    <td className="py-3.5 text-[#292524] leading-relaxed">
                      {row.folkWorld}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 2d: Late Pushkin Lyric Sanctuaries (Lecture XIII) */}
      <section aria-labelledby="late-lyric-heading">
        <div className="pb-3 border-b border-[#E6DFD3] flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2
              id="late-lyric-heading"
              className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917]"
            >
              Поздняя лирика Пушкина (1826–1836): тема поэта и духовные «святыни»
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              Экзаменационный вопрос № 25 · Семинар 3.1 («поэзия действительности»
              Л. Я. Гинзбург, онтологическая лирика Е. М. Таборисской и «Каменноостровский цикл» В. П. Старка).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onJumpToLecture('lecture-11')}
            className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap cursor-pointer"
          >
            К лекции XIII
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#D6CEBE] text-xs font-mono text-[#57534E]">
                <th className="py-2.5 pr-4 font-medium">Духовная опора</th>
                <th className="py-2.5 pr-4 font-medium">Ключевые тексты</th>
                <th className="py-2.5 font-medium">Философско-поэтический смысл</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD3]">
              {LATE_PUSHKIN_SANCTUARIES.map((row) => (
                <tr key={row.sanctuary} className="align-top">
                  <td className="py-3.5 pr-4 font-semibold text-[#1C1917] whitespace-nowrap">
                    {row.sanctuary}
                  </td>
                  <td className="py-3.5 pr-4 font-mono text-xs text-[#78350F] leading-relaxed">
                    {row.texts}
                  </td>
                  <td className="py-3.5 text-[#292524] leading-relaxed">
                    {row.meaning}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Filterable Chronological Archive */}
      <section aria-labelledby="timeline-heading">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E6DFD3]">
          <h2
            id="timeline-heading" style={{scrollMarginTop:100}}
            className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917]"
          >
            Хронологическая лента событий и текстов
          </h2>

          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-[#F2EDE4] rounded-md"
            role="tablist"
            aria-label="Фильтр хронологии по темам"
          >
            {ERA_FILTERS.map((era) => {
              const active = selectedEra === era.id;
              return (
                <button
                  key={era.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedEra(era.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {era.label}
                </button>
              );
            })}
          </div>
        </div>

        <ol className="mt-6 divide-y divide-[#E6DFD3] border-b border-[#D6CEBE]">
          {filteredEvents.map((event) => {
            const lecture = lectureMap.get(event.lectureId);
            return (
              <li
                key={event.id}
                className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline"
              >
                <div className="md:col-span-2">
                  <span className="font-mono text-sm font-medium text-[#78350F] tabular-nums">
                    {event.yearLabel}
                  </span>
                </div>

                <div className="md:col-span-7">
                  <h3 className="font-editorial text-xl font-semibold text-[#1C1917]">
                    {event.title}
                  </h3>
                  {event.author && (
                    <p className="mt-0.5 text-xs text-[#57534E]">
                      {event.author}
                    </p>
                  )}
                  <p className="mt-1.5 text-sm text-[#292524] leading-relaxed">
                    {event.description}
                  </p>
                </div>

                <div className="md:col-span-3 md:text-right">
                  {lecture && (
                    <button
                      type="button"
                      onClick={() => onJumpToLecture(lecture.id)}
                      className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Лекция {lecture.number} · {lecture.shortTitle}
                    </button>
                  )}
                  <TicketLinks kind="events" id={event.id}/>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
