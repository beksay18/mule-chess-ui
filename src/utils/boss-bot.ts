import {
    parseFen,
    INITIAL_FEN,
    isCheckmate,
    isStalemate,
    applySanMove,
    applyUciMove,
    isKingInCheck,
    positionToFen,
    coordsToSquare,
    squareToCoords,
    type ChessMove,
    type PieceType,
    type PieceColor,
    type ChessPosition,
    getLegalMovesForSquare,
} from './chess-engine';
import type { AnalyzedGame } from './chess-analysis';
import { formatUciToSan, type WalkthroughStep } from './opening-explanations';
import type { RepertoireVariation } from './opening-repertoire-book';

export type BossMoveSource = 'lesson' | 'book' | 'chesscom' | 'engine';

export interface BossBookReply {
    uci: string;
    san: string;
    source: Exclude<BossMoveSource, 'engine'>;
    weight: number;
}

export interface BossBookTrie {
    /** Normalized FEN -> opponent replies */
    opponentReplies: Map<string, BossBookReply[]>;
    /** Normalized FEN -> acceptable player book UCI moves */
    playerBookMoves: Map<string, Map<string, { san: string; source: Exclude<BossMoveSource, 'engine'> }>>;
}

export interface BossBotMoveResult {
    uci: string;
    san: string;
    from: string;
    to: string;
    source: BossMoveSource;
    afterPos: ChessPosition;
}

export type BossMoveVerdict = 'book' | 'good' | 'inaccuracy' | 'blunder';

export interface BossPlayerMoveEval {
    verdict: BossMoveVerdict;
    playedSan: string;
    playedFrom: string;
    playedTo: string;
    evalDrop: number;
    recommendedUci?: string;
    recommendedSan?: string;
    refutationUci?: string;
    refutationSan?: string;
    message: string;
}

const PIECE_VALUES: Record<PieceType, number> = {
    p: 1.0,
    n: 3.15,
    b: 3.3,
    r: 5.0,
    q: 9.2,
    k: 0,
};

const CENTER_SQUARES = new Set(['d4', 'e4', 'd5', 'e5']);
const EXTENDED_CENTER = new Set(['c3', 'd3', 'e3', 'f3', 'c4', 'f4', 'c5', 'f5', 'c6', 'd6', 'e6', 'f6']);

export function normalizeFenKey(fen: string): string {
    return fen.trim().split(/\s+/).slice(0, 4).join(' ');
}

function getAllLegalMoves(pos: ChessPosition): ChessMove[] {
    const moves: ChessMove[] = [];
    for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
            const piece = pos.board[r][f];
            if (piece && piece.color === pos.turn) {
                moves.push(...getLegalMovesForSquare(pos, coordsToSquare(r, f)));
            }
        }
    }
    return moves;
}

/**
 * Static positional + material heuristic in pawns (positive favors White).
 */
export function evaluatePositionStatic(pos: ChessPosition): number {
    let score = 0;
    let whiteBishops = 0;
    let blackBishops = 0;

    for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
            const p = pos.board[r][f];
            if (!p) continue;
            const sign = p.color === 'w' ? 1 : -1;
            let val = PIECE_VALUES[p.type];
            const sq = coordsToSquare(r, f);

            if (p.type === 'b') {
                if (p.color === 'w') whiteBishops += 1;
                else blackBishops += 1;
            }

            // Center control & development bonuses
            if (p.type === 'p') {
                if (CENTER_SQUARES.has(sq)) val += 0.28;
                else if (EXTENDED_CENTER.has(sq)) val += 0.1;
                const advance = p.color === 'w' ? 6 - r : r - 1;
                if (advance >= 2 && advance <= 5) val += advance * 0.03;
            } else if (p.type === 'n' || p.type === 'b') {
                const backRank = p.color === 'w' ? 7 : 0;
                if (r !== backRank) val += 0.22;
                if (CENTER_SQUARES.has(sq)) val += 0.2;
                else if (EXTENDED_CENTER.has(sq)) val += 0.12;
                if (p.type === 'n' && (f === 0 || f === 7)) val -= 0.18;
            } else if (p.type === 'k') {
                // Castled king safety bonus on g/c files of back rank
                const backRank = p.color === 'w' ? 7 : 0;
                if (r === backRank && (f === 6 || f === 2)) val += 0.35;
            }

            score += sign * val;
        }
    }

    if (whiteBishops >= 2) score += 0.25;
    if (blackBishops >= 2) score -= 0.25;
    if (isKingInCheck(pos, 'w')) score -= 0.22;
    if (isKingInCheck(pos, 'b')) score += 0.22;

    return score;
}

