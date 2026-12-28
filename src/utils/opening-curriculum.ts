import {
    upsertCourseProgress,
    deleteCourseProgress,
} from 'src/api/course-progress';
import type {
    OpeningTaskType,
    OpeningCmsTaskDto,
    PlayerOpeningPlanResponse,
} from 'src/api/opening-cms';
import {
    INITIAL_FEN,
    positionToFen,
    replaySanMoves,
    type PieceColor,
} from './chess-engine';
import type { AnalyzedGame } from './chess-analysis';
import {
    type WalkthroughStep,
    buildWalkthroughFromSanSequence,
} from './opening-explanations';
import {
    type McoEvalSymbol,
    getOpeningBookFamily,
    getBookLinesForOpening,
    type OpeningBookFamily,
    getBookVariationsForTier,
    type RepertoireVariation,
    getVariationBookCitation,
} from './opening-repertoire-book';

export type { WalkthroughStep };

export type OpeningTierId =
    | 'starter'
    | 'beginner'
    | 'novice'
    | 'apprentice'
    | 'adept'
    | 'graduate'
    | 'expert'
    | 'master'
    | 'grandmaster'
    | 'legend';

export interface OpeningTierMeta {
    id: OpeningTierId;
    name: string;
    isPro: boolean;
    accent: string;
    goalPositions: number;
    tagline: string;
    focusDescription: string;
    minPly: number;
    maxPly: number;
}

export const OPENING_TIERS: OpeningTierMeta[] = [
    {
        id: 'starter',
        name: 'Starter',
        isPro: false,
        accent: '#ea580c',
        goalPositions: 10,
        tagline: 'Core Moves & Setup',
        focusDescription: 'Master the essential opening moves, center control, and piece harmony.',
        minPly: 0,
        maxPly: 6,
    },
    {
        id: 'beginner',
        name: 'Beginner',
        isPro: true,
        accent: '#2563eb',
        goalPositions: 25,
        tagline: 'Early Development',
        focusDescription: 'Fix early opening slip-ups and develop pieces to active squares.',
        minPly: 4,
        maxPly: 10,
    },
    {
        id: 'novice',
        name: 'Novice',
        isPro: true,
        accent: '#0284c7',
        goalPositions: 50,
        tagline: 'Center & Pawn Structure',
        focusDescription: 'Control key central squares and time your defining pawn breaks.',
        minPly: 6,
        maxPly: 12,
    },
    {
        id: 'apprentice',
        name: 'Apprentice',
        isPro: true,
        accent: '#0d9488',
        goalPositions: 75,
        tagline: 'Tactical Turning Points',
        focusDescription: 'Spot sharp early tactics and punish inaccuracies from your opponents.',
        minPly: 8,
        maxPly: 16,
    },
    {
        id: 'adept',
        name: 'Adept',
        isPro: true,
        accent: '#059669',
        goalPositions: 100,
        tagline: 'Sidelines & Variations',
        focusDescription: 'Handle offbeat responses and secondary sub-variations confidently.',
        minPly: 6,
        maxPly: 16,
    },
    {
        id: 'graduate',
        name: 'Graduate',
        isPro: true,
        accent: '#65a30d',
        goalPositions: 130,
        tagline: 'Middlegame Transitions',
        focusDescription: 'Bridge opening harmony into cohesive middlegame piece plans.',
        minPly: 12,
        maxPly: 22,
    },
    {
        id: 'expert',
        name: 'Expert',
        isPro: true,
        accent: '#ca8a04',
        goalPositions: 165,
        tagline: 'Sharp Tactical Battles',
        focusDescription: 'Critical master-level complications, sacrifices, and counterplay.',
        minPly: 10,
        maxPly: 24,
    },
    {
        id: 'master',
        name: 'Master',
        isPro: true,
        accent: '#d97706',
        goalPositions: 200,
        tagline: 'Deep Positional Nuance',
        focusDescription: 'Refined move-order subtleties and prophylactic ideas in key structures.',
        minPly: 14,
        maxPly: 28,
    },
    {
        id: 'grandmaster',
        name: 'Grandmaster',
        isPro: true,
        accent: '#dc2626',
        goalPositions: 250,
        tagline: 'Endgame Conversions',
        focusDescription: 'Convert structural advantages from deep positions in this opening.',
        minPly: 20,
        maxPly: 42,
    },
    {
        id: 'legend',
        name: 'Legend',
        isPro: true,
        accent: '#7c3aed',
        goalPositions: 300,
        tagline: 'Full Repertoire Mastery',
        focusDescription: 'Boss-level precision challenges across your toughest lines.',
        minPly: 10,
        maxPly: 36,
    },
];

