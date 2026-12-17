import { saveGemWalletRemote } from 'src/api/course-progress';
import {
    LEARN_MODULES,
    getStageMaxGems,
    loadLearnProgress,
} from 'src/utils/learn-chess-data';

export type PlayerGemTotals = {
    totalGems: number;
    learnGems: number;
    courseGems: number;
    foundationGems: number;
    purchasedGems: number;
    spentGems: number;
};

const LESSON_INDEX_GEMS: Record<string, number> = {
    '1': 15,
    '2': 20,
    '3': 20,
    '4': 30,
};

function purchasedGemsKey(userId?: number): string {
    return `mule-chess:purchased-gems:${userId ?? 'guest'}`;
}

export function loadPurchasedGems(userId?: number): number {
    try {
        const raw = window.localStorage.getItem(purchasedGemsKey(userId));
        const val = raw ? parseInt(raw, 10) : 0;
        return Number.isFinite(val) && val > 0 ? val : 0;
    } catch {
        return 0;
    }
}

function spentGemsKey(userId?: number): string {
    return `mule-chess:spent-gems:${userId ?? 'guest'}`;
}

export function loadSpentGems(userId?: number): number {
    try {
        const raw = window.localStorage.getItem(spentGemsKey(userId));
        const val = raw ? parseInt(raw, 10) : 0;
        return Number.isFinite(val) && val > 0 ? val : 0;
    } catch {
        return 0;
    }
}

export function addSpentGems(userId: number | undefined, amount: number): number {
    const next = loadSpentGems(userId) + Math.max(0, Math.floor(amount));
    try {
        window.localStorage.setItem(spentGemsKey(userId), String(next));
    } catch {
        // Ignore storage restrictions
    }
    window.dispatchEvent(new Event('mule-gems-updated'));
    if (userId) {
        void saveGemWalletRemote({ spentGems: next }).catch(() => null);
    }
    return next;
}

export function addPurchasedGems(userId: number | undefined, amount: number): number {
    const next = loadPurchasedGems(userId) + Math.max(0, Math.floor(amount));
    try {
        window.localStorage.setItem(purchasedGemsKey(userId), String(next));
    } catch {
        // Ignore storage restrictions
    }
    window.dispatchEvent(new Event('mule-gems-updated'));
    if (userId) {
        void saveGemWalletRemote({ purchasedGems: next }).catch(() => null);
    }
    return next;
}

function gemsForCourseLessonId(lessonId: string): number {
    const match = /-(\d+)$/.exec(lessonId);
    if (match && LESSON_INDEX_GEMS[match[1]]) {
        return LESSON_INDEX_GEMS[match[1]];
    }
    return 15;
}

export function getPlayerGemTotals(
    userId?: number,
    roadmapTotalXp = 0
): PlayerGemTotals {
    const uid = userId ?? 'guest';

    let learnGems = 0;
    const learnProgress = loadLearnProgress(userId);
    for (const mod of LEARN_MODULES) {
        for (const stage of mod.stages) {
            const earned = Math.min(learnProgress[stage.id] || 0, getStageMaxGems(stage));
            if (earned > 0) {
                learnGems += earned;
            }
        }
    }

    let courseGems = 0;
    const prefixes = [
        `mule-chess:opening-progress:${uid}:`,
        `mule-chess:middlegame-progress:${uid}:`,
        `mule-chess:endgame-progress:${uid}:`,
    ];
    try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
            const key = window.localStorage.key(i);
            if (!key || !prefixes.some((prefix) => key.startsWith(prefix))) continue;
            const raw = window.localStorage.getItem(key);
            if (!raw) continue;
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                for (const id of parsed) {
                    courseGems += gemsForCourseLessonId(String(id));
                }
            }
        }
    } catch {
        // Ignore storage restrictions
    }

    const foundationGems = Math.max(0, roadmapTotalXp || 0);
    const purchasedGems = loadPurchasedGems(userId);
    const spentGems = loadSpentGems(userId);

    return {
        totalGems: Math.max(0, learnGems + courseGems + foundationGems + purchasedGems - spentGems),
        learnGems,
        courseGems,
        foundationGems,
        purchasedGems,
        spentGems,
    };
}
