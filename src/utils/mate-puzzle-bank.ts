import type {
    PuzzleCmsTaskDto,
    PuzzleCmsTierDto,
    PlayerPuzzleConfigResponse,
} from 'src/api/puzzle-cms';
import {
    parseFen,
    isCheckmate,
    applyUciMove,
    isKingInCheck,
    positionToFen,
    coordsToSquare,
    squareToCoords,
    type PieceType,
    type PieceColor,
    type ChessPosition,
    getLegalMovesForSquare,
} from './chess-engine';

export type MateTierId =
    | 'easy'
    | 'beginner'
    | 'novice'
    | 'apprentice'
    | 'adept'
    | 'graduate'
    | 'expert'
    | 'master'
    | 'grandmaster'
    | 'legend';

export type MateMotif =
    | 'Back Rank'
    | 'Smothered Mate'
    | 'Arabian Mate'
    | 'Anastasia Mate'
    | 'Philidor Legacy'
    | 'Damiano Hunt'
    | 'Opera Mate'
    | 'Kiss of Death'
    | 'Ladder Mate'
    | 'Battery Mate'
    | 'Corridor Sac'
    | 'Deflection Cascade';

export interface MateTierMeta {
    id: MateTierId;
    name: string;
    mateIn: 1 | 2 | 3 | 4 | 5;
    count: number;
    startIndex: number; // 0-based global index
    minRating: number;
    maxRating: number;
    accent: string;
    tagline: string;
    description: string;
    unitSize: number; // puzzles per Duolingo unit (5)
}

export interface MatePuzzle {
    id: string;
    globalIndex: number; // 0..4999
    number: number; // 1..5000
    code: string;
    tierId: MateTierId;
    tierIdx: number;
    unitNumber: number; // 1..50 within tier
    mateIn: 1 | 2 | 3 | 4 | 5;
    title: string;
    motif: MateMotif;
    rating: number;
    fen: string;
    /** Alternating sequence: [player1, opp1, player2, ..., playerN] (length = 2*mateIn - 1) */
    moves: string[];
    playerColor: PieceColor;
    hint: string;
    explanation: string;
}

export const PUZZLES_PER_TIER = 500;
export const PUZZLES_PER_UNIT = 5;
export const UNITS_PER_TIER = PUZZLES_PER_TIER / PUZZLES_PER_UNIT; // 100 units per tier
export const TOTAL_MATE_PUZZLES = 5000;

export const MATE_PUZZLE_TIERS: MateTierMeta[] = [
    {
        id: 'easy',
        name: 'Easy',
        mateIn: 1,
        count: 500,
        startIndex: 0,
        minRating: 400,
        maxRating: 650,
        accent: '#58cc02',
        tagline: 'Mate in 1 · Foundations',
        description: 'Spot crisp 1-move checkmates: back-rank strikes, queen kisses, and ladders.',
        unitSize: PUZZLES_PER_UNIT,
    },
    {
        id: 'beginner',
        name: 'Beginner',
        mateIn: 1,
        count: 500,
        startIndex: 500,
        minRating: 650,
        maxRating: 850,
        accent: '#10b981',
        tagline: 'Mate in 1 · Classic Motifs',
        description: 'Master Arabian, Smothered, Opera, and deadly piece-battery mates in one.',
        unitSize: PUZZLES_PER_UNIT,
    },
    {
        id: 'novice',
        name: 'Novice',
        mateIn: 2,
        count: 500,
        startIndex: 1000,
        minRating: 850,
        maxRating: 1050,
        accent: '#0ea5e9',
        tagline: 'Mate in 2 · Forcing Checks',
        description: 'Sacrifice and deflect defenders to force checkmate in two crisp moves.',
        unitSize: PUZZLES_PER_UNIT,
    },
    {
        id: 'apprentice',
        name: 'Apprentice',
        mateIn: 2,
        count: 500,
        startIndex: 1500,
        minRating: 1050,
        maxRating: 1250,
        accent: '#2563eb',
        tagline: 'Mate in 2 · Tactical Patterns',
        description: 'Unleash Anastasia, Smothered, Opera, and Damiano 2-move mating nets.',
        unitSize: PUZZLES_PER_UNIT,
    },
    {
        id: 'adept',
        name: 'Adept',
        mateIn: 3,
        count: 500,
        startIndex: 2000,
        minRating: 1250,
        maxRating: 1450,
        accent: '#0d9488',
        tagline: 'Mate in 3 · Deep Combinations',
        description: 'Calculate 3-move double-checks, rook sacrifices, and corridor hunts.',
        unitSize: PUZZLES_PER_UNIT,
    },
    {
        id: 'graduate',
        name: 'Graduate',
        mateIn: 3,
        count: 500,
        startIndex: 2500,
        minRating: 1450,
        maxRating: 1600,
        accent: '#ea580c',
        tagline: 'Mate in 3 · Precision Finish',
        description: 'Execute Philidor smothered nets, Anastasia drives, and triple-heavy cascades.',
        unitSize: PUZZLES_PER_UNIT,
    },
    {
        id: 'expert',
        name: 'Expert',
        mateIn: 4,
        count: 500,
        startIndex: 3000,
        minRating: 1600,
        maxRating: 1750,
        accent: '#d97706',
        tagline: 'Mate in 4 · Master Calculation',
        description: 'Drive the enemy king into 4-move Philidor legacies and back-rank cascades.',
        unitSize: PUZZLES_PER_UNIT,
    },
    {
        id: 'master',
        name: 'Master',
        mateIn: 4,
        count: 500,
        startIndex: 3500,
        minRating: 1750,
        maxRating: 1900,
        accent: '#dc2626',
        tagline: 'Mate in 4 · Relentless Attacks',
        description: 'Chain forcing queen and rook sacrifices across four razor-sharp moves.',
        unitSize: PUZZLES_PER_UNIT,
    },
    {
        id: 'grandmaster',
        name: 'Grandmaster',
        mateIn: 5,
        count: 500,
        startIndex: 4000,
        minRating: 1900,
        maxRating: 2100,
        accent: '#9333ea',
        tagline: 'Mate in 5 · Grandmaster Vision',
        description: 'Visualize 5-move Philidor legacies, deep queen hunts, and corridor storms.',
        unitSize: PUZZLES_PER_UNIT,
    },
    {
        id: 'legend',
        name: 'Legend',
        mateIn: 5,
        count: 500,
        startIndex: 4500,
        minRating: 2100,
        maxRating: 2400,
        accent: '#7c3aed',
        tagline: 'Mate in 5 · Legend Gauntlet',
        description: 'Conquer the ultimate 5-move forced checkmate combinations to claim Legend.',
        unitSize: PUZZLES_PER_UNIT,
    },
];

// ============================================================================
// Chess Helpers & Symmetry Transforms
// ============================================================================

interface RawTemplate {
    fen: string;
    moves: string[];
    title: string;
    motif: MateMotif;
    hint: string;
    explanation: string;
}

type PieceSpec = [string, PieceColor, PieceType];

