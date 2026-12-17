import { type CourseType, upsertCourseProgress } from 'src/api/course-progress';
import { addSpentGems } from './gem-totals';

export type TierLike = {
    meta: {
        id: string;
        name: string;
        isPro: boolean;
    };
    lessons: Array<{
        id: string;
        xpReward: number;
    }>;
};

export type TierUnlockState = {
    tierIdx: number;
    tierId: string;
    tierName: string;
    requiresPro: boolean;
    needsPro: boolean;
    /** Total gems required from previous tiers (e.g. Starter = 0, Beginner = 85, Novice = 170) */
    requiredGems: number;
    /** Gems earned so far in this course across previous tiers */
    earnedCourseGems: number;
    /** Additional gems still needed to meet this tier's gem threshold */
    missingGems: number;
    /** True if the player already unlocked this tier by spending Mule Gems */
    unlockedBySpend: boolean;
    /** True if this tier still requires gems (applies even to Pro users) */
    needsGems: boolean;
    /** Final lock status: requires BOTH Pro (for tierIdx > 0) AND Gems */
    isLocked: boolean;
    previousTierName: string | null;
    previousTierIdx: number;
};

function unlockedTiersKey(userId: number | undefined, courseKey: string): string {
    return `mule-chess:gem-unlocked-tiers:${userId ?? 'guest'}:${courseKey.toLowerCase()}`;
}

export function loadGemUnlockedTiers(
    userId: number | undefined,
    courseKey: string
): Set<string> {
    try {
        const raw = window.localStorage.getItem(unlockedTiersKey(userId, courseKey));
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
    } catch {
        return new Set();
    }
}

function parseCourseKey(
    courseKey: string
): { courseType: CourseType; color: 'w' | 'b'; topicName: string } | null {
    const firstSep = courseKey.indexOf(':');
    if (firstSep < 0) return null;
    const secondSep = courseKey.indexOf(':', firstSep + 1);
    if (secondSep < 0) return null;
    const rawType = courseKey.slice(0, firstSep).trim().toLowerCase();
    const rawColor = courseKey.slice(firstSep + 1, secondSep).trim().toLowerCase();
    const topicName = courseKey.slice(secondSep + 1).trim();
    if (
        (rawType !== 'opening' && rawType !== 'middlegame' && rawType !== 'endgame') ||
        (rawColor !== 'w' && rawColor !== 'b') ||
        !topicName
    ) {
        return null;
    }
    return { courseType: rawType, color: rawColor, topicName };
}

export function unlockTierWithGems(
    userId: number | undefined,
    courseKey: string,
    tierId: string,
    gemCost: number
): Set<string> {
    const current = loadGemUnlockedTiers(userId, courseKey);
    if (!current.has(tierId)) {
        current.add(tierId);
        try {
            window.localStorage.setItem(
                unlockedTiersKey(userId, courseKey),
                JSON.stringify(Array.from(current))
            );
        } catch {
            // Ignore storage restrictions
        }
        if (gemCost > 0) {
            addSpentGems(userId, gemCost);
        } else {
            window.dispatchEvent(new Event('mule-gems-updated'));
        }
        if (userId) {
            const parsed = parseCourseKey(courseKey);
            if (parsed) {
                void upsertCourseProgress({
                    courseType: parsed.courseType,
                    color: parsed.color,
                    topicName: parsed.topicName,
                    gemUnlockedTiers: Array.from(current),
                }).catch(() => null);
            }
        }
    }
    return new Set(current);
}

export function clearGemUnlockedTiers(
    userId: number | undefined,
    courseKey: string
): Set<string> {
    try {
        window.localStorage.removeItem(unlockedTiersKey(userId, courseKey));
    } catch {
        // Ignore storage restrictions
    }
    return new Set();
}

/**
 * Computes Pro + Mule Gem unlock requirements for a tier in a 10-tier course.
 *
 * - Tier 0 (Starter): Free, 0 gems required.
 * - Tier k (k >= 1, e.g. Beginner=1, Novice=2, ...):
 *   - Requires Pro (`tier.meta.isPro && !isPro`)
 *   - AND requires collecting the cumulative gems of all earlier tiers
 *     (Starter = 15 + 20 + 20 + 30 = 85 Gems to open Beginner,
 *      Starter + Beginner = 170 Gems to open Novice, etc.),
 *     even when the player has Pro.
 *   - Players can earn these gems by completing prior tiers OR unlock early
 *     by spending the missing Mule Gems from their balance.
 */
export function getTierUnlockState(
    tiers: TierLike[],
    tierIdx: number,
    completedIds: Set<string>,
    isPro: boolean,
    gemUnlockedTiers: Set<string>
): TierUnlockState {
    const tier = tiers[tierIdx] ?? tiers[0];
    const requiresPro = Boolean(tier?.meta.isPro);
    const needsPro = requiresPro && !isPro;

    let requiredGems = 0;
    let earnedCourseGems = 0;
    for (let i = 0; i < tierIdx; i += 1) {
        const prev = tiers[i];
        if (!prev) continue;
        for (const lesson of prev.lessons) {
            requiredGems += lesson.xpReward;
            if (completedIds.has(lesson.id)) {
                earnedCourseGems += lesson.xpReward;
            }
        }
    }

    const unlockedBySpend = tier ? gemUnlockedTiers.has(tier.meta.id) : false;
    const missingGems = tierIdx > 0 && !unlockedBySpend ? requiredGems : 0;
    const needsGems = tierIdx > 0 && !unlockedBySpend;

    return {
        tierIdx,
        tierId: tier?.meta.id ?? 'starter',
        tierName: tier?.meta.name ?? 'Starter',
        requiresPro,
        needsPro,
        requiredGems,
        earnedCourseGems,
        missingGems,
        unlockedBySpend,
        needsGems,
        isLocked: needsPro || needsGems,
        previousTierName: tierIdx > 0 ? tiers[tierIdx - 1]?.meta.name ?? 'Starter' : null,
        previousTierIdx: Math.max(0, tierIdx - 1),
    };
}