function getCapturedPieceType(pos: ChessPosition, move: ChessMove): PieceType | null {
    const [r, f] = squareToCoords(move.to);
    if (r < 0 || r > 7 || f < 0 || f > 7) return null;
    return pos.board[r][f]?.type ?? null;
}

function orderMoves(pos: ChessPosition, moves: ChessMove[]): ChessMove[] {
    return [...moves].sort((a, b) => {
        const aCap = getCapturedPieceType(pos, a);
        const bCap = getCapturedPieceType(pos, b);
        const aScore = (aCap ? PIECE_VALUES[aCap] * 10 : 0) + (a.promotion ? 8 : 0);
        const bScore = (bCap ? PIECE_VALUES[bCap] * 10 : 0) + (b.promotion ? 8 : 0);
        return bScore - aScore;
    });
}

function negamax(pos: ChessPosition, depth: number, alpha: number, beta: number): number {
    const sign = pos.turn === 'w' ? 1 : -1;
    const moves = getAllLegalMoves(pos);

    if (moves.length === 0) {
        if (isKingInCheck(pos, pos.turn)) {
            return -900 - depth;
        }
        return 0;
    }

    if (depth <= 0) {
        // 1-step capture quiescence check so hanging pieces are immediately seen
        let standPat = evaluatePositionStatic(pos) * sign;
        if (standPat >= beta) return beta;
        let nextAlpha = Math.max(alpha, standPat);

        const captures = orderMoves(
            pos,
            moves.filter((m) => Boolean(getCapturedPieceType(pos, m) || m.promotion))
        ).slice(0, 6);

        for (const cap of captures) {
            const after = applyUciMove(pos, cap.uci);
            if (!after) continue;
            const score = -evaluatePositionStatic(after) * (after.turn === 'w' ? 1 : -1);
            if (score > standPat) {
                standPat = score;
                if (standPat >= beta) return beta;
                nextAlpha = Math.max(nextAlpha, standPat);
            }
        }
        return nextAlpha;
    }

    let best = -Infinity;
    let a = alpha;
    const ordered = orderMoves(pos, moves);

    for (const move of ordered) {
        const after = applyUciMove(pos, move.uci);
        if (!after) continue;
        const val = -negamax(after, depth - 1, -beta, -a);
        if (val > best) best = val;
        if (val > a) a = val;
        if (a >= beta) break;
    }

    return best;
}

function findBestMoveSearch(
    pos: ChessPosition,
    depth = 2
): { move: ChessMove; scoreFromMover: number } | null {
    const moves = orderMoves(pos, getAllLegalMoves(pos));
    if (moves.length === 0) return null;

    let bestMove = moves[0];
    let bestScore = -Infinity;
    let alpha = -Infinity;
    const beta = Infinity;

    for (const move of moves) {
        const after = applyUciMove(pos, move.uci);
        if (!after) continue;
        const score = -negamax(after, depth - 1, -beta, -alpha);
        if (score > bestScore) {
            bestScore = score;
            bestMove = move;
        }
        if (score > alpha) alpha = score;
    }

    return { move: bestMove, scoreFromMover: bestScore };
}

/**
 * Builds a hybrid Boss opening trie from:
 * 1. The current lesson's mainline (highest weight)
 * 2. Sibling variations in the MCO/BCO repertoire book (curveballs)
 * 3. The user's real Chess.com opponents' replies in this opening
 */
