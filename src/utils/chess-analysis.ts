import type { ChessComRawGame } from 'src/api/chess-com';
import {
    INITIAL_FEN,
    positionToFen,
    replaySanMoves,
    type PieceColor,
    extractPgnSanMoves,
} from './chess-engine';

export type GameOutcome = 'win' | 'loss' | 'draw';
export type TimeClass = 'rapid' | 'blitz' | 'bullet' | 'daily';

export interface AnalyzedGame {
    id: string;
    url: string;
    source?: 'chess.com' | 'lichess';
    endTime: number;
    timeClass: TimeClass;
    timeControl: string;
    rated: boolean;
    playerColor: PieceColor;
    playerRating: number;
    opponentName: string;
    opponentRating: number;
    outcome: GameOutcome;
    resultCode: string;
    terminationLabel: string;
    playerAccuracy: number | null;
    opponentAccuracy: number | null;
    openingName: string;
    openingFullName: string;
    ecoCode: string;
    finalFen: string;
    openingPreviewFen: string;
    sanMoves: string[];
    moveCount: number;
    pgn: string;
}

export interface OpeningStat {
    name: string;
    ecoCode: string;
    color: PieceColor;
    games: number;
    wins: number;
    draws: number;
    losses: number;
    winRate: number;
    drawRate: number;
    lossRate: number;
    sharePct: number;
    avgAccuracy: number | null;
    previewFen: string;
    recentGames: AnalyzedGame[];
}

export interface WeaknessInsight {
    id: string;
    category: 'opening' | 'color' | 'clock' | 'phase' | 'time-control' | 'accuracy';
    severity: 'high' | 'medium' | 'info';
    title: string;
    metricLabel: string;
    summary: string;
    recommendation: string;
    actionTab?: 'openings-w' | 'openings-b' | 'foundations';
}

export interface PhaseBreakdown {
    label: string;
    rangeLabel: string;
    games: number;
    wins: number;
    losses: number;
    draws: number;
    winRate: number;
}

export interface PlayerAnalysisSummary {
    totalGames: number;
    wins: number;
    draws: number;
    losses: number;
    winRate: number;
    whiteStats: { games: number; wins: number; draws: number; losses: number; winRate: number };
    blackStats: { games: number; wins: number; draws: number; losses: number; winRate: number };
    avgAccuracy: number | null;
    timeoutLossRate: number;
    timeoutLosses: number;
    phaseBreakdown: PhaseBreakdown[];
    whiteOpenings: OpeningStat[];
    blackOpenings: OpeningStat[];
    weaknesses: WeaknessInsight[];
    games: AnalyzedGame[];
}

const WIN_RESULTS = new Set(['win']);
const DRAW_RESULTS = new Set([
    'agreed',
    'repetition',
    'stalemate',
    'insufficient',
    '50move',
    'timevsinsufficient',
]);