export interface OpeningLessonStep {
    id: string;
    title: string;
    instruction: string;
    hint: string;
    explanation: string;
    fen: string;
    playerColor: PieceColor;
    solutionUci: string;
    expectedSan: string;
    highlightSquares: string[];
    sourceLabel: string;
    playedInGameSan?: string;
    isUpgrade?: boolean;
}

export interface OpeningLessonItem {
    id: string;
    tierId: OpeningTierId;
    order: number;
    title: string;
    subtitle: string;
    kind: 'lesson' | 'drill' | 'boss';
    xpReward: number;
    isPersonalized: boolean;
    sourceGameId?: string;
    sourceLabel?: string;
    bookSource?: 'MCO-15' | 'BCO' | 'MCO-15 · BCO';
    bookRef?: string;
    eco?: string;
    mcoEval?: McoEvalSymbol;
    variationStyle?: RepertoireVariation['style'];
    keyIdea?: string;
    bookMoves?: string[];
    walkthrough?: WalkthroughStep[];
    steps: OpeningLessonStep[];
    /** Dynamic task type configured in Manager Opening CMS */
    cmsTaskType?: OpeningTaskType;
    cmsPuzzle?: {
        fen: string;
        solutionSan: string;
        solutionUci: string;
        instruction: string;
        hint: string;
        explanation: string;
    };
    cmsQuiz?: {
        fen?: string;
        question: string;
        options: string[];
        correctOptionIndex: number;
        explanation: string;
    };
}

export interface OpeningVariationGroup {
    name: string;
    games: number;
    wins: number;
    draws: number;
    losses: number;
    winRate: number;
    previewFen: string;
    sampleGame: AnalyzedGame;
}

export interface OpeningCoursePlan {
    openingName: string;
    color: PieceColor;
    totalGames: number;
    winRate: number;
    wins: number;
    draws: number;
    losses: number;
    personalizedNote: string;
    bookFamily: OpeningBookFamily | null;
    bookLines: RepertoireVariation[];
    tiers: Array<{
        meta: OpeningTierMeta;
        lessons: OpeningLessonItem[];
    }>;
    weakLines: OpeningVariationGroup[];
    variations: OpeningVariationGroup[];
}

function getFallbackMoves(openingName: string): string[] {
    return getBookLinesForOpening(openingName)[0].moves;
}

function buildStepFromSequence(params: {
    id: string;
    sanMoves: string[];
    plyIndex: number;
    playerColor: PieceColor;
    openingName: string;
    tier: OpeningTierMeta;
    sourceLabel: string;
    lessonTitle: string;
}): OpeningLessonStep | null {
    const { id, sanMoves, plyIndex, playerColor, openingName, tier, sourceLabel, lessonTitle } = params;
    const replayed = replaySanMoves(sanMoves, plyIndex + 1);
    if (replayed.positions.length <= plyIndex + 1 || !replayed.moves[plyIndex]) {
        return null;
    }

    const beforePos = replayed.positions[plyIndex];
    const targetMove = replayed.moves[plyIndex];
    const expectedSan = sanMoves[plyIndex];

    if (beforePos.turn !== playerColor) return null;

    const moveNum = Math.floor(plyIndex / 2) + 1;
    const colorWord = playerColor === 'w' ? 'White' : 'Black';

    return {
        id,
        title: `${lessonTitle} · Move ${moveNum}`,
        instruction: `Find ${colorWord}'s key continuation on move ${moveNum} in the ${openingName} (${sourceLabel}).`,
        hint: `Look at moving the piece on ${targetMove.from} toward ${targetMove.to} (${expectedSan}).`,
        explanation: `${moveNum}${playerColor === 'w' ? '.' : '...'} ${expectedSan} keeps your pieces coordinated and stays aligned with ${tier.tagline.toLowerCase()} in the ${openingName}.`,
        fen: positionToFen(beforePos),
        playerColor,
        solutionUci: targetMove.uci,
        expectedSan,
        highlightSquares: [targetMove.from, targetMove.to],
        sourceLabel,
    };
}

