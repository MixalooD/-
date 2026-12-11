export type InstallActionMode = 'hidden' | 'native' | 'ios-guide' | 'none';

export type InstallPanelMode =
  | 'installed'
  | 'native'
  | 'ios-guide'
  | 'browser-guide';

export type PWAUpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'up-to-date'
  | 'offline'
  | 'error';

export interface UpdateStatusCopy {
  headline: string;
  detail: string;
  actionLabel: string;
  canApplyUpdate: boolean;
}

export function isIOSUserAgent(userAgent: string): boolean {
  return /iphone|ipad|ipod/i.test(userAgent);
}

export function isStandaloneDisplayMode(
  matchMediaStandalone: boolean,
  navigatorStandalone?: boolean
): boolean {
  return Boolean(matchMediaStandalone || navigatorStandalone === true);
}

export function resolveInstallActionMode(params: {
  isInstalled: boolean;
  hasDeferredPrompt: boolean;
  isIOS: boolean;
}): InstallActionMode {
  if (params.isInstalled) {
    return 'hidden';
  }
  if (params.hasDeferredPrompt) {
    return 'native';
  }
  if (params.isIOS) {
    return 'ios-guide';
  }
  return 'none';
}

export function resolveInstallPanelMode(params: {
  isInstalled: boolean;
  hasDeferredPrompt: boolean;
  isIOS: boolean;
}): InstallPanelMode {
  if (params.isInstalled) {
    return 'installed';
  }
  if (params.hasDeferredPrompt) {
    return 'native';
  }
  if (params.isIOS) {
    return 'ios-guide';
  }
  return 'browser-guide';
}

export function resolveUpdateStatusCopy(
  status: PWAUpdateStatus
): UpdateStatusCopy {
  switch (status) {
    case 'checking':
      return {
        headline: 'Проверяем наличие обновлений…',
        detail:
          'Сверяем локальный кэш конспекта с последней опубликованной версией.',
        actionLabel: 'Проверка…',
        canApplyUpdate: false,
      };
    case 'available':
      return {
        headline: 'Доступна новая версия конспекта',
        detail:
          'Обновление уже загружено в фоне. Нажмите «Установить обновление», чтобы применить новые материалы.',
        actionLabel: 'Установить обновление',
        canApplyUpdate: true,
      };
    case 'up-to-date':
      return {
        headline: 'Установлена актуальная версия',
        detail:
          'Новых обновлений не обнаружено. Конспект готов к чтению онлайн и без интернета.',
        actionLabel: 'Проверить ещё раз',
        canApplyUpdate: false,
      };
    case 'offline':
      return {
        headline: 'Нет подключения к сети',
        detail:
          'Проверка обновлений станет доступна после восстановления интернета. Сейчас открыта офлайн-копия.',
        actionLabel: 'Повторить проверку',
        canApplyUpdate: false,
      };
    case 'error':
      return {
        headline: 'Не удалось проверить обновления',
        detail:
          'Проверьте подключение к сети или обновите страницу вручную с сервера.',
        actionLabel: 'Повторить проверку',
        canApplyUpdate: false,
      };
    case 'idle':
    default:
      return {
        headline: 'Проверка обновлений конспекта',
        detail:
          'Убедитесь, что в браузере и установленном приложении открыты самые свежие лекции и правки.',
        actionLabel: 'Проверить обновления',
        canApplyUpdate: false,
      };
  }
}
