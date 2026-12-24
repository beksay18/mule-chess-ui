import { useState, useEffect, useCallback } from 'react';

const DARK_MODE_STORAGE_KEY = 'mule-chess:dark-mode';
const DARK_MODE_EVENT = 'mule-theme-mode-updated';

const DASHBOARD_ROUTE_PREFIXES = [
    '/dashboard',
    '/openings',
    '/middlegame',
    '/endgame',
    '/foundations',
    '/puzzles',
    '/gems',
    '/account',
    '/admin',
    '/user',
];

export function isDashboardRoute(pathname?: string): boolean {
    if (!pathname) return false;
    return DASHBOARD_ROUTE_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
}

export function syncDocumentColorScheme(isDark: boolean, pathname?: string): void {
    if (typeof document === 'undefined') return;
    const currentPath =
        pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
    const effectiveDark = isDark && isDashboardRoute(currentPath);
    const scheme = effectiveDark ? 'dark' : 'light';
    document.documentElement.setAttribute('data-color-scheme', scheme);
    document.documentElement.style.colorScheme = scheme;
}

export function loadAppDarkMode(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        return window.localStorage.getItem(DARK_MODE_STORAGE_KEY) === 'true';
    } catch {
        return false;
    }
}

// Sync immediately on module load (keeping public routes locked to light mode)
if (typeof window !== 'undefined') {
    syncDocumentColorScheme(loadAppDarkMode(), window.location.pathname);
}

export function setAppDarkMode(next: boolean): void {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(DARK_MODE_STORAGE_KEY, String(next));
    } catch {
        // Ignore storage restrictions
    }
    syncDocumentColorScheme(next, window.location.pathname);
    window.dispatchEvent(new Event(DARK_MODE_EVENT));
}

export function toggleAppDarkMode(): boolean {
    const next = !loadAppDarkMode();
    setAppDarkMode(next);
    return next;
}

export function useAppDarkMode(): {
    darkMode: boolean;
    setDarkMode: (next: boolean) => void;
    toggleDarkMode: () => void;
} {
    const [darkMode, setDarkModeState] = useState<boolean>(loadAppDarkMode);

    useEffect(() => {
        const sync = () => setDarkModeState(loadAppDarkMode());
        window.addEventListener(DARK_MODE_EVENT, sync);
        window.addEventListener('storage', sync);
        return () => {
            window.removeEventListener(DARK_MODE_EVENT, sync);
            window.removeEventListener('storage', sync);
        };
    }, []);

    const setDarkMode = useCallback((next: boolean) => {
        setAppDarkMode(next);
    }, []);

    const toggleDarkMode = useCallback(() => {
        toggleAppDarkMode();
    }, []);

    return { darkMode, setDarkMode, toggleDarkMode };
}