function buildBookOpeningLesson(params: {
    family: OpeningBookFamily | null;
    variation: RepertoireVariation;
    gamesInOpening: AnalyzedGame[];
    playerColor: PieceColor;
    openingName: string;
    tier: OpeningTierMeta;
    tierIdx: number;
    desiredPlayerMoves: number;
    lessonIdPrefix: string;
}): {
    steps: OpeningLessonStep[];
    walkthrough: WalkthroughStep[];
    isPersonalized: boolean;
    sourceLabel: string;
    bookSource: 'MCO-15' | 'BCO' | 'MCO-15 · BCO';
    bookRef: string;
    lessonTitle: string;
    lessonSubtitle: string;
} {
    const {
        family,
        variation,
        gamesInOpening,
        playerColor,
        openingName,
        tier,
        tierIdx,
        desiredPlayerMoves,
        lessonIdPrefix,
    } = params;

    const citation = getVariationBookCitation(family, variation);

    const targetParity = playerColor === 'w' ? 0 : 1;
    const minMovesNeeded = Math.max(5, desiredPlayerMoves);
    const sanMoves = variation.moves;
    const colorWord = playerColor === 'w' ? 'White' : 'Black';

    // Universal curriculum: every player receives the same handcrafted MCO-15 / BCO lessons
    void gamesInOpening;

    // Choose startPly and endPly from this tier's dedicated Opening Book chapter,
    // always guaranteeing >= 5 player moves and shifting deeper on repeat bank cycles.
    const desiredPlies = minMovesNeeded * 2;
    const maxStart = Math.max(0, sanMoves.length - desiredPlies);
    const totalChaptersInBank = Math.max(1, Math.floor(getBookLinesForOpening(openingName).length / 4));
    const bankCycle = Math.floor(tierIdx / totalChaptersInBank);
    const baseStart = (variation.startPly ?? 0) + bankCycle * 2;

    let startPly = Math.min(baseStart, maxStart);
    if (startPly % 2 === 1) startPly -= 1;

    let endPly = Math.min(
        sanMoves.length - 1,
        Math.max(
            variation.endPly !== undefined ? variation.endPly + bankCycle * 2 : startPly + desiredPlies - 1,
            startPly + desiredPlies - 1
        )
    );

    // Ensure at least `minMovesNeeded` player moves inside [startPly, endPly]
    const countPlayerMoves = (s: number, e: number) => {
        let count = 0;
        for (let p = s; p <= e; p += 1) {
            if (p % 2 === targetParity) count += 1;
        }
        return count;
    };

    while (countPlayerMoves(startPly, endPly) < minMovesNeeded && endPly + 1 < sanMoves.length) {
        endPly += 1;
    }
    while (countPlayerMoves(startPly, endPly) < minMovesNeeded && startPly > 0) {
        startPly -= 1;
    }
    if (startPly % 2 === 1 && startPly > 0) {
        startPly -= 1;
    }

    const walkthrough = buildWalkthroughFromSanSequence({
        sanMoves,
        startPly,
        endPly,
        playerColor,
        openingName,
        idPrefix: lessonIdPrefix,
    });

    const sourceLabel = `${variation.name} · ${citation.pageRef}`;
    const moveSteps = walkthrough.filter((w) => !w.isPlanStep);
    const steps: OpeningLessonStep[] = moveSteps
        .filter((w) => w.isPlayerMove)
        .map((w) => ({
            id: w.id,
            title: `${variation.name} · Move ${w.moveNumber}`,
            instruction: `Play ${colorWord}'s ${citation.badgeLabel} move on move ${w.moveNumber} in the ${openingName} (${variation.name}).`,
            hint: w.hint,
            explanation: w.explanation,
            fen: w.beforeFen,
            playerColor,
            solutionUci: w.uci,
            expectedSan: w.san,
            highlightSquares: [w.from, w.to],
            sourceLabel,
        }));

    if (steps.length === 0) {
        const fallbackStep = buildStepFromSequence({
            id: `${lessonIdPrefix}-base`,
            sanMoves,
            plyIndex: targetParity,
            playerColor,
            openingName,
            tier,
            sourceLabel,
            lessonTitle: variation.name,
        });
        if (fallbackStep) steps.push(fallbackStep);
    }

    const firstMoveNum = moveSteps[0]?.moveNumber ?? 1;
    const lastMoveNum = moveSteps[moveSteps.length - 1]?.moveNumber ?? firstMoveNum;

    return {
        steps,
        walkthrough,
        isPersonalized: false,
        sourceLabel,
        bookSource: citation.bookSource,
        bookRef: citation.pageRef,
        lessonTitle: bankCycle === 0 ? variation.name : `${variation.name} · ${tier.name}`,
        lessonSubtitle: `${variation.subtitle} · Moves ${firstMoveNum}–${lastMoveNum}`,
    };
}

