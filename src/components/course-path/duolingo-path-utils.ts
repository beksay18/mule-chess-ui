import type { OpeningTierMeta, OpeningLessonItem } from 'src/utils/opening-curriculum';
import { PATH_CHEST_REWARD_GEMS } from 'src/components/gem';

export type DuolingoNodeType = 'theory' | 'drill' | 'chest' | 'boss' | 'review';

export type DuolingoNodeStatus = 'completed' | 'active' | 'available' | 'locked';

export interface DuolingoPathNode {
    id: string;
    type: DuolingoNodeType;
    status: DuolingoNodeStatus;
    title: string;
    subtitle: string;
    badgeLabel: string;
    ctaLabel: string;
    gemReward: number;
    moveCount?: number;
    previewFen?: string;
    eco?: string;
    bookRef?: string;
    keyIdea?: string;
    lesson?: OpeningLessonItem;
    bossDefeated?: boolean;
    /** Target mode when launching a lesson */
    launchMode?: 'explain' | 'training' | 'boss';
    /** Horizontal sine-curve offset in pixels */
    offsetX: number;
    /** 0..1 progress ring for the active node */
    ringProgress: number;
}

const DEFAULT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/**
 * Signature Duolingo S-curve horizontal offsets (in px) relative to the path center.
 * Alternates curve direction on even vs odd units for an organic winding journey.
 */
const S_CURVE_OFFSETS = [0, -68, -96, -24, 72, 92, 18];

export function getSCurveOffset(index: number, tierIdx: number): number {
    const raw = S_CURVE_OFFSETS[index % S_CURVE_OFFSETS.length];
    return tierIdx % 2 === 1 ? -raw : raw;
}

/**
 * Darkens a hex color to create Duolingo's tactile 3D bottom-bevel shadow.
 */