function buildFen(pieces: PieceSpec[], turn: PieceColor = 'w'): string | null {
    const board: ({ color: PieceColor; type: PieceType } | null)[][] = Array.from({ length: 8 }, () =>
        Array.from({ length: 8 }, () => null)
    );
    let wk = 0;
    let bk = 0;

    for (const [sq, color, type] of pieces) {
        if (sq.length !== 2) return null;
        const [r, f] = squareToCoords(sq);
        if (r < 0 || r > 7 || f < 0 || f > 7) return null;
        if (type === 'p' && (r === 0 || r === 7)) return null;
        if (board[r][f]) return null; // collision
        board[r][f] = { color, type };
        if (type === 'k') {
            if (color === 'w') wk += 1;
            else bk += 1;
        }
    }
    if (wk !== 1 || bk !== 1) return null;

    // Kings cannot be adjacent
    let wkr = -1;
    let wkf = -1;
    let bkr = -1;
    let bkf = -1;
    for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
            const p = board[r][f];
            if (p?.type === 'k') {
                if (p.color === 'w') {
                    wkr = r;
                    wkf = f;
                } else {
                    bkr = r;
                    bkf = f;
                }
            }
        }
    }
    if (Math.abs(wkr - bkr) <= 1 && Math.abs(wkf - bkf) <= 1) return null;

    const pos: ChessPosition = {
        board,
        turn,
        castling: '',
        enPassant: null,
        halfmove: 0,
        fullmove: 1,
    };

    // Non-moving side's king cannot already be in check
    const oppColor: PieceColor = turn === 'w' ? 'b' : 'w';
    if (isKingInCheck(pos, oppColor)) return null;

    return positionToFen(pos);
}

function mirrorSquareH(sq: string): string {
    const [r, f] = squareToCoords(sq);
    return coordsToSquare(r, 7 - f);
}

function flipSquareV(sq: string): string {
    const [r, f] = squareToCoords(sq);
    return coordsToSquare(7 - r, f);
}

function transformUci(uci: string, mirrorH: boolean, flipV: boolean): string {
    let from = uci.slice(0, 2);
    let to = uci.slice(2, 4);
    const promo = uci.slice(4);
    if (mirrorH) {
        from = mirrorSquareH(from);
        to = mirrorSquareH(to);
    }
    if (flipV) {
        from = flipSquareV(from);
        to = flipSquareV(to);
    }
    return `${from}${to}${promo}`;
}

function transformFen(fen: string, mirrorH: boolean, flipColor: boolean): string {
    const pos = parseFen(fen);
    const nextBoard: ({ color: PieceColor; type: PieceType } | null)[][] = Array.from(
        { length: 8 },
        () => Array.from({ length: 8 }, () => null)
    );
    for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
            const p = pos.board[r][f];
            if (!p) continue;
            const nr = flipColor ? 7 - r : r;
            const nf = mirrorH ? 7 - f : f;
            nextBoard[nr][nf] = {
                color: flipColor ? (p.color === 'w' ? 'b' : 'w') : p.color,
                type: p.type,
            };
        }
    }
    return positionToFen({
        board: nextBoard,
        turn: flipColor ? (pos.turn === 'w' ? 'b' : 'w') : pos.turn,
        castling: '',
        enPassant: null,
        halfmove: 0,
        fullmove: 1,
    });
}

function getAllLegalMoves(pos: ChessPosition) {
    const moves = [];
    for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
            const p = pos.board[r][f];
            if (p && p.color === pos.turn) {
                moves.push(...getLegalMovesForSquare(pos, coordsToSquare(r, f)));
            }
        }
    }
    return moves;
}

function hasAnyMateInOne(pos: ChessPosition): boolean {
    const moves = getAllLegalMoves(pos);
    for (const m of moves) {
        const after = applyUciMove(pos, m.uci);
        if (after && isCheckmate(after)) {
            return true;
        }
    }
    return false;
}

/**
 * Strictly verifies that a candidate puzzle:
 * 1. Has exact ply count = 2 * mateIn - 1
 * 2. Every move is legal
 * 3. Every opponent reply is UNIQUELY FORCED (only 1 legal move!)
 * 4. Ends in checkmate ONLY on the final ply
 * 5. Does NOT have an unintended Mate in 1 when mateIn >= 2
 */
export function verifyForcedMatePuzzle(
    fen: string,
    moves: string[],
    mateIn: 1 | 2 | 3 | 4 | 5
): boolean {
    if (moves.length !== mateIn * 2 - 1) return false;
    const startPos = parseFen(fen);
    if (isKingInCheck(startPos, startPos.turn === 'w' ? 'b' : 'w')) return false;

    let pos = startPos;
    for (let i = 0; i < moves.length; i += 1) {
        const isOpponentPly = i % 2 === 1;
        if (isOpponentPly) {
            const legalReplies = getAllLegalMoves(pos);
            if (legalReplies.length !== 1) return false;
            if (legalReplies[0].uci.slice(0, 4) !== moves[i].slice(0, 4)) return false;
        }
        const nextPos = applyUciMove(pos, moves[i]);
        if (!nextPos) return false;
        const isLast = i === moves.length - 1;
        if (isLast) {
            if (!isCheckmate(nextPos)) return false;
        } else if (isCheckmate(nextPos)) {
            return false;
        }
        pos = nextPos;
    }

    // Check for unintended Mate-in-1 shortcut only after the main line passes
    if (mateIn >= 2 && hasAnyMateInOne(startPos)) return false;
    return true;
}

// Safe non-interfering pawn-pair decorations placed far from the mating zone for realistic variety
const SAFE_DECOY_SETS: PieceSpec[][] = [
    [],
    [['a2', 'w', 'p'], ['a7', 'b', 'p']],
    [['b2', 'w', 'p'], ['b7', 'b', 'p']],
    [['a2', 'w', 'p'], ['b2', 'w', 'p'], ['a7', 'b', 'p']],
    [['a2', 'w', 'p'], ['a6', 'b', 'p']],
    [['b3', 'w', 'p'], ['a7', 'b', 'p']],
    [['a3', 'w', 'p'], ['b7', 'b', 'p']],
    [['a2', 'w', 'p'], ['b3', 'w', 'p'], ['b7', 'b', 'p']],
    [['c2', 'w', 'p'], ['a7', 'b', 'p']],
    [['a2', 'w', 'p'], ['c2', 'w', 'p'], ['a6', 'b', 'p']],
];

function pushWithSymmetries(
    collector: RawTemplate[],
    seenFens: Set<string>,
    limit: number,
    mateIn: 1 | 2 | 3 | 4 | 5,
    base: RawTemplate,
    allowMirrorH = true
): boolean {
    if (collector.length >= limit) return false;
    // Verify the base position once — horizontal reflection and color inversion are exact chess isometries!
    if (!verifyForcedMatePuzzle(base.fen, base.moves, mateIn)) return collector.length < limit;

    const transforms: Array<[boolean, boolean]> = allowMirrorH
        ? [
              [false, false],
              [true, false],
              [false, true],
              [true, true],
          ]
        : [
              [false, false],
              [false, true],
          ];

    for (const [mirrorH, flipColor] of transforms) {
        if (collector.length >= limit) return false;
        const fen = mirrorH || flipColor ? transformFen(base.fen, mirrorH, flipColor) : base.fen;
        if (seenFens.has(fen)) continue;
        const moves =
            mirrorH || flipColor
                ? base.moves.map((m) => transformUci(m, mirrorH, flipColor))
                : base.moves;
        seenFens.add(fen);
        collector.push({
            ...base,
            fen,
            moves,
        });
    }
    return collector.length < limit;
}

// ============================================================================
// Mate-in-1 Generator (1,000 verified distinct puzzles)
// ============================================================================