export function buildOpeningCoursePlan(
    openingName: string,
    color: PieceColor,
    gamesInOpening: AnalyzedGame[]
): OpeningCoursePlan {
    const totalGames = gamesInOpening.length;
    const wins = gamesInOpening.filter((g) => g.outcome === 'win').length;
    const draws = gamesInOpening.filter((g) => g.outcome === 'draw').length;
    const losses = gamesInOpening.filter((g) => g.outcome === 'loss').length;
    const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

    // Group sub-variations
    const varMap = new Map<string, AnalyzedGame[]>();
    for (const g of gamesInOpening) {
        const key = g.openingFullName || openingName;
        const arr = varMap.get(key) ?? [];
        arr.push(g);
        varMap.set(key, arr);
    }

    const variations: OpeningVariationGroup[] = Array.from(varMap.entries())
        .map(([name, list]) => {
            const w = list.filter((g) => g.outcome === 'win').length;
            const d = list.filter((g) => g.outcome === 'draw').length;
            const l = list.filter((g) => g.outcome === 'loss').length;
            const sample = list.find((g) => g.openingPreviewFen !== INITIAL_FEN) ?? list[0];
            return {
                name,
                games: list.length,
                wins: w,
                draws: d,
                losses: l,
                winRate: Math.round((w / list.length) * 100),
                previewFen: sample?.openingPreviewFen || INITIAL_FEN,
                sampleGame: sample,
            };
        })
        .sort((a, b) => b.games - a.games);

    const weakLines = [...variations]
        .filter((v) => v.winRate < 50 || v.losses > v.wins)
        .sort((a, b) => a.winRate - b.winRate || b.games - a.games);

    const lessonMetaSlots: Array<{
        kind: 'lesson' | 'drill' | 'boss';
        desiredPlayerMoves: number;
        xp: number;
    }> = [
        { kind: 'lesson', desiredPlayerMoves: 5, xp: 15 },
        { kind: 'drill', desiredPlayerMoves: 5, xp: 20 },
        { kind: 'lesson', desiredPlayerMoves: 5, xp: 20 },
        { kind: 'boss', desiredPlayerMoves: 6, xp: 30 },
    ];

    const bookFamily = getOpeningBookFamily(openingName);
    const bookLines = getBookLinesForOpening(openingName);

    const tiers = OPENING_TIERS.map((tier, tierIdx) => {
        const tierVariations = getBookVariationsForTier(openingName, tierIdx);
        const lessons: OpeningLessonItem[] = lessonMetaSlots.map((slot, lIdx) => {
            const lessonId = `${color}-${openingName.toLowerCase().replace(/\s+/g, '-')}-${tier.id}-${lIdx + 1}`;
            const variation = tierVariations[lIdx % tierVariations.length];

            const built = buildBookOpeningLesson({
                family: bookFamily,
                variation,
                gamesInOpening,
                playerColor: color,
                openingName,
                tier,
                tierIdx,
                desiredPlayerMoves: slot.desiredPlayerMoves,
                lessonIdPrefix: lessonId,
            });

            return {
                id: lessonId,
                tierId: tier.id,
                order: lIdx + 1,
                title: built.lessonTitle,
                subtitle: built.lessonSubtitle,
                kind: slot.kind,
                xpReward: slot.xp,
                isPersonalized: built.isPersonalized,
                sourceLabel: built.sourceLabel,
                bookSource: built.bookSource,
                bookRef: built.bookRef,
                eco: variation.eco,
                mcoEval: variation.mcoEval,
                variationStyle: variation.style,
                keyIdea: variation.keyIdea,
                bookMoves: variation.moves,
                walkthrough: built.walkthrough,
                steps: built.steps,
            };
        });

        return { meta: tier, lessons };
    });

    const bookCitationSummary =
        bookFamily?.mcoRef && bookFamily?.bcoRef
            ? `Lessons taught directly from ${bookFamily.mcoRef} and ${bookFamily.bcoRef}.`
            : 'Lessons taught directly from Modern Chess Openings (MCO-15) and Batsford Chess Openings (BCO).';

    const personalizedNote = bookCitationSummary;

    return {
        openingName,
        color,
        totalGames,
        winRate,
        wins,
        draws,
        losses,
        personalizedNote,
        bookFamily,
        bookLines,
        tiers,
        weakLines,
        variations,
    };
}

