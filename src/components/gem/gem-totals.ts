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
    chestGems: number;
    questGems: number;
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

export const PATH_CHEST_REWARD_GEMS = 25;

function claimedChestsKey(userId?: number): string {
    return `mule-chess:claimed-path-chests:${userId ?? 'guest'}`;
}

export function loadClaimedPathChests(userId?: number): Set<string> {
    try {
        const raw = window.localStorage.getItem(claimedChestsKey(userId));
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
    } catch {
        return new Set();
    }
}

export function claimPathChest(userId: number | undefined, chestId: string): {
    claimed: Set<string>;
    newlyClaimed: boolean;
} {
    const current = loadClaimedPathChests(userId);
    if (current.has(chestId)) {
        return { claimed: current, newlyClaimed: false };
    }
    current.add(chestId);
    try {
        window.localStorage.setItem(claimedChestsKey(userId), JSON.stringify(Array.from(current)));
    } catch {
        // Ignore storage restrictions
    }
    window.dispatchEvent(new Event('mule-gems-updated'));
    return { claimed: new Set(current), newlyClaimed: true };
}

export function clearClaimedPathChestsForCourse(
    userId: number | undefined,
    coursePrefix: string
): Set<string> {
    const current = loadClaimedPathChests(userId);
    const normalized = coursePrefix.toLowerCase();
    for (const id of Array.from(current)) {
        if (id.toLowerCase().startsWith(normalized)) {
            current.delete(id);
        }
    }
    try {
        window.localStorage.setItem(claimedChestsKey(userId), JSON.stringify(Array.from(current)));
    } catch {
        // Ignore storage restrictions
    }
    window.dispatchEvent(new Event('mule-gems-updated'));
    return new Set(current);
}

function completedMemoryReviewsKey(userId?: number): string {
    return `mule-chess:completed-memory-reviews:${userId ?? 'guest'}`;
}

export function loadCompletedMemoryReviews(userId?: number): Set<string> {
    try {
        const raw = window.localStorage.getItem(completedMemoryReviewsKey(userId));
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed)
            ? new Set(parsed.map((item) => String(item).toLowerCase()))
            : new Set();
    } catch {
        return new Set();
    }
}

export function markMemoryReviewCompleted(
    userId: number | undefined,
    reviewIds: string | string[]
): Set<string> {
    const ids = (Array.isArray(reviewIds) ? reviewIds : [reviewIds])
        .map((id) => id.trim().toLowerCase())
        .filter(Boolean);
    const current = loadCompletedMemoryReviews(userId);
    let changed = false;
    for (const id of ids) {
        if (!current.has(id)) {
            current.add(id);
            changed = true;
        }
    }
    if (!changed) return current;
    try {
        window.localStorage.setItem(
            completedMemoryReviewsKey(userId),
            JSON.stringify(Array.from(current))
        );
    } catch {
        // Ignore storage restrictions
    }
    window.dispatchEvent(new Event('mule-gems-updated'));
    return new Set(current);
}

export function clearCompletedMemoryReviewsForCourse(
    userId: number | undefined,
    coursePrefix: string
): Set<string> {
    const current = loadCompletedMemoryReviews(userId);
    const normalized = coursePrefix.toLowerCase();
    for (const id of Array.from(current)) {
        if (id.startsWith(normalized)) {
            current.delete(id);
        }
    }
    try {
        window.localStorage.setItem(
            completedMemoryReviewsKey(userId),
            JSON.stringify(Array.from(current))
        );
    } catch {
        // Ignore storage restrictions
    }
    window.dispatchEvent(new Event('mule-gems-updated'));
    return new Set(current);
}

function claimedQuestsKey(userId?: number): string {
    return `mule-chess:claimed-daily-quests:${userId ?? 'guest'}`;
}

export function loadClaimedDailyQuests(userId?: number): Record<string, number> {
    try {
        const raw = window.localStorage.getItem(claimedQuestsKey(userId));
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
    } catch {
        return {};
    }
}

export function claimDailyQuestReward(
    userId: number | undefined,
    questKey: string,
    rewardGems: number
): { claimed: Record<string, number>; newlyClaimed: boolean } {
    const current = loadClaimedDailyQuests(userId);
    if (current[questKey]) {
        return { claimed: current, newlyClaimed: false };
    }
    const next = { ...current, [questKey]: Math.max(1, Math.floor(rewardGems)) };
    try {
        window.localStorage.setItem(claimedQuestsKey(userId), JSON.stringify(next));
    } catch {
        // Ignore storage restrictions
    }
    window.dispatchEvent(new Event('mule-gems-updated'));
    return { claimed: next, newlyClaimed: true };
}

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

