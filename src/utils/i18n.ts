import { useState, useEffect, useCallback } from 'react';

import { getCurrentUser } from 'src/api';
import {
  isStaffRole,
  languageManager,
  isManagerOnlyRoute,
  LEGACY_LANGUAGE_EVENT,
  type ShortLanguageCode,
  LANGUAGE_CHANGED_EVENT,
  normalizeShortLanguage,
  detectBrowserShortLanguage,
} from 'src/assets/languages/languageManager';

export type AppLanguage = ShortLanguageCode;

export { isStaffRole, isManagerOnlyRoute };

export function normalizeAppLanguage(raw?: string | null): AppLanguage | null {
  return normalizeShortLanguage(raw);
}

export function detectBrowserLanguage(): AppLanguage {
  return detectBrowserShortLanguage();
}

export function loadSavedLanguage(): AppLanguage | null {
  return languageManager.loadSavedShortLanguage();
}

export function resolveEffectiveLanguage(pathname?: string): AppLanguage {
  return languageManager.resolveEffectiveShortLanguage(pathname);
}

export function syncDocumentLanguage(lang?: AppLanguage, pathname?: string): void {
  const full = lang ? languageManager.mapLanguageCode(lang) : undefined;
  languageManager.syncDocumentLang(full, pathname);
}

export function setAppLanguage(nextLang: AppLanguage): void {
  languageManager.setLanguage(nextLang);
}

export function syncStoredLanguageFromUser(): void {
  languageManager.syncFromUser();
}

export function useAppLanguage(pathnameOverride?: string): {
  lang: AppLanguage;
  isEs: boolean;
  isPt: boolean;
  isFr: boolean;
  isKo: boolean;
  isJa: boolean;
  isRu: boolean;
  hasManualPreference: boolean;
  setLanguage: (next: AppLanguage) => void;
  pick: <T = string>(en: T, es: T, pt?: T, fr?: T) => T;
} {
  const [lang, setLangState] = useState<AppLanguage>(() =>
    resolveEffectiveLanguage(pathnameOverride)
  );
  const [hasManualPreference, setHasManualPreference] = useState<boolean>(() =>
    Boolean(loadSavedLanguage() || normalizeAppLanguage(getCurrentUser()?.person?.preferredLanguage))
  );

  useEffect(() => {
    const refresh = () => {
      const next = resolveEffectiveLanguage(pathnameOverride);
      setLangState(next);
      setHasManualPreference(
        Boolean(
          loadSavedLanguage() || normalizeAppLanguage(getCurrentUser()?.person?.preferredLanguage)
        )
      );
      syncDocumentLanguage(next, pathnameOverride);
    };

    refresh();
    languageManager.addListener(refresh);
    window.addEventListener(LEGACY_LANGUAGE_EVENT, refresh);
    window.addEventListener(LANGUAGE_CHANGED_EVENT, refresh as EventListener);
    window.addEventListener('current-user-updated', refresh);
    window.addEventListener('storage', refresh);

    return () => {
      languageManager.removeListener(refresh);
      window.removeEventListener(LEGACY_LANGUAGE_EVENT, refresh);
      window.removeEventListener(LANGUAGE_CHANGED_EVENT, refresh as EventListener);
      window.removeEventListener('current-user-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [pathnameOverride]);

  const setLanguage = useCallback((next: AppLanguage) => {
    setAppLanguage(next);
  }, []);

  const pick = useCallback(
    <T = string>(en: T, es: T, pt?: T, fr?: T): T => {
      if (lang === 'fr') return fr !== undefined ? fr : en;
      if (lang === 'pt') return pt !== undefined ? pt : en;
      if (lang === 'es') return es;
      return en;
    },
    [lang]
  );

  return {
    lang,
    isEs: lang === 'es',
    isPt: lang === 'pt',
    isFr: lang === 'fr',
    isKo: lang === 'ko',
    isJa: lang === 'ja',
    isRu: lang === 'ru',
    hasManualPreference,
    setLanguage,
    pick,
  };
}