function buildLessonItemFromCmsTask(params: {
    task: OpeningCmsTaskDto;
    order: number;
    tier: OpeningTierMeta;
    openingName: string;
    color: PieceColor;
}): OpeningLessonItem {
    const { task, order, tier, openingName, color } = params;
    const lessonId = task.taskKey || `${color}-${tier.id}-cms-${order}`;

    if (task.taskType === 'QUIZ') {
        const fen = task.fen || INITIAL_FEN;
        const options =
            task.quizOptions && task.quizOptions.length >= 2
                ? task.quizOptions
                : ['Control the center', 'Develop passively'];
        return {
            id: lessonId,
            tierId: tier.id,
            order,
            title: task.title,
            subtitle: task.subtitle || 'Knowledge check quiz',
            kind: 'lesson',
            xpReward: task.xpReward || 3,
            isPersonalized: false,
            eco: task.eco || undefined,
            keyIdea: task.keyIdea || undefined,
            cmsTaskType: 'QUIZ',
            cmsQuiz: {
                fen,
                question: task.quizQuestion || task.title,
                options,
                correctOptionIndex: task.correctOptionIndex ?? 0,
                explanation: task.explanation || '',
            },
            walkthrough: [],
            steps: [
                {
                    id: `${lessonId}-quiz`,
                    title: task.title,
                    instruction: task.quizQuestion || task.title,
                    hint: '',
                    explanation: task.explanation || '',
                    fen,
                    playerColor: color,
                    solutionUci: '',
                    expectedSan: '',
                    highlightSquares: [],
                    sourceLabel: 'Opening Quiz',
                },
            ],
        };
    }

    if (task.taskType === 'PUZZLE') {
        const fen = task.fen || INITIAL_FEN;
        const solutionUci = task.solutionUci || '';
        const solutionSan = task.solutionSan || '';
        const fromSq = solutionUci.slice(0, 2);
        const toSq = solutionUci.slice(2, 4);
        return {
            id: lessonId,
            tierId: tier.id,
            order,
            title: task.title,
            subtitle: task.subtitle || 'Tactical puzzle',
            kind: 'drill',
            xpReward: task.xpReward || 5,
            isPersonalized: false,
            eco: task.eco || undefined,
            keyIdea: task.keyIdea || undefined,
            cmsTaskType: 'PUZZLE',
            cmsPuzzle: {
                fen,
                solutionSan,
                solutionUci,
                instruction: task.instruction || 'Find the best move in this position.',
                hint: task.hint || '',
                explanation: task.explanation || '',
            },
            walkthrough: [],
            steps: [
                {
                    id: `${lessonId}-puzzle`,
                    title: task.title,
                    instruction: task.instruction || 'Find the best move.',
                    hint: task.hint || '',
                    explanation: task.explanation || '',
                    fen,
                    playerColor: color,
                    solutionUci,
                    expectedSan: solutionSan,
                    highlightSquares: fromSq && toSq ? [fromSq, toSq] : [],
                    sourceLabel: 'Tactical Puzzle',
                },
            ],
        };
    }

    // THEORY, MOVE_RECOGNITION, PRACTICE_GAME, REVIEW -> build walkthrough & steps from SAN moves
    const sanMoves =
        task.moves && task.moves.length >= 2
            ? task.moves
            : getFallbackMoves(openingName);
    const startPly = Math.max(0, task.startPly ?? 0);
    const endPly = Math.min(
        sanMoves.length - 1,
        task.endPly !== null && task.endPly !== undefined ? task.endPly : sanMoves.length - 1
    );
    const walkthrough = buildWalkthroughFromSanSequence({
        sanMoves,
        startPly: startPly <= endPly ? startPly : 0,
        endPly: Math.max(startPly, endPly),
        playerColor: color,
        openingName,
        idPrefix: lessonId,
    });
    const moveSteps = walkthrough.filter((w) => !w.isPlanStep);
    const steps: OpeningLessonStep[] = moveSteps
        .filter((w) => w.isPlayerMove)
        .map((w) => ({
            id: w.id,
            title: `${task.title} · Move ${w.moveNumber}`,
            instruction: `Play ${color === 'w' ? 'White' : 'Black'}'s move on move ${w.moveNumber} in the ${openingName}.`,
            hint: w.hint,
            explanation: w.explanation,
            fen: w.beforeFen,
            playerColor: color,
            solutionUci: w.uci,
            expectedSan: w.san,
            highlightSquares: [w.from, w.to],
            sourceLabel: task.title,
        }));

    const kind: 'lesson' | 'drill' | 'boss' =
        task.taskType === 'PRACTICE_GAME'
            ? 'boss'
            : task.taskType === 'MOVE_RECOGNITION' || task.taskType === 'REVIEW'
              ? 'drill'
              : 'lesson';

    return {
        id: lessonId,
        tierId: tier.id,
        order,
        title: task.title,
        subtitle: task.subtitle || `${openingName} · ${tier.name}`,
        kind,
        xpReward:
            task.xpReward ||
            (task.taskType === 'THEORY' ? 7 : task.taskType === 'PRACTICE_GAME' ? 2 : 5),
        isPersonalized: false,
        eco: task.eco || undefined,
        keyIdea: task.keyIdea || undefined,
        bookMoves: sanMoves,
        walkthrough,
        steps,
        cmsTaskType: task.taskType,
    };
}

