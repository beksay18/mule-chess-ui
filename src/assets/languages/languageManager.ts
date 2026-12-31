import { getCurrentUser, updateCurrentUserPerson } from 'src/api';
import { updatePersonalInfo } from 'src/api/profile';
import { isDashboardRoute } from 'src/utils/app-theme-mode';

export type ShortLanguageCode = 'en' | 'es' | 'pt' | 'fr' | 'ko' | 'ja' | 'ru';
export type FullLanguageCode =
  | 'en-US'
  | 'es-ES'
  | 'pt-PT'
  | 'fr-FR'
  | 'ko-KR'
  | 'ja-JP'
  | 'ru-RU';

type LanguageListener = (language: FullLanguageCode) => void;

const PREFERRED_LANGUAGE_KEY = 'preferred-language';
const SELECTED_LANGUAGE_KEY = 'selectedLanguage';
const LEGACY_STORAGE_KEY = 'mule-chess:language';
export const LANGUAGE_CHANGED_EVENT = 'languageChanged';
export const LEGACY_LANGUAGE_EVENT = 'mule-language-updated';

export function normalizeShortLanguage(raw?: string | null): ShortLanguageCode | null {
  if (!raw) return null;
  const lower = raw.trim().toLowerCase();
  if (lower === 'ko' || lower.startsWith('ko-') || lower.startsWith('ko_')) return 'ko';
  if (lower === 'ja' || lower.startsWith('ja-') || lower.startsWith('ja_') || lower === 'jp') return 'ja';
  if (lower === 'ru' || lower.startsWith('ru-') || lower.startsWith('ru_')) return 'ru';
  if (lower === 'fr' || lower.startsWith('fr-') || lower.startsWith('fr_')) return 'fr';
  if (lower === 'pt' || lower.startsWith('pt-') || lower.startsWith('pt_')) return 'pt';
  if (lower === 'es' || lower.startsWith('es-') || lower.startsWith('es_')) return 'es';
  if (lower === 'en' || lower.startsWith('en-') || lower.startsWith('en_')) return 'en';
  return null;
}

export function isStaffRole(role?: string | null): boolean {
  const upper = (role || '').toUpperCase();
  return upper === 'ROLE_ADMIN' || upper === 'ROLE_MANAGER';
}

export function isManagerOnlyRoute(pathname?: string): boolean {
  if (!pathname) return false;
  return (
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/user' ||
    pathname.startsWith('/user/')
  );
}

/**
 * Detects default language from the browser:
 * - Korean browser (ko / ko-*) -> 'ko'
 * - Japanese browser (ja / ja-*) -> 'ja'
 * - Russian browser (ru / ru-*) -> 'ru'
 * - French browser (fr / fr-*) -> 'fr'
 * - Portuguese browser (pt / pt-*) -> 'pt'
 * - Spanish browser (es / es-*) -> 'es'
 * - All other browser languages -> 'en'
 */
export function detectBrowserShortLanguage(): ShortLanguageCode {
  if (typeof navigator === 'undefined') return 'en';
  const primary =
    (Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages[0]
      : navigator.language) || '';
  const lower = primary.trim().toLowerCase();
  if (lower.startsWith('ko')) return 'ko';
  if (lower.startsWith('ja')) return 'ja';
  if (lower.startsWith('ru')) return 'ru';
  if (lower.startsWith('fr')) return 'fr';
  if (lower.startsWith('pt')) return 'pt';
  if (lower.startsWith('es')) return 'es';
  return 'en';
}

class LanguageManager {
  private currentLanguage: FullLanguageCode;

  private listeners: LanguageListener[];

  constructor() {
    this.listeners = [];
    this.currentLanguage = this.resolveEffectiveFullLanguage();
    this.syncDocumentLang(this.currentLanguage);
  }

  /**
   * Maps short codes (en, es, pt, fr, ko, ja, ru) or regional variants
   * to canonical full locale codes (en-US, es-ES, pt-PT, fr-FR, ko-KR, ja-JP, ru-RU).
   */
  mapLanguageCode(code: string): FullLanguageCode {
    const short = normalizeShortLanguage(code);
    switch (short) {
      case 'ko':
        return 'ko-KR';
      case 'ja':
        return 'ja-JP';
      case 'ru':
        return 'ru-RU';
      case 'fr':
        return 'fr-FR';
      case 'es':
        return 'es-ES';
      case 'pt':
        return 'pt-PT';
      case 'en':
      default:
        return 'en-US';
    }
  }

  /**
   * Maps full codes (en-US, es-ES, pt-PT) to short codes (en, es, pt).
   */
  mapToShortCode(code: string): ShortLanguageCode {
    return normalizeShortLanguage(code) ?? 'en';
  }

  loadSavedShortLanguage(): ShortLanguageCode | null {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    try {
      return (
        normalizeShortLanguage(window.localStorage.getItem(PREFERRED_LANGUAGE_KEY)) ??
        normalizeShortLanguage(window.localStorage.getItem(LEGACY_STORAGE_KEY)) ??
        normalizeShortLanguage(window.localStorage.getItem(SELECTED_LANGUAGE_KEY))
      );
    } catch {
      return null;
    }
  }

