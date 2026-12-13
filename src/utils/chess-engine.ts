export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface ChessPiece {
    color: PieceColor;
    type: PieceType;
}

export interface ChessPosition {
    board: (ChessPiece | null)[][]; // [rankIdx 0..7 where 0 = rank 8][fileIdx 0..7 where 0 = 'a']
    turn: PieceColor;
    castling: string;
    enPassant: string | null;
    halfmove: number;
    fullmove: number;
}

export interface ChessMove {
    from: string;
    to: string;
    promotion?: PieceType;
    uci: string;
}

const FILES = 'abcdefgh';

export function squareToCoords(square: string): [number, number] {
    const file = FILES.indexOf(square[0]);
    const rank = 8 - parseInt(square[1], 10);
    return [rank, file];
}

export function coordsToSquare(rank: number, file: number): string {
    return `${FILES[file]}${8 - rank}`;
}

export function isOnBoard(rank: number, file: number): boolean {
    return rank >= 0 && rank < 8 && file >= 0 && file < 8;
}

export function parseFen(fen: string): ChessPosition {
    const parts = fen.trim().split(/\s+/);
    const placement = parts[0] || '8/8/8/8/8/8/8/8';
    const turn: PieceColor = parts[1] === 'b' ? 'b' : 'w';
    const castling = parts[2] && parts[2] !== '-' ? parts[2] : '';
    const enPassant = parts[3] && parts[3] !== '-' ? parts[3] : null;
    const halfmove = parseInt(parts[4] || '0', 10) || 0;
    const fullmove = parseInt(parts[5] || '1', 10) || 1;

    const board: (ChessPiece | null)[][] = Array.from({ length: 8 }, () =>
        Array.from({ length: 8 }, () => null)
    );

    const rows = placement.split('/');
    for (let r = 0; r < 8 && r < rows.length; r++) {
        let f = 0;
        for (const ch of rows[r]) {
            if (ch >= '1' && ch <= '8') {
                f += parseInt(ch, 10);
            } else if (f < 8) {
                const color: PieceColor = ch === ch.toUpperCase() ? 'w' : 'b';
                const type = ch.toLowerCase() as PieceType;
                board[r][f] = { color, type };
                f++;
            }
        }
    }

    return { board, turn, castling, enPassant, halfmove, fullmove };
}

function cloneBoard(board: (ChessPiece | null)[][]): (ChessPiece | null)[][] {
    return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function isSquareAttacked(
    board: (ChessPiece | null)[][],
    targetRank: number,
    targetFile: number,
    byColor: PieceColor
): boolean {
    // Pawns
    const pawnDir = byColor === 'w' ? 1 : -1;
    for (const df of [-1, 1]) {
        const pr = targetRank + pawnDir;
        const pf = targetFile + df;
        if (isOnBoard(pr, pf)) {
            const p = board[pr][pf];
            if (p && p.color === byColor && p.type === 'p') return true;
        }
    }

    // Knights
    const knightOffsets = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, df] of knightOffsets) {
        const nr = targetRank + dr;
        const nf = targetFile + df;
        if (isOnBoard(nr, nf)) {
            const p = board[nr][nf];
            if (p && p.color === byColor && p.type === 'n') return true;
        }
    }

    // King
    for (let dr = -1; dr <= 1; dr++) {
        for (let df = -1; df <= 1; df++) {
            if (dr === 0 && df === 0) continue;
            const kr = targetRank + dr;
            const kf = targetFile + df;
            if (isOnBoard(kr, kf)) {
                const p = board[kr][kf];
                if (p && p.color === byColor && p.type === 'k') return true;
            }
        }
    }

    // Orthogonal sliders (Rook / Queen)
    const orthDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, df] of orthDirs) {
        let r = targetRank + dr;
        let f = targetFile + df;
        while (isOnBoard(r, f)) {
            const p = board[r][f];
            if (p) {
                if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
                break;
            }
            r += dr;
            f += df;
        }
    }

    // Diagonal sliders (Bishop / Queen)
    const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, df] of diagDirs) {
        let r = targetRank + dr;
        let f = targetFile + df;
        while (isOnBoard(r, f)) {
            const p = board[r][f];
            if (p) {
                if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
                break;
            }
            r += dr;
            f += df;
        }
    }

    return false;
}

export function findKingSquare(board: (ChessPiece | null)[][], color: PieceColor): string | null {
    for (let r = 0; r < 8; r++) {
        for (let f = 0; f < 8; f++) {
            const p = board[r][f];
            if (p && p.color === color && p.type === 'k') {
                return coordsToSquare(r, f);
            }
        }
    }
    return null;
}