function generateMateIn1Pool(target: number): RawTemplate[] {
    const out: RawTemplate[] = [];
    const seen = new Set<string>();

    // Family 1: Back-Rank Rook Mate
    const wkBackRank = ['g1', 'h1', 'f1', 'c1', 'b1', 'a1'];
    const rookStarts = ['d1', 'e1', 'c1', 'a1', 'b1', 'd2', 'e2', 'd3', 'e3', 'c3', 'd4', 'e4', 'd5'];
    for (const decoy of SAFE_DECOY_SETS) {
        for (const wk of wkBackRank) {
            for (const rs of rookStarts) {
                if (out.length >= 260) break;
                const targetSq = `${rs[0]}8`;
                const pieces: PieceSpec[] = [
                    ['g8', 'b', 'k'],
                    ['f7', 'b', 'p'],
                    ['g7', 'b', 'p'],
                    ['h7', 'b', 'p'],
                    [wk, 'w', 'k'],
                    [rs, 'w', 'r'],
                    ...decoy,
                ];
                const fen = buildFen(pieces);
                if (!fen) continue;
                pushWithSymmetries(out, seen, 260, 1, {
                    fen,
                    moves: [`${rs}${targetSq}`],
                    title: 'Back-Rank Rook Strike',
                    motif: 'Back Rank',
                    hint: 'The enemy king is trapped behind its own pawn shield on the back rank.',
                    explanation: 'Sliding your rook straight to the back rank delivers unstoppable checkmate!',
                });
            }
        }
    }

    // Family 2: Kiss of Death (King + Queen)
    const kdKingPairs: Array<[string, string, string]> = [
        ['g8', 'g6', 'g7'],
        ['f8', 'f6', 'f7'],
        ['e8', 'e6', 'e7'],
        ['d8', 'd6', 'd7'],
        ['h8', 'g6', 'g7'],
        ['h8', 'f7', 'g7'],
    ];
    const queenStarts = ['a1', 'b1', 'c1', 'd1', 'e1', 'h1', 'a2', 'b2', 'c2', 'd2', 'e2', 'a3', 'b3', 'c3', 'd3', 'a4', 'b4', 'c4', 'a5', 'b5'];
    for (const [bk, wk, mateSq] of kdKingPairs) {
        for (const qs of queenStarts) {
            for (const decoy of SAFE_DECOY_SETS.slice(0, 4)) {
                if (out.length >= 460) break;
                const fen = buildFen([[bk, 'b', 'k'], [wk, 'w', 'k'], [qs, 'w', 'q'], ...decoy]);
                if (!fen) continue;
                pushWithSymmetries(out, seen, 460, 1, {
                    fen,
                    moves: [`${qs}${mateSq}`],
                    title: 'Kiss of Death',
                    motif: 'Kiss of Death',
                    hint: 'Your king guards the mating square right in front of the enemy king.',
                    explanation: 'Bring the queen directly in front of the enemy king — protected by your own king, it is checkmate!',
                });
            }
        }
    }

    // Family 3: Double-Rook Ladder Mate
    const ladderRooks = ['b1', 'b2', 'b3', 'b4', 'b5', 'c1', 'c2', 'c3', 'c4', 'd1', 'd2', 'd3', 'e1', 'e2', 'f1'];
    const ladderKings = ['g1', 'h1', 'f2', 'g2', 'h2'];
    for (const bk of ['e8', 'f8', 'g8', 'd8']) {
        for (const wk of ladderKings) {
            for (const rs of ladderRooks) {
                if (out.length >= 600) break;
                const mateSq = `${rs[0]}8`;
                const fen = buildFen([
                    [bk, 'b', 'k'],
                    [wk, 'w', 'k'],
                    ['a7', 'w', 'r'],
                    [rs, 'w', 'r'],
                ]);
                if (!fen) continue;
                pushWithSymmetries(out, seen, 600, 1, {
                    fen,
                    moves: [`${rs}${mateSq}`],
                    title: 'Rolling Ladder Mate',
                    motif: 'Ladder Mate',
                    hint: 'One rook seals the 7th rank — use the second rook to seal the back rank!',
                    explanation: 'The two rooks work together like a ladder, cutting off every escape square.',
                });
            }
        }
    }

    // Family 4: Arabian Corner Mate (Knight + Rook)
    const arabianRooks = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'a7', 'b7', 'c7', 'd7', 'e7', 'f7'];
    const arabianKings = ['a1', 'b1', 'c1', 'd1', 'e1', 'f1', 'g1', 'h1', 'a2', 'b2', 'c2'];
    for (const decoy of SAFE_DECOY_SETS.slice(0, 5)) {
        for (const wk of arabianKings) {
            for (const rs of arabianRooks) {
                if (out.length >= 740) break;
                const mateSq = rs[0] === 'g' ? 'g8' : 'h7';
                const fen = buildFen([
                    ['h8', 'b', 'k'],
                    ['f6', 'w', 'n'],
                    [rs, 'w', 'r'],
                    [wk, 'w', 'k'],
                    ...decoy,
                ]);
                if (!fen) continue;
                pushWithSymmetries(out, seen, 740, 1, {
                    fen,
                    moves: [`${rs}${mateSq}`],
                    title: 'Arabian Corner Mate',
                    motif: 'Arabian Mate',
                    hint: 'Your knight guards both the corner escape square and the rook landing square.',
                    explanation: 'Classic Arabian Mate — knight and rook trap the king cleanly in the corner!',
                });
            }
        }
    }

    // Family 5: Smothered Mate in 1
    const smKnightStarts = ['h6', 'e5', 'g5', 'd6', 'd8'];
    const smKings = ['g1', 'h1', 'f1', 'c1', 'b1', 'a1', 'd1', 'e1'];
    for (const decoy of SAFE_DECOY_SETS) {
        for (const wk of smKings) {
            for (const ns of smKnightStarts) {
                if (out.length >= 870) break;
                const fen = buildFen([
                    ['h8', 'b', 'k'],
                    ['g8', 'b', 'r'],
                    ['g7', 'b', 'p'],
                    ['h7', 'b', 'p'],
                    [ns, 'w', 'n'],
                    [wk, 'w', 'k'],
                    ...decoy,
                ]);
                if (!fen) continue;
                pushWithSymmetries(out, seen, 870, 1, {
                    fen,
                    moves: [`${ns}f7`],
                    title: 'Smothered Knight Strike',
                    motif: 'Smothered Mate',
                    hint: 'The enemy king is completely boxed in by its own rook and pawns.',
                    explanation: 'The knight jumps in to deliver a classic smothered checkmate!',
                });
            }
        }
    }

    // Family 6: Opera Mate (Rook + Bishop guarding d8 cleanly via a5/b6 or g5 with e7 open)
    const operaRooks = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6'];
    const operaBishops = ['a5', 'b6', 'c7'];
    const operaKings = ['g1', 'h1', 'f1', 'c1', 'b1', 'a1', 'e1'];
    for (const decoy of SAFE_DECOY_SETS) {
        for (const bs of operaBishops) {
            for (const wk of operaKings) {
                for (const rs of operaRooks) {
                    if (out.length >= target) break;
                    const fen = buildFen([
                        ['e8', 'b', 'k'],
                        ['f8', 'b', 'b'],
                        ['e7', 'b', 'p'],
                        ['f7', 'b', 'p'],
                        [bs, 'w', 'b'],
                        [rs, 'w', 'r'],
                        [wk, 'w', 'k'],
                        ...decoy,
                    ]);
                    if (!fen) continue;
                    pushWithSymmetries(out, seen, target, 1, {
                        fen,
                        moves: [`${rs}d8`],
                        title: 'Opera Bishop & Rook Mate',
                        motif: 'Opera Mate',
                        hint: 'Your bishop controls the key back-rank square right beside the enemy king.',
                        explanation:
                            'Inspired by Paul Morphy’s Opera Game — rook and bishop seal the back rank!',
                    });
                }
            }
        }
    }

    return out;
}

