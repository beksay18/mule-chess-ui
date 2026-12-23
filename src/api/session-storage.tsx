import type { CurrentUser } from './auth';

const CHESS_COM_STORAGE_PREFIX = 'mule-chess:chesscom-user:';
const LICHESS_STORAGE_PREFIX = 'mule-chess:lichess-user:';
const SUBSCRIPTION_STORAGE_PREFIX = 'mule-chess:plan:';
const BILLING_INTERVAL_STORAGE_PREFIX = 'mule-chess:interval:';
const SUBSCRIPTION_RENEWS_AT_STORAGE_PREFIX = 'mule-chess:renews-at:';
const SUBSCRIPTION_CANCEL_AT_PERIOD_END_STORAGE_PREFIX = 'mule-chess:cancel-at-period-end:';

function parseTimestampMs(value?: number | string | null): number | null {
    if (typeof value === 'number') {
        return Number.isFinite(value) && value > 0 ? value : null;
    }
    if (typeof value === 'string' && value.trim()) {
        const numeric = Number(value);
        if (Number.isFinite(numeric) && numeric > 0) return numeric;
        const parsed = Date.parse(value);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    }
    return null;
}

const AUTH_STORAGE_KEYS = ['access-token', 'current-user'] as const;

export const SessionStorage = {
    getJSONValue: (key: string): Record<string, unknown> | null => {
        try {
            let raw = window.localStorage.getItem(key);
            if (!raw) {
                raw = window.sessionStorage.getItem(key);
                if (raw) {
                    window.localStorage.setItem(key, raw);
                }
            }
            if (!raw) return null;
            return JSON.parse(raw) as Record<string, unknown>;
        } catch {
            return null;
        }
    },

    setJSONValue: (key: string, value: Record<string, unknown>): void => {
        const serialized = JSON.stringify(value);
        try {
            window.localStorage.setItem(key, serialized);
        } catch {
            // Fall back to sessionStorage if localStorage is restricted
        }
        try {
            window.sessionStorage.setItem(key, serialized);
        } catch {
            // Ignore storage restrictions
        }
    },

    removeItem: (key: string): void => {
        try {
            window.localStorage.removeItem(key);
        } catch {
            // Ignore storage restrictions
        }
        try {
            window.sessionStorage.removeItem(key);
        } catch {
            // Ignore storage restrictions
        }
    },

    clear: (): void => {
        for (const key of AUTH_STORAGE_KEYS) {
            SessionStorage.removeItem(key);
        }
    },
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

function readStoredLichessUsername(userId?: number): string {
    if (!userId) return '';
    try {
        return window.localStorage.getItem(`${LICHESS_STORAGE_PREFIX}${userId}`)?.trim() || '';
    } catch {
        return '';
    }
}

export function saveStoredLichessUsername(userId: number | undefined, username: string) {
    if (!userId) return;
    try {
        const clean = username.trim();
        if (clean) {
            window.localStorage.setItem(`${LICHESS_STORAGE_PREFIX}${userId}`, clean);
        } else {
            window.localStorage.removeItem(`${LICHESS_STORAGE_PREFIX}${userId}`);
        }
    } catch {
        // Ignore storage restrictions
    }
}

export const getCurrentUser = (): CurrentUser | null => {
    const raw = SessionStorage.getJSONValue('current-user');
    if (!raw) return null;
    const user = raw as unknown as CurrentUser;
    const fromServerChessCom = user.person?.chessComUsername?.trim();
    const fallbackChessCom = readStoredChessComUsername(user.userId);
    const resolvedChessCom = fromServerChessCom || fallbackChessCom || '';

    const fromServerLichess = user.person?.lichessUsername?.trim();
    const fallbackLichess = readStoredLichessUsername(user.userId);
    const resolvedLichess = fromServerLichess || fallbackLichess || '';

    const needsChessComPatch = Boolean(resolvedChessCom && !fromServerChessCom);
    const needsLichessPatch = Boolean(resolvedLichess && !fromServerLichess);

    if (user.person && (needsChessComPatch || needsLichessPatch)) {
        return {
            ...user,
            person: {
                ...user.person,
                ...(needsChessComPatch ? { chessComUsername: resolvedChessCom } : {}),
                ...(needsLichessPatch ? { lichessUsername: resolvedLichess } : {}),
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

export function getEffectiveLichessUsername(user?: CurrentUser | null): string {
    const target = user ?? getCurrentUser();
    if (!target) return '';
    return (
        target.person?.lichessUsername?.trim() || readStoredLichessUsername(target.userId) || ''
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

export function getStoredSubscriptionRenewsAt(user?: CurrentUser | null): number | null {
    const target = user ?? getCurrentUser();
    if (!target) return null;
    if (target.person?.subscriptionRenewsAt !== undefined) {
        return parseTimestampMs(target.person.subscriptionRenewsAt);
    }
    try {
        const stored = window.localStorage.getItem(
            `${SUBSCRIPTION_RENEWS_AT_STORAGE_PREFIX}${target.userId}`
        );
        return parseTimestampMs(stored);
    } catch {
        return null;
    }
}

export function isSubscriptionCancelAtPeriodEnd(user?: CurrentUser | null): boolean {
    const target = user ?? getCurrentUser();
    if (!target) return false;
    if (typeof target.person?.subscriptionCancelAtPeriodEnd === 'boolean') {
        return target.person.subscriptionCancelAtPeriodEnd;
    }
    try {
        return (
            window.localStorage.getItem(
                `${SUBSCRIPTION_CANCEL_AT_PERIOD_END_STORAGE_PREFIX}${target.userId}`
            ) === 'true'
        );
    } catch {
        return false;
    }
}

export function isUserProSubscribed(user?: CurrentUser | null): boolean {
    const target = user ?? getCurrentUser();
    if (!target) return false;
    const serverPlan = target.person?.subscriptionPlan?.toUpperCase();
    let isPro = serverPlan === 'PRO';
    if (!isPro && serverPlan !== 'FREE') {
        try {
            const stored = window.localStorage.getItem(`${SUBSCRIPTION_STORAGE_PREFIX}${target.userId}`);
            isPro = stored === 'PRO';
        } catch {
            isPro = false;
        }
    }
    if (!isPro) return false;
    if (isSubscriptionCancelAtPeriodEnd(target)) {
        const renewsAt = getStoredSubscriptionRenewsAt(target);
        if (renewsAt !== null && renewsAt <= Date.now()) {
            return false;
        }
    }
    return true;
}

export function getStoredBillingInterval(user?: CurrentUser | null): 'MONTHLY' | 'ANNUAL' {
    const target = user ?? getCurrentUser();
    if (!target) return 'MONTHLY';
    const serverInterval = target.person?.billingInterval?.toUpperCase();
    if (serverInterval === 'ANNUAL') return 'ANNUAL';
    try {
        const stored = window.localStorage.getItem(
            `${BILLING_INTERVAL_STORAGE_PREFIX}${target.userId}`
        );
        return stored === 'ANNUAL' ? 'ANNUAL' : 'MONTHLY';
    } catch {
        return 'MONTHLY';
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
    if (personPatch.lichessUsername !== undefined) {
        saveStoredLichessUsername(current.userId, personPatch.lichessUsername || '');
    }
    if (personPatch.subscriptionPlan !== undefined) {
        const normalized =
            personPatch.subscriptionPlan?.toUpperCase() === 'PRO' ? 'PRO' : 'FREE';
        saveStoredSubscriptionPlan(current.userId, normalized);
    }
    if (personPatch.billingInterval !== undefined) {
        try {
            if (personPatch.billingInterval) {
                window.localStorage.setItem(
                    `${BILLING_INTERVAL_STORAGE_PREFIX}${current.userId}`,
                    personPatch.billingInterval.toUpperCase()
                );
            } else {
                window.localStorage.removeItem(
                    `${BILLING_INTERVAL_STORAGE_PREFIX}${current.userId}`
                );
            }
        } catch {
            // Ignore storage restrictions
        }
    }
    if (personPatch.subscriptionRenewsAt !== undefined) {
        try {
            const ms = parseTimestampMs(personPatch.subscriptionRenewsAt);
            if (ms) {
                window.localStorage.setItem(
                    `${SUBSCRIPTION_RENEWS_AT_STORAGE_PREFIX}${current.userId}`,
                    String(ms)
                );
            } else {
                window.localStorage.removeItem(
                    `${SUBSCRIPTION_RENEWS_AT_STORAGE_PREFIX}${current.userId}`
                );
            }
        } catch {
            // Ignore storage restrictions
        }
    }
    if (personPatch.subscriptionCancelAtPeriodEnd !== undefined) {
        try {
            if (personPatch.subscriptionCancelAtPeriodEnd === null) {
                window.localStorage.removeItem(
                    `${SUBSCRIPTION_CANCEL_AT_PERIOD_END_STORAGE_PREFIX}${current.userId}`
                );
            } else {
                window.localStorage.setItem(
                    `${SUBSCRIPTION_CANCEL_AT_PERIOD_END_STORAGE_PREFIX}${current.userId}`,
                    String(Boolean(personPatch.subscriptionCancelAtPeriodEnd))
                );
            }
        } catch {
            // Ignore storage restrictions
        }
    }

    SessionStorage.setJSONValue('current-user', {
        ...current,
        person: nextPerson,
    } as unknown as Record<string, unknown>);
    window.dispatchEvent(new Event('current-user-updated'));
}

export const logout = () => {
    SessionStorage.removeItem('access-token');
    SessionStorage.removeItem('current-user');
};
