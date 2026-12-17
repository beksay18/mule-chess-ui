import { savePuzzleStateRemote } from 'src/api/course-progress';
import type { PieceColor } from './chess-engine';

export type PuzzleTheme =
    | 'Checkmate'
    | 'Back Rank'
    | 'Fork'
    | 'Pin & Skewer'
    | 'Discovered Attack'
    | 'Sacrifice'
    | 'Endgame';

export type PuzzleDifficulty = 'easy' | 'medium' | 'hard';

export interface ChessPuzzle {
    id: string;
    code: string;
    title: string;
    rating: number;
    difficulty: PuzzleDifficulty;
    themes: PuzzleTheme[];
    /** Starting FEN before optional setupMoveUci */
    fen: string;
    /** Optional opponent move animated on load so the user sees the last move live */
    setupMoveUci?: string;
    /** Alternating sequence starting with player's move: [player1, opp1, player2, ...] */
    moves: string[];
    playerColor: PieceColor;
    hint: string;
    explanation: string;
    /** True if the final move in `moves` MUST be checkmate (used by verification & UI badge) */
    endsInMate?: boolean;
}

export const PUZZLE_THEMES: PuzzleTheme[] = [
    'Checkmate',
    'Fork',
    'Pin & Skewer',
    'Back Rank',
    'Discovered Attack',
    'Sacrifice',
    'Endgame',
];