// ============================================================================
// Mate-in-2 Generator (1,000 verified distinct puzzles)
// ============================================================================

function generateMateIn2Pool(target: number): RawTemplate[] {
    const out: RawTemplate[] = [];
    const seen = new Set<string>();

    // Family 1: Smothered Queen Sacrifice in 2 (1. Qg8+ Rxg8 2. Nf7#)
    const smQStarts = ['a2', 'b3', 'c4', 'd5', 'e6', 'g2', 'g3', 'g4', 'g5', 'g6'];
    const smBlackRooks = ['f8', 'e8', 'd8', 'c8', 'b8', 'a8'];
    const smWks = ['g1', 'h1', 'f1', 'c1', 'b1', 'a1'];
    for (const decoy of SAFE_DECOY_SETS.slice(0, 5)) {
        for (const br of smBlackRooks) {
            for (const wk of smWks) {
                for (const qs of smQStarts) {
                    if (out.length >= 340) break;
                    const fen = buildFen([
                        ['h8', 'b', 'k'],
                        [br, 'b', 'r'],
                        ['g7', 'b', 'p'],
                        ['h7', 'b', 'p'],
                        ['h6', 'w', 'n'],
                        [qs, 'w', 'q'],
                        [wk, 'w', 'k'],
                        ...decoy,
                    ]);
                    if (!fen) continue;
                    pushWithSymmetries(out, seen, 340, 2, {
                        fen,
                        moves: [`${qs}g8`, `${br}g8`, 'h6f7'],
                        title: 'Smothered Queen Sacrifice',
                        motif: 'Smothered Mate',
                        hint: 'Sacrifice your queen on the corner back-rank square to seal the king inside!',
                        explanation: '1. Qg8+! Rxg8 (forced, since the knight guards g8) 2. Nf7# — smothered checkmate!',
                    });
                }
            }
        }
    }

    // Family 2: Anastasia's Mate in 2 (1. Qxh7+ Kxh7 2. Rh3#)
    const anaQStarts = ['d3', 'e4', 'f5', 'g6', 'h5', 'h6'];
    const anaRStarts = ['a3', 'b3', 'c3', 'e3', 'f3', 'g3', 'a4', 'b4', 'c4', 'd4', 'a5', 'b5', 'c5'];
    const anaWks = ['g1', 'f1', 'c1', 'b1', 'a1'];
    for (const decoy of SAFE_DECOY_SETS.slice(0, 4)) {
        for (const wk of anaWks) {
            for (const rs of anaRStarts) {
                for (const qs of anaQStarts) {
                    if (out.length >= 640) break;
                    const rookMateSq = `h${rs[1]}`;
                    const fen = buildFen([
                        ['h8', 'b', 'k'],
                        ['g7', 'b', 'p'],
                        ['h7', 'b', 'p'],
                        ['e7', 'w', 'n'],
                        [qs, 'w', 'q'],
                        [rs, 'w', 'r'],
                        [wk, 'w', 'k'],
                        ...decoy,
                    ]);
                    if (!fen) continue;
                    pushWithSymmetries(out, seen, 640, 2, {
                        fen,
                        moves: [`${qs}h7`, 'h8h7', `${rs}${rookMateSq}`],
                        title: "Anastasia's Queen Sacrifice",
                        motif: 'Anastasia Mate',
                        hint: 'Your knight already seals the g-file! Pull the king onto the h-file with a queen sacrifice.',
                        explanation: 'Sacrificing the queen opens the h-file so your rook swings over for Anastasia’s Mate!',
                    });
                }
            }
        }
    }

    // Family 3: Back-Rank Overload Sacrifice in 2 (1. Qxe8+ Rxe8 2. Rxe8#)
    const brFiles = ['e', 'd', 'c'];
    const brWks = ['g1', 'h1', 'f1', 'b1', 'a1'];
    for (const decoy of SAFE_DECOY_SETS.slice(0, 6)) {
        for (const file of brFiles) {
            const defRankSq = `${file}8`;
            const otherDefSq = file === 'e' ? 'a8' : file === 'd' ? 'a8' : 'e8';
            const qSquares = [`${file}4`, `${file}5`, `${file}6`, `${file}3`];
            const rSquares = [`${file}1`, `${file}2`];
            for (const wk of brWks) {
                for (const qs of qSquares) {
                    for (const rs of rSquares) {
                        if (out.length >= 860) break;
                        const fen = buildFen([
                            ['g8', 'b', 'k'],
                            ['f7', 'b', 'p'],
                            ['g7', 'b', 'p'],
                            ['h7', 'b', 'p'],
                            [otherDefSq, 'b', 'r'],
                            [qs, 'w', 'q'],
                            [rs, 'w', 'r'],
                            [wk, 'w', 'k'],
                            ...decoy,
                        ]);
                        if (!fen) continue;
                        pushWithSymmetries(out, seen, 860, 2, {
                            fen,
                            moves: [`${qs}${defRankSq}`, `${otherDefSq}${defRankSq}`, `${rs}${defRankSq}`],
                            title: 'Back-Rank Deflection',
                            motif: 'Back Rank',
                            hint: 'Crash into the back rank with your queen to eliminate the lone defender.',
                            explanation: 'The queen sacrifice drags away the defending rook so your rook delivers back-rank mate!',
                        });
                    }
                }
            }
        }
    }

    // Family 4: Opera Sacrifice in 2 (1. Qb8+ Nxb8 2. Rd8#)
    // Bishop on a5/b6 guards d8 unobstructed while d7 knight is forced to capture on b8!
    const opQStarts = ['b3', 'b4', 'b5', 'b6', 'b7', 'a7', 'c7', 'd6', 'e5', 'f4'];
    const opRStarts = ['d1', 'd2', 'd3', 'd4', 'd5'];
    const opBishops = ['a5', 'b6'];
    const opWks = ['g1', 'h1', 'f1', 'c1', 'a1'];
    for (const decoy of SAFE_DECOY_SETS.slice(0, 5)) {
        for (const bs of opBishops) {
            for (const wk of opWks) {
                for (const rs of opRStarts) {
                    for (const qs of opQStarts) {
                        if (out.length >= target) break;
                        const fen = buildFen([
                            ['e8', 'b', 'k'],
                            ['f8', 'b', 'b'],
                            ['d7', 'b', 'n'],
                            ['e7', 'b', 'p'],
                            ['f7', 'b', 'p'],
                            [bs, 'w', 'b'],
                            [qs, 'w', 'q'],
                            [rs, 'w', 'r'],
                            [wk, 'w', 'k'],
                            ...decoy,
                        ]);
                        if (!fen) continue;
                        pushWithSymmetries(out, seen, target, 2, {
                            fen,
                            moves: [`${qs}b8`, 'd7b8', `${rs}d8`],
                            title: 'Morphy’s Opera Sacrifice',
                            motif: 'Opera Mate',
                            hint: 'Sacrifice your queen to pull the knight off d7 and open the d-file!',
                            explanation:
                                '1. Qb8+! Nxb8 2. Rd8# — the famous Opera Game queen sacrifice!',
                        });
                    }
                }
            }
        }
    }

    return out;
}

// ============================================================================
// Mate-in-3 Generator (1,000 verified distinct puzzles)
// ============================================================================

