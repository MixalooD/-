import { useState } from 'react';
import { ArrowLeft, Menu, RefreshCw, X } from 'lucide-react';
import type { AppSection } from '../types/compendium';

interface TopBarProps {
  activeSection: AppSection;
  canBack:boolean;
  onNavigate: (section: AppSection) => void;
  onQuickExport: () => void;
  onOpenUpdateCenter: () => void;
  hasAppUpdate?: boolean;
}

const NAV_ITEMS: Array<{ id: AppSection; label: string }> = [
  { id: 'lectures', label: 'Лекции' },
  { id: 'tickets', label: 'Билеты' },
  { id: 'trainer', label: 'Тренажёр' },
  { id: 'figures', label: 'Персоналии' },
  { id: 'chronology', label: 'Хронология' },
  { id: 'export', label: 'Экспорт' },
];

export function TopBar({
  activeSection,
  canBack,
  onNavigate,
  onQuickExport,
  onOpenUpdateCenter,
  hasAppUpdate = false,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (section: AppSection) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FBF9F5] border-b border-[#E6DFD3] print:hidden">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 h-15 flex items-center justify-between gap-1 xl:gap-6">
        <div className="flex items-center gap-1 sm:gap-2">
        {canBack && <button type="button" aria-label="Назад" title="Назад" onClick={()=>{setMobileMenuOpen(false);history.back();}}
          className="grid place-items-center w-9 h-10 shrink-0 text-[#1E3A8A] hover:bg-[#F2EDE4] rounded-md cursor-pointer">
          <ArrowLeft size={20}/>
        </button>}
        <button
          type="button"
          onClick={() => handleSelect('lectures')}
          className="font-editorial text-[1.15rem] min-[380px]:text-xl sm:text-2xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] cursor-pointer"
        >
          Словесность XIX
        </button>

        </div>
        {/* Main navigation */}
        <nav
          aria-label="Основная навигация"
          className="hidden lg:flex items-center gap-3 xl:gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-1 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer border-b ${
                  isActive
                    ? 'text-[#1E3A8A] border-[#1E3A8A]'
                    : 'text-[#57534E] border-transparent hover:text-[#1C1917] hover:border-[#D6CEBE]'
                } focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: App update/install trigger + Export CTA + mobile menu */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenUpdateCenter}
            data-testid="topbar-update-btn"
            title="Проверить обновления и установить приложение"
            aria-label="Проверить обновления и установить приложение"
            className={`relative px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md border transition-colors duration-150 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
              hasAppUpdate
                ? 'bg-[#EEF2FF] text-[#1E3A8A] border-[#93C5FD] hover:bg-[#E0E7FF]'
                : 'bg-[#F2EDE4] text-[#292524] border-[#D6CEBE] hover:bg-[#E6DFD3] hover:text-[#1C1917]'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline lg:hidden xl:inline">
              {hasAppUpdate ? 'Обновить' : 'Обновления'}
            </span>
            {hasAppUpdate && (
              <span
                className="w-2 h-2 rounded-full bg-[#1E3A8A] shrink-0"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            type="button"
            onClick={onQuickExport}
            className="hidden sm:block px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            Экспорт / PDF
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Закрыть меню навигации' : 'Открыть меню навигации'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2.5 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#1C1917] hover:bg-[#F2EDE4] rounded-md transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Мобильная навигация"
          className="lg:hidden border-t border-[#E6DFD3] bg-[#FBF9F5] px-4 py-3 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full text-left px-3 py-2.5 min-h-[44px] text-sm font-medium rounded-md transition-colors ${
                  isActive
                    ? 'bg-[#F2EDE4] text-[#1E3A8A]'
                    : 'text-[#57534E] hover:bg-[#F2EDE4]/60 hover:text-[#1C1917]'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenUpdateCenter();
            }}
            className="mt-1 pt-2.5 border-t border-[#E6DFD3] w-full text-left px-3 py-2.5 min-h-[44px] text-sm font-medium text-[#1E3A8A] hover:bg-[#F2EDE4]/60 rounded-md transition-colors inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {hasAppUpdate
                ? 'Установить обновление'
                : 'Обновления и установка'}
            </span>
          </button>
        </nav>
      )}
    </header>
  );
}