const KNOWN_OPENING_FAMILIES: Array<{ pattern: RegExp; label: string }> = [
    { pattern: /sicilian/i, label: 'Sicilian Defense' },
    { pattern: /french/i, label: 'French Defense' },
    { pattern: /caro[- ]?kann/i, label: 'Caro-Kann Defense' },
    { pattern: /scandinavian|center counter/i, label: 'Scandinavian Defense' },
    { pattern: /london/i, label: 'London System' },
    { pattern: /evans gambit/i, label: 'Evans Gambit' },
    { pattern: /two knights|fried liver/i, label: 'Two Knights Defense' },
    { pattern: /italian|giuoco/i, label: 'Italian Game' },
    { pattern: /ruy lopez|spanish/i, label: 'Ruy Lopez' },
    { pattern: /queen'?s gambit accepted/i, label: "Queen's Gambit Accepted" },
    { pattern: /tarrasch/i, label: 'Tarrasch Defense' },
    { pattern: /slav|semi[- ]slav/i, label: 'Slav & Semi-Slav Defense' },
    { pattern: /queen'?s gambit/i, label: "Queen's Gambit Declined" },
    { pattern: /king'?s indian attack/i, label: "Réti Opening & King's Indian Attack" },
    { pattern: /king'?s indian/i, label: "King's Indian Defense" },
    { pattern: /queen'?s indian|bogo[- ]?indian/i, label: "Queen's & Bogo-Indian Defense" },
    { pattern: /nimzo[- ]?indian/i, label: 'Nimzo-Indian Defense' },
    { pattern: /grunfeld|grünfeld/i, label: 'Grünfeld Defense' },
    { pattern: /old indian|blumenfeld/i, label: 'Old Indian & Blumenfeld' },
    { pattern: /indian defense|indian game/i, label: 'Indian Defense' },
    { pattern: /pirc|modern defense|robatsch/i, label: 'Pirc & Modern Defense' },
    { pattern: /benoni|benko/i, label: 'Benoni & Benko Gambit' },
    { pattern: /scotch/i, label: 'Scotch Game' },
    { pattern: /vienna/i, label: 'Vienna Game' },
    { pattern: /petrov|petroff|stafford/i, label: "Petrov's Defense" },
    { pattern: /philidor/i, label: 'Philidor Defense' },
    { pattern: /four knights|three knights/i, label: 'Four Knights Game' },
    { pattern: /english/i, label: 'English Opening' },
    { pattern: /reti|réti|zukertort/i, label: "Réti Opening & King's Indian Attack" },
    { pattern: /catalan/i, label: 'Catalan Opening' },
    { pattern: /alekhine/i, label: "Alekhine's Defense" },
    { pattern: /dutch/i, label: 'Dutch Defense' },
    { pattern: /caro/i, label: 'Caro-Kann Defense' },
    { pattern: /bird|larsen/i, label: "Bird's & Nimzo-Larsen Attack" },
    { pattern: /king'?s gambit/i, label: "King's Gambit" },
    { pattern: /bishop'?s opening/i, label: "Bishop's Opening" },
    { pattern: /danish|center game/i, label: 'Center Game & Danish Gambit' },
    { pattern: /latvian|elephant/i, label: 'Latvian & Elephant Gambit' },
    { pattern: /trompowsky|colle|torre/i, label: 'Trompowsky, Colle & Torre' },
    { pattern: /budapest|englund|blackmar|veresov/i, label: 'Budapest, Englund & Veresov' },
    { pattern: /ponziani/i, label: 'Ponziani Opening' },
    { pattern: /owen/i, label: "Owen's Defense" },
    { pattern: /nimzowitsch|nimzovich/i, label: 'Nimzowitsch Defense' },
    { pattern: /polish|grob/i, label: 'Polish, Grob & Uncommon Flanks' },
    { pattern: /king'?s pawn/i, label: "King's Pawn Game" },
    { pattern: /queen'?s pawn/i, label: "Queen's Pawn Game" },
];

function extractPgnHeader(pgn: string, key: string): string {
    const match = pgn.match(new RegExp(`\\[${key}\\s+"([^"]*)"\\]`));
    return match ? match[1].trim() : '';
}

const PLACEHOLDER_OPENING_NAMES = new Set([
    '',
    'undefined',
    'unknown',
    'none',
    'null',
    '?',
    'n/a',
    'other opening',
    'unclassified',
]);

export function isPlaceholderOpeningName(name: string | undefined | null): boolean {
    if (!name) return true;
    const normalized = name.trim().toLowerCase();
    return PLACEHOLDER_OPENING_NAMES.has(normalized) || normalized.startsWith('undefined');
}

function inferOpeningFromMoves(sanMoves: string[]): string | null {
    if (sanMoves.length === 0) return null;
    const m1 = sanMoves[0];
    const m2 = sanMoves[1] ?? '';
    const m3 = sanMoves[2] ?? '';
    const m4 = sanMoves[3] ?? '';

    if (m1 === 'e4') {
        if (m2 === 'c5') return 'Sicilian Defense';
        if (m2 === 'e6') return 'French Defense';
        if (m2 === 'c6') return 'Caro-Kann Defense';
        if (m2 === 'd5') return 'Scandinavian Defense';
        if (m2 === 'Nf6') return "Alekhine's Defense";
        if (m2 === 'd6' || m2 === 'g6') return 'Pirc & Modern Defense';
        if (m2 === 'Nc6') return 'Nimzowitsch Defense';
        if (m2 === 'b6') return "Owen's Defense";
        if (m2 === 'e5') {
            if (m3 === 'f4') return "King's Gambit";
            if (m3 === 'Nc3') return 'Vienna Game';
            if (m3 === 'Bc4') return "Bishop's Opening";
            if (m3 === 'Nf3' && m4 === 'Nf6') return "Petrov's Defense";
            if (m3 === 'Nf3' && m4 === 'd6') return 'Philidor Defense';
            return "King's Pawn Game";
        }
        if (sanMoves.length >= 2) return "King's Pawn Game";
        return null;
    }
    if (m1 === 'd4') {
        if (m2 === 'f5') return 'Dutch Defense';
        if (m2 === 'Nf6') return 'Indian Defense';
        if (m2 === 'd5') {
            if (m3 === 'c4') return "Queen's Gambit Declined";
            if (m3 === 'Bf4') return 'London System';
            return "Queen's Pawn Game";
        }
        if (sanMoves.length >= 2) return "Queen's Pawn Game";
        return null;
    }
    if (m1 === 'c4') return 'English Opening';
    if (m1 === 'Nf3') return "Réti Opening & King's Indian Attack";
    if (m1 === 'f4' || m1 === 'b3') return "Bird's & Nimzo-Larsen Attack";
    if (m1 === 'b4' || m1 === 'g4') return 'Polish, Grob & Uncommon Flanks';
    return null;
}

function parseOpeningFromUrlOrPgn(
    ecoUrl: string | undefined,
    pgn: string,
    sanMoves: string[]
): { name: string; fullName: string; ecoCode: string } {
    const ecoCode = extractPgnHeader(pgn, 'ECO') || '';
    const rawUrl = ecoUrl || extractPgnHeader(pgn, 'ECOUrl') || '';
    let rawSlug = '';

    if (rawUrl) {
        const idx = rawUrl.lastIndexOf('/openings/');
        if (idx >= 0) {
            rawSlug = decodeURIComponent(rawUrl.slice(idx + '/openings/'.length));
        }
    }

    const cleanedFull = rawSlug
        .replace(/-\d+\.\.\..*$/, '')
        .replace(/-\d+\..*$/, '')
        .replace(/-/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const pgnOpening = extractPgnHeader(pgn, 'Opening');
    const rawCandidate = !isPlaceholderOpeningName(cleanedFull)
        ? cleanedFull
        : !isPlaceholderOpeningName(pgnOpening)
          ? pgnOpening
          : '';

    if (!rawCandidate) {
        const inferred = inferOpeningFromMoves(sanMoves);
        if (inferred) {
            return { name: inferred, fullName: inferred, ecoCode };
        }
        return { name: 'Unclassified', fullName: 'Unclassified', ecoCode };
    }

    for (const family of KNOWN_OPENING_FAMILIES) {
        if (family.pattern.test(rawCandidate)) {
            return { name: family.label, fullName: rawCandidate, ecoCode };
        }
    }

    // Fallback: take first 2-3 meaningful words
    const shortWords = rawCandidate.split(' ').slice(0, 3).join(' ');
    if (isPlaceholderOpeningName(shortWords)) {
        const inferred = inferOpeningFromMoves(sanMoves);
        if (inferred) {
            return { name: inferred, fullName: inferred, ecoCode };
        }
        return { name: 'Unclassified', fullName: 'Unclassified', ecoCode };
    }
    return {
        name: shortWords,
        fullName: rawCandidate,
        ecoCode,
    };
}

function classifyOutcome(resultCode: string): GameOutcome {
    if (WIN_RESULTS.has(resultCode)) return 'win';
    if (DRAW_RESULTS.has(resultCode)) return 'draw';
    return 'loss';
}

function formatTermination(resultCode: string, outcome: GameOutcome): string {
    if (outcome === 'win') return 'Won';
    switch (resultCode) {
        case 'timeout':
            return 'Lost on time';
        case 'checkmated':
            return 'Checkmated';
        case 'resigned':
            return 'Resigned';
        case 'abandoned':
            return 'Abandoned';
        case 'agreed':
            return 'Draw agreed';
        case 'repetition':
            return 'Draw by repetition';
        case 'stalemate':
            return 'Stalemate';
        case 'insufficient':
        case 'timevsinsufficient':
            return 'Insufficient material';
        default:
            return outcome === 'draw' ? 'Draw' : 'Lost';
    }
}

function normalizeTimeClass(raw: string): TimeClass {
    if (raw === 'rapid' || raw === 'blitz' || raw === 'bullet' || raw === 'daily') {
        return raw;
    }
    return 'blitz';
}

export function formatTimeControlLabel(timeControl: string): string {
    if (!timeControl) return '';
    if (timeControl.includes('/')) {
        const parts = timeControl.split('/');
        const secs = Number(parts[1] || parts[0]);
        if (secs >= 86400) return `${Math.round(secs / 86400)}d`;
        return timeControl;
    }
    const [baseStr, incStr] = timeControl.split('+');
    const baseSec = Number(baseStr);
    if (!Number.isFinite(baseSec)) return timeControl;
    const mins = baseSec >= 60 ? `${Math.round(baseSec / 60)}` : `${baseSec}s`;
    return incStr ? `${mins}+${incStr}` : `${mins} min`;
}

export function formatRelativeTime(
    unixSeconds: number,
    lang: 'en' | 'es' | 'pt' | 'fr' | 'ko' | 'ja' | 'ru' = 'en'
): string {
    const diffSec = Math.max(0, Math.floor(Date.now() / 1000) - unixSeconds);
    if (lang === 'ko') {
        if (diffSec < 60) return '방금 전';
        const mins = Math.floor(diffSec / 60);
        if (mins < 60) return `${mins}분 전`;
        const hours = Math.floor(mins / 60);
        if (hours < 24) return `${hours}시간 전`;
        const days = Math.floor(hours / 24);
        if (days === 1) return '어제';
        if (days < 30) return `${days}일 전`;
        const months = Math.floor(days / 30);
        return `${months}개월 전`;
    }
    if (lang === 'ja') {
        if (diffSec < 60) return 'たった今';
        const mins = Math.floor(diffSec / 60);
        if (mins < 60) return `${mins}分前`;
        const hours = Math.floor(mins / 60);
        if (hours < 24) return `${hours}時間前`;
        const days = Math.floor(hours / 24);
        if (days === 1) return '昨日';
        if (days < 30) return `${days}日前`;
        const months = Math.floor(days / 30);
        return `${months}か月前`;
    }
    if (lang === 'ru') {
        if (diffSec < 60) return 'только что';
        const mins = Math.floor(diffSec / 60);
        if (mins < 60) return `${mins} мин назад`;
        const hours = Math.floor(mins / 60);
        if (hours < 24) return `${hours} ч назад`;
        const days = Math.floor(hours / 24);
        if (days === 1) return 'вчера';
        if (days < 30) return `${days} дн. назад`;
        const months = Math.floor(days / 30);
        return `${months} мес. назад`;
    }
    if (lang === 'fr') {
        if (diffSec < 60) return 'à l’instant';
        const mins = Math.floor(diffSec / 60);
        if (mins < 60) return `il y a ${mins} min`;
        const hours = Math.floor(mins / 60);
        if (hours < 24) return `il y a ${hours} h`;
        const days = Math.floor(hours / 24);
        if (days === 1) return 'hier';
        if (days < 30) return `il y a ${days} jours`;
        const months = Math.floor(days / 30);
        return `il y a ${months} mois`;
    }
    if (lang === 'pt') {
        if (diffSec < 60) return 'agora mesmo';
        const mins = Math.floor(diffSec / 60);
        if (mins < 60) return `há ${mins} min`;
        const hours = Math.floor(mins / 60);
        if (hours < 24) return `há ${hours} h`;
        const days = Math.floor(hours / 24);
        if (days === 1) return 'ontem';
        if (days < 30) return `há ${days} dias`;
        const months = Math.floor(days / 30);
        return months === 1 ? 'há 1 mês' : `há ${months} meses`;
    }
    const isEs = lang === 'es';
    if (diffSec < 60) return isEs ? 'hace un momento' : 'just now';
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return isEs ? `hace ${mins} min` : `${mins} min ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return isEs ? `hace ${hours} h` : `${hours} hr ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return isEs ? 'ayer' : 'yesterday';
    if (days < 30) return isEs ? `hace ${days} días` : `${days} days ago`;
    const months = Math.floor(days / 30);
    if (isEs) {
        return months === 1 ? 'hace 1 mes' : `hace ${months} meses`;
    }
    return months === 1 ? '1 month ago' : `${months} months ago`;
}

export function analyzePlayerGames(
    rawGames: ChessComRawGame[],
    usernameOrList: string | string[]
): PlayerAnalysisSummary {
    const userSet = new Set(
        (Array.isArray(usernameOrList) ? usernameOrList : [usernameOrList])
            .map((u) => u.trim().toLowerCase())
            .filter(Boolean)
    );

    const games: AnalyzedGame[] = rawGames.map((raw, idx) => {
        const whiteLower = raw.white?.username?.toLowerCase() || '';
        const isWhite = userSet.has(whiteLower);
        const playerSide = isWhite ? raw.white : raw.black;
        const oppSide = isWhite ? raw.black : raw.white;
        const pgn = raw.pgn || '';

        const outcome = classifyOutcome(playerSide?.result || '');
        const sanMoves = extractPgnSanMoves(pgn);
        const opening = parseOpeningFromUrlOrPgn(raw.eco, pgn, sanMoves);

        // Replay first 4–6 plies for crisp opening board thumbnail
        const previewPlies = Math.min(sanMoves.length, 6);
        let openingPreviewFen = INITIAL_FEN;
        if (previewPlies > 0) {
            const replayed = replaySanMoves(sanMoves, previewPlies);
            const lastPos = replayed.positions[replayed.positions.length - 1];
            if (lastPos) openingPreviewFen = positionToFen(lastPos);
        }

        const playerAccuracy =
            raw.accuracies && typeof raw.accuracies.white === 'number'
                ? isWhite
                    ? raw.accuracies.white
                    : raw.accuracies.black
                : null;
        const opponentAccuracy =
            raw.accuracies && typeof raw.accuracies.white === 'number'
                ? isWhite
                    ? raw.accuracies.black
                    : raw.accuracies.white
                : null;

        return {
            id: raw.uuid || raw.url || `game-${idx}`,
            url: raw.url,
            source: raw.url?.includes('lichess.org') ? 'lichess' : 'chess.com',
            endTime: raw.end_time,
            timeClass: normalizeTimeClass(raw.time_class),
            timeControl: raw.time_control || '',
            rated: Boolean(raw.rated),
            playerColor: isWhite ? 'w' : 'b',
            playerRating: playerSide?.rating || 0,
            opponentName: oppSide?.username || 'Opponent',
            opponentRating: oppSide?.rating || 0,
            outcome,
            resultCode: playerSide?.result || '',
            terminationLabel: formatTermination(playerSide?.result || '', outcome),
            playerAccuracy,
            opponentAccuracy,
            openingName: opening.name,
            openingFullName: opening.fullName,
            ecoCode: opening.ecoCode,
            finalFen: raw.fen || INITIAL_FEN,
            openingPreviewFen,
            sanMoves,
            moveCount: Math.ceil(sanMoves.length / 2),
            pgn,
        };
    });

    const totalGames = games.length;
    const wins = games.filter((g) => g.outcome === 'win').length;
    const draws = games.filter((g) => g.outcome === 'draw').length;
    const losses = games.filter((g) => g.outcome === 'loss').length;
    const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

    const buildColorSummary = (color: PieceColor) => {
        const subset = games.filter((g) => g.playerColor === color);
        const w = subset.filter((g) => g.outcome === 'win').length;
        const d = subset.filter((g) => g.outcome === 'draw').length;
        const l = subset.filter((g) => g.outcome === 'loss').length;
        return {
            games: subset.length,
            wins: w,
            draws: d,
            losses: l,
            winRate: subset.length > 0 ? Math.round((w / subset.length) * 100) : 0,
        };
    };

    const whiteStats = buildColorSummary('w');
    const blackStats = buildColorSummary('b');

    const accGames = games.filter((g) => g.playerAccuracy !== null);
    const avgAccuracy =
        accGames.length > 0
            ? Math.round(
                  (accGames.reduce((sum, g) => sum + (g.playerAccuracy ?? 0), 0) /
                      accGames.length) *
                      10
              ) / 10
            : null;

    const timeoutLosses = games.filter(
        (g) => g.outcome === 'loss' && g.resultCode === 'timeout'
    ).length;
    const timeoutLossRate = losses > 0 ? Math.round((timeoutLosses / losses) * 100) : 0;

    // Phase breakdown by total game length
    const phaseDefs = [
        { label: 'Short / Tactical', rangeLabel: '< 20 moves', test: (m: number) => m > 0 && m < 20 },
        { label: 'Middlegame', rangeLabel: '20–40 moves', test: (m: number) => m >= 20 && m <= 40 },
        { label: 'Endgame', rangeLabel: '41+ moves', test: (m: number) => m > 40 },
    ];

    const phaseBreakdown: PhaseBreakdown[] = phaseDefs.map((def) => {
        const subset = games.filter((g) => def.test(g.moveCount));
        const w = subset.filter((g) => g.outcome === 'win').length;
        const d = subset.filter((g) => g.outcome === 'draw').length;
        const l = subset.filter((g) => g.outcome === 'loss').length;
        return {
            label: def.label,
            rangeLabel: def.rangeLabel,
            games: subset.length,
            wins: w,
            draws: d,
            losses: l,
            winRate: subset.length > 0 ? Math.round((w / subset.length) * 100) : 0,
        };
    });

    // Opening aggregation by color
    const buildOpenings = (color: PieceColor): OpeningStat[] => {
        const colorGames = games.filter((g) => g.playerColor === color);
        const totalColorGames = colorGames.length || 1;
        const map = new Map<string, AnalyzedGame[]>();

        for (const g of colorGames) {
            if (isPlaceholderOpeningName(g.openingName)) continue;
            const list = map.get(g.openingName) ?? [];
            list.push(g);
            map.set(g.openingName, list);
        }

        return Array.from(map.entries())
            .map(([name, list]) => {
                const w = list.filter((g) => g.outcome === 'win').length;
                const d = list.filter((g) => g.outcome === 'draw').length;
                const l = list.filter((g) => g.outcome === 'loss').length;
                const withAcc = list.filter((g) => g.playerAccuracy !== null);
                const avgAcc =
                    withAcc.length > 0
                        ? Math.round(
                              (withAcc.reduce((s, g) => s + (g.playerAccuracy ?? 0), 0) /
                                  withAcc.length) *
                                  10
                          ) / 10
                        : null;

                // Pick most common non-initial preview FEN
                const previewGame = list.find((g) => g.openingPreviewFen !== INITIAL_FEN) ?? list[0];

                return {
                    name,
                    ecoCode: previewGame?.ecoCode || '',
                    color,
                    games: list.length,
                    wins: w,
                    draws: d,
                    losses: l,
                    winRate: Math.round((w / list.length) * 100),
                    drawRate: Math.round((d / list.length) * 100),
                    lossRate: Math.round((l / list.length) * 100),
                    sharePct: Math.round((list.length / totalColorGames) * 100),
                    avgAccuracy: avgAcc,
                    previewFen: previewGame?.openingPreviewFen || INITIAL_FEN,
                    recentGames: list.slice(0, 12),
                };
            })
            .sort((a, b) => b.games - a.games);
    };

    const whiteOpenings = buildOpenings('w');
    const blackOpenings = buildOpenings('b');

    // Compute actionable "Weaker Sides" insights
    const weaknesses: WeaknessInsight[] = [];

    // 1. Weakest White opening (at least 3 games)
    const weakWhite = [...whiteOpenings]
        .filter((o) => o.games >= 3 && o.winRate < 50)
        .sort((a, b) => a.winRate - b.winRate || b.games - a.games)[0];

    if (weakWhite) {
        weaknesses.push({
            id: `weak-white-${weakWhite.name}`,
            category: 'opening',
            severity: weakWhite.winRate <= 35 ? 'high' : 'medium',
            title: `Struggling vs ${weakWhite.name} as White`,
            metricLabel: `${weakWhite.winRate}% win · ${weakWhite.games} games`,
            summary: `You won ${weakWhite.wins} and lost ${weakWhite.losses} of your last ${weakWhite.games} White games in the ${weakWhite.name}.`,
            recommendation: `Review your first 6 moves against the ${weakWhite.name} and lock in a reliable main line.`,
            actionTab: 'openings-w',
        });
    }

    // 2. Weakest Black opening (at least 3 games)
    const weakBlack = [...blackOpenings]
        .filter((o) => o.games >= 3 && o.winRate < 50)
        .sort((a, b) => a.winRate - b.winRate || b.games - a.games)[0];

    if (weakBlack) {
        weaknesses.push({
            id: `weak-black-${weakBlack.name}`,
            category: 'opening',
            severity: weakBlack.winRate <= 35 ? 'high' : 'medium',
            title: `Leaky ${weakBlack.name} as Black`,
            metricLabel: `${weakBlack.winRate}% win · ${weakBlack.games} games`,
            summary: `As Black, you scored ${weakBlack.wins}W–${weakBlack.draws}D–${weakBlack.losses}L in the ${weakBlack.name}.`,
            recommendation: `Drill the key pawn breaks and piece development squares in the ${weakBlack.name}.`,
            actionTab: 'openings-b',
        });
    }

    // 3. White vs Black color gap
    if (whiteStats.games >= 5 && blackStats.games >= 5) {
        const diff = Math.abs(whiteStats.winRate - blackStats.winRate);
        if (diff >= 8) {
            const weakerColor = whiteStats.winRate < blackStats.winRate ? 'White' : 'Black';
            const weakerRate = Math.min(whiteStats.winRate, blackStats.winRate);
            const strongerRate = Math.max(whiteStats.winRate, blackStats.winRate);
            weaknesses.push({
                id: 'color-gap',
                category: 'color',
                severity: diff >= 15 ? 'high' : 'medium',
                title: `Lower Win Rate Playing ${weakerColor}`,
                metricLabel: `${weakerRate}% vs ${strongerRate}%`,
                summary: `Your win rate as ${weakerColor} trails your other color by ${diff} percentage points across ${totalGames} games.`,
                recommendation: `Focus your next study session on your ${weakerColor} opening repertoire to close the gap.`,
                actionTab: weakerColor === 'White' ? 'openings-w' : 'openings-b',
            });
        }
    }

    // 4. Time trouble (timeouts)
    if (losses >= 4 && timeoutLossRate >= 25) {
        weaknesses.push({
            id: 'clock-trouble',
            category: 'clock',
            severity: timeoutLossRate >= 40 ? 'high' : 'medium',
            title: 'Clock Management & Time Trouble',
            metricLabel: `${timeoutLossRate}% of losses on time`,
            summary: `${timeoutLosses} of your ${losses} recent losses ended by flagging on time.`,
            recommendation:
                'Practice faster opening recall and play games with a small increment (e.g., 10+5 or 5+3) to convert winning endgames.',
            actionTab: 'foundations',
        });
    }

    // 5. Weakest game phase
    const validPhases = phaseBreakdown.filter((p) => p.games >= 4);
    if (validPhases.length > 0) {
        const weakestPhase = [...validPhases].sort((a, b) => a.winRate - b.winRate)[0];
        if (weakestPhase.winRate < 50) {
            const adviceMap: Record<string, string> = {
                'Short / Tactical':
                    'Many games are decided early—double-check undefended pieces and king safety before move 15.',
                Middlegame:
                    'Sharpen middlegame calculation: look for checks, captures, and threats before committing to pawn pushes.',
                Endgame:
                    'Brush up on rook activity, king opposition, and passed-pawn technique to convert long games.',
            };
            weaknesses.push({
                id: `phase-${weakestPhase.label}`,
                category: 'phase',
                severity: weakestPhase.winRate <= 38 ? 'high' : 'medium',
                title: `${weakestPhase.label} Vulnerability`,
                metricLabel: `${weakestPhase.winRate}% win (${weakestPhase.rangeLabel})`,
                summary: `In ${weakestPhase.games} games ending in ${weakestPhase.rangeLabel}, you went ${weakestPhase.wins}W–${weakestPhase.draws}D–${weakestPhase.losses}L.`,
                recommendation: adviceMap[weakestPhase.label] || 'Review losses from this phase to spot recurring patterns.',
                actionTab: 'foundations',
            });
        }
    }

    // 6. Weakest time control (if player plays >= 2 controls with >= 4 games each)
    const timeClasses: TimeClass[] = ['rapid', 'blitz', 'bullet'];
    const tcStats = timeClasses
        .map((tc) => {
            const subset = games.filter((g) => g.timeClass === tc);
            const w = subset.filter((g) => g.outcome === 'win').length;
            return {
                tc,
                games: subset.length,
                winRate: subset.length > 0 ? Math.round((w / subset.length) * 100) : 0,
            };
        })
        .filter((s) => s.games >= 4);

    if (tcStats.length >= 2) {
        const sortedTc = [...tcStats].sort((a, b) => a.winRate - b.winRate);
        const worst = sortedTc[0];
        const best = sortedTc[sortedTc.length - 1];
        if (best.winRate - worst.winRate >= 10 && worst.winRate < 50) {
            const tcName = worst.tc.charAt(0).toUpperCase() + worst.tc.slice(1);
            weaknesses.push({
                id: `tc-${worst.tc}`,
                category: 'time-control',
                severity: 'medium',
                title: `${tcName} Results Lag Behind`,
                metricLabel: `${worst.winRate}% win · ${worst.games} games`,
                summary: `Your ${tcName} win rate (${worst.winRate}%) is noticeably lower than your ${best.tc} (${best.winRate}%).`,
                recommendation: `Slow down or warm up with a few Learn Chess drills before diving into ${tcName} sessions.`,
            });
        }
    }

    // Fallback constructive insight if player is crushing everything
    if (weaknesses.length === 0 && totalGames > 0) {
        weaknesses.push({
            id: 'keep-pushing',
            category: 'opening',
            severity: 'info',
            title: 'Solid Balance Across Recent Games',
            metricLabel: `${winRate}% overall win rate`,
            summary: `Across ${totalGames} analyzed games, you have no major red-flag drop-offs yet.`,
            recommendation:
                'Explore the Openings page to deepen your highest-frequency lines and push to the next rating bracket.',
            actionTab: 'openings-w',
        });
    }

    return {
        totalGames,
        wins,
        draws,
        losses,
        winRate,
        whiteStats,
        blackStats,
        avgAccuracy,
        timeoutLossRate,
        timeoutLosses,
        phaseBreakdown,
        whiteOpenings,
        blackOpenings,
        weaknesses: weaknesses.slice(0, 4),
        games,
    };
}