export const PUZZLES_BANK: ChessPuzzle[] = [
    // =========================================================
    // EASY (850 - 1150) — Clean 1-move tactics & checkmates
    // =========================================================
    {
        id: 'pz-001',
        code: 'MC-101',
        title: 'Classic Back-Rank Finish',
        rating: 860,
        difficulty: 'easy',
        themes: ['Back Rank', 'Checkmate'],
        fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
        moves: ['d1d8'],
        playerColor: 'w',
        hint: 'Black’s king is trapped behind its own f7, g7, and h7 pawns.',
        explanation: 'Rd8# delivers an unstoppable back-rank checkmate!',
        endsInMate: true,
    },
    {
        id: 'pz-002',
        code: 'MC-102',
        title: 'Black Back-Rank Strike',
        rating: 890,
        difficulty: 'easy',
        themes: ['Back Rank', 'Checkmate'],
        fen: '3r2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1',
        moves: ['d8d1'],
        playerColor: 'b',
        hint: 'White never created an escape square for the king on the 1st rank.',
        explanation: 'Rd1# punishes White’s unguarded back rank on the spot.',
        endsInMate: true,
    },
    {
        id: 'pz-003',
        code: 'MC-103',
        title: 'Scholar’s Battery Mate',
        rating: 910,
        difficulty: 'easy',
        themes: ['Checkmate'],
        fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4',
        moves: ['h5f7'],
        playerColor: 'w',
        hint: 'Both your queen and c4 bishop aim straight at Black’s f7 pawn.',
        explanation: 'Qxf7# delivers checkmate with the bishop defending the queen.',
        endsInMate: true,
    },
    {
        id: 'pz-004',
        code: 'MC-104',
        title: 'Family Fork on c7',
        rating: 950,
        difficulty: 'easy',
        themes: ['Fork'],
        fen: 'r3k3/ppp2ppp/8/1N6/8/8/PPP2PPP/4K3 w q - 0 1',
        moves: ['b5c7'],
        playerColor: 'w',
        hint: 'Jump your knight to a square that attacks both Black’s king and a8 rook.',
        explanation: 'Nxc7+ forks the king on e8 and the rook on a8, winning a full rook.',
    },
    {
        id: 'pz-005',
        code: 'MC-105',
        title: 'Black Knight Fork on c2',
        rating: 970,
        difficulty: 'easy',
        themes: ['Fork'],
        fen: '4k3/ppp2ppp/8/8/1n6/8/PPP2PPP/R3K3 b Q - 0 1',
        moves: ['b4c2'],
        playerColor: 'b',
        hint: 'Check White’s king and attack the a1 rook in one leap.',
        explanation: 'Nxc2+ forks White’s king and a1 rook, winning the rook cleanly.',
    },
    {
        id: 'pz-006',
        code: 'MC-106',
        title: 'Kiss of Death',
        rating: 930,
        difficulty: 'easy',
        themes: ['Checkmate', 'Endgame'],
        fen: '6k1/8/6K1/8/8/8/8/4Q3 w - - 0 1',
        moves: ['e1e8'],
        playerColor: 'w',
        hint: 'Your king on g6 cuts off all escape squares on the 7th rank.',
        explanation: 'Qe8# seals the 8th rank while your king guards f7, g7, and h7.',
        endsInMate: true,
    },
    {
        id: 'pz-007',
        code: 'MC-107',
        title: 'Pawn Fork Ambush',
        rating: 1010,
        difficulty: 'easy',
        themes: ['Fork'],
        fen: '4k3/8/8/2n1b3/8/3P4/8/4K3 w - - 0 1',
        moves: ['d3d4'],
        playerColor: 'w',
        hint: 'Advance your pawn to attack both of Black’s minor pieces at once.',
        explanation: 'd4! forks the c5 knight and e5 bishop, winning a piece by force.',
    },
    {
        id: 'pz-008',
        code: 'MC-108',
        title: 'Queen Double Attack',
        rating: 1040,
        difficulty: 'easy',
        themes: ['Fork'],
        fen: '4k3/8/8/8/r7/8/4Q3/4K3 w - - 0 1',
        moves: ['e2b5'],
        playerColor: 'w',
        hint: 'Find a check that simultaneously targets Black’s undefended rook on a4.',
        explanation: 'Qb5+ checks the king and attacks the loose a4 rook at the same time.',
    },
    {
        id: 'pz-009',
        code: 'MC-109',
        title: 'Absolute Rook Pin',
        rating: 1060,
        difficulty: 'easy',
        themes: ['Pin & Skewer', 'Endgame'],
        fen: '8/8/4k3/8/8/4r3/8/3K3R w - - 0 1',
        moves: ['h1e1'],
        playerColor: 'w',
        hint: 'Pin Black’s rook to its king down the open e-file.',
        explanation: 'Re1 pins the e3 rook to the e6 king — Black cannot save it.',
    },
    {
        id: 'pz-010',
        code: 'MC-110',
        title: 'Diagonal Bishop Skewer',
        rating: 1090,
        difficulty: 'easy',
        themes: ['Pin & Skewer'],
        fen: '6k1/8/4r3/8/8/8/4B3/6K1 w - - 0 1',
        moves: ['e2c4'],
        playerColor: 'w',
        hint: 'Slide your bishop onto the a2-g8 diagonal to pin the rook to the king!',
        explanation: 'Bc4 pins the e6 rook straight to Black’s king on g8, winning the rook.',
    },
    {
        id: 'pz-011',
        code: 'MC-111',
        title: 'Arabian Corner Mate',
        rating: 1120,
        difficulty: 'easy',
        themes: ['Checkmate'],
        fen: '7k/8/5N2/8/8/8/8/6RK w - - 0 1',
        moves: ['g1g8'],
        playerColor: 'w',
        hint: 'Your f6 knight guards g8 and h7 — crash straight into the back rank!',
        explanation: 'Rg8# is the classic Arabian Mate: knight and rook trap the cornered king.',
        endsInMate: true,
    },
    {
        id: 'pz-012',
        code: 'MC-112',
        title: 'Smothered Mate in One',
        rating: 1150,
        difficulty: 'easy',
        themes: ['Checkmate'],
        fen: '6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1',
        moves: ['h6f7'],
        playerColor: 'w',
        hint: 'Black’s king is completely smothered by its own rook and pawns.',
        explanation: 'Nf7# is the iconic Smothered Mate — the king has zero escape squares.',
        endsInMate: true,
    },

    // =========================================================
    // MEDIUM (1200 - 1550) — Multi-move combos, skewers, discoveries
    // =========================================================
    {
        id: 'pz-013',
        code: 'MC-201',
        title: 'Endgame Rook Pin',
        rating: 1230,
        difficulty: 'medium',
        themes: ['Pin & Skewer', 'Endgame'],
        fen: '8/8/8/8/8/8/1r2k3/R6K w - - 0 1',
        moves: ['a1a2', 'e2e3', 'a2b2'],
        playerColor: 'w',
        hint: 'Pin Black’s rook to the king along the 2nd rank!',
        explanation: '1. Ra2! pins the b2 rook straight to the e2 king, winning the rook cleanly on the next move.',
    },
    {
        id: 'pz-014',
        code: 'MC-202',
        title: 'Discovered Check Wins the Queen',
        rating: 1280,
        difficulty: 'medium',
        themes: ['Discovered Attack'],
        fen: '4k3/8/8/4B3/1q6/8/8/4R1K1 w - - 0 1',
        moves: ['e5c3', 'e8d7', 'c3b4'],
        playerColor: 'w',
        hint: 'Move your e5 bishop to unleash a discovered check from Re1 while attacking the b4 queen!',
        explanation: '1. Bc3+! opens a discovered check from the e1 rook while aiming directly at Black’s queen on b4.',
    },
    {
        id: 'pz-015',
        code: 'MC-203',
        title: 'Black Discovered Check Trap',
        rating: 1320,
        difficulty: 'medium',
        themes: ['Discovered Attack'],
        fen: '4r1k1/8/8/1Q6/4b3/8/8/4K3 b - - 0 1',
        moves: ['e4c6', 'e1d2', 'c6b5'],
        playerColor: 'b',
        hint: 'Step your e4 bishop away to uncover check from the e8 rook while attacking White’s queen!',
        explanation: '1... Bc6+! discovers check from the e8 rook and wins White’s queen on b5 next move.',
    },
    {
        id: 'pz-016',
        code: 'MC-204',
        title: 'Skewer the Queen Through the King',
        rating: 1360,
        difficulty: 'medium',
        themes: ['Pin & Skewer', 'Endgame'],
        fen: '2k3q1/8/8/8/8/8/7K/R7 w - - 0 1',
        moves: ['a1a8', 'c8d7', 'a8g8'],
        playerColor: 'w',
        hint: 'Check Black’s king along the 8th rank so the queen behind it falls!',
        explanation: '1. Ra8+! skewers the Black king on c8 and queen on g8 — after Kd7, 2. Rxg8 wins the queen!',
    },
    {
        id: 'pz-017',
        code: 'MC-205',
        title: 'Opera Mate in Two',
        rating: 1380,
        difficulty: 'medium',
        themes: ['Sacrifice', 'Checkmate'],
        fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16',
        moves: ['b3b8', 'd7b8', 'd1d8'],
        playerColor: 'w',
        hint: 'Morphy’s legendary sacrifice! Give up your queen on b8 to deflect the d7 knight.',
        explanation: '1. Qb8+! Nxb8 2. Rd8# is Paul Morphy’s immortal Opera Game checkmate!',
        endsInMate: true,
    },
    {
        id: 'pz-018',
        code: 'MC-206',
        title: 'Back-Rank Deflection Combo',
        rating: 1410,
        difficulty: 'medium',
        themes: ['Back Rank', 'Sacrifice', 'Checkmate'],
        fen: '2r3k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
        moves: ['d2d8', 'c8d8', 'd1d8'],
        playerColor: 'w',
        hint: 'Black’s c8 rook guards d8 — overload it by sacrificing your queen on d8 first!',
        explanation: '1. Qd8+! Rxd8 2. Rxd8# overloads the sole back-rank defender.',
        endsInMate: true,
    },
    {
        id: 'pz-019',
        code: 'MC-207',
        title: 'Black Back-Rank Deflection',
        rating: 1440,
        difficulty: 'medium',
        themes: ['Back Rank', 'Sacrifice', 'Checkmate'],
        fen: '3r2k1/3q1ppp/8/8/8/8/5PPP/2R3K1 b - - 0 1',
        moves: ['d7d1', 'c1d1', 'd8d1'],
        playerColor: 'b',
        hint: 'White’s c1 rook is the only defender of d1. Sacrifice your queen on d1 to remove it!',
        explanation: '1... Qd1+! 2. Rxd1 Rxd1# forces a clean back-rank checkmate.',
        endsInMate: true,
    },
    {
        id: 'pz-020',
        code: 'MC-208',
        title: 'Rook Deflection into Mate',
        rating: 1490,
        difficulty: 'medium',
        themes: ['Sacrifice', 'Checkmate'],
        fen: '5rk1/5ppp/6P1/8/8/8/5Q2/4R1K1 w - - 0 1',
        moves: ['e1e8', 'f8e8', 'f2f7'],
        playerColor: 'w',
        hint: 'Black’s f8 rook guards the f7 square — sacrifice your rook on e8 to deflect it!',
        explanation: '1. Re8! Rxe8 2. Qxf7+ Kh8 3. Qxe8# — deflecting the sole f7 defender shatters Black’s defense.',
    },
    {
        id: 'pz-021',
        code: 'MC-209',
        title: 'Endgame Passed Pawn Promotion Race',
        rating: 1340,
        difficulty: 'medium',
        themes: ['Endgame', 'Pin & Skewer'],
        fen: '6k1/P7/6K1/8/8/8/8/1r6 w - - 0 1',
        moves: ['a7a8q', 'b1b8', 'a8b8'],
        playerColor: 'w',
        hint: 'Promote your passed a-pawn immediately with check!',
        explanation: '1. a8=Q+! forces Rb8, and 2. Qxb8# delivers checkmate on the spot.',
        endsInMate: true,
    },
    {
        id: 'pz-022',
        code: 'MC-210',
        title: 'Decoy into Royal Knight Fork',
        rating: 1460,
        difficulty: 'medium',
        themes: ['Fork', 'Sacrifice'],
        fen: '4k2r/ppp2ppp/8/4N3/8/8/PPP2PPP/4R1K1 w k - 0 1',
        moves: ['e5g6', 'e8d7', 'g6h8'],
        playerColor: 'w',
        hint: 'Unleash a discovered check from your e1 rook while your knight attacks the h8 rook!',
        explanation: '1. Ng6+! discovers check from the e1 rook while attacking Black’s corner rook on h8 — winning a full rook!',
    },
    {
        id: 'pz-023',
        code: 'MC-211',
        title: 'Rook & Bishop Corridor Mate',
        rating: 1510,
        difficulty: 'medium',
        themes: ['Checkmate', 'Sacrifice'],
        fen: 'r4rk1/ppp2ppp/8/8/8/2B5/PPP2PPP/3QR1K1 w - - 0 1',
        moves: ['d1g4', 'g7g6', 'g4d4'],
        playerColor: 'w',
        hint: 'Threaten mate on g7 while aiming at the long light-squared diagonal!',
        explanation: 'Qg4 forces g6, weakening the long diagonal fatally before Qd4 threatens Qg7#.',
    },
    {
        id: 'pz-024',
        code: 'MC-212',
        title: 'Endgame Opposition Breakthrough',
        rating: 1530,
        difficulty: 'medium',
        themes: ['Endgame'],
        fen: '4k3/8/8/4PK2/8/8/8/8 w - - 0 50',
        moves: ['f5e6', 'e8d8', 'e6f7'],
        playerColor: 'w',
        hint: 'Step your king directly ahead of the pawn onto the key 6th-rank square.',
        explanation: '1. Ke6! Kd8 2. Kf7 secures the promotion square e8 with textbook pawn-endgame technique.',
    },

    // =========================================================
    // HARD (1600 - 2050) — Brilliant sacs, smothered combos, deep mates
    // =========================================================
    {
        id: 'pz-025',
        code: 'MC-301',
        title: 'Philidor’s Legacy (Smothered Mate)',
        rating: 1680,
        difficulty: 'hard',
        themes: ['Sacrifice', 'Checkmate'],
        fen: 'r5rk/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1',
        moves: ['b3g8', 'a8g8', 'h6f7'],
        playerColor: 'w',
        hint: 'Sacrifice your queen right next to Black’s king so a rook is forced to block the last escape square!',
        explanation: '1. Qg8+!! Rxg8 2. Nf7# — Philidor’s Legacy! The queen sac seals the king inside a smothered tomb.',
        endsInMate: true,
    },
    {
        id: 'pz-026',
        code: 'MC-302',
        title: 'Black’s Smothered Queen Sac',
        rating: 1720,
        difficulty: 'hard',
        themes: ['Sacrifice', 'Checkmate'],
        fen: '6k1/8/1q6/8/8/7n/6PP/R5RK b - - 0 1',
        moves: ['b6g1', 'a1g1', 'h3f2'],
        playerColor: 'b',
        hint: 'Force White’s a1 rook to trap its own king in the corner!',
        explanation: '1... Qg1+!! 2. Rxg1 Nf2# delivers a stunning Philidor’s Legacy smothered checkmate for Black!',
        endsInMate: true,
    },
    {
        id: 'pz-027',
        code: 'MC-303',
        title: 'Anastasia’s Mate Sacrifice',
        rating: 1760,
        difficulty: 'hard',
        themes: ['Sacrifice', 'Checkmate'],
        fen: '5r1k/4Nppp/8/8/4R3/7Q/5PPP/6K1 w - - 0 1',
        moves: ['h3h7', 'h8h7', 'e4h4'],
        playerColor: 'w',
        hint: 'Your knight on e7 cuts off g8 and g6! Sacrifice the queen on h7 to drag the king onto the open h-file.',
        explanation: '1. Qxh7+!! Kxh7 2. Rh4# is the famous Anastasia’s Mate — knight guards g8/g6 while the rook mates on the h-file!',
        endsInMate: true,
    },
    {
        id: 'pz-028',
        code: 'MC-304',
        title: 'Boden’s Criss-Cross Bishop Mate',
        rating: 1810,
        difficulty: 'hard',
        themes: ['Sacrifice', 'Checkmate'],
        fen: '2kr3r/pp1p1ppp/2n5/8/5B2/2Q5/PPP1BPPP/2KR4 w - - 0 1',
        moves: ['c3c6', 'b7c6', 'e2a6'],
        playerColor: 'w',
        hint: 'Sacrifice your queen on c6 to open the a6-c8 diagonal for your two bishops!',
        explanation: '1. Qxc6+!! bxc6 2. Ba6# is the iconic Boden’s Mate — two criss-crossing bishops finish the king!',
        endsInMate: true,
    },
    {
        id: 'pz-029',
        code: 'MC-305',
        title: 'Double-Check Mate in Two',
        rating: 1840,
        difficulty: 'hard',
        themes: ['Discovered Attack', 'Sacrifice', 'Checkmate'],
        fen: 'r2q1b1r/ppp1kppp/2n5/3pN3/8/8/PPP2PPP/R1BQR1K1 w - - 0 1',
        moves: ['e5c6', 'e7d7', 'c6d8'],
        playerColor: 'w',
        hint: 'Move your knight off the e-file to deliver a deadly discovered check while hitting Black’s queen!',
        explanation: '1. Nxc6+! discovers check from the e1 rook while simultaneously attacking Black’s queen on d8.',
    },
    {
        id: 'pz-030',
        code: 'MC-306',
        title: 'Black’s Anastasia Sacrifice',
        rating: 1790,
        difficulty: 'hard',
        themes: ['Sacrifice', 'Checkmate'],
        fen: '6k1/5ppp/7q/4r3/8/8/4nPPP/5R1K b - - 0 1',
        moves: ['h6h2', 'h1h2', 'e5h5'],
        playerColor: 'b',
        hint: 'Your knight on e2 seals off g1 and g3! Sacrifice your queen on h2 to pull White’s king into the h-file.',
        explanation: '1... Qxh2+!! 2. Kxh2 Rh5# completes a textbook Black Anastasia’s Mate!',
        endsInMate: true,
    },
];