export function darkenHex(hex: string, amount = 0.24): string {
    const cleaned = hex.replace('#', '');
    if (cleaned.length !== 6) return '#0f172a';
    const r = Math.max(0, Math.round(parseInt(cleaned.slice(0, 2), 16) * (1 - amount)));
    const g = Math.max(0, Math.round(parseInt(cleaned.slice(2, 4), 16) * (1 - amount)));
    const b = Math.max(0, Math.round(parseInt(cleaned.slice(4, 6), 16) * (1 - amount)));
    return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Lightens a hex color slightly for glossy top specular highlights on 3D buttons.
 */
export function lightenHex(hex: string, amount = 0.16): string {
    const cleaned = hex.replace('#', '');
    if (cleaned.length !== 6) return hex;
    const baseR = parseInt(cleaned.slice(0, 2), 16);
    const baseG = parseInt(cleaned.slice(2, 4), 16);
    const baseB = parseInt(cleaned.slice(4, 6), 16);
    const r = Math.min(255, Math.round(baseR + (255 - baseR) * amount));
    const g = Math.min(255, Math.round(baseG + (255 - baseG) * amount));
    const b = Math.min(255, Math.round(baseB + (255 - baseB) * amount));
    return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const UNIT_TARGET_ELOS = [400, 600, 800, 1000, 1150, 1300, 1450, 1600, 1750, 1900];

export function getUnitTargetElo(tierIdx: number): number {
    return UNIT_TARGET_ELOS[Math.max(0, Math.min(tierIdx, UNIT_TARGET_ELOS.length - 1))] ?? 400;
}

/**
 * Computes a universal Duolingo Chess Mastery Rating (400 -> 1950 Elo)
 * earned purely from in-app lessons, boss crowns, and chests — identical for every player!
 */
export function computeCourseElo(params: {
    completedCount: number;
    totalLessons: number;
    bossDefeatedCount: number;
    claimedChestsCount?: number;
}): number {
    const { completedCount, totalLessons, bossDefeatedCount, claimedChestsCount = 0 } = params;
    const safeTotal = Math.max(1, totalLessons);
    const masteryRatio = Math.min(1, completedCount / safeTotal);
    return Math.min(
        2000,
        400 + Math.round(masteryRatio * 1400) + bossDefeatedCount * 25 + claimedChestsCount * 10
    );
}

/**
 * Builds the 6-node Duolingo Chess winding path for a tier/unit:
 *   1. ⭐ Theory Lesson (Learn by Doing)
 *   2. 🏋️ Tactical Drill (Best-Move Training)
 *   3. 🎁 Unit Treasure Chest (+25 Bonus Gems — unlocks after first 2 lessons!)
 *   4. ⭐ Sideline & Nuance Lesson
 *   5. 🏰 Boss Match vs Mule Mentor (Live Bot Match / Final Challenge)
 *   6. 🔄 Spaced Repetition Checkpoint (Memory Review)
 */
export function buildDuolingoUnitNodes(params: {
    courseKey: string;
    tier: OpeningTierMeta;
    tierIdx: number;
    lessons: OpeningLessonItem[];
    completedIds: Set<string>;
    bossDefeatedIds: Set<string>;
    claimedChests: Set<string>;
    isTierLocked: boolean;
    supportsBossBattle: boolean;
    srsDueCount: number;
}): DuolingoPathNode[] {
    const {
        courseKey,
        tier,
        tierIdx,
        lessons,
        completedIds,
        bossDefeatedIds,
        claimedChests,
        isTierLocked,
        supportsBossBattle,
        srsDueCount,
    } = params;

    const getPreviewFen = (lesson: OpeningLessonItem): string => {
        const nonPlan = (lesson.walkthrough ?? []).filter((w) => !w.isPlanStep);
        return (
            nonPlan[nonPlan.length - 1]?.afterFen ??
            lesson.steps[lesson.steps.length - 1]?.fen ??
            DEFAULT_FEN
        );
    };

    const cleanSub = (sub: string) => sub.replace(/\s*·\s*Moves?\s*[\d–-]+$/i, '').trim();

    const nodes: DuolingoPathNode[] = [];
    let foundActive = false;

    const lessonCountDone = lessons.filter((l) => completedIds.has(l.id)).length;
    const chestId = `${courseKey}:${tier.id}:chest`;
    const chestClaimed = claimedChests.has(chestId);
    const chestReady = !isTierLocked && lessonCountDone >= Math.min(2, lessons.length);

    lessons.forEach((lesson, idx) => {
        // Insert Treasure Chest after the 2nd lesson (just like Duolingo's mid-unit chest!)
        if (idx === 2) {
            let chestStatus: DuolingoNodeStatus = 'locked';
            if (isTierLocked) {
                chestStatus = 'locked';
            } else if (chestClaimed) {
                chestStatus = 'completed';
            } else if (chestReady) {
                chestStatus = !foundActive ? 'active' : 'available';
                if (!foundActive) foundActive = true;
            }

            nodes.push({
                id: chestId,
                type: 'chest',
                status: chestStatus,
                title: `${tier.name} Treasure Chest`,
                subtitle: chestClaimed
                    ? `Opened! You collected +${PATH_CHEST_REWARD_GEMS} bonus Mule Gems.`
                    : chestReady
                      ? `Milestone reached! Open this chest to claim +${PATH_CHEST_REWARD_GEMS} Mule Gems.`
                      : 'Complete the first 2 lessons in this unit to unlock this bonus Gem chest.',
                badgeLabel: chestClaimed ? 'Claimed' : 'Unit Reward',
                ctaLabel: chestClaimed
                    ? 'Chest Opened'
                    : chestReady
                      ? `Open Chest · +${PATH_CHEST_REWARD_GEMS} Gems`
                      : 'Complete 2 Lessons First',
                gemReward: PATH_CHEST_REWARD_GEMS,
                offsetX: getSCurveOffset(nodes.length, tierIdx),
                ringProgress: chestClaimed ? 1 : chestReady ? 1 : lessonCountDone / 2,
            });
        }

        const isDone = !isTierLocked && completedIds.has(lesson.id);
        const isBoss = lesson.kind === 'boss';
        const isDrill = lesson.kind === 'drill';
        const nodeType: DuolingoNodeType = isBoss ? 'boss' : isDrill ? 'drill' : 'theory';
        const launchMode: 'explain' | 'training' | 'boss' = isBoss
            ? supportsBossBattle
                ? 'boss'
                : 'training'
            : isDrill
              ? 'training'
              : 'explain';

        let status: DuolingoNodeStatus;
        if (isTierLocked) {
            status = 'locked';
        } else if (isDone) {
            status = 'completed';
        } else if (!foundActive) {
            status = 'active';
            foundActive = true;
        } else {
            status = 'available';
        }

        const bossDefeated = bossDefeatedIds.has(lesson.id);
        const badgeLabel = isBoss
            ? supportsBossBattle
                ? 'Boss Match'
                : 'Unit Challenge'
            : isDrill
              ? 'Best-Move Drill'
              : 'Guided Theory';

        const ctaLabel = isTierLocked
            ? 'Unlock Unit to Play'
            : isDone
              ? isBoss && supportsBossBattle
                  ? 'Rematch Boss'
                  : 'Practice Again'
              : isBoss && supportsBossBattle
                ? `Play Boss Match · +${lesson.xpReward} Gems`
                : isDrill
                  ? `Start Drill · +${lesson.xpReward} Gems`
                  : `Start Lesson · +${lesson.xpReward} Gems`;

        nodes.push({
            id: lesson.id,
            type: nodeType,
            status,
            title: lesson.title,
            subtitle: cleanSub(lesson.subtitle),
            badgeLabel,
            ctaLabel,
            gemReward: lesson.xpReward,
            moveCount: lesson.steps.length,
            previewFen: getPreviewFen(lesson),
            eco: lesson.eco,
            bookRef: lesson.bookRef,
            keyIdea: lesson.keyIdea,
            lesson,
            bossDefeated,
            launchMode,
            offsetX: getSCurveOffset(nodes.length, tierIdx),
            ringProgress: isDone ? 1 : status === 'active' ? 0.35 : 0,
        });
    });

    // Final node on the unit S-curve: Spaced Repetition / Unit Review Checkpoint
    const allLessonsDone = !isTierLocked && lessons.length > 0 && lessonCountDone >= lessons.length;
    const reviewStatus: DuolingoNodeStatus = isTierLocked
        ? 'locked'
        : allLessonsDone && !foundActive
          ? 'active'
          : allLessonsDone
            ? 'available'
            : srsDueCount > 0 && !isTierLocked
              ? 'available'
              : 'locked';

    nodes.push({
        id: `${courseKey}:${tier.id}:srs-review`,
        type: 'review',
        status: reviewStatus,
        title: srsDueCount > 0 ? `Memory Review (${srsDueCount} Due)` : `${tier.name} Mastery Review`,
        subtitle:
            srsDueCount > 0
                ? 'Duolingo-style spaced repetition: lock your missed & key moves into long-term memory.'
                : allLessonsDone
                  ? 'Unit mastered! Run a quick spaced-repetition drill to keep every move sharp.'
                  : 'Finish the unit lessons to unlock your personalized Spaced Repetition checkpoint.',
        badgeLabel: 'Spaced Repetition',
        ctaLabel: srsDueCount > 0 ? `Review ${srsDueCount} Positions` : 'Open Memory Deck',
        gemReward: 15,
        offsetX: getSCurveOffset(nodes.length, tierIdx),
        ringProgress: allLessonsDone ? 1 : lessonCountDone / Math.max(1, lessons.length),
    });

    return nodes;
}

/**
 * Generates short, witty, universal Oscar-inspired Mule Mentor speech-bubble quips along the path.
 * Never depends on Chess.com accounts — same engaging chess academy experience for everyone!
 */
export function getMentorPathQuip(params: {
    topicName: string;
    tierName: string;
    tierIdx: number;
    completedInTier: number;
    totalInTier: number;
    isTierLocked: boolean;
    chestReady: boolean;
    chestClaimed: boolean;
    srsDueCount: number;
    tipCycle?: number;
}): { headline: string; body: string } {
    const {
        topicName,
        tierName,
        tierIdx,
        completedInTier,
        totalInTier,
        isTierLocked,
        chestReady,
        chestClaimed,
        srsDueCount,
        tipCycle = 0,
    } = params;

    const targetElo = getUnitTargetElo(tierIdx);

    if (tipCycle > 0) {
        const extraTips = [
            {
                headline: 'Grandmaster Habit',
                body: `Ask what your opponent's last move left undefended in the ${topicName}.`,
            },
            {
                headline: 'Beat the Boss!',
                body: 'Hold 8 moves in a Boss Match to prove you own this unit under pressure.',
            },
            {
                headline: 'Build Muscle Memory',
                body: `Short daily drills lock every ${topicName} line into instant recall.`,
            },
            {
                headline: 'Climb to 1900 Elo',
                body: `Every lesson, chest, and boss crown boosts your ${topicName} Mastery Rating!`,
            },
        ];
        return extraTips[(tipCycle - 1) % extraTips.length];
    }

    if (isTierLocked) {
        return {
            headline: `Ready for ${targetElo} Elo?`,
            body: `Master the previous unit or unlock ${tierName} with your Mule Gems!`,
        };
    }
    if (chestReady && !chestClaimed) {
        return {
            headline: 'Treasure unlocked!',
            body: `Tap the glowing chest on the trail to grab +${PATH_CHEST_REWARD_GEMS} Mule Gems!`,
        };
    }
    if (completedInTier >= totalInTier && totalInTier > 0) {
        return {
            headline: `${tierName} mastered!`,
            body:
                srsDueCount > 0
                    ? `Sharp play! Drill ${srsDueCount} memory cards or jump to the next unit.`
                    : `You owned ${targetElo}-level ${topicName}! Ready to climb higher?`,
        };
    }
    if (completedInTier === totalInTier - 1 && totalInTier > 1) {
        return {
            headline: 'Boss Match time!',
            body: `One last duel in ${tierName} — let's see if your ${topicName} holds up!`,
        };
    }
    if (completedInTier > 0) {
        return {
            headline: `${completedInTier}/${totalInTier} steps cleared!`,
            body: `You're building real ${topicName} instinct — tap the glowing step!`,
        };
    }
    return {
        headline: `Welcome to ${targetElo} Elo!`,
        body: `Tap the glowing step to learn ${topicName} move by move.`,
    };
}

/**
 * Generates Oscar-style playful rivalry commentary during Boss Battles.
 */
export function getMentorBossQuip(params: {
    status: 'playing' | 'won' | 'lost';
    verdict?: 'book' | 'good' | 'inaccuracy' | 'blunder';
    movesSurvived: number;
    shieldsLeft: number;
    openingName: string;
}): string {
    const { status, verdict, movesSurvived, shieldsLeft, openingName } = params;
    if (status === 'won') {
        return shieldsLeft === 3
            ? `Flawless! Not a single scratch in the ${openingName}. You actually outplayed me!`
            : `Well fought! You held the ${openingName} plan under pressure and earned my respect.`;
    }
    if (status === 'lost') {
        return `Aha! Got you this round. Don't worry — I saved your blunders into Memory Review. Rematch?`;
    }
    if (!verdict) {
        return `Show me what you learned in the ${openingName}. I won't go easy on sidelines!`;
    }
    if (verdict === 'book') {
        return movesSurvived >= 5
            ? `Pure Grandmaster theory! Only a few more moves to beat me...`
            : `Right out of the book! Let's see how deep your prep goes.`;
    }
    if (verdict === 'good') {
        return `Clever practical move — you're keeping your pieces coordinated.`;
    }
    if (verdict === 'inaccuracy') {
        return `Hmm, a tiny slip! You survived, but there was a sharper square.`;
    }
    return `Ouch — that walks right into my trap! Check the green arrow and keep your guard up.`;
}
