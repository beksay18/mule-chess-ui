import {
    INITIAL_FEN,
    positionToFen,
    replaySanMoves,
    type PieceColor,
} from './chess-engine';
import type { AnalyzedGame } from './chess-analysis';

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
        focusDescription: 'Master the essential opening moves from your most common games.',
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
        tagline: 'Tough Opponent Battles',
        focusDescription: 'Positions drawn from your highest-rated Chess.com opponents.',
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
    steps: OpeningLessonStep[];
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
    tiers: Array<{
        meta: OpeningTierMeta;
        lessons: OpeningLessonItem[];
    }>;
    weakLines: OpeningVariationGroup[];
    variations: OpeningVariationGroup[];
}

// Curated fallback lines so even low-sample openings have rich, legal playable exercises
const FALLBACK_OPENING_LINES: Array<{ match: RegExp; moves: string[] }> = [
    {
        match: /sicilian/i,
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6', 'f3', 'Be7', 'Qd2', 'O-O', 'O-O-O', 'Nbd7'],
    },
    {
        match: /french/i,
        moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'e5', 'Nfd7', 'f4', 'c5', 'Nf3', 'Nc6', 'Be3', 'Qb6', 'Na4', 'Qa5+', 'c3', 'cxd4', 'b4', 'Qc7'],
    },
    {
        match: /caro/i,
        moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5', 'Ng3', 'Bg6', 'h4', 'h6', 'Nf3', 'Nd7', 'h5', 'Bh7', 'Bd3', 'Bxd3', 'Qxd3', 'e6'],
    },
    {
        match: /scandinavian/i,
        moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'Bf5', 'Bc4', 'e6', 'Bd2', 'c6', 'Qe2', 'Bb4', 'O-O-O', 'Nbd7'],
    },
    {
        match: /italian|bishop/i,
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Bb3', 'Ba7', 'h3', 'h6', 'Nbd2', 'Re8'],
    },
    {
        match: /ruy lopez|spanish/i,
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3', 'Na5', 'Bc2', 'c5'],
    },
    {
        match: /vienna/i,
        moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4', 'Nf3', 'Be7', 'd4', 'O-O', 'Bd3', 'f5', 'exf6', 'Nxf6', 'O-O', 'Nc6'],
    },
    {
        match: /london/i,
        moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'e6', 'Nf3', 'c5', 'c3', 'Nc6', 'Nbd2', 'Bd6', 'Bg3', 'O-O', 'Bd3', 'b6', 'Ne5', 'Bb7'],
    },
    {
        match: /queen'?s gambit|slav/i,
        moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'h6', 'Bh4', 'b6', 'Rc1', 'Bb7', 'cxd5', 'exd5'],
    },
    {
        match: /indian|modern|pirc|benoni/i,
        moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6', 'd5', 'Ne7', 'Ne1', 'Nd7'],
    },
    {
        match: /scotch|four knights|petrov|philidor/i,
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nxc6', 'bxc6', 'e5', 'Qe7', 'Qe2', 'Nd5', 'c4', 'Ba6', 'b3', 'g6'],
    },
];

const DEFAULT_FALLBACK_MOVES = [
    'e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Bc5', 'c3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Bb3', 'Ba7',
];