  resolveEffectiveShortLanguage(pathname?: string): ShortLanguageCode {
    const currentPath =
      pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');

    // Manager / Admin routes are always English-only
    if (isManagerOnlyRoute(currentPath)) {
      return 'en';
    }

    const user = typeof window !== 'undefined' ? getCurrentUser() : null;
    const isStaff = isStaffRole(user?.role);

    // Manager / Admin View (all authenticated dashboard/account routes) remains English-only
    if (isStaff && isDashboardRoute(currentPath)) {
      return 'en';
    }

    // Logged-in Player's saved account preference takes top priority
    if (user && !isStaff) {
      const accountPref = normalizeShortLanguage(user.person?.preferredLanguage);
      if (accountPref) {
        return accountPref;
      }
    }

    // Saved local preference (persists across public pages and sessions)
    const saved = this.loadSavedShortLanguage();
    if (saved) {
      return saved;
    }

    // Browser default (Portuguese -> pt, Spanish -> es, otherwise en)
    return detectBrowserShortLanguage();
  }

  resolveEffectiveFullLanguage(pathname?: string): FullLanguageCode {
    return this.mapLanguageCode(this.resolveEffectiveShortLanguage(pathname));
  }

  getLanguage(pathname?: string): FullLanguageCode {
    const effective = this.resolveEffectiveFullLanguage(pathname);
    this.currentLanguage = effective;
    return effective;
  }

  getShortLanguageCode(pathname?: string): ShortLanguageCode {
    return this.mapToShortCode(this.getLanguage(pathname));
  }

  syncDocumentLang(lang?: FullLanguageCode, pathname?: string): void {
    if (typeof document === 'undefined') return;
    const effective = lang ?? this.resolveEffectiveFullLanguage(pathname);
    document.documentElement.lang = this.mapToShortCode(effective);
  }

  setLanguage(langCode: string, options?: { syncAccount?: boolean }): void {
    const fullCode = this.mapLanguageCode(langCode);
    const shortCode = this.mapToShortCode(fullCode);
    this.currentLanguage = fullCode;

    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(PREFERRED_LANGUAGE_KEY, shortCode);
        window.localStorage.setItem(SELECTED_LANGUAGE_KEY, fullCode);
        window.localStorage.setItem(LEGACY_STORAGE_KEY, shortCode);
      } catch {
        // Ignore storage restrictions
      }
    }

    const shouldSyncAccount = options?.syncAccount !== false;
    if (shouldSyncAccount && typeof window !== 'undefined') {
      const user = getCurrentUser();
      if (user && !isStaffRole(user.role)) {
        updateCurrentUserPerson({ preferredLanguage: shortCode });
        void updatePersonalInfo(user.userId, { preferredLanguage: shortCode }).catch(() => null);
      }
    }

    const effective = this.resolveEffectiveFullLanguage();
    this.currentLanguage = effective;
    this.syncDocumentLang(effective);
    this.notifyListeners();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(LANGUAGE_CHANGED_EVENT, {
          detail: { language: shortCode, fullLanguage: fullCode },
        })
      );
      window.dispatchEvent(new Event(LEGACY_LANGUAGE_EVENT));
    }
  }

  /**
   * Syncs a logged-in Player's server-saved preferredLanguage with localStorage
   * so public pages and Player View stay consistent across reloads and sign-outs.
   */
  syncFromUser(): void {
    if (typeof window === 'undefined') return;
    const user = getCurrentUser();
    if (!user || isStaffRole(user.role)) {
      const effective = this.resolveEffectiveFullLanguage();
      this.currentLanguage = effective;
      this.syncDocumentLang(effective);
      this.notifyListeners();
      return;
    }

    const serverPref = normalizeShortLanguage(user.person?.preferredLanguage);
    if (serverPref) {
      const fullCode = this.mapLanguageCode(serverPref);
      try {
        window.localStorage.setItem(PREFERRED_LANGUAGE_KEY, serverPref);
        window.localStorage.setItem(SELECTED_LANGUAGE_KEY, fullCode);
        window.localStorage.setItem(LEGACY_STORAGE_KEY, serverPref);
      } catch {
        // Ignore storage restrictions
      }
    } else {
      const localPref = this.loadSavedShortLanguage();
      if (localPref) {
        updateCurrentUserPerson({ preferredLanguage: localPref });
        void updatePersonalInfo(user.userId, { preferredLanguage: localPref }).catch(() => null);
      }
    }

    const effective = this.resolveEffectiveFullLanguage();
    this.currentLanguage = effective;
    this.syncDocumentLang(effective);
    this.notifyListeners();
    window.dispatchEvent(new Event(LEGACY_LANGUAGE_EVENT));
  }

  addListener(listener: LanguageListener): void {
    if (!this.listeners.includes(listener)) {
      this.listeners.push(listener);
    }
  }

  removeListener(listener: LanguageListener): void {
    this.listeners = this.listeners.filter((l) => l !== listener);
  }

  notifyListeners(): void {
    this.listeners.forEach((listener) => listener(this.currentLanguage));
  }
}

export const languageManager = new LanguageManager();
