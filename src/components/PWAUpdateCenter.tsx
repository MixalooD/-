import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  RefreshCw,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { usePWAUpdate } from '../hooks/usePWAUpdate';
import {
  resolveInstallPanelMode,
  resolveUpdateStatusCopy,
} from '../utils/pwaHelpers';

interface PWAUpdateCenterProps {
  isOpen: boolean;
  onClose: () => void;
  lectureCount: number;
}

export function PWAUpdateCenter({
  isOpen,
  onClose,
  lectureCount,
}: PWAUpdateCenterProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const {
    needRefresh,
    status,
    isApplying,
    lastCheckedAt,
    checkForUpdates,
    applyUpdate,
    forceReload,
  } = usePWAUpdate();
  const [installSuccess, setInstallSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const updateCopy = resolveUpdateStatusCopy(
    needRefresh ? 'available' : status
  );
  const installMode = resolveInstallPanelMode({
    isInstalled,
    hasDeferredPrompt: isInstallable,
    isIOS,
  });

  const handleInstallClick = async () => {
    const accepted = await install();
    if (accepted) {
      setInstallSuccess(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-update-center-title"
      data-testid="pwa-update-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4 print:hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-md bg-[#FBF9F5] border border-[#D6CEBE] p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E6DFD3]">
          <div>
            <p className="font-mono text-xs text-[#57534E] tabular-nums">
              Словесность XIX · {lectureCount} лекций
            </p>
            <h2
              id="pwa-update-center-title"
              className="mt-1 font-editorial text-2xl font-semibold text-[#1C1917]"
            >
              Обновления и установка
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно обновлений и установки"
            className="p-1.5 text-[#57534E] hover:text-[#1C1917] hover:bg-[#F2EDE4] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Section 1: Checking and Installing Updates */}
        <section className="py-5 border-b border-[#E6DFD3] space-y-3.5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 text-[#1E3A8A] shrink-0" aria-hidden="true">
              {status === 'offline' ? (
                <WifiOff className="w-4 h-4 text-[#78350F]" />
              ) : status === 'up-to-date' && !needRefresh ? (
                <CheckCircle2 className="w-4 h-4 text-[#166534]" />
              ) : (
                <RefreshCw
                  className={`w-4 h-4 ${status === 'checking' || isApplying ? 'animate-spin' : ''}`}
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-[#1C1917]">
                {updateCopy.headline}
              </h3>
              <p className="mt-1 text-xs text-[#57534E] leading-relaxed">
                {updateCopy.detail}
              </p>
              {lastCheckedAt && (
                <p className="mt-1.5 font-mono text-[11px] text-[#78716C] tabular-nums">
                  Последняя проверка: {lastCheckedAt}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {updateCopy.canApplyUpdate ? (
              <button
                type="button"
                onClick={applyUpdate}
                disabled={isApplying}
                data-testid="pwa-apply-update-btn"
                className="flex-1 py-2.5 px-4 text-xs sm:text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 rounded-md transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 shrink-0 ${isApplying ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {isApplying ? 'Обновляем…' : updateCopy.actionLabel}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={checkForUpdates}
                disabled={status === 'checking' || isApplying}
                data-testid="pwa-check-updates-btn"
                className="flex-1 py-2.5 px-4 text-xs sm:text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 rounded-md transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 shrink-0 ${status === 'checking' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{updateCopy.actionLabel}</span>
              </button>
            )}

            {(status === 'up-to-date' || status === 'error') && (
              <button
                type="button"
                onClick={forceReload}
                disabled={isApplying}
                className="py-2.5 px-3.5 text-xs font-medium text-[#292524] bg-[#F2EDE4] hover:bg-[#E6DFD3] border border-[#D6CEBE] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                Перезагрузить кэш
              </button>
            )}
          </div>
        </section>

        {/* Section 2: App Installation (PWA) */}
        <section className="pt-5 space-y-3.5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 text-[#1C1917] shrink-0" aria-hidden="true">
              {installMode === 'installed' || installSuccess ? (
                <CheckCircle2 className="w-4 h-4 text-[#166534]" />
              ) : installMode === 'ios-guide' ? (
                <Share className="w-4 h-4 text-[#1E3A8A]" />
              ) : (
                <Smartphone className="w-4 h-4 text-[#1E3A8A]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-[#1C1917]">
                {installMode === 'installed' || installSuccess
                  ? 'Приложение установлено'
                  : 'Установка приложения'}
              </h3>

              {installMode === 'installed' || installSuccess ? (
                <p className="mt-1 text-xs text-[#57534E] leading-relaxed">
                  «Словесность XIX» открыта как установленное приложение с
                  офлайн-доступом ко всем лекциям и заметкам.
                </p>
              ) : installMode === 'native' ? (
                <p className="mt-1 text-xs text-[#57534E] leading-relaxed">
                  Установите конспект на рабочий стол или экран телефона — он
                  будет открываться отдельным окном и работать без интернета.
                </p>
              ) : installMode === 'ios-guide' ? (
                <ol className="mt-2 space-y-1.5 text-xs text-[#292524] list-decimal pl-4 leading-relaxed">
                  <li>
                    Нажмите <strong>«Поделиться»</strong> на панели Safari.
                  </li>
                  <li>
                    Выберите <strong>«На экран „Домой“»</strong>.
                  </li>
                  <li>
                    Нажмите <strong>«Добавить»</strong> в правом верхнем углу.
                  </li>
                </ol>
              ) : (
                <ol className="mt-2 space-y-1.5 text-xs text-[#292524] list-decimal pl-4 leading-relaxed">
                  <li>
                    В Chrome на компьютере нажмите значок{' '}
                    <strong>установки</strong> в правой части адресной строки.
                  </li>
                  <li>
                    На телефоне откройте меню <strong>⋮</strong> и выберите{' '}
                    <strong>«Установить приложение»</strong> (или «Добавить на
                    главный экран»).
                  </li>
                </ol>
              )}
            </div>
          </div>

          {installMode === 'native' && !installSuccess && (
            <button
              type="button"
              onClick={handleInstallClick}
              data-testid="pwa-modal-install-btn"
              className="w-full py-2.5 px-4 text-xs sm:text-sm font-medium text-[#1E3A8A] bg-[#F2EDE4] hover:bg-[#E6DFD3] border border-[#D6CEBE] rounded-md transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Установить в Chrome</span>
            </button>
          )}
        </section>
      </div>
    </div>
  );
}

export function PWAUpdateBanner() {
  const { needRefresh, isApplying, applyUpdate } = usePWAUpdate();
  const [dismissed, setDismissed] = useState(false);

  if (!needRefresh || dismissed) {
    return null;
  }

  return (
    <aside
      aria-label="Доступно обновление приложения"
      data-testid="pwa-update-banner"
      className="bg-[#EEF2FF] border-b border-[#C7D2FE] print:hidden"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[#1E3A8A]">
          Вышла новая версия конспекта «Словесность XIX». Установите обновление,
          чтобы увидеть последние лекции и правки.
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={applyUpdate}
            disabled={isApplying}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 shrink-0 ${isApplying ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isApplying ? 'Обновляем…' : 'Установить обновление'}</span>
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Скрыть уведомление об обновлении"
            className="p-2 text-[#1E3A8A] hover:bg-[#E0E7FF] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