/**
 * Applies Manager CMS configuration persisted in PostgreSQL onto the opening course plan.
 * Strictly renders only custom tasks added & enabled in Manager CMS (never falls back to
 * auto-generated default book lessons).
 */
export function applyCmsConfigToOpeningCourse(
    baseCourse: OpeningCoursePlan,
    cmsPlan: PlayerOpeningPlanResponse | null,
    color: PieceColor
): OpeningCoursePlan {
    const emptyCourse: OpeningCoursePlan = {
        ...baseCourse,
        tiers: baseCourse.tiers.map((t) => ({ ...t, lessons: [] })),
    };

    if (!cmsPlan || !cmsPlan.found || cmsPlan.units.length === 0) {
        return emptyCourse;
    }

    const baseTierById = new Map(baseCourse.tiers.map((t) => [t.meta.id, t]));
    const resolvedTiers: OpeningCoursePlan['tiers'] = [];

    for (const unit of cmsPlan.units) {
        if (!unit.enabled) continue;
        const fallbackTier =
            baseTierById.get(unit.tierId as OpeningTierId) ??
            baseCourse.tiers[unit.unitIndex] ??
            baseCourse.tiers[0];

        const mergedMeta: OpeningTierMeta = {
            ...fallbackTier.meta,
            name: unit.title || fallbackTier.meta.name,
            tagline: unit.tagline || fallbackTier.meta.tagline,
            focusDescription: unit.focusDescription || fallbackTier.meta.focusDescription,
            accent: unit.accentColor || fallbackTier.meta.accent,
            isPro: unit.isPro,
        };

        // Strictly render only the tasks manually added & enabled by the manager in CMS (no default book fallback)
        const lessons: OpeningLessonItem[] = unit.tasks
            .filter((t) => t.enabled)
            .map((task, idx) =>
                buildLessonItemFromCmsTask({
                    task,
                    order: idx + 1,
                    tier: mergedMeta,
                    openingName: cmsPlan.opening?.name || baseCourse.openingName,
                    color,
                })
            );

        resolvedTiers.push({ meta: mergedMeta, lessons });
    }

    if (resolvedTiers.length === 0) {
        return emptyCourse;
    }

    return {
        ...baseCourse,
        openingName: cmsPlan.opening?.name || baseCourse.openingName,
        tiers: resolvedTiers,
    };
}

// Local progress persistence per user & opening
function progressStorageKey(userId: number | undefined, color: PieceColor, openingName: string) {
    return `mule-chess:opening-progress:${userId || 'guest'}:${color}:${openingName.toLowerCase()}`;
}

function startedStorageKey(userId: number | undefined, color: PieceColor, openingName: string) {
    return `mule-chess:opening-started:${userId || 'guest'}:${color}:${openingName.toLowerCase()}`;
}

interface StoredOpeningStartedMeta {
    openingName?: string;
    tierId: OpeningTierId;
    updatedAt: number;
}

export interface StartedOpeningSummary {
    openingName: string;
    color: PieceColor;
    previewFen: string;
    progress: OpeningTrainingProgress;
}

export interface OpeningTrainingProgress {
    currentTier: OpeningTierMeta;
    tierIndex: number;
    completedInTier: number;
    totalInTier: number;
    totalCompleted: number;
    totalLessons: number;
    allCompleted: boolean;
    updatedAt: number;
}

const LESSONS_PER_TIER = 4;

function readStartedMeta(
    userId: number | undefined,
    color: PieceColor,
    openingName: string
): StoredOpeningStartedMeta | null {
    try {
        const raw = window.localStorage.getItem(startedStorageKey(userId, color, openingName));
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<StoredOpeningStartedMeta>;
        if (!parsed || typeof parsed.tierId !== 'string') return null;
        return {
            openingName:
                typeof parsed.openingName === 'string' && parsed.openingName.trim()
                    ? parsed.openingName.trim()
                    : undefined,
            tierId: parsed.tierId as OpeningTierId,
            updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
        };
    } catch {
        return null;
    }
}