export function isKingInCheck(position: ChessPosition, color: PieceColor): boolean {
    const kingSq = findKingSquare(position.board, color);
    if (!kingSq) return false;
    const [kr, kf] = squareToCoords(kingSq);
    const enemy: PieceColor = color === 'w' ? 'b' : 'w';
    return isSquareAttacked(position.board, kr, kf, enemy);
}

function applyRawMove(position: ChessPosition, move: ChessMove): ChessPosition {
    const board = cloneBoard(position.board);
    const [fr, ff] = squareToCoords(move.from);
    const [tr, tf] = squareToCoords(move.to);
    const piece = board[fr][ff];
    if (!piece) return position;

    // En passant capture
    if (piece.type === 'p' && position.enPassant === move.to && !board[tr][tf]) {
        board[fr][tf] = null;
    }

    // Castling rook shift
    if (piece.type === 'k' && Math.abs(tf - ff) === 2) {
        if (tf === 6) {
            board[tr][5] = board[tr][7];
            board[tr][7] = null;
        } else if (tf === 2) {
            board[tr][3] = board[tr][0];
            board[tr][0] = null;
        }
    }

    board[fr][ff] = null;
    const promoted =
        piece.type === 'p' && (tr === 0 || tr === 7)
            ? { color: piece.color, type: move.promotion || 'q' }
            : piece;
    board[tr][tf] = promoted;

    let castling = position.castling;
    if (piece.type === 'k') {
        castling = piece.color === 'w' ? castling.replace(/[KQ]/g, '') : castling.replace(/[kq]/g, '');
    }
    if (move.from === 'a1' || move.to === 'a1') castling = castling.replace('Q', '');
    if (move.from === 'h1' || move.to === 'h1') castling = castling.replace('K', '');
    if (move.from === 'a8' || move.to === 'a8') castling = castling.replace('q', '');
    if (move.from === 'h8' || move.to === 'h8') castling = castling.replace('k', '');

    let enPassant: string | null = null;
    if (piece.type === 'p' && Math.abs(tr - fr) === 2) {
        enPassant = coordsToSquare((fr + tr) / 2, ff);
    }

    const nextTurn: PieceColor = position.turn === 'w' ? 'b' : 'w';
    return {
        board,
        turn: nextTurn,
        castling,
        enPassant,
        halfmove: position.halfmove + 1,
        fullmove: position.turn === 'b' ? position.fullmove + 1 : position.fullmove,
    };
}

export function getLegalMovesForSquare(position: ChessPosition, square: string): ChessMove[] {
    const [r, f] = squareToCoords(square);
    if (!isOnBoard(r, f)) return [];
    const piece = position.board[r][f];
    if (!piece || piece.color !== position.turn) return [];

    const candidates: ChessMove[] = [];
    const enemy: PieceColor = piece.color === 'w' ? 'b' : 'w';

    const addMove = (tr: number, tf: number, promotion?: PieceType) => {
        const to = coordsToSquare(tr, tf);
        candidates.push({
            from: square,
            to,
            promotion,
            uci: `${square}${to}${promotion || ''}`,
        });
    };

    if (piece.type === 'p') {
        const dir = piece.color === 'w' ? -1 : 1;
        const startRank = piece.color === 'w' ? 6 : 1;
        const promoRank = piece.color === 'w' ? 0 : 7;

        // Forward 1
        if (isOnBoard(r + dir, f) && !position.board[r + dir][f]) {
            if (r + dir === promoRank) {
                addMove(r + dir, f, 'q');
            } else {
                addMove(r + dir, f);
                if (r === startRank && !position.board[r + dir * 2][f]) {
                    addMove(r + dir * 2, f);
                }
            }
        }

        // Captures + En Passant
        for (const df of [-1, 1]) {
            const tr = r + dir;
            const tf = f + df;
            if (!isOnBoard(tr, tf)) continue;
            const target = position.board[tr][tf];
            const toSq = coordsToSquare(tr, tf);
            if ((target && target.color === enemy) || position.enPassant === toSq) {
                if (tr === promoRank) {
                    addMove(tr, tf, 'q');
                } else {
                    addMove(tr, tf);
                }
            }
        }
    } else if (piece.type === 'n') {
        const offsets = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1],
        ];
        for (const [dr, df] of offsets) {
            const tr = r + dr;
            const tf = f + df;
            if (isOnBoard(tr, tf)) {
                const target = position.board[tr][tf];
                if (!target || target.color !== piece.color) addMove(tr, tf);
            }
        }
    } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
        const dirs: number[][] = [];
        if (piece.type === 'b' || piece.type === 'q') {
            dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
        }
        if (piece.type === 'r' || piece.type === 'q') {
            dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
        }
        for (const [dr, df] of dirs) {
            let tr = r + dr;
            let tf = f + df;
            while (isOnBoard(tr, tf)) {
                const target = position.board[tr][tf];
                if (!target) {
                    addMove(tr, tf);
                } else {
                    if (target.color !== piece.color) addMove(tr, tf);
                    break;
                }
                tr += dr;
                tf += df;
            }
        }
    } else if (piece.type === 'k') {
        for (let dr = -1; dr <= 1; dr++) {
            for (let df = -1; df <= 1; df++) {
                if (dr === 0 && df === 0) continue;
                const tr = r + dr;
                const tf = f + df;
                if (isOnBoard(tr, tf)) {
                    const target = position.board[tr][tf];
                    if (!target || target.color !== piece.color) addMove(tr, tf);
                }
            }
        }

        // Castling
        const homeRank = piece.color === 'w' ? 7 : 0;
        if (r === homeRank && f === 4 && !isSquareAttacked(position.board, homeRank, 4, enemy)) {
            const kingSideFlag = piece.color === 'w' ? 'K' : 'k';
            const queenSideFlag = piece.color === 'w' ? 'Q' : 'q';
            if (
                position.castling.includes(kingSideFlag) &&
                !position.board[homeRank][5] &&
                !position.board[homeRank][6] &&
                !isSquareAttacked(position.board, homeRank, 5, enemy) &&
                !isSquareAttacked(position.board, homeRank, 6, enemy)
            ) {
                addMove(homeRank, 6);
            }
            if (
                position.castling.includes(queenSideFlag) &&
                !position.board[homeRank][3] &&
                !position.board[homeRank][2] &&
                !position.board[homeRank][1] &&
                !isSquareAttacked(position.board, homeRank, 3, enemy) &&
                !isSquareAttacked(position.board, homeRank, 2, enemy)
            ) {
                addMove(homeRank, 2);
            }
        }
    }

    return candidates.filter((move) => {
        const next = applyRawMove(position, move);
        return !isKingInCheck(next, piece.color);
    });
}