export function buildBossBookTrie(params: {
    playerColor: PieceColor;
    practiceSteps: WalkthroughStep[];
    siblingVariations?: RepertoireVariation[];
    matchingGames?: AnalyzedGame[];
}): BossBookTrie {
    const { playerColor, practiceSteps, siblingVariations = [], matchingGames = [] } = params;
    const opponentReplies = new Map<string, BossBookReply[]>();
    const playerBookMoves = new Map<
        string,
        Map<string, { san: string; source: Exclude<BossMoveSource, 'engine'> }>
    >();

    const addReply = (fenKey: string, reply: BossBookReply) => {
        const list = opponentReplies.get(fenKey) ?? [];
        const existing = list.find((r) => r.uci === reply.uci);
        if (existing) {
            existing.weight = Math.max(existing.weight, reply.weight);
        } else {
            list.push(reply);
        }
        opponentReplies.set(fenKey, list);
    };

    const addPlayerMove = (
        fenKey: string,
        uci: string,
        san: string,
        source: Exclude<BossMoveSource, 'engine'>
    ) => {
        const map = playerBookMoves.get(fenKey) ?? new Map();
        if (!map.has(uci) || source === 'lesson') {
            map.set(uci, { san, source });
        }
        playerBookMoves.set(fenKey, map);
    };

    // 1. Current lesson mainline
    for (const step of practiceSteps) {
        if (step.isPlanStep) continue;
        const key = normalizeFenKey(step.beforeFen);
        const uci = step.uci.trim().toLowerCase();
        if (step.isPlayerMove) {
            addPlayerMove(key, uci, step.san, 'lesson');
        } else {
            addReply(key, { uci, san: step.san, source: 'lesson', weight: 65 });
        }
    }

    // 2. Sibling variations from MCO/BCO book
    const registerSanLine = (
        sans: string[],
        source: Exclude<BossMoveSource, 'engine'>,
        weight: number
    ) => {
        const cur = applySanMoveFromStart(sans);
        for (const entry of cur) {
            if (entry.moverColor === playerColor) {
                addPlayerMove(entry.fenKey, entry.uci, entry.san, source);
            } else {
                addReply(entry.fenKey, { uci: entry.uci, san: entry.san, source, weight });
            }
        }
    };

    for (const variation of siblingVariations.slice(0, 8)) {
        registerSanLine(variation.moves.slice(0, 18), 'book', 25);
    }

    // 3. Real Chess.com games in this opening
    for (const game of matchingGames.slice(0, 6)) {
        registerSanLine(game.sanMoves.slice(0, 16), 'chesscom', 15);
    }

    return { opponentReplies, playerBookMoves };
}

function applySanMoveFromStart(
    sans: string[]
): Array<{ fenKey: string; uci: string; san: string; moverColor: PieceColor }> {
    const out: Array<{ fenKey: string; uci: string; san: string; moverColor: PieceColor }> = [];
    let curPos = parseFen(INITIAL_FEN);
    for (const san of sans) {
        const moverColor = curPos.turn;
        const fenKey = normalizeFenKey(positionToFen(curPos));
        const res = applySanMove(curPos, san);
        if (!res) break;
        out.push({
            fenKey,
            uci: res.move.uci.trim().toLowerCase(),
            san,
            moverColor,
        });
        curPos = res.position;
    }
    return out;
}

/**
 * Picks the Boss opponent's next move (Book Trie -> 2-ply Alpha-Beta Engine).
 */
export function pickBossOpponentMove(
    pos: ChessPosition,
    trie: BossBookTrie,
    preferMainline = true
): BossBotMoveResult | null {
    if (isCheckmate(pos) || isStalemate(pos)) return null;

    const fenKey = normalizeFenKey(positionToFen(pos));
    const bookChoices = trie.opponentReplies.get(fenKey);

    if (bookChoices && bookChoices.length > 0) {
        const sorted = [...bookChoices].sort((a, b) => b.weight - a.weight);
        // Weighted random selection so replays can throw realistic book/Chess.com curveballs
        let chosen = sorted[0];
        if (!preferMainline || Math.random() >= 0.6) {
            const totalWeight = sorted.reduce((acc, r) => acc + r.weight, 0);
            let roll = Math.random() * totalWeight;
            for (const item of sorted) {
                roll -= item.weight;
                if (roll <= 0) {
                    chosen = item;
                    break;
                }
            }
        }
        const afterPos = applyUciMove(pos, chosen.uci);
        if (afterPos) {
            return {
                uci: chosen.uci,
                san: chosen.san,
                from: chosen.uci.slice(0, 2),
                to: chosen.uci.slice(2, 4),
                source: chosen.source,
                afterPos,
            };
        }
    }

    const searched = findBestMoveSearch(pos, 2);
    if (!searched) return null;
    const afterPos = applyUciMove(pos, searched.move.uci);
    if (!afterPos) return null;
    const san = formatUciToSan(pos, searched.move.uci);

    return {
        uci: searched.move.uci,
        san,
        from: searched.move.from,
        to: searched.move.to,
        source: 'engine',
        afterPos,
    };
}

