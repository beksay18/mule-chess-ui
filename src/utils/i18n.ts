import { useState, useEffect, useCallback } from 'react';

import { getCurrentUser, updateCurrentUserPerson } from 'src/api';
import { updatePersonalInfo } from 'src/api/profile';
import { isDashboardRoute } from 'src/utils/app-theme-mode';

export type AppLanguage = 'en' | 'es' | 'pt';

const LANGUAGE_STORAGE_KEY = 'mule-chess:language';
const LANGUAGE_EVENT = 'mule-language-updated';

export function normalizeAppLanguage(raw?: string | null): AppLanguage | null {
    if (!raw) return null;
    const lower = raw.trim().toLowerCase();
    if (lower === 'pt' || lower.startsWith('pt-')) return 'pt';
    if (lower === 'es' || lower.startsWith('es-')) return 'es';
    if (lower === 'en' || lower.startsWith('en-')) return 'en';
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
 * - If the browser's primary language is Portuguese (pt / pt-*), returns 'pt'
 * - If the browser's primary language is Spanish (es / es-*), returns 'es'
 * - For all other languages, defaults to 'en'
 */
export function detectBrowserLanguage(): AppLanguage {
    if (typeof navigator === 'undefined') return 'en';
    const primary =
        (Array.isArray(navigator.languages) && navigator.languages.length > 0
            ? navigator.languages[0]
            : navigator.language) || '';
    const lower = primary.trim().toLowerCase();
    if (lower.startsWith('pt')) return 'pt';
    if (lower.startsWith('es')) return 'es';
    return 'en';
}

export function loadSavedLanguage(): AppLanguage | null {
    if (typeof window === 'undefined') return null;
    try {
        return normalizeAppLanguage(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
    } catch {
        return null;
    }
}

export function resolveEffectiveLanguage(pathname?: string): AppLanguage {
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
        const accountPref = normalizeAppLanguage(user.person?.preferredLanguage);
        if (accountPref) {
            return accountPref;
        }
    }

    // Saved local preference (persists across public pages and sessions)
    const saved = loadSavedLanguage();
    if (saved) {
        return saved;
    }

    // Browser language default (Spanish if browser is Spanish, otherwise English)
    return detectBrowserLanguage();
}

export function syncDocumentLanguage(lang?: AppLanguage, pathname?: string): void {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang ?? resolveEffectiveLanguage(pathname);
}

if (typeof window !== 'undefined') {
    syncDocumentLanguage();
}

export function setAppLanguage(nextLang: AppLanguage): void {
    if (typeof window === 'undefined') return;
    const normalized: AppLanguage =
        nextLang === 'pt' ? 'pt' : nextLang === 'es' ? 'es' : 'en';
    try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
    } catch {
        // Ignore storage restrictions
    }

    const user = getCurrentUser();
    if (user && !isStaffRole(user.role)) {
        updateCurrentUserPerson({ preferredLanguage: normalized });
        void updatePersonalInfo(user.userId, { preferredLanguage: normalized }).catch(() => null);
    }

    syncDocumentLanguage(normalized);
    window.dispatchEvent(new Event(LANGUAGE_EVENT));
}

/**
 * Syncs a logged-in Player's server-saved preferredLanguage into localStorage
 * so public pages also remember their choice after reload or sign-out.
 */
export function syncStoredLanguageFromUser(): void {
    if (typeof window === 'undefined') return;
    const user = getCurrentUser();
    if (!user || isStaffRole(user.role)) {
        syncDocumentLanguage();
        return;
    }
    const serverPref = normalizeAppLanguage(user.person?.preferredLanguage);
    if (serverPref) {
        try {
            window.localStorage.setItem(LANGUAGE_STORAGE_KEY, serverPref);
        } catch {
            // Ignore storage restrictions
        }
    } else {
        // If user already chose a language on public pages before signing in, push it to their account
        const localPref = loadSavedLanguage();
        if (localPref) {
            updateCurrentUserPerson({ preferredLanguage: localPref });
            void updatePersonalInfo(user.userId, { preferredLanguage: localPref }).catch(() => null);
        }
    }
    syncDocumentLanguage();
    window.dispatchEvent(new Event(LANGUAGE_EVENT));
}

export function useAppLanguage(pathnameOverride?: string): {
    lang: AppLanguage;
    isEs: boolean;
    isPt: boolean;
    hasManualPreference: boolean;
    setLanguage: (next: AppLanguage) => void;
    pick: <T = string>(en: T, es: T, pt?: T) => T;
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
                    loadSavedLanguage() ||
                        normalizeAppLanguage(getCurrentUser()?.person?.preferredLanguage)
                )
            );
            syncDocumentLanguage(next, pathnameOverride);
        };
        refresh();
        window.addEventListener(LANGUAGE_EVENT, refresh);
        window.addEventListener('current-user-updated', refresh);
        window.addEventListener('storage', refresh);
        return () => {
            window.removeEventListener(LANGUAGE_EVENT, refresh);
            window.removeEventListener('current-user-updated', refresh);
            window.removeEventListener('storage', refresh);
        };
    }, [pathnameOverride]);

    const setLanguage = useCallback((next: AppLanguage) => {
        setAppLanguage(next);
    }, []);

    const pick = useCallback(
        <T = string>(en: T, es: T, pt?: T): T => {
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
        hasManualPreference,
        setLanguage,
        pick,
    };
}