function generateMateIn3Pool(target: number): RawTemplate[] {
    const out: RawTemplate[] = [];
    const seen = new Set<string>();

    // Family 1: Philidor Smothered Mate in 3 (1. Nh6+ Kh8 2. Qg8+ Rxg8 3. Nf7#)
    const phQStarts = ['a2', 'b3', 'c4', 'd5'];
    const phBlackRooks = ['f8', 'e8', 'd8', 'c8', 'b8', 'a8'];
    const phBishops = ['a3', 'b4', 'c5', 'd6']; // controls f8 when Black rook is not on f8
    const phWks = ['g1', 'h1', 'f1', 'c1', 'b1', 'a1'];
    for (const decoy of SAFE_DECOY_SETS.slice(0, 5)) {
        for (const br of phBlackRooks) {
            for (const bs of phBishops) {
                for (const qs of phQStarts) {
                    for (const wk of phWks) {
                        if (out.length >= 380) break;
                        const pieces: PieceSpec[] = [
                            ['g8', 'b', 'k'],
                            [br, 'b', 'r'],
                            ['g7', 'b', 'p'],
                            ['h7', 'b', 'p'],
                            ['f7', 'w', 'n'],
                            [qs, 'w', 'q'],
                            [wk, 'w', 'k'],
                            ...decoy,
                        ];
                        if (br !== 'f8') pieces.push([bs, 'w', 'b']);
                        const fen = buildFen(pieces);
                        if (!fen) continue;
                        pushWithSymmetries(out, seen, 380, 3, {
                            fen,
                            moves: ['f7h6', 'g8h8', `${qs}g8`, `${br}g8`, 'h6f7'],
                            title: 'Philidor Double-Check Smother',
                            motif: 'Philidor Legacy',
                            hint: 'Unleash a double check with your knight to force the king into the corner!',
                            explanation: '1. Nh6+! (double check) Kh8 2. Qg8+! Rxg8 3. Nf7# — iconic smothered checkmate!',
                        });
                    }
                }
            }
        }
    }

    // Family 2: Extended Anastasia in 3 (1. Ne7+ Kh8 2. Qxh7+ Kxh7 3. Rh3#)
    const anaNStarts = ['c6', 'd5', 'f5', 'g6', 'c8'];
    const anaQStarts = ['d3', 'e4', 'f5', 'h5'];
    const anaRStarts = ['a3', 'b3', 'c3', 'e3', 'f3', 'a4', 'b4', 'c4', 'a5', 'b5'];
    const anaWks = ['g1', 'f1', 'c1', 'b1', 'a1'];
    for (const decoy of SAFE_DECOY_SETS.slice(0, 4)) {
        for (const ns of anaNStarts) {
            for (const qs of anaQStarts) {
                for (const rs of anaRStarts) {
                    for (const wk of anaWks) {
                        if (out.length >= 700) break;
                        const rookMateSq = `h${rs[1]}`;
                        const fen = buildFen([
                            ['g8', 'b', 'k'],
                            ['f8', 'b', 'r'],
                            ['f7', 'b', 'p'],
                            ['g7', 'b', 'p'],
                            ['h7', 'b', 'p'],
                            [ns, 'w', 'n'],
                            [qs, 'w', 'q'],
                            [rs, 'w', 'r'],
                            [wk, 'w', 'k'],
                            ...decoy,
                        ]);
                        if (!fen) continue;
                        pushWithSymmetries(out, seen, 700, 3, {
                            fen,
                            moves: [`${ns}e7`, 'g8h8', `${qs}h7`, 'h8h7', `${rs}${rookMateSq}`],
                            title: "Anastasia's 3-Move Storm",
                            motif: 'Anastasia Mate',
                            hint: 'First drive the king into the corner with a knight check, then sacrifice the queen!',
                            explanation: '1. Ne7+! Kh8 2. Qxh7+! Kxh7 3. Rh# completes the full 3-move Anastasia’s Mate!',
                        });
                    }
                }
            }
        }
    }

    // Family 3: Damiano Corridor Hunt in 3 (1. Rh8+ Kxh8 2. Qh5+ Kg8 3. Qh7#)
    const damQStarts = ['h2', 'h3', 'h4', 'e2', 'd1', 'f3', 'g4'];
    const damRStarts = ['h1', 'h5', 'h6'];
    const damGuards: PieceSpec[] = [
        ['g5', 'w', 'n'],
        ['f6', 'w', 'p'],
    ];
    const damWks = ['g1', 'f1', 'c1', 'b1', 'a1', 'd1', 'e1'];
    for (const decoy of SAFE_DECOY_SETS.slice(0, 5)) {
        for (const guard of damGuards) {
            for (const wk of damWks) {
                for (const qs of damQStarts) {
                    for (const rs of damRStarts) {
                        if (out.length >= target) break;
                        const qCheckSq = 'h5';
                        const fen = buildFen([
                            ['g8', 'b', 'k'],
                            ['f8', 'b', 'r'],
                            ['f7', 'b', 'p'],
                            ['g7', 'b', 'p'],
                            guard,
                            [rs, 'w', 'r'],
                            [qs, 'w', 'q'],
                            [wk, 'w', 'k'],
                            ...decoy,
                        ]);
                        if (!fen) continue;
                        pushWithSymmetries(out, seen, target, 3, {
                            fen,
                            moves: [`${rs}h8`, 'g8h8', `${qs}${qCheckSq}`, 'h8g8', `${qCheckSq}h7`],
                            title: 'Damiano Corridor Sacrifice',
                            motif: 'Damiano Hunt',
                            hint: 'Sacrifice your rook in the corner to drag the king into a lethal queen corridor.',
                            explanation: '1. Rh8+! Kxh8 2. Qh5+ Kg8 3. Qh7# — textbook Damiano corridor checkmate!',
                        });
                    }
                }
            }
        }
    }

    return out;
}

// ============================================================================
// Mate-in-4 Generator (1,000 verified distinct puzzles)
// ============================================================================