function courseLessonGemsKey(userId?: number): string {
    return `mule-chess:course-lesson-gems:${userId ?? 'guest'}`;
}

export function loadCourseLessonGemRewards(userId?: number): Record<string, number> {
    try {
        const raw = window.localStorage.getItem(courseLessonGemsKey(userId));
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return {};
        const result: Record<string, number> = {};
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
            const num = typeof v === 'number' ? Math.floor(v) : parseInt(String(v), 10);
            if (k && Number.isFinite(num) && num > 0) {
                result[k] = num;
            }
        }
        return result;
    } catch {
        return {};
    }
}

export function recordCourseLessonGemRewards(
    userId: number | undefined,
    rewards: Record<string, number>,
    overwrite = false
): void {
    const entries = Object.entries(rewards).filter(
        ([id, xp]) => Boolean(id) && Number.isFinite(xp) && Math.floor(xp) > 0
    );
    if (entries.length === 0) return;

    const current = loadCourseLessonGemRewards(userId);
    let changed = false;
    for (const [id, xp] of entries) {
        const normalized = Math.floor(xp);
        if (overwrite ? current[id] !== normalized : !current[id]) {
            current[id] = normalized;
            changed = true;
        }
    }
    if (!changed) return;

    try {
        window.localStorage.setItem(courseLessonGemsKey(userId), JSON.stringify(current));
    } catch {
        // Ignore storage restrictions
    }
    window.dispatchEvent(new Event('mule-gems-updated'));
}

function claimedCourseLessonGemsKey(userId?: number): string {
    return `mule-chess:claimed-course-lesson-gems:${userId ?? 'guest'}`;
}

export function buildClaimedLessonGemKey(courseKey: string, lessonId: string): string {
    return `${courseKey.trim().toLowerCase()}::${lessonId}`;
}

export function loadClaimedCourseLessonGems(userId?: number): Record<string, number> {
    try {
        const raw = window.localStorage.getItem(claimedCourseLessonGemsKey(userId));
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return {};
        const result: Record<string, number> = {};
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
            const num = typeof v === 'number' ? Math.floor(v) : parseInt(String(v), 10);
            if (k && Number.isFinite(num) && num > 0) {
                result[k] = num;
            }
        }
        return result;
    } catch {
        return {};
    }
}

export function loadClaimedLessonIdsForCourse(
    userId: number | undefined,
    courseKey: string
): Set<string> {
    const claimed = loadClaimedCourseLessonGems(userId);
    const prefix = `${courseKey.trim().toLowerCase()}::`;
    const ids = new Set<string>();
    for (const key of Object.keys(claimed)) {
        if (key.startsWith(prefix)) {
            ids.add(key.slice(prefix.length));
        }
    }
    return ids;
}

export function hasClaimedCourseLessonGems(
    userId: number | undefined,
    courseKey: string,
    lessonId: string
): boolean {
    const claimed = loadClaimedCourseLessonGems(userId);
    return Boolean(claimed[buildClaimedLessonGemKey(courseKey, lessonId)]);
}

/**
 * Permanently records one-time Mule Gem rewards for completed lessons in a course.
 * Survives course progress resets so players keep earned gems and cannot farm extra gems by resetting.
 */
export function claimCourseLessonGems(
    userId: number | undefined,
    courseKey: string,
    rewards: Record<string, number>
): void {
    const entries = Object.entries(rewards).filter(
        ([id, xp]) => Boolean(id) && Number.isFinite(xp) && Math.floor(xp) > 0
    );
    if (entries.length === 0) return;

    const current = loadClaimedCourseLessonGems(userId);
    let changed = false;
    for (const [lessonId, xp] of entries) {
        const compositeKey = buildClaimedLessonGemKey(courseKey, lessonId);
        if (!current[compositeKey]) {
            current[compositeKey] = Math.floor(xp);
            changed = true;
        }
    }
    if (!changed) return;

    try {
        window.localStorage.setItem(claimedCourseLessonGemsKey(userId), JSON.stringify(current));
    } catch {
        // Ignore storage restrictions
    }
    window.dispatchEvent(new Event('mule-gems-updated'));
}

