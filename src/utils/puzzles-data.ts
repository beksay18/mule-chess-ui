import { savePuzzleStateRemote } from 'src/api/course-progress';
import {
    UNITS_PER_TIER,
    type MateMotif,
    type MatePuzzle,
    type MateTierId,
    PUZZLES_PER_TIER,
    PUZZLES_PER_UNIT,
    MATE_PUZZLE_TIERS,
    type MateTierMeta,
    getDailyMatePuzzle,
    getMateTierPuzzles,
    getMateUnitPuzzles,
    TOTAL_MATE_PUZZLES,
    isPuzzleTierEnabled,
    applyPuzzleCmsConfig,
    getCustomPuzzleUnits,
    type CustomPuzzleUnit,
    verifyForcedMatePuzzle,
    getEffectiveMateTierMeta,
    getEffectiveHintCostGems,
    getTotalCustomPuzzleCount,
    getMatePuzzleByGlobalIndex,
    getCustomPuzzleByGlobalIndex,
} from './mate-puzzle-bank';

export {
    UNITS_PER_TIER,
    type MateMotif,
    type MatePuzzle,
    type MateTierId,
    PUZZLES_PER_TIER,
    PUZZLES_PER_UNIT,
    MATE_PUZZLE_TIERS,
    type MateTierMeta,
    getDailyMatePuzzle,
    getMateTierPuzzles,
    getMateUnitPuzzles,
    TOTAL_MATE_PUZZLES,
    isPuzzleTierEnabled,
    applyPuzzleCmsConfig,
    getCustomPuzzleUnits,
    type CustomPuzzleUnit,
    verifyForcedMatePuzzle,
    getEffectiveMateTierMeta,
    getEffectiveHintCostGems,
    getTotalCustomPuzzleCount,
    getMatePuzzleByGlobalIndex,
    getCustomPuzzleByGlobalIndex,
};

// ======================================================================
// Per-User Puzzle Rating, Streak & 5,000-Mate Mastery Persistence
// ======================================================================

export interface PuzzleProfileState {
    rating: number;
    peakRating: number;
    currentStreak: number;
    bestStreak: number;
    solvedIds: string[];
    solvedTodayDate: string;
    solvedTodayCount: number;
    dailySolvedDate: string | null;
    recentHistory: Array<{ puzzleId: string; solved: boolean; delta: number }>;
}

function getTodayKey(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getTodayDateString(): string {
    return getTodayKey();
}

export function getDailyPuzzle(): MatePuzzle {
    return getDailyMatePuzzle();
}

export function computeEloDelta(
    playerRating: number,
    puzzleRating: number,
    solvedCleanly: boolean
): number {
    const expected = 1 / (1 + 10 ** ((puzzleRating - playerRating) / 400));
    const k = 32;
    const actual = solvedCleanly ? 1 : 0;
    const raw = Math.round(k * (actual - expected));
    if (solvedCleanly) return Math.max(8, Math.min(28, raw));
    return Math.min(-6, Math.max(-20, raw));
}

function storageKey(userId: number | string | undefined): string {
    return `mule-chess:puzzles-state:${userId ?? 'guest'}`;
}

export function loadPuzzleState(userId: number | string | undefined): PuzzleProfileState {
    const today = getTodayKey();
    const defaults: PuzzleProfileState = {
        rating: 400,
        peakRating: 400,
        currentStreak: 0,
        bestStreak: 0,
        solvedIds: [],
        solvedTodayDate: today,
        solvedTodayCount: 0,
        dailySolvedDate: null,
        recentHistory: [],
    };
    try {
        const raw = window.localStorage.getItem(storageKey(userId));
        if (!raw) return defaults;
        const parsed = JSON.parse(raw) as Partial<PuzzleProfileState>;
        const sameDay = parsed.solvedTodayDate === today;
        return {
            rating: typeof parsed.rating === 'number' ? parsed.rating : 400,
            peakRating: typeof parsed.peakRating === 'number' ? parsed.peakRating : 400,
            currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
            bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
            solvedIds: Array.isArray(parsed.solvedIds) ? parsed.solvedIds.map(String) : [],
            solvedTodayDate: today,
            solvedTodayCount:
                sameDay && typeof parsed.solvedTodayCount === 'number'
                    ? parsed.solvedTodayCount
                    : 0,
            dailySolvedDate:
                typeof parsed.dailySolvedDate === 'string' ? parsed.dailySolvedDate : null,
            recentHistory: Array.isArray(parsed.recentHistory)
                ? parsed.recentHistory.slice(-12)
                : [],
        };
    } catch {
        return defaults;
    }
}

export function savePuzzleState(
    userId: number | string | undefined,
    state: PuzzleProfileState
): void {
    try {
        window.localStorage.setItem(storageKey(userId), JSON.stringify(state));
    } catch {
        // Ignore storage quota errors
    }
    window.dispatchEvent(new Event('mule-gems-updated'));
    if (userId) {
        void savePuzzleStateRemote(state)
            .then(() => {
                window.dispatchEvent(new Event('mule-streak-updated'));
            })
            .catch(() => null);
    }
}

export function isDailyPuzzleSolvedToday(state: PuzzleProfileState): boolean {
    return state.dailySolvedDate === getTodayKey();
}

/**
 * Counts how many of the 5,000 Mate puzzles the player has solved in a given tier (0..9).
 */
export function countSolvedInTier(solvedSet: Set<string>, tierIdx: number): number {
    const tier = MATE_PUZZLE_TIERS[tierIdx];
    if (!tier) return 0;
    let count = 0;
    const prefix = `m${tier.mateIn}-`;
    const minNum = tier.startIndex + 1;
    const maxNum = tier.startIndex + tier.count;
    solvedSet.forEach((id) => {
        if (!id.startsWith(prefix)) return;
        const num = parseInt(id.slice(prefix.length), 10);
        if (num >= minNum && num <= maxNum) count += 1;
    });
    return count;
}

/**
 * Counts how many puzzles are solved for each Mate depth (1..5), out of 1,000 each.
 */
export function countSolvedByMateDepth(solvedSet: Set<string>): Record<1 | 2 | 3 | 4 | 5, number> {
    const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    solvedSet.forEach((id) => {
        const match = /^m([1-5])-(\d+)$/.exec(id);
        if (!match) return;
        const depth = Number(match[1]) as 1 | 2 | 3 | 4 | 5;
        const num = Number(match[2]);
        if (num >= 1 && num <= TOTAL_MATE_PUZZLES) {
            counts[depth] += 1;
        }
    });
    return counts;
}