export function markOpeningStarted(
    userId: number | undefined,
    color: PieceColor,
    openingName: string,
    tierId: OpeningTierId = 'starter'
) {
    const now = Date.now();
    try {
        const payload: StoredOpeningStartedMeta = {
            openingName,
            tierId,
            updatedAt: now,
        };
        window.localStorage.setItem(
            startedStorageKey(userId, color, openingName),
            JSON.stringify(payload)
        );
        window.dispatchEvent(new Event('mule-gems-updated'));
    } catch {
        // Ignore storage restrictions
    }
    if (userId) {
        void upsertCourseProgress({
            courseType: 'opening',
            color,
            topicName: openingName,
            startedTierId: tierId,
            updatedAt: now,
        }).catch(() => null);
    }
}

export function loadCompletedOpeningLessons(
    userId: number | undefined,
    color: PieceColor,
    openingName: string
): Set<string> {
    try {
        const raw = window.localStorage.getItem(progressStorageKey(userId, color, openingName));
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
    } catch {
        return new Set();
    }
}

export function saveCompletedOpeningLessons(
    userId: number | undefined,
    color: PieceColor,
    openingName: string,
    completed: Set<string>
) {
    const now = Date.now();
    const existingMeta = readStartedMeta(userId, color, openingName);
    try {
        window.localStorage.setItem(
            progressStorageKey(userId, color, openingName),
            JSON.stringify(Array.from(completed))
        );
        if (completed.size === 0) {
            window.localStorage.removeItem(startedStorageKey(userId, color, openingName));
            window.localStorage.removeItem(
                `mule-chess:opening-boss:${userId || 'guest'}:${color}:${openingName.toLowerCase()}`
            );
        } else {
            const payload: StoredOpeningStartedMeta = {
                openingName: existingMeta?.openingName ?? openingName,
                tierId: existingMeta?.tierId ?? 'starter',
                updatedAt: now,
            };
            window.localStorage.setItem(
                startedStorageKey(userId, color, openingName),
                JSON.stringify(payload)
            );
        }
        window.dispatchEvent(new Event('mule-gems-updated'));
    } catch {
        // Ignore storage restrictions
    }
    if (userId) {
        if (completed.size === 0) {
            let unlockedTiers: string[] = [];
            try {
                const rawUnlocked = window.localStorage.getItem(
                    `mule-chess:gem-unlocked-tiers:${userId}:opening:${color}:${openingName.toLowerCase()}`
                );
                const parsed = rawUnlocked ? JSON.parse(rawUnlocked) : [];
                if (Array.isArray(parsed)) unlockedTiers = parsed.map(String);
            } catch {
                unlockedTiers = [];
            }
            if (unlockedTiers.length > 0) {
                void upsertCourseProgress({
                    courseType: 'opening',
                    color,
                    topicName: existingMeta?.openingName ?? openingName,
                    startedTierId: 'starter',
                    completedLessons: [],
                    bossDefeatedLessons: [],
                    gemUnlockedTiers: unlockedTiers,
                    replace: true,
                    updatedAt: now,
                }).catch(() => null);
            } else {
                void deleteCourseProgress('opening', color, openingName).catch(() => null);
            }
        } else {
            void upsertCourseProgress({
                courseType: 'opening',
                color,
                topicName: existingMeta?.openingName ?? openingName,
                startedTierId: existingMeta?.tierId ?? 'starter',
                completedLessons: Array.from(completed),
                updatedAt: now,
            })
                .then(() => {
                    window.dispatchEvent(new Event('mule-streak-updated'));
                })
                .catch(() => null);
        }
    }
}

export function loadBossDefeatedOpeningLessons(
    userId: number | undefined,
    color: PieceColor,
    openingName: string
): Set<string> {
    try {
        const key = `mule-chess:opening-boss:${userId || 'guest'}:${color}:${openingName.toLowerCase()}`;
        const raw = window.localStorage.getItem(key);
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
    } catch {
        return new Set();
    }
}

export function saveBossDefeatedOpeningLessons(
    userId: number | undefined,
    color: PieceColor,
    openingName: string,
    defeated: Set<string>
) {
    const now = Date.now();
    const existingMeta = readStartedMeta(userId, color, openingName);
    try {
        const key = `mule-chess:opening-boss:${userId || 'guest'}:${color}:${openingName.toLowerCase()}`;
        window.localStorage.setItem(key, JSON.stringify(Array.from(defeated)));
        window.dispatchEvent(new Event('mule-gems-updated'));
    } catch {
        // Ignore storage restrictions
    }
    if (userId) {
        void upsertCourseProgress({
            courseType: 'opening',
            color,
            topicName: existingMeta?.openingName ?? openingName,
            startedTierId: existingMeta?.tierId ?? 'starter',
            bossDefeatedLessons: Array.from(defeated),
            updatedAt: now,
        })
            .then(() => {
                window.dispatchEvent(new Event('mule-streak-updated'));
            })
            .catch(() => null);
    }
}

