import { lazy, type ComponentType } from 'react';

const RELOAD_GUARD_KEY = 'mule-chess:chunk-reload-ts';
const RELOAD_COOLDOWN_MS = 10_000;
const VERSION_CHECK_INTERVAL_MS = 120_000; // Check every 2 minutes while tab is visible
const VERSION_CHECK_THROTTLE_MS = 25_000; // Avoid redundant fetches on rapid focus/route events

const CURRENT_RELEASE = import.meta.env.VITE_APP_RELEASE || 'dev';

let pendingAppUpdate = false;
let lastVersionCheckAt = 0;
let inFlightVersionCheck: Promise<boolean> | null = null;
let recoveryRegistered = false;

export function isDynamicImportError(error: unknown): boolean {
    if (!error) return false;
    const message =
        error instanceof Error
            ? `${error.name} ${error.message}`
            : typeof error === 'string'
              ? error
              : typeof error === 'object' && 'message' in error
                ? String((error as { message?: unknown }).message ?? '')
                : String(error);

    return (
        /Failed to fetch dynamically imported module/i.test(message) ||
        /Importing a module script failed/i.test(message) ||
        /error loading dynamically imported module/i.test(message) ||
        /Failed to load module script/i.test(message) ||
        /disallowed MIME type/i.test(message) ||
        /Expected a JavaScript/i.test(message) ||
        /MIME type of "text\/html"/i.test(message) ||
        /Unexpected token ['"]?</i.test(message) ||
        /Loading chunk [\d\w-]+ failed/i.test(message) ||
        /ChunkLoadError/i.test(message) ||
        /Unable to preload CSS/i.test(message) ||
        /NetworkError when attempting to fetch resource/i.test(message) ||
        /^TypeError: Load failed$/i.test(message.trim())
    );
}

export function hasPendingAppUpdate(): boolean {
    return pendingAppUpdate;
}

/**
 * Checks `/version.json` (served with no-store) to detect whether a newer production
 * deployment is live while this browser tab remained open.
 */
export async function checkForNewDeployment(force = false): Promise<boolean> {
    if (CURRENT_RELEASE === 'dev') {
        return false;
    }
    if (pendingAppUpdate) {
        return true;
    }
    const now = Date.now();
    if (!force && now - lastVersionCheckAt < VERSION_CHECK_THROTTLE_MS) {
        return false;
    }
    if (inFlightVersionCheck) {
        return inFlightVersionCheck;
    }

    lastVersionCheckAt = now;
    inFlightVersionCheck = (async () => {
        try {
            const res = await fetch(`/version.json?t=${Date.now()}`, {
                cache: 'no-store',
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) return false;
            const contentType = res.headers.get('content-type') || '';
            if (!contentType.includes('application/json')) return false;
            const data = (await res.json()) as { release?: string };
            const serverRelease = typeof data?.release === 'string' ? data.release.trim() : '';
            if (serverRelease && serverRelease !== 'dev' && serverRelease !== CURRENT_RELEASE) {
                pendingAppUpdate = true;
                return true;
            }
            return false;
        } catch {
            return false;
        } finally {
            inFlightVersionCheck = null;
        }
    })();

    return inFlightVersionCheck;
}

/**
 * Triggers a single safe page reload (or full navigation to `targetUrl`) when a stale
 * deployment is detected or a chunk fails to load. Guarded by a short cooldown to
 * prevent infinite reload loops if the user is offline.
 */
export function triggerChunkRecoveryReload(targetUrl?: string): boolean {
    try {
        const now = Date.now();
        const lastRaw = window.sessionStorage.getItem(RELOAD_GUARD_KEY);
        const lastTs = lastRaw ? Number(lastRaw) : 0;
        if (lastTs && now - lastTs < RELOAD_COOLDOWN_MS) {
            return false;
        }
        window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
    } catch {
        // If sessionStorage is blocked, still attempt reload once
    }

    if (targetUrl) {
        window.location.assign(targetUrl);
    } else {
        window.location.reload();
    }
    return true;
}

/**
 * If a newer deployment has already been detected, performs a clean full browser navigation
 * to the destination route so the new `index.html` and fresh chunks are loaded seamlessly
 * without hitting any stale dynamic import error.
 */
export function navigateWithUpdateCheck(
    href: string,
    options?: { replace?: boolean }
): boolean {
    if (!pendingAppUpdate) return false;
    if (!href || /^(mailto:|tel:|javascript:)/i.test(href)) return false;

    try {
        const now = Date.now();
        window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
    } catch {
        // Ignore storage errors
    }

    if (options?.replace) {
        window.location.replace(href);
    } else {
        window.location.assign(href);
    }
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
        importer().catch(async (err) => {
            const isChunkFailure = isDynamicImportError(err) || (await checkForNewDeployment(true));
            if (isChunkFailure && triggerChunkRecoveryReload()) {
                // Keep Suspense fallback visible while the browser performs the reload
                return new Promise<{ default: T }>(() => {});
            }
            throw err;
        })
    );
}

/**
 * Registers global chunk/preload error recovery AND a proactive deployment version watcher
 * so tabs left open across deployments automatically transition to the latest build on
 * navigation without ever showing an error screen.
 */
export function registerViteChunkErrorRecovery(): void {
    if (recoveryRegistered) return;
    recoveryRegistered = true;

    window.addEventListener('vite:preloadError', (event) => {
        if (triggerChunkRecoveryReload()) {
            event.preventDefault();
        }
    });

    window.addEventListener('unhandledrejection', (event) => {
        if (isDynamicImportError(event.reason)) {
            if (triggerChunkRecoveryReload()) {
                event.preventDefault();
            }
        }
    });

    window.addEventListener(
        'error',
        (event) => {
            const target = event.target as HTMLElement | null;
            if (target && (target.tagName === 'SCRIPT' || target.tagName === 'LINK')) {
                const src =
                    (target as HTMLScriptElement).src ||
                    (target as HTMLLinkElement).href ||
                    '';
                if (src.includes('/assets/')) {
                    triggerChunkRecoveryReload();
                    return;
                }
            }
            if (isDynamicImportError(event.error ?? event.message)) {
                triggerChunkRecoveryReload();
            }
        },
        true
    );

    if (CURRENT_RELEASE !== 'dev') {
        const checkIfVisible = () => {
            if (document.visibilityState === 'visible') {
                void checkForNewDeployment();
            }
        };

        window.addEventListener('focus', checkIfVisible);
        window.addEventListener('online', checkIfVisible);
        document.addEventListener('visibilitychange', checkIfVisible);
        window.setInterval(checkIfVisible, VERSION_CHECK_INTERVAL_MS);
    }
}
