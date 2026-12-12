import type { CurrentUser } from './auth';

const CHESS_COM_STORAGE_PREFIX = 'mule-chess:chesscom-user:';
const SUBSCRIPTION_STORAGE_PREFIX = 'mule-chess:plan:';

export const SessionStorage = {
    getJSONValue: (key: string): Record<string, unknown> =>
        JSON.parse(`${window.sessionStorage.getItem(key)}`),

    setJSONValue: (key: string, value: Record<string, unknown>): void =>
        window.sessionStorage.setItem(key, JSON.stringify(value)),

    removeItem: (key: string): void => window.sessionStorage.removeItem(key),

    clear: (): void => window.sessionStorage.clear(),
};

function readStoredChessComUsername(userId?: number): string {
    if (!userId) return '';
    try {
        return window.localStorage.getItem(`${CHESS_COM_STORAGE_PREFIX}${userId}`)?.trim() || '';
    } catch {
        return '';
    }
}

export function saveStoredChessComUsername(userId: number | undefined, username: string) {
    if (!userId) return;
    try {
        const clean = username.trim();
        if (clean) {
            window.localStorage.setItem(`${CHESS_COM_STORAGE_PREFIX}${userId}`, clean);
        } else {
            window.localStorage.removeItem(`${CHESS_COM_STORAGE_PREFIX}${userId}`);
        }
    } catch {
        // Ignore storage restrictions
    }
}

export const getCurrentUser = (): CurrentUser | null => {
    const raw = SessionStorage.getJSONValue('current-user');
    if (!raw) return null;
    const user = raw as unknown as CurrentUser;
    const fromServer = user.person?.chessComUsername?.trim();
    const fallback = readStoredChessComUsername(user.userId);
    const resolvedChessCom = fromServer || fallback || '';

    if (user.person && resolvedChessCom && !fromServer) {
        return {
            ...user,
            person: {
                ...user.person,
                chessComUsername: resolvedChessCom,
            },
        };
    }

    return user;
};

export function getEffectiveChessComUsername(user?: CurrentUser | null): string {
    const target = user ?? getCurrentUser();
    if (!target) return '';
    return (
        target.person?.chessComUsername?.trim() || readStoredChessComUsername(target.userId) || ''
    );
}

export function saveStoredSubscriptionPlan(userId: number | undefined, plan: 'FREE' | 'PRO') {
    if (!userId) return;
    try {
        window.localStorage.setItem(`${SUBSCRIPTION_STORAGE_PREFIX}${userId}`, plan);
    } catch {
        // Ignore storage restrictions
    }
}

export function isUserProSubscribed(user?: CurrentUser | null): boolean {
    const target = user ?? getCurrentUser();
    if (!target) return false;
    const serverPlan = target.person?.subscriptionPlan?.toUpperCase();
    if (serverPlan === 'PRO') return true;
    try {
        const stored = window.localStorage.getItem(`${SUBSCRIPTION_STORAGE_PREFIX}${target.userId}`);
        return stored === 'PRO';
    } catch {
        return false;
    }
}

export function updateCurrentUserPerson(personPatch: Partial<CurrentUser['person']>) {
    const current = getCurrentUser();
    if (!current) return;

    const nextPerson = {
        ...current.person,
        ...personPatch,
    };

    if (personPatch.chessComUsername !== undefined) {
        saveStoredChessComUsername(current.userId, personPatch.chessComUsername || '');
    }
    if (personPatch.subscriptionPlan !== undefined) {
        const normalized =
            personPatch.subscriptionPlan?.toUpperCase() === 'PRO' ? 'PRO' : 'FREE';
        saveStoredSubscriptionPlan(current.userId, normalized);
    }

    window.sessionStorage.setItem(
        'current-user',
        JSON.stringify({
            ...current,
            person: nextPerson,
        })
    );
    window.dispatchEvent(new Event('current-user-updated'));
}

export const logout = () => {
    SessionStorage.removeItem('access-token');
    SessionStorage.removeItem('current-user');
};