/**
 * Evaluates a player's move during Boss Battle to check plan adherence & blunder safety.
 */
export function evaluateBossPlayerMove(
    pos: ChessPosition,
    playedUci: string,
    trie: BossBookTrie
): BossPlayerMoveEval | null {
    const afterPlayed = applyUciMove(pos, playedUci);
    if (!afterPlayed) return null;

    const playedSan = formatUciToSan(pos, playedUci);
    const playedKey = playedUci.trim().toLowerCase();
    const playedShortKey = playedKey.slice(0, 4);
    const playedFrom = playedKey.slice(0, 2);
    const playedTo = playedKey.slice(2, 4);

    // Delivering checkmate is always an immediate winning move (even after a sacrifice)
    if (isCheckmate(afterPlayed)) {
        return {
            verdict: 'good',
            playedSan,
            playedFrom,
            playedTo,
            evalDrop: 0,
            message: `Checkmate with ${playedSan}! You crushed the Boss!`,
        };
    }

    const fenKey = normalizeFenKey(positionToFen(pos));
    const bookMap = trie.playerBookMoves.get(fenKey);
    const matchedBook = bookMap?.get(playedKey) ?? bookMap?.get(playedShortKey);

    if (matchedBook) {
        return {
            verdict: 'book',
            playedSan,
            playedFrom,
            playedTo,
            evalDrop: 0,
            message:
                matchedBook.source === 'lesson'
                    ? `Exact opening plan! ${playedSan} follows the lesson mainline.`
                    : `Solid book move! ${playedSan} keeps your opening structure intact.`,
        };
    }

    // Compare best move and played move on the EXACT same 2-ply horizon:
    // bestBefore searches depth 2 (player move -> bot 1-ply response + quiescence),
    // botReply searches depth 1 (bot 1-ply response + quiescence) on afterPlayed.
    const bestBefore = findBestMoveSearch(pos, 2);
    const botReply = findBestMoveSearch(afterPlayed, 1);

    const moverSign = pos.turn === 'w' ? 1 : -1;
    const bestScore = bestBefore
        ? bestBefore.scoreFromMover
        : evaluatePositionStatic(pos) * moverSign;
    const playedScore = botReply
        ? -botReply.scoreFromMover
        : isStalemate(afterPlayed)
          ? 0
          : evaluatePositionStatic(afterPlayed) * moverSign;

    const evalDrop = Math.max(0, Number((bestScore - playedScore).toFixed(2)));
    const recommendedUci = bookMap
        ? Array.from(bookMap.keys())[0]
        : bestBefore?.move.uci;
    const recommendedSan = bookMap
        ? Array.from(bookMap.values())[0]?.san
        : bestBefore
          ? formatUciToSan(pos, bestBefore.move.uci)
          : undefined;
    const refutationUci = botReply?.move.uci;
    const refutationSan = botReply ? formatUciToSan(afterPlayed, botReply.move.uci) : undefined;

    if (evalDrop > 0.95) {
        return {
            verdict: 'blunder',
            playedSan,
            playedFrom,
            playedTo,
            evalDrop,
            recommendedUci,
            recommendedSan,
            refutationUci,
            refutationSan,
            message: refutationSan
                ? `${playedSan} is a blunder — the Boss punishes it with ${refutationSan}! Try ${recommendedSan ? `a stronger move like ${recommendedSan}` : 'a safer move'}.`
                : `${playedSan} drops too much material or initiative. Try a stronger move!`,
        };
    }

    if (evalDrop > 0.55) {
        return {
            verdict: 'inaccuracy',
            playedSan,
            playedFrom,
            playedTo,
            evalDrop,
            recommendedUci,
            recommendedSan,
            message: recommendedSan
                ? `${playedSan} is playable, though ${recommendedSan} keeps a tighter grip on the plan.`
                : `${playedSan} is a slight inaccuracy — stay sharp!`,
        };
    }

    return {
        verdict: 'good',
        playedSan,
        playedFrom,
        playedTo,
        evalDrop,
        recommendedUci,
        recommendedSan,
        message: `Strong practical move! ${playedSan} holds the position cleanly.`,
    };
}