export function getOpeningTrainingProgress(
    userId: number | undefined,
    color: PieceColor,
    openingName: string
): OpeningTrainingProgress | null {
    const completed = loadCompletedOpeningLessons(userId, color, openingName);
    const startedMeta = readStartedMeta(userId, color, openingName);

    if (completed.size === 0 && !startedMeta) {
        return null;
    }

    const slug = openingName.toLowerCase().replace(/\s+/g, '-');
    const countsByTier = OPENING_TIERS.map((tier) => {
        let count = 0;
        for (let idx = 1; idx <= LESSONS_PER_TIER; idx += 1) {
            const lessonId = `${color}-${slug}-${tier.id}-${idx}`;
            if (completed.has(lessonId)) {
                count += 1;
            }
        }
        return count;
    });

    const totalLessons = OPENING_TIERS.length * LESSONS_PER_TIER;
    const totalCompleted = countsByTier.reduce((sum, n) => sum + n, 0);

    let activeTierIndex = 0;
    if (totalCompleted > 0) {
        let highestWithProgress = 0;
        for (let i = 0; i < countsByTier.length; i += 1) {
            if (countsByTier[i] > 0) {
                highestWithProgress = i;
            }
        }
        if (
            countsByTier[highestWithProgress] >= LESSONS_PER_TIER &&
            highestWithProgress + 1 < OPENING_TIERS.length
        ) {
            activeTierIndex = highestWithProgress + 1;
        } else {
            activeTierIndex = highestWithProgress;
        }
    } else if (startedMeta) {
        const idx = OPENING_TIERS.findIndex((t) => t.id === startedMeta.tierId);
        activeTierIndex = idx >= 0 ? idx : 0;
    }

    const currentTier = OPENING_TIERS[activeTierIndex];
    const completedInTier = countsByTier[activeTierIndex];
    const allCompleted = totalCompleted >= totalLessons;

    return {
        currentTier,
        tierIndex: activeTierIndex,
        completedInTier,
        totalInTier: LESSONS_PER_TIER,
        totalCompleted,
        totalLessons,
        allCompleted,
        updatedAt: startedMeta?.updatedAt ?? 0,
    };
}

function titleCaseOpeningName(raw: string): string {
    return raw.replace(/(^|[\s-])([a-z])/g, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);
}

export function getOpeningFallbackPreviewFen(openingName: string): string {
    try {
        const moves = getFallbackMoves(openingName).slice(0, 6);
        const { positions } = replaySanMoves(moves);
        if (positions.length > 0) {
            return positionToFen(positions[positions.length - 1]);
        }
    } catch {
        // Fall back to initial FEN
    }
    return INITIAL_FEN;
}

export function compareOpeningProgressDesc(
    a: OpeningTrainingProgress,
    b: OpeningTrainingProgress
): number {
    if (a.allCompleted !== b.allCompleted) {
        return a.allCompleted ? -1 : 1;
    }
    return (
        b.tierIndex - a.tierIndex ||
        b.completedInTier - a.completedInTier ||
        b.totalCompleted - a.totalCompleted ||
        b.updatedAt - a.updatedAt
    );
}

export function listStartedOpenings(
    userId: number | undefined,
    color: PieceColor
): StartedOpeningSummary[] {
    const uid = userId || 'guest';
    const progressPrefix = `mule-chess:opening-progress:${uid}:${color}:`;
    const startedPrefix = `mule-chess:opening-started:${uid}:${color}:`;
    const openingKeys = new Set<string>();

    try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
            const key = window.localStorage.key(i);
            if (!key) continue;
            if (key.startsWith(progressPrefix)) {
                const nameKey = key.slice(progressPrefix.length).trim();
                if (nameKey) openingKeys.add(nameKey);
            } else if (key.startsWith(startedPrefix)) {
                const nameKey = key.slice(startedPrefix.length).trim();
                if (nameKey) openingKeys.add(nameKey);
            }
        }
    } catch {
        return [];
    }

    const results: StartedOpeningSummary[] = [];
    for (const nameKey of openingKeys) {
        const meta = readStartedMeta(userId, color, nameKey);
        const displayName = meta?.openingName || titleCaseOpeningName(nameKey);
        const progress = getOpeningTrainingProgress(userId, color, displayName);
        if (!progress) continue;
        results.push({
            openingName: displayName,
            color,
            previewFen: getOpeningFallbackPreviewFen(displayName),
            progress,
        });
    }

    results.sort(
        (a, b) =>
            compareOpeningProgressDesc(a.progress, b.progress) ||
            a.openingName.localeCompare(b.openingName)
    );
    return results;
}