function generateMateIn4Pool(target: number): RawTemplate[] {
    const out: RawTemplate[] = [];
    const seen = new Set<string>();

    // Family 1: Full 4-Move Philidor's Legacy (1. Nf7+ Kg8 2. Nh6+ Kh8 3. Qg8+ Rxg8 4. Nf7#)
    const phQStarts = ['a2', 'b3', 'c4', 'd5'];
    const phNStarts = ['g5', 'e5', 'd6', 'd8', 'h6'];
    const phBStarts = ['a3', 'b4', 'c5', 'd6'];
    const phBlackRooks = ['e8', 'd8', 'c8', 'b8', 'a8'];
    const phWks = ['g1', 'h1', 'f1', 'c1', 'b1', 'a1'];

    for (const decoy of SAFE_DECOY_SETS.slice(0, 5)) {
        for (const br of phBlackRooks) {
            for (const bs of phBStarts) {
                for (const qs of phQStarts) {
                    for (const ns of phNStarts) {
                        for (const wk of phWks) {
                            if (out.length >= 620) break;
                            const fen = buildFen([
                                ['h8', 'b', 'k'],
                                [br, 'b', 'r'],
                                ['g7', 'b', 'p'],
                                ['h7', 'b', 'p'],
                                [bs, 'w', 'b'],
                                [qs, 'w', 'q'],
                                [ns, 'w', 'n'],
                                [wk, 'w', 'k'],
                                ...decoy,
                            ]);
                            if (!fen) continue;
                            pushWithSymmetries(out, seen, 620, 4, {
                                fen,
                                moves: [
                                    `${ns}f7`,
                                    'h8g8',
                                    'f7h6',
                                    'g8h8',
                                    `${qs}g8`,
                                    `${br}g8`,
                                    'h6f7',
                                ],
                                title: "Philidor's Legacy in 4",
                                motif: 'Philidor Legacy',
                                hint: 'Begin the windmill with Nf7+! Then unleash a double check before the queen sacrifice.',
                                explanation:
                                    '1. Nf7+ Kg8 2. Nh6+! (double check) Kh8 3. Qg8+!! Rxg8 4. Nf7# — Philidor’s Legacy!',
                            });
                        }
                    }
                }
            }
        }
    }

    // Family 2: 4-Move Damiano Royal Hunt (1. Rh8+ Kxh8 2. Qh5+ Kg8 3. Qh7+ Kf8 4. Qh8#)
    const d4QStarts = ['h2', 'h3', 'h4', 'e2', 'd1', 'f3', 'g4'];
    const d4RStarts = ['h1', 'h5', 'h6'];
    const d4Wks = ['g1', 'f1', 'c1', 'b1', 'a1', 'd1', 'e1'];
    const d4Guards: PieceSpec[][] = [
        [['g5', 'w', 'n'], ['e7', 'b', 'p'], ['d8', 'b', 'r']],
        [['g5', 'w', 'n'], ['e7', 'b', 'p'], ['e8', 'b', 'r']],
        [['g5', 'w', 'n'], ['e7', 'b', 'p'], ['e8', 'b', 'b']],
        [['g5', 'w', 'n'], ['e7', 'b', 'p'], ['e8', 'b', 'n']],
    ];
    for (const decoy of SAFE_DECOY_SETS.slice(0, 6)) {
        for (const extra of d4Guards) {
            for (const wk of d4Wks) {
                for (const qs of d4QStarts) {
                    for (const rs of d4RStarts) {
                        if (out.length >= 840) break;
                        const fen = buildFen([
                            ['g8', 'b', 'k'],
                            ['g7', 'b', 'p'],
                            [rs, 'w', 'r'],
                            [qs, 'w', 'q'],
                            [wk, 'w', 'k'],
                            ...extra,
                            ...decoy,
                        ]);
                        if (!fen) continue;
                        pushWithSymmetries(out, seen, 840, 4, {
                            fen,
                            moves: [`${rs}h8`, 'g8h8', `${qs}h5`, 'h8g8', 'h5h7', 'g8f8', 'h7h8'],
                            title: 'Royal Corridor Hunt in 4',
                            motif: 'Damiano Hunt',
                            hint: 'Sacrifice the rook on h8, chase the king out to f8, and finish on the back rank!',
                            explanation:
                                '1. Rh8+! Kxh8 2. Qh5+ Kg8 3. Qh7+ Kf8 4. Qh8# — relentless 4-move king hunt!',
                        });
                    }
                }
            }
        }
    }

    // Family 3: 4-Move Damiano Queen+Rook Finish with Extra Pawn Structures & Back-Rank Interposition
    // (1. Rh8+ Kxh8 2. Qh5+ Kg8 3. Qh7+ Kf8 4. Qh8# with pawn on f6/e6 or knight on g5 + varied defenders)
    const d4ExtraQStarts = ['g4', 'f3', 'e2', 'd1', 'h2', 'h3', 'h4', 'c1', 'd2'];
    const d4ExtraRStarts = ['h1', 'h5', 'h6', 'h7'];
    const d4ExtraWks = ['g1', 'f1', 'c1', 'b1', 'a1', 'd1', 'e1', 'g2', 'f2'];
    const d4ExtraGuards: PieceSpec[][] = [
        [['g5', 'w', 'n'], ['e7', 'b', 'p'], ['d8', 'b', 'q']],
        [['g5', 'w', 'n'], ['e7', 'b', 'p'], ['d8', 'b', 'b']],
        [['g5', 'w', 'n'], ['e7', 'b', 'p'], ['d8', 'b', 'n']],
        [['g5', 'w', 'n'], ['e7', 'b', 'p'], ['c8', 'b', 'r'], ['d7', 'b', 'p']],
        [['f6', 'w', 'p'], ['e7', 'b', 'p'], ['e8', 'b', 'r']],
        [['f6', 'w', 'p'], ['e7', 'b', 'p'], ['e8', 'b', 'b']],
    ];
    for (const decoy of SAFE_DECOY_SETS) {
        for (const extra of d4ExtraGuards) {
            for (const wk of d4ExtraWks) {
                for (const qs of d4ExtraQStarts) {
                    for (const rs of d4ExtraRStarts) {
                        if (out.length >= target) break;
                        const fen = buildFen([
                            ['g8', 'b', 'k'],
                            ['g7', 'b', 'p'],
                            [rs, 'w', 'r'],
                            [qs, 'w', 'q'],
                            [wk, 'w', 'k'],
                            ...extra,
                            ...decoy,
                        ]);
                        if (!fen) continue;
                        pushWithSymmetries(out, seen, target, 4, {
                            fen,
                            moves: [`${rs}h8`, 'g8h8', `${qs}h5`, 'h8g8', 'h5h7', 'g8f8', 'h7h8'],
                            title: 'Corridor Sacrifice in 4',
                            motif: 'Corridor Sac',
                            hint: 'Blast open the h-file with a corner rook sacrifice and hunt the king down the back rank!',
                            explanation:
                                '1. Rh8+! Kxh8 2. Qh5+ Kg8 3. Qh7+ Kf8 4. Qh8# — forced 4-move corridor mate!',
                        });
                    }
                }
            }
        }
    }

    return out;
}

// ============================================================================
// Mate-in-5 Generator (1,000 verified distinct puzzles — Grandmaster & Legend!)
// ============================================================================