export const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function positionToFen(position: ChessPosition): string {
    const rows: string[] = [];
    for (let r = 0; r < 8; r++) {
        let rowStr = '';
        let empty = 0;
        for (let f = 0; f < 8; f++) {
            const p = position.board[r][f];
            if (!p) {
                empty++;
            } else {
                if (empty > 0) {
                    rowStr += String(empty);
                    empty = 0;
                }
                rowStr += p.color === 'w' ? p.type.toUpperCase() : p.type;
            }
        }
        if (empty > 0) rowStr += String(empty);
        rows.push(rowStr);
    }
    return `${rows.join('/')} ${position.turn} ${position.castling || '-'} ${position.enPassant || '-'} ${position.halfmove} ${position.fullmove}`;
}

export function hasAnyLegalMove(position: ChessPosition): boolean {
    for (let r = 0; r < 8; r++) {
        for (let f = 0; f < 8; f++) {
            const p = position.board[r][f];
            if (p && p.color === position.turn) {
                if (getLegalMovesForSquare(position, coordsToSquare(r, f)).length > 0) {
                    return true;
                }
            }
        }
    }
    return false;
}

export function isCheckmate(position: ChessPosition): boolean {
    return isKingInCheck(position, position.turn) && !hasAnyLegalMove(position);
}

export function isStalemate(position: ChessPosition): boolean {
    return !isKingInCheck(position, position.turn) && !hasAnyLegalMove(position);
}

export function getStarModeLegalMoves(
    position: ChessPosition,
    square: string,
    starSquares: string[]
): ChessMove[] {
    const base = getLegalMovesForSquare(position, square);
    const [r, f] = squareToCoords(square);
    if (!isOnBoard(r, f)) return base;
    const piece = position.board[r][f];
    if (!piece || piece.color !== position.turn || piece.type !== 'p') {
        return base;
    }

    // In star-capture mode, pawns can capture golden stars diagonally ahead
    const starSet = new Set(starSquares);
    const dir = piece.color === 'w' ? -1 : 1;
    const promoRank = piece.color === 'w' ? 0 : 7;
    const existingTargets = new Set(base.map((m) => m.to));
    const extras: ChessMove[] = [];

    for (const df of [-1, 1]) {
        const tr = r + dir;
        const tf = f + df;
        if (isOnBoard(tr, tf)) {
            const to = coordsToSquare(tr, tf);
            if (starSet.has(to) && !existingTargets.has(to)) {
                const promotion: PieceType | undefined = tr === promoRank ? 'q' : undefined;
                extras.push({
                    from: square,
                    to,
                    promotion,
                    uci: `${square}${to}${promotion || ''}`,
                });
            }
        }
    }

    return [...base, ...extras];
}

