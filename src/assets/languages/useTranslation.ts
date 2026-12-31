import { useState, useEffect, useCallback } from 'react';

import enTranslations from './en-US/translations';
import esTranslations from './es-ES/translations';
import frTranslations from './fr-FR/translations';
import jaTranslations from './ja-JP/translations';
import koTranslations from './ko-KR/translations';
import ptTranslations from './pt-PT/translations';
import ruTranslations from './ru-RU/translations';
import {
  languageManager,
  type FullLanguageCode,
  LEGACY_LANGUAGE_EVENT,
  LANGUAGE_CHANGED_EVENT,
  type ShortLanguageCode,
} from './languageManager';

type TranslationBundle = Record<string, { translation: Record<string, string> }>;

const TRANSLATION_MAP: Record<FullLanguageCode, { bundle: TranslationBundle; langKey: FullLanguageCode }> = {
  'en-US': { bundle: enTranslations, langKey: 'en-US' },
  'es-ES': { bundle: esTranslations, langKey: 'es-ES' },
  'pt-PT': { bundle: ptTranslations, langKey: 'pt-PT' },
  'fr-FR': { bundle: frTranslations, langKey: 'fr-FR' },
  'ko-KR': { bundle: koTranslations, langKey: 'ko-KR' },
  'ja-JP': { bundle: jaTranslations, langKey: 'ja-JP' },
  'ru-RU': { bundle: ruTranslations, langKey: 'ru-RU' },
};

export type TranslationParams = Record<string, string | number | null | undefined>;

/**
 * Translates a static key outside React components (e.g., navigation config, utilities, toasts).
 */
export function translateKey(
  key: string,
  params?: TranslationParams,
  langOverride?: string
): string {
  const fullCode: FullLanguageCode = langOverride
    ? languageManager.mapLanguageCode(langOverride)
    : languageManager.getLanguage();

  const entry = TRANSLATION_MAP[fullCode] ?? TRANSLATION_MAP['en-US'];
  const fallback = TRANSLATION_MAP['en-US'].bundle['en-US']?.translation;

  let translation =
    entry.bundle[entry.langKey]?.translation?.[key] ??
    fallback?.[key] ??
    key;

  if (params) {
    Object.keys(params).forEach((paramKey) => {
      const raw = params[paramKey];
      const value = raw == null ? '' : String(raw);
      translation = translation.replace(new RegExp(`\\{\\{${paramKey}\\}\\}`, 'g'), value);
    });
  }

  return translation;
}

export const useTranslation = (pathnameOverride?: string) => {
  const [currentLanguage, setCurrentLanguage] = useState<FullLanguageCode>(() =>
    languageManager.getLanguage(pathnameOverride)
  );

  useEffect(() => {
    const syncLanguage = () => {
      const effective = languageManager.getLanguage(pathnameOverride);
      languageManager.syncDocumentLang(effective, pathnameOverride);
      setCurrentLanguage(effective);
    };

    syncLanguage();

    const handleLanguageChange = () => {
      syncLanguage();
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (
        !e.key ||
        e.key === 'preferred-language' ||
        e.key === 'selectedLanguage' ||
        e.key === 'mule-chess:language'
      ) {
        syncLanguage();
      }
    };

    const handleCustomLanguageChange = () => {
      syncLanguage();
    };

    languageManager.addListener(handleLanguageChange);
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener(LANGUAGE_CHANGED_EVENT, handleCustomLanguageChange as EventListener);
    window.addEventListener(LEGACY_LANGUAGE_EVENT, handleCustomLanguageChange);
    window.addEventListener('current-user-updated', handleCustomLanguageChange);

    return () => {
      languageManager.removeListener(handleLanguageChange);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener(LANGUAGE_CHANGED_EVENT, handleCustomLanguageChange as EventListener);
      window.removeEventListener(LEGACY_LANGUAGE_EVENT, handleCustomLanguageChange);
      window.removeEventListener('current-user-updated', handleCustomLanguageChange);
    };
  }, [pathnameOverride]);

  const changeLanguage = useCallback((langCode: string) => {
    languageManager.setLanguage(langCode);
  }, []);

  const t = useCallback(
    (key: string, params?: TranslationParams): string =>
      translateKey(key, params, currentLanguage),
    [currentLanguage]
  );

  const lang: ShortLanguageCode = languageManager.mapToShortCode(currentLanguage);

  return {
    t,
    currentLanguage,
    lang,
    isEs: lang === 'es',
    isPt: lang === 'pt',
    isFr: lang === 'fr',
    isKo: lang === 'ko',
    isJa: lang === 'ja',
    isRu: lang === 'ru',
    changeLanguage,
  };
};