function generateMateIn5Pool(target: number): RawTemplate[] {
    const out: RawTemplate[] = [];
    const seen = new Set<string>();

    // Family 1: 5-Move Philidor's Legacy with Queen Entry Check
    // (1. Qb3+ Kh8 2. Nf7+ Kg8 3. Nh6+ Kh8 4. Qg8+ Rxg8 5. Nf7#)
    const entryTargets: Array<{ qCheck: string; qStarts: string[] }> = [
        { qCheck: 'b3', qStarts: ['b1', 'b2', 'a4', 'c2', 'd3', 'e3', 'f3'] },
        { qCheck: 'c4', qStarts: ['c1', 'c2', 'c3', 'a4', 'b4', 'd3', 'e4', 'f4'] },
        { qCheck: 'd5', qStarts: ['d1', 'd2', 'd3', 'd4', 'a5', 'b5', 'c5', 'e4'] },
        { qCheck: 'a2', qStarts: ['a1', 'a4', 'b2', 'c2', 'd2', 'e2'] },
    ];
    const ph5NStarts = ['g5', 'e5', 'd6', 'h6'];
    const ph5BStarts = ['a3', 'b4', 'c5', 'd6'];
    const ph5BlackRooks = ['e8', 'd8', 'c8', 'b8', 'a8'];
    const ph5Wks = ['g1', 'h1', 'f1', 'c1', 'b1', 'a1'];

    for (const decoy of SAFE_DECOY_SETS.slice(0, 4)) {
        for (const br of ph5BlackRooks) {
            for (const bs of ph5BStarts) {
                for (const { qCheck, qStarts } of entryTargets) {
                    for (const qs of qStarts) {
                        for (const ns of ph5NStarts) {
                            for (const wk of ph5Wks) {
                                if (out.length >= 640) break;
                                const fen = buildFen([
                                    ['g8', 'b', 'k'],
                                    [br, 'b', 'r'],
                                    ['g7', 'b', 'p'],
                                    ['h7', 'b', 'p'],
                                    [bs, 'w', 'b'],
                                    [qs, 'w', 'q'],
                                    [ns, 'w', 'n'],
                                    [wk, 'w', 'k'],
                                    ...decoy,
                                ]);
                                if (!fen) continue;
                                pushWithSymmetries(out, seen, 640, 5, {
                                    fen,
                                    moves: [
                                        `${qs}${qCheck}`,
                                        'g8h8',
                                        `${ns}f7`,
                                        'h8g8',
                                        'f7h6',
                                        'g8h8',
                                        `${qCheck}g8`,
                                        `${br}g8`,
                                        'h6f7',
                                    ],
                                    title: 'Legend Philidor Legacy in 5',
                                    motif: 'Philidor Legacy',
                                    hint: 'First seize the a2-g8 diagonal with a queen check to force the king into the corner!',
                                    explanation:
                                        '1. Q+ Kh8 2. Nf7+ Kg8 3. Nh6+! Kh8 4. Qg8+!! Rxg8 5. Nf7# — a 5-move masterpiece!',
                                });
                            }
                        }
                    }
                }
            }
        }
    }

    // Family 2: 5-Move Twin-Rook Corridor Sacrifice + Queen Finish
    // (1. Rh8+ Kxh8 2. Rh1+ Kg8 3. Rh8+ Kxh8 4. Qh5+ Kg8 5. Qh7#)
    const c5QStarts = ['e2', 'd1', 'f3', 'g4', 'd2', 'e3', 'f4', 'c1', 'b2'];
    const c5R1Starts = ['h6', 'h5', 'h4', 'h3', 'h2'];
    const c5R2Starts = ['a1', 'b1', 'c1', 'd1', 'e1', 'f1', 'g1'];
    const c5Wks = ['g2', 'f2', 'e1', 'c2', 'b2', 'a2', 'a1', 'b1'];
    for (const decoy of SAFE_DECOY_SETS.slice(0, 5)) {
        for (const r1 of c5R1Starts) {
            for (const r2 of c5R2Starts) {
                for (const qs of c5QStarts) {
                    for (const wk of c5Wks) {
                        if (out.length >= target) break;
                        const fen = buildFen([
                            ['g8', 'b', 'k'],
                            ['f8', 'b', 'r'],
                            ['f7', 'b', 'p'],
                            ['g7', 'b', 'p'],
                            ['g5', 'w', 'n'],
                            [r1, 'w', 'r'],
                            [r2, 'w', 'r'],
                            [qs, 'w', 'q'],
                            [wk, 'w', 'k'],
                            ...decoy,
                        ]);
                        if (!fen) continue;
                        pushWithSymmetries(out, seen, target, 5, {
                            fen,
                            moves: [
                                `${r1}h8`,
                                'g8h8',
                                `${r2}h1`,
                                'h8g8',
                                'h1h8',
                                'g8h8',
                                `${qs}h5`,
                                'h8g8',
                                'h5h7',
                            ],
                            title: 'Double-Rook Corridor Storm in 5',
                            motif: 'Corridor Sac',
                            hint: 'Sacrifice both rooks in the corner to open the corridor, then march the queen in!',
                            explanation:
                                '1. Rh8+! Kxh8 2. Rh1+ Kg8 3. Rh8+!! Kxh8 4. Qh5+ Kg8 5. Qh7# — unstoppable 5-move storm!',
                        });
                    }
                }
            }
        }
    }

    return out;
}

// ============================================================================
// Deterministic Shuffler & Lazy Per-Depth Cache (Fast < 15ms per 1,000 mates)
// ============================================================================

function deterministicInterleave<T>(items: T[], seed: number): T[] {
    const arr = [...items];
    let s = seed;
    for (let i = arr.length - 1; i > 0; i -= 1) {
        s = (s * 1664525 + 1013904223) % 4294967296;
        const j = s % (i + 1);
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
    }
    return arr;
}

const depthPoolCache = new Map<1 | 2 | 3 | 4 | 5, RawTemplate[]>();

function getDepthPool(mateIn: 1 | 2 | 3 | 4 | 5): RawTemplate[] {
    const cached = depthPoolCache.get(mateIn);
    if (cached) return cached;

    let raw: RawTemplate[];
    switch (mateIn) {
        case 1:
            raw = generateMateIn1Pool(1000);
            break;
        case 2:
            raw = generateMateIn2Pool(1000);
            break;
        case 3:
            raw = generateMateIn3Pool(1000);
            break;
        case 4:
            raw = generateMateIn4Pool(1000);
            break;
        case 5:
            raw = generateMateIn5Pool(1000);
            break;
        default:
            raw = [];
    }

    const mixed = deterministicInterleave(raw, 42017 + mateIn * 7919);
    depthPoolCache.set(mateIn, mixed);
    return mixed;
}

export interface CustomPuzzleUnit {
    globalUnitIdx: number;
    tierIdx: number;
    unitNumber: number;
    totalUnitsInTier: number;
    puzzles: MatePuzzle[];
}

const cmsTierOverrides = new Map<number, PuzzleCmsTierDto>();
const cmsCustomPuzzlesByGlobalIdx = new Map<number, PuzzleCmsTaskDto>();
let cmsAllCustomPuzzles: MatePuzzle[] = [];
let cmsCustomUnits: CustomPuzzleUnit[] = [];

export function applyPuzzleCmsConfig(config: PlayerPuzzleConfigResponse | null): void {
    cmsTierOverrides.clear();
    cmsCustomPuzzlesByGlobalIdx.clear();
    cmsAllCustomPuzzles = [];
    cmsCustomUnits = [];
    if (!config || !Array.isArray(config.tiers)) return;

    const sortedTiers = [...config.tiers].sort((a, b) => a.tierIndex - b.tierIndex);

    for (const tier of sortedTiers) {
        cmsTierOverrides.set(tier.tierIndex, tier);
        const tierStart = tier.tierIndex * PUZZLES_PER_TIER;
        for (const puz of tier.puzzles ?? []) {
            if (!puz.enabled || !puz.fen || !puz.moves || puz.moves.length === 0) continue;
            const slotOffset = Math.max(0, Math.min(PUZZLES_PER_TIER - 1, (puz.slotNumber || 1) - 1));
            cmsCustomPuzzlesByGlobalIdx.set(tierStart + slotOffset, puz);
        }
    }

    // Build strictly CMS-configured puzzle list & units (no built-in fallback)
    let runningGlobalIdx = 0;
    let runningUnitIdx = 0;

    for (const tierCfg of sortedTiers) {
        if (tierCfg.enabled === false) continue;
        const effectiveTier = getEffectiveMateTierMeta(tierCfg.tierIndex);
        const validTasks = (tierCfg.puzzles ?? [])
            .filter((p) => p.enabled !== false && Boolean(p.fen?.trim()) && Array.isArray(p.moves) && p.moves.length > 0)
            .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0) || (a.slotNumber ?? 0) - (b.slotNumber ?? 0));

        if (validTasks.length === 0) continue;

        const totalUnitsInTier = Math.ceil(validTasks.length / PUZZLES_PER_UNIT);
        for (let u = 0; u < totalUnitsInTier; u += 1) {
            const chunk = validTasks.slice(u * PUZZLES_PER_UNIT, (u + 1) * PUZZLES_PER_UNIT);
            const unitPuzzles: MatePuzzle[] = chunk.map((puz, localIdx) => {
                const globalIndex = runningGlobalIdx;
                runningGlobalIdx += 1;
                const number = globalIndex + 1;
                const clampedMate = Math.max(
                    1,
                    Math.min(5, puz.mateIn || effectiveTier.mateIn)
                ) as 1 | 2 | 3 | 4 | 5;
                const playerColor: PieceColor = puz.fen.trim().split(/\s+/)[1] === 'b' ? 'b' : 'w';
                const stableId =
                    puz.puzzleKey?.trim() ||
                    `cms-puz-${effectiveTier.id}-${u + 1}-${localIdx + 1}`;
                const built: MatePuzzle = {
                    id: stableId,
                    globalIndex,
                    number,
                    code: `M${clampedMate}-${String(number).padStart(4, '0')}`,
                    tierId: effectiveTier.id,
                    tierIdx: tierCfg.tierIndex,
                    unitNumber: u + 1,
                    mateIn: clampedMate,
                    title: puz.title?.trim() || `Puzzle #${number}`,
                    motif: (puz.motif as MateMotif) || 'Back Rank',
                    rating: puz.rating || effectiveTier.minRating,
                    fen: puz.fen.trim(),
                    moves: puz.moves,
                    playerColor,
                    hint: puz.hint?.trim() || 'Look for the forcing winning move.',
                    explanation: puz.explanation?.trim() || 'Well played!',
                };
                cmsAllCustomPuzzles.push(built);
                return built;
            });

            cmsCustomUnits.push({
                globalUnitIdx: runningUnitIdx,
                tierIdx: tierCfg.tierIndex,
                unitNumber: u + 1,
                totalUnitsInTier,
                puzzles: unitPuzzles,
            });
            runningUnitIdx += 1;
        }
    }
}

