import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'banner' | 'inline';
}

export function PWAInstallButton({
  variant = 'banner',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dismissedBanner, setDismissedBanner] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowIOSGuide(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (variant === 'banner') {
    if (dismissedBanner) {
      return null;
    }

    if (isInstallable) {
      return (
        <aside
          aria-label="Установка приложения"
          data-testid="pwa-install-banner"
          className="bg-[#F2EDE4] border-b border-[#D6CEBE] print:hidden"
        >
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#292524]">
              Установите «Словесность XIX» как приложение в Chrome — конспект
              будет открываться отдельным окном и работать офлайн.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={install}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-md transition-colors duration-150 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Установить приложение</span>
              </button>
              <button
                type="button"
                onClick={() => setDismissedBanner(true)}
                aria-label="Скрыть предложение установки"
                className="p-2 text-[#57534E] hover:text-[#1C1917] hover:bg-[#E6DFD3] rounded-md transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>
      );
    }

    if (isIOS) {
      return (
        <>
          <aside
            aria-label="Установка приложения на iOS"
            data-testid="pwa-install-banner"
            className="bg-[#F2EDE4] border-b border-[#D6CEBE] print:hidden"
          >
            <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#292524]">
                Добавьте «Словесность XIX» на экран «Домой» для быстрого
                офлайн-доступа.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(true)}
                  className="px-4 py-2 text-xs sm:text-sm font-medium text-[#1E3A8A] bg-white hover:bg-[#FBF9F5] border border-[#D6CEBE] rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Share className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Как установить на iOS</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedBanner(true)}
                  aria-label="Скрыть подсказку установки"
                  className="p-2 text-[#57534E] hover:text-[#1C1917] hover:bg-[#E6DFD3] rounded-md transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </aside>
          {showIOSGuide && (
            <IOSInstallGuideModal onClose={() => setShowIOSGuide(false)} />
          )}
        </>
      );
    }

    return null;
  }

  // Inline footer/utility button variant
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="px-3.5 py-1.5 text-xs font-medium text-[#1E3A8A] bg-[#F2EDE4] hover:bg-[#E6DFD3] border border-[#D6CEBE] rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Установить в Chrome</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="px-3.5 py-1.5 text-xs font-medium text-[#1E3A8A] bg-[#F2EDE4] hover:bg-[#E6DFD3] border border-[#D6CEBE] rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
        >
          <Share className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Установить на iOS</span>
        </button>
        {showIOSGuide && (
          <IOSInstallGuideModal onClose={() => setShowIOSGuide(false)} />
        )}
      </>
    );
  }

  return null;
}

function IOSInstallGuideModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4 print:hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-md bg-[#FBF9F5] border border-[#D6CEBE] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h3
            id="ios-install-title"
            className="font-editorial text-2xl font-semibold text-[#1C1917]"
          >
            Установка на iPhone и iPad
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть инструкцию"
            className="p-1.5 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <ol className="mt-4 space-y-2.5 text-sm text-[#292524] list-decimal pl-5 leading-relaxed">
          <li>
            Нажмите кнопку <strong>«Поделиться»</strong> на нижней панели
            Safari.
          </li>
          <li>
            Прокрутите меню вниз и выберите{' '}
            <strong>«На экран „Домой“»</strong>.
          </li>
          <li>
            Нажмите <strong>«Добавить»</strong> в правом верхнем углу.
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-md transition-colors cursor-pointer"
        >
          Понятно
        </button>
      </div>
    </div>
  );
}