export function applyStarModeMove(
    position: ChessPosition,
    uci: string,
    starSquares: string[]
): ChessPosition | null {
    const clean = uci.trim().toLowerCase();
    if (clean.length < 4) return null;
    const from = clean.slice(0, 2);
    const to = clean.slice(2, 4);
    const legal = getStarModeLegalMoves(position, from, starSquares);
    const match = legal.find((m) => m.to === to);
    if (!match) return null;
    const next = applyRawMove(position, match);
    // Keep turn on player's side so they can keep capturing stars continuously
    return { ...next, turn: position.turn };
}

export function applyUciMove(position: ChessPosition, uci: string): ChessPosition | null {
    const clean = uci.trim().toLowerCase();
    if (clean.length < 4) return null;
    const from = clean.slice(0, 2);
    const to = clean.slice(2, 4);
    const promotion = clean.length >= 5 ? (clean[4] as PieceType) : undefined;
    const legal = getLegalMovesForSquare(position, from);
    const match = legal.find((m) => m.to === to && (!promotion || m.promotion === promotion));
    if (!match) return null;
    return applyRawMove(position, match);
}

export function extractPgnSanMoves(pgn?: string | null): string[] {
    if (!pgn) return [];
    const body = pgn
        .replace(/^\[[^\]]*\]\s*$/gm, ' ')
        .replace(/\{[^}]*\}/g, ' ')
        .replace(/\([^)]*\)/g, ' ')
        .replace(/\$\d+/g, ' ')
        .replace(/\d+\.(\.\.)?/g, ' ')
        .replace(/\b(1-0|0-1|1\/2-1\/2|\*)\b/g, ' ');

    return body
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2);
}

export function applySanMove(
    position: ChessPosition,
    rawSan: string
): { position: ChessPosition; move: ChessMove } | null {
    const san = rawSan.trim().replace(/[+#!?]+$/g, '');
    if (!san) return null;

    // Castling
    if (san === 'O-O' || san === '0-0' || san === 'O-O-O' || san === '0-0-0') {
        const homeRank = position.turn === 'w' ? '1' : '8';
        const from = `e${homeRank}`;
        const to = san.length === 3 ? `g${homeRank}` : `c${homeRank}`;
        const match = getLegalMovesForSquare(position, from).find((m) => m.to === to);
        if (!match) return null;
        return { position: applyRawMove(position, match), move: match };
    }

    let promo: PieceType | undefined;
    let body = san;
    const promoMatch = body.match(/=([QRBNqrbn])$/);
    if (promoMatch) {
        promo = promoMatch[1].toLowerCase() as PieceType;
        body = body.slice(0, -2);
    }

    const pieceMatch = body.match(/^([KQRBN])/);
    const pieceType: PieceType = pieceMatch ? (pieceMatch[1].toLowerCase() as PieceType) : 'p';
    if (pieceMatch) body = body.slice(1);

    body = body.replace('x', '');
    if (body.length < 2) return null;

    const target = body.slice(-2);
    const disambig = body.slice(0, -2);
    if (!/^[a-h][1-8]$/.test(target)) return null;

    const disambigFile = disambig.match(/[a-h]/)?.[0];
    const disambigRank = disambig.match(/[1-8]/)?.[0];

    for (let r = 0; r < 8; r++) {
        for (let f = 0; f < 8; f++) {
            const p = position.board[r][f];
            if (!p || p.color !== position.turn || p.type !== pieceType) continue;
            const fromSq = coordsToSquare(r, f);
            if (disambigFile && fromSq[0] !== disambigFile) continue;
            if (disambigRank && fromSq[1] !== disambigRank) continue;

            const legal = getLegalMovesForSquare(position, fromSq);
            const found = legal.find((m) => m.to === target);
            if (found) {
                const moveToApply: ChessMove = promo
                    ? { ...found, promotion: promo, uci: `${found.from}${found.to}${promo}` }
                    : found;
                return { position: applyRawMove(position, moveToApply), move: moveToApply };
            }
        }
    }
    return null;
}

export function replaySanMoves(
    sanMoves: string[],
    maxPlies?: number,
    startFen = INITIAL_FEN
): { positions: ChessPosition[]; moves: ChessMove[] } {
    const start = parseFen(startFen);
    const positions: ChessPosition[] = [start];
    const moves: ChessMove[] = [];
    const limit = maxPlies !== undefined ? Math.min(maxPlies, sanMoves.length) : sanMoves.length;

    let current = start;
    for (let i = 0; i < limit; i++) {
        const res = applySanMove(current, sanMoves[i]);
        if (!res) break;
        current = res.position;
        positions.push(current);
        moves.push(res.move);
    }

    return { positions, moves };
}