export function getCustomPuzzleUnits(): CustomPuzzleUnit[] {
    return cmsCustomUnits;
}

export function getTotalCustomPuzzleCount(): number {
    return cmsAllCustomPuzzles.length;
}

export function getCustomPuzzleByGlobalIndex(globalIndex: number): MatePuzzle | null {
    if (globalIndex < 0 || globalIndex >= cmsAllCustomPuzzles.length) return null;
    return cmsAllCustomPuzzles[globalIndex] ?? null;
}

export function getEffectiveMateTierMeta(tierIdx: number): MateTierMeta {
    const base = MATE_PUZZLE_TIERS[tierIdx] ?? MATE_PUZZLE_TIERS[0];
    const override = cmsTierOverrides.get(tierIdx);
    if (!override) return base;
    const clampedMate = Math.max(1, Math.min(5, override.mateIn || base.mateIn)) as 1 | 2 | 3 | 4 | 5;
    return {
        ...base,
        name: override.name || base.name,
        mateIn: clampedMate,
        tagline: override.tagline || base.tagline,
        description: override.description || base.description,
        accent: override.accentColor || base.accent,
        minRating: override.minRating || base.minRating,
        maxRating: override.maxRating || base.maxRating,
    };
}

export function getEffectiveHintCostGems(tierIdx: number): number {
    const override = cmsTierOverrides.get(tierIdx);
    if (!override || typeof override.hintCostGems !== 'number') return 20;
    return Math.max(0, override.hintCostGems);
}

export function isPuzzleTierEnabled(tierIdx: number): boolean {
    const override = cmsTierOverrides.get(tierIdx);
    return override ? override.enabled !== false : true;
}

function hydrateMatePuzzle(tierIdx: number, offsetInTier: number): MatePuzzle {
    const tier = getEffectiveMateTierMeta(tierIdx);
    const globalIndex = tier.startIndex + offsetInTier;
    const number = globalIndex + 1;
    const unitNumber = Math.floor(offsetInTier / PUZZLES_PER_UNIT) + 1;

    const custom = cmsCustomPuzzlesByGlobalIdx.get(globalIndex);
    if (custom) {
        const clampedMate = Math.max(1, Math.min(5, custom.mateIn || tier.mateIn)) as
            | 1
            | 2
            | 3
            | 4
            | 5;
        const playerColor: PieceColor = custom.fen.split(' ')[1] === 'b' ? 'b' : 'w';
        return {
            id: `m${tier.mateIn}-${String(number).padStart(4, '0')}`,
            globalIndex,
            number,
            code: `M${clampedMate}-${String(number).padStart(4, '0')}`,
            tierId: tier.id,
            tierIdx,
            unitNumber,
            mateIn: clampedMate,
            title: custom.title || `Custom Mate #${number}`,
            motif: (custom.motif as MateMotif) || 'Back Rank',
            rating: custom.rating || tier.minRating,
            fen: custom.fen,
            moves: custom.moves,
            playerColor,
            hint: custom.hint || 'Look for the forcing checkmate move.',
            explanation: custom.explanation || 'Forcing checkmate!',
        };
    }

    const pool = getDepthPool(tier.mateIn);
    const halfOffset = tierIdx % 2 === 1 ? PUZZLES_PER_TIER : 0;
    const raw = pool[(halfOffset + offsetInTier) % pool.length];

    const progressRatio = offsetInTier / Math.max(1, PUZZLES_PER_TIER - 1);
    const rating = Math.round(
        tier.minRating + (tier.maxRating - tier.minRating) * progressRatio
    );
    const playerColor: PieceColor = raw.fen.split(' ')[1] === 'b' ? 'b' : 'w';

    return {
        id: `m${tier.mateIn}-${String(number).padStart(4, '0')}`,
        globalIndex,
        number,
        code: `M${tier.mateIn}-${String(number).padStart(4, '0')}`,
        tierId: tier.id,
        tierIdx,
        unitNumber,
        mateIn: tier.mateIn,
        title: raw.title,
        motif: raw.motif,
        rating,
        fen: raw.fen,
        moves: raw.moves,
        playerColor,
        hint: raw.hint,
        explanation: raw.explanation,
    };
}

export function getMatePuzzleByGlobalIndex(globalIndex: number): MatePuzzle {
    const clamped = Math.max(0, Math.min(TOTAL_MATE_PUZZLES - 1, Math.floor(globalIndex)));
    const tierIdx = Math.floor(clamped / PUZZLES_PER_TIER);
    const offsetInTier = clamped - tierIdx * PUZZLES_PER_TIER;
    return hydrateMatePuzzle(tierIdx, offsetInTier);
}

export function getMateUnitPuzzles(tierIdx: number, unitNumber: number): MatePuzzle[] {
    const clampedTier = Math.max(0, Math.min(MATE_PUZZLE_TIERS.length - 1, tierIdx));
    const clampedUnit = Math.max(1, Math.min(UNITS_PER_TIER, unitNumber));
    const startOffset = (clampedUnit - 1) * PUZZLES_PER_UNIT;
    const list: MatePuzzle[] = [];
    for (let i = 0; i < PUZZLES_PER_UNIT; i += 1) {
        list.push(hydrateMatePuzzle(clampedTier, startOffset + i));
    }
    return list;
}

export function getMateTierPuzzles(tierIdx: number): MatePuzzle[] {
    const clampedTier = Math.max(0, Math.min(MATE_PUZZLE_TIERS.length - 1, tierIdx));
    const list: MatePuzzle[] = [];
    for (let i = 0; i < PUZZLES_PER_TIER; i += 1) {
        list.push(hydrateMatePuzzle(clampedTier, i));
    }
    return list;
}

export function getDailyMatePuzzle(): MatePuzzle {
    const d = new Date();
    const daySeed = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
    return getMatePuzzleByGlobalIndex(daySeed % TOTAL_MATE_PUZZLES);
}