function gemsForCourseLessonId(
    lessonId: string,
    recordedRewards: Record<string, number>
): number {
    const recorded = recordedRewards[lessonId];
    if (Number.isFinite(recorded) && recorded > 0) {
        return recorded;
    }
    const match = /-(\d+)$/.exec(lessonId);
    if (match && LESSON_INDEX_GEMS[match[1]]) {
        return LESSON_INDEX_GEMS[match[1]];
    }
    return 15;
}

const UNIT_UNLOCK_COST_GEMS = 22;

function countUnlockedTiersForUser(userId?: number): number {
    const uid = userId ?? 'guest';
    const prefix = `mule-chess:gem-unlocked-tiers:${uid}:`;
    let count = 0;
    try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
            const key = window.localStorage.key(i);
            if (!key || !key.startsWith(prefix)) continue;
            const raw = window.localStorage.getItem(key);
            if (!raw) continue;
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                count += parsed.length;
            }
        }
    } catch {
        // Ignore storage restrictions
    }
    return count;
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

    const recordedRewards = loadCourseLessonGemRewards(userId);
    const claimedLessonGems = loadClaimedCourseLessonGems(userId);
    const lessonGemMap = new Map<string, number>();
    for (const [compositeKey, gems] of Object.entries(claimedLessonGems)) {
        if (gems > 0) {
            lessonGemMap.set(compositeKey, gems);
        }
    }

    const prefixEntries: Array<{ prefix: string; courseType: string }> = [
        { prefix: `mule-chess:opening-progress:${uid}:`, courseType: 'opening' },
        { prefix: `mule-chess:middlegame-progress:${uid}:`, courseType: 'middlegame' },
        { prefix: `mule-chess:endgame-progress:${uid}:`, courseType: 'endgame' },
    ];
    try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
            const key = window.localStorage.key(i);
            if (!key) continue;
            const matched = prefixEntries.find((entry) => key.startsWith(entry.prefix));
            if (!matched) continue;
            const rest = key.slice(matched.prefix.length); // "<color>:<topic>"
            const courseKey = `${matched.courseType}:${rest}`.toLowerCase();
            const raw = window.localStorage.getItem(key);
            if (!raw) continue;
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                for (const id of parsed) {
                    const lessonId = String(id);
                    const compositeKey = `${courseKey}::${lessonId}`;
                    if (!lessonGemMap.has(compositeKey)) {
                        lessonGemMap.set(
                            compositeKey,
                            gemsForCourseLessonId(lessonId, recordedRewards)
                        );
                    }
                }
            }
        }
    } catch {
        // Ignore storage restrictions
    }

    let courseGems = 0;
    lessonGemMap.forEach((val) => {
        courseGems += val;
    });

    const chestGems = loadClaimedPathChests(userId).size * PATH_CHEST_REWARD_GEMS;
    const questGems = Object.values(loadClaimedDailyQuests(userId)).reduce(
        (sum, val) => sum + (Number.isFinite(val) && val > 0 ? val : 0),
        0
    );
    const foundationGems = Math.max(0, roadmapTotalXp || 0);
    const purchasedGems = loadPurchasedGems(userId);
    const totalEarned =
        learnGems + courseGems + chestGems + questGems + foundationGems + purchasedGems;
    let spentGems = loadSpentGems(userId);

    // Self-heal orphaned negative gem debt (e.g. spentGems left over from an earlier course reset)
    if (spentGems > totalEarned) {
        const activeTierSpend = countUnlockedTiersForUser(userId) * UNIT_UNLOCK_COST_GEMS;
        const healedSpent = Math.min(totalEarned, activeTierSpend);
        if (healedSpent !== spentGems) {
            spentGems = healedSpent;
            try {
                window.localStorage.setItem(spentGemsKey(userId), String(healedSpent));
            } catch {
                // Ignore storage restrictions
            }
            if (userId) {
                void saveGemWalletRemote({ spentGems: healedSpent, replace: true }).catch(
                    () => null
                );
            }
        }
    }

    return {
        totalGems: Math.max(0, totalEarned - spentGems),
        learnGems,
        courseGems,
        chestGems,
        questGems,
        foundationGems,
        purchasedGems,
        spentGems,
    };
}