function getFallbackMoves(openingName: string): string[] {
    for (const entry of FALLBACK_OPENING_LINES) {
        if (entry.match.test(openingName)) return entry.moves;
    }
    return DEFAULT_FALLBACK_MOVES;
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

function extractStepsForRange(
    gamesPool: AnalyzedGame[],
    fallbackMoves: string[],
    playerColor: PieceColor,
    openingName: string,
    tier: OpeningTierMeta,
    lessonTitle: string,
    lessonIdPrefix: string,
    desiredSteps: number,
    seedOffset: number
): { steps: OpeningLessonStep[]; isPersonalized: boolean; sourceGameId?: string } {
    const steps: OpeningLessonStep[] = [];
    const seenFens = new Set<string>();
    let isPersonalized = false;
    let sourceGameId: string | undefined;

    const targetParity = playerColor === 'w' ? 0 : 1;

    // 1. Prioritize real user games in this opening
    for (let gIdx = 0; gIdx < gamesPool.length && steps.length < desiredSteps; gIdx++) {
        const game = gamesPool[(gIdx + seedOffset) % gamesPool.length];
        if (!game || game.sanMoves.length < 4) continue;

        const maxAvailable = Math.min(tier.maxPly, game.sanMoves.length - 1);
        const minStart = Math.min(tier.minPly, Math.max(0, maxAvailable - 4));

        for (let offset = 0; offset <= maxAvailable - minStart; offset += 2) {
            let ply = minStart + offset;
            if (ply % 2 !== targetParity) ply += 1;
            if (ply > maxAvailable || ply >= game.sanMoves.length) continue;

            const step = buildStepFromSequence({
                id: `${lessonIdPrefix}-g-${gIdx}-${ply}`,
                sanMoves: game.sanMoves,
                plyIndex: ply,
                playerColor,
                openingName,
                tier,
                sourceLabel: `vs ${game.opponentName} (${game.opponentRating})`,
                lessonTitle,
            });

            if (step && !seenFens.has(step.fen)) {
                seenFens.add(step.fen);
                steps.push(step);
                isPersonalized = true;
                if (!sourceGameId) sourceGameId = game.id;
                break;
            }
        }
    }

    // 2. Fill remaining exercises from classical reference line if needed
    if (steps.length < desiredSteps) {
        for (let ply = targetParity; ply < fallbackMoves.length && steps.length < desiredSteps; ply += 2) {
            if (ply < Math.min(tier.minPly, fallbackMoves.length - 2)) continue;
            const step = buildStepFromSequence({
                id: `${lessonIdPrefix}-ref-${ply}`,
                sanMoves: fallbackMoves,
                plyIndex: ply,
                playerColor,
                openingName,
                tier,
                sourceLabel: `${openingName} Main Line`,
                lessonTitle,
            });
            if (step && !seenFens.has(step.fen)) {
                seenFens.add(step.fen);
                steps.push(step);
            }
        }
    }

    // 3. Final safety fallback from move 1 of reference line
    if (steps.length === 0) {
        const step = buildStepFromSequence({
            id: `${lessonIdPrefix}-base`,
            sanMoves: fallbackMoves,
            plyIndex: targetParity,
            playerColor,
            openingName,
            tier,
            sourceLabel: `${openingName} Core Line`,
            lessonTitle,
        });
        if (step) steps.push(step);
    }

    return { steps, isPersonalized, sourceGameId };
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

    const fallbackMoves = getFallbackMoves(openingName);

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

    // Specialized game pools tailored to each tier's coaching goal
    const winGames = gamesInOpening.filter((g) => g.outcome === 'win');
    const lossGames = gamesInOpening.filter((g) => g.outcome === 'loss');
    const topRatedGames = [...gamesInOpening].sort((a, b) => b.opponentRating - a.opponentRating);
    const deepGames = [...gamesInOpening].sort((a, b) => b.moveCount - a.moveCount);

    const getPoolForTier = (tierId: OpeningTierId): AnalyzedGame[] => {
        switch (tierId) {
            case 'starter':
                return winGames.length > 0 ? [...winGames, ...gamesInOpening] : gamesInOpening;
            case 'beginner':
                return lossGames.length > 0 ? [...lossGames, ...gamesInOpening] : gamesInOpening;
            case 'novice':
                return gamesInOpening;
            case 'apprentice':
                return lossGames.length > 0 ? [...lossGames, ...winGames] : gamesInOpening;
            case 'adept':
                return [...gamesInOpening].reverse();
            case 'graduate':
                return deepGames;
            case 'expert':
                return topRatedGames;
            case 'master':
                return winGames.length > 0 ? [...winGames, ...topRatedGames] : topRatedGames;
            case 'grandmaster':
                return deepGames;
            case 'legend':
                return topRatedGames.length > 0 ? topRatedGames : gamesInOpening;
            default:
                return gamesInOpening;
        }
    };

    const lessonTemplatesForTier = (
        tier: OpeningTierMeta
    ): Array<{ title: string; subtitle: string; kind: 'lesson' | 'drill' | 'boss'; xp: number }> => [
        {
            title: `${tier.name} Foundations`,
            subtitle: `Key ${openingName} positions from your games`,
            kind: 'lesson',
            xp: 15,
        },
        {
            title: `${tier.tagline} Drill`,
            subtitle: tier.focusDescription,
            kind: 'drill',
            xp: 20,
        },
        {
            title: `Critical Responses`,
            subtitle:
                lossGames.length > 0
                    ? `Built from ${lossGames.length} tough games in your history`
                    : `Sharpen accuracy against common replies`,
            kind: 'lesson',
            xp: 20,
        },
        {
            title: `${tier.name} Mastery Check`,
            subtitle: `Complete this boss check to advance past ${tier.name}`,
            kind: 'boss',
            xp: 30,
        },
    ];

    const tiers = OPENING_TIERS.map((tier, tierIdx) => {
        const pool = getPoolForTier(tier.id);
        const templates = lessonTemplatesForTier(tier);

        const lessons: OpeningLessonItem[] = templates.map((tpl, lIdx) => {
            const lessonId = `${color}-${openingName.toLowerCase().replace(/\s+/g, '-')}-${tier.id}-${lIdx + 1}`;
            const { steps, isPersonalized, sourceGameId } = extractStepsForRange(
                pool,
                fallbackMoves,
                color,
                openingName,
                tier,
                tpl.title,
                lessonId,
                tpl.kind === 'boss' ? 3 : 2,
                tierIdx * 2 + lIdx
            );

            return {
                id: lessonId,
                tierId: tier.id,
                order: lIdx + 1,
                title: tpl.title,
                subtitle: isPersonalized
                    ? `${tpl.subtitle} · Personalized from your Chess.com games`
                    : tpl.subtitle,
                kind: tpl.kind,
                xpReward: tpl.xp,
                isPersonalized,
                sourceGameId,
                steps,
            };
        });

        return { meta: tier, lessons };
    });

    const personalizedNote =
        totalGames === 0
            ? `Training curriculum built from classical ${openingName} theory.`
            : winRate < 48
              ? `Analyzed ${totalGames} games (${winRate}% win rate). Your lessons prioritize fixing the ${losses} losses where you dropped the initiative.`
              : `Analyzed ${totalGames} games (${winRate}% win rate). Your lessons reinforce winning ideas while sharpening weaker sub-variations.`;

    return {
        openingName,
        color,
        totalGames,
        winRate,
        wins,
        draws,
        losses,
        personalizedNote,
        tiers,
        weakLines,
        variations,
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
    try {
        const payload: StoredOpeningStartedMeta = {
            openingName,
            tierId,
            updatedAt: Date.now(),
        };
        window.localStorage.setItem(
            startedStorageKey(userId, color, openingName),
            JSON.stringify(payload)
        );
        window.dispatchEvent(new Event('mule-gems-updated'));
    } catch {
        // Ignore storage restrictions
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
    try {
        window.localStorage.setItem(
            progressStorageKey(userId, color, openingName),
            JSON.stringify(Array.from(completed))
        );
        if (completed.size === 0) {
            window.localStorage.removeItem(startedStorageKey(userId, color, openingName));
        } else {
            const existingMeta = readStartedMeta(userId, color, openingName);
            const payload: StoredOpeningStartedMeta = {
                openingName: existingMeta?.openingName ?? openingName,
                tierId: existingMeta?.tierId ?? 'starter',
                updatedAt: Date.now(),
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
