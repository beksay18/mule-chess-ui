import { lazy, type ComponentType } from 'react';

const RELOAD_GUARD_KEY = 'mule-chess:chunk-reload-ts';
const RELOAD_COOLDOWN_MS = 15_000;

export function isDynamicImportError(error: unknown): boolean {
    if (!error) return false;
    const message =
        error instanceof Error
            ? `${error.name} ${error.message}`
            : typeof error === 'string'
              ? error
              : String(error);

    return (
        /Failed to fetch dynamically imported module/i.test(message) ||
        /Importing a module script failed/i.test(message) ||
        /error loading dynamically imported module/i.test(message) ||
        /Loading chunk [\d\w-]+ failed/i.test(message) ||
        /ChunkLoadError/i.test(message) ||
        /Unable to preload CSS/i.test(message)
    );
}

/**
 * Triggers a single safe page reload when a stale deployment chunk fails to load.
 * Returns true if a reload was initiated, or false if we already reloaded recently
 * (prevents infinite reload loops when offline).
 */
export function triggerChunkRecoveryReload(): boolean {
    try {
        const now = Date.now();
        const lastRaw = window.sessionStorage.getItem(RELOAD_GUARD_KEY);
        const lastTs = lastRaw ? Number(lastRaw) : 0;
        if (lastTs && now - lastTs < RELOAD_COOLDOWN_MS) {
            return false;
        }
        window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
    } catch {
        // If sessionStorage is blocked, avoid looping by still attempting reload once
    }

    window.location.reload();
    return true;
}

/**
 * Drop-in replacement for React.lazy() that recovers seamlessly from stale Vite chunks
 * after a new deployment by automatically reloading to fetch the latest index.html.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
    importer: () => Promise<{ default: T }>
) {
    return lazy(() =>
        importer().catch((err) => {
            if (isDynamicImportError(err) && triggerChunkRecoveryReload()) {
                // Keep Suspense fallback visible while the browser performs the reload
                return new Promise<{ default: T }>(() => {});
            }
            throw err;
        })
    );
}

/**
 * Registers Vite's built-in preload error listener so CSS/JS chunk mismatches
 * after a deployment recover automatically before React ever crashes.
 */
export function registerViteChunkErrorRecovery(): void {
    window.addEventListener('vite:preloadError', (event) => {
        if (triggerChunkRecoveryReload()) {
            event.preventDefault();
        }
    });
}
