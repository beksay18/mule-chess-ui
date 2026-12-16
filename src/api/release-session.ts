const RELEASE_KEY = 'app-release';

export function applyReleaseSession() {
    const current = import.meta.env.VITE_APP_RELEASE || 'dev';
    try {
        window.localStorage.setItem(RELEASE_KEY, current);
    } catch {
        // Ignore storage restrictions
    }
}