// ======================================================================
// Per-User Puzzle Rating, Streak & Daily Quota Persistence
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

export function getDailyPuzzle(): ChessPuzzle {
    const d = new Date();
    const daySeed = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
    return PUZZLES_BANK[daySeed % PUZZLES_BANK.length];
}

export function computeEloDelta(playerRating: number, puzzleRating: number, solvedCleanly: boolean): number {
    const expected = 1 / (1 + 10 ** ((puzzleRating - playerRating) / 400));
    const k = 32;
    const actual = solvedCleanly ? 1 : 0;
    const raw = Math.round(k * (actual - expected));
    if (solvedCleanly) return Math.max(6, Math.min(28, raw));
    return Math.min(-6, Math.max(-24, raw));
}

function storageKey(userId: number | string | undefined): string {
    return `mule-chess:puzzles-state:${userId ?? 'guest'}`;
}

export function loadPuzzleState(userId: number | string | undefined): PuzzleProfileState {
    const today = getTodayKey();
    const defaults: PuzzleProfileState = {
        rating: 1200,
        peakRating: 1200,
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
            rating: typeof parsed.rating === 'number' ? parsed.rating : 1200,
            peakRating: typeof parsed.peakRating === 'number' ? parsed.peakRating : 1200,
            currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
            bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
            solvedIds: Array.isArray(parsed.solvedIds) ? parsed.solvedIds.map(String) : [],
            solvedTodayDate: today,
            solvedTodayCount: sameDay && typeof parsed.solvedTodayCount === 'number' ? parsed.solvedTodayCount : 0,
            dailySolvedDate: typeof parsed.dailySolvedDate === 'string' ? parsed.dailySolvedDate : null,
            recentHistory: Array.isArray(parsed.recentHistory) ? parsed.recentHistory.slice(-12) : [],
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

export function getTodayDateString(): string {
    return getTodayKey();
}
