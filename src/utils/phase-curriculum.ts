import {
    upsertCourseProgress,
    deleteCourseProgress,
} from 'src/api/course-progress';
import {
    INITIAL_FEN,
    positionToFen,
    replaySanMoves,
    type PieceColor,
    type ChessPosition,
} from './chess-engine';
import type { AnalyzedGame } from './chess-analysis';
import {
    type OpeningTierId,
    type OpeningTierMeta,
    type OpeningLessonStep,
    type OpeningLessonItem,
    compareOpeningProgressDesc,
    type OpeningTrainingProgress,
} from './opening-curriculum';
import {
    type WalkthroughStep,
    buildImprovedGameWalkthrough,
    buildContinuationWalkthroughFromFen,
} from './opening-explanations';

export type PhaseKind = 'middlegame' | 'endgame';

export interface PhaseTopicMeta {
    name: string;
    code: string;
    tag: string;
    shortDescription: string;
    whitePreviewFen: string;
    blackPreviewFen: string;
    whiteDrills: Array<{
        title: string;
        instruction: string;
        hint: string;
        explanation: string;
        fen: string;
        solutionUci: string;
        expectedSan: string;
    }>;
    blackDrills: Array<{
        title: string;
        instruction: string;
        hint: string;
        explanation: string;
        fen: string;
        solutionUci: string;
        expectedSan: string;
    }>;
}

export interface PhaseTopicStat {
    phase: PhaseKind;
    name: string;
    code: string;
    tag: string;
    shortDescription: string;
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

export interface PhaseGameSnapshot {
    id: string;
    label: string;
    outcome: AnalyzedGame['outcome'];
    opponentName: string;
    opponentRating: number;
    moveCount: number;
    previewFen: string;
    sampleGame: AnalyzedGame;
}

export interface PhaseCoursePlan {
    phase: PhaseKind;
    topicName: string;
    code: string;
    tag: string;
    shortDescription: string;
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
    weakGames: PhaseGameSnapshot[];
    snapshots: PhaseGameSnapshot[];
}

// ----------------------------------------------------------------------
// 10-Tier Progression for Middlegame & Endgame (Starter FREE -> Legend PRO)
// ----------------------------------------------------------------------

const MIDDLEGAME_TIERS: OpeningTierMeta[] = [
    {
        id: 'starter',
        name: 'Starter',
        isPro: false,
        accent: '#ea580c',
        goalPositions: 10,
        tagline: 'Core Plans & Activity',
        focusDescription: 'Find active piece squares and clear middlegame plans from your real games.',
        minPly: 18,
        maxPly: 28,
    },
    {
        id: 'beginner',
        name: 'Beginner',
        isPro: true,
        accent: '#2563eb',
        goalPositions: 25,
        tagline: 'Blunder Prevention',
        focusDescription: 'Spot hanging pieces and opponent threats before committing your pieces.',
        minPly: 20,
        maxPly: 32,
    },
    {
        id: 'novice',
        name: 'Novice',
        isPro: true,
        accent: '#0284c7',
        goalPositions: 50,
        tagline: 'Tactical Patterns',
        focusDescription: 'Punish undefended pieces with forks, pins, skewers, and double attacks.',
        minPly: 22,
        maxPly: 36,
    },
    {
        id: 'apprentice',
        name: 'Apprentice',
        isPro: true,
        accent: '#0d9488',
        goalPositions: 75,
        tagline: 'Pawn Breaks & Space',
        focusDescription: 'Time central and flank pawn breaks to open lines for your rooks and bishops.',
        minPly: 22,
        maxPly: 38,
    },
    {
        id: 'adept',
        name: 'Adept',
        isPro: true,
        accent: '#059669',
        goalPositions: 100,
        tagline: 'Piece Coordination',
        focusDescription: 'Harmonize rooks, minor pieces, and queen around weak squares and outposts.',
        minPly: 24,
        maxPly: 42,
    },
    {
        id: 'graduate',
        name: 'Graduate',
        isPro: true,
        accent: '#65a30d',
        goalPositions: 130,
        tagline: 'King Safety & Attacks',
        focusDescription: 'Launch coordinated attacks against castled kings without overextending.',
        minPly: 24,
        maxPly: 44,
    },
    {
        id: 'expert',
        name: 'Expert',
        isPro: true,
        accent: '#ca8a04',
        goalPositions: 165,
        tagline: 'Tough Opponent Battles',
        focusDescription: 'Critical middlegame decisions drawn from your highest-rated opponents.',
        minPly: 24,
        maxPly: 48,
    },
    {
        id: 'master',
        name: 'Master',
        isPro: true,
        accent: '#d97706',
        goalPositions: 200,
        tagline: 'Prophylaxis & Counterplay',
        focusDescription: 'Anticipate your opponent’s best counterplay and neutralize it in advance.',
        minPly: 26,
        maxPly: 50,
    },
    {
        id: 'grandmaster',
        name: 'Grandmaster',
        isPro: true,
        accent: '#dc2626',
        goalPositions: 250,
        tagline: 'Dynamic Calculation',
        focusDescription: 'Navigate complex tactical complications and favorable endgame transitions.',
        minPly: 28,
        maxPly: 54,
    },
    {
        id: 'legend',
        name: 'Legend',
        isPro: true,
        accent: '#7c3aed',
        goalPositions: 300,
        tagline: 'Complete Middlegame Mastery',
        focusDescription: 'Boss-level middlegame precision across your sharpest games.',
        minPly: 22,
        maxPly: 56,
    },
];

const ENDGAME_TIERS: OpeningTierMeta[] = [
    {
        id: 'starter',
        name: 'Starter',
        isPro: false,
        accent: '#ea580c',
        goalPositions: 10,
        tagline: 'King Activation & Basics',
        focusDescription: 'Bring your king into the fight and push passed pawns cleanly.',
        minPly: 44,
        maxPly: 64,
    },
    {
        id: 'beginner',
        name: 'Beginner',
        isPro: true,
        accent: '#2563eb',
        goalPositions: 25,
        tagline: 'Passed Pawn Technique',
        focusDescription: 'Create, support, and race passed pawns without giving away counterplay.',
        minPly: 46,
        maxPly: 68,
    },
    {
        id: 'novice',
        name: 'Novice',
        isPro: true,
        accent: '#0284c7',
        goalPositions: 50,
        tagline: 'Opposition & Key Squares',
        focusDescription: 'Use direct opposition and outflanking to escort pawns to promotion.',
        minPly: 48,
        maxPly: 72,
    },
    {
        id: 'apprentice',
        name: 'Apprentice',
        isPro: true,
        accent: '#0d9488',
        goalPositions: 75,
        tagline: 'Active Rook Placement',
        focusDescription: 'Place rooks behind passed pawns and cut off the enemy king along files.',
        minPly: 50,
        maxPly: 76,
    },
    {
        id: 'adept',
        name: 'Adept',
        isPro: true,
        accent: '#059669',
        goalPositions: 100,
        tagline: 'Endgame Tactics',
        focusDescription: 'Spot skewers, forks, and promotion tactics when few pieces remain.',
        minPly: 50,
        maxPly: 80,
    },
    {
        id: 'graduate',
        name: 'Graduate',
        isPro: true,
        accent: '#65a30d',
        goalPositions: 130,
        tagline: 'Pawn Structure & Weaknesses',
        focusDescription: 'Fix enemy pawns on vulnerable squares and attack on two wings.',
        minPly: 52,
        maxPly: 84,
    },
    {
        id: 'expert',
        name: 'Expert',
        isPro: true,
        accent: '#ca8a04',
        goalPositions: 165,
        tagline: 'Tough Opponent Conversions',
        focusDescription: 'Technical endgame moments against your highest-rated opponents.',
        minPly: 52,
        maxPly: 90,
    },
    {
        id: 'master',
        name: 'Master',
        isPro: true,
        accent: '#d97706',
        goalPositions: 200,
        tagline: 'Zugzwang & Precision',
        focusDescription: 'Force your opponent into losing moves with surgical tempo play.',
        minPly: 54,
        maxPly: 96,
    },
    {
        id: 'grandmaster',
        name: 'Grandmaster',
        isPro: true,
        accent: '#dc2626',
        goalPositions: 250,
        tagline: 'Fortresses & Technical Wins',
        focusDescription: 'Break stubborn defenses and hold razor-thin defensive positions.',
        minPly: 56,
        maxPly: 104,
    },
    {
        id: 'legend',
        name: 'Legend',
        isPro: true,
        accent: '#7c3aed',
        goalPositions: 300,
        tagline: 'Endgame Virtuoso',
        focusDescription: 'Flawless endgame conversion across your longest battles.',
        minPly: 48,
        maxPly: 112,
    },
];

export function getPhaseTiers(phase: PhaseKind): OpeningTierMeta[] {
    return phase === 'middlegame' ? MIDDLEGAME_TIERS : ENDGAME_TIERS;
}

// ----------------------------------------------------------------------
// Verified Curated Middlegame & Endgame Catalog (White & Black)
// ----------------------------------------------------------------------

export const MIDDLEGAME_TOPICS: PhaseTopicMeta[] = [
    {
        name: 'Kingside Attacks',
        code: 'MG-1',
        tag: 'Attack',
        shortDescription: 'Coordinating queen, knights, and bishops against a castled king.',
        whitePreviewFen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p1N1/2B1P3/3P4/PPP2PPP/RNBQ1RK1 w - - 0 7',
        blackPreviewFen: 'r1bq1rk1/ppp2ppp/2np4/2b1p3/2B1P1n1/2NP1N2/PPP2PPP/R1BQ1RK1 b - - 0 7',
        whiteDrills: [
            {
                title: 'Greek Gift Strike',
                instruction: 'Black’s kingside lacks defenders on h7. Launch the classic bishop sacrifice!',
                hint: 'Target the vulnerable h7 pawn with your light-squared bishop on d3.',
                explanation: 'Bxh7+! rips open Black’s king shelter and prepares Ng5+ followed by Qh5.',
                fen: 'r1bq1rk1/pppn1ppp/4pn2/3p4/3P4/2PBPN2/PP3PPP/RNBQ1RK1 w - - 0 8',
                solutionUci: 'd3h7',
                expectedSan: 'Bxh7+',
            },
            {
                title: 'Queen Infiltration',
                instruction: 'Bring your queen directly into the kingside attack with a mating threat on h7.',
                hint: 'Swing the queen to h5 to unite with your knight on g5.',
                explanation: 'Qh5 threatens Qxh7# immediately and forces decisive kingside concessions.',
                fen: 'r1b2rk1/ppp2ppp/2np4/2b1p1N1/2B1P3/3P4/PPP2PPP/RNBQ1RK1 w - - 0 8',
                solutionUci: 'd1h5',
                expectedSan: 'Qh5',
            },
            {
                title: 'Rook Lift to the Attack',
                instruction: 'Your minor pieces are already aimed at the king. Lift a rook into the kingside!',
                hint: 'Slide the rook from f1 to f3 so it can swing to g3 or h3.',
                explanation: 'Rf3 prepares Rg3 or Rh3, adding decisive heavy-piece firepower to the attack.',
                fen: 'r1bq1rk1/pp3ppp/2n1pn2/2pp4/3P1P2/2PBP3/PP1N2PP/R1BQ1RK1 w - - 0 10',
                solutionUci: 'f1f3',
                expectedSan: 'Rf3',
            },
        ],
        blackDrills: [
            {
                title: 'Kingside Knight Leap',
                instruction: 'White’s king shelter is loose. Jump your knight forward to pressure f2 and h2.',
                hint: 'Send your f6 knight to g4 eyeing f2 and h2.',
                explanation: 'Ng4 activates the knight with tempo and sets up Qh4 threats against White’s king.',
                fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 b - - 0 7',
                solutionUci: 'f6g4',
                expectedSan: 'Ng4',
            },
            {
                title: 'Queen Swoops to h4',
                instruction: 'Add your queen to the kingside assault right alongside your attacking knight.',
                hint: 'Move the queen from d8 to h4 targeting h2 and f2.',
                explanation: 'Qh4 unites queen and knight against h2 and f2, forcing White onto the defensive.',
                fen: 'r1bq1rk1/ppp2ppp/2np4/2b1p3/2B1P1n1/2NP1P2/PPP3PP/R1BQ1RK1 b - - 0 8',
                solutionUci: 'd8h4',
                expectedSan: 'Qh4',
            },
            {
                title: 'Open the f-File',
                instruction: 'Strike with a thematic kingside pawn break to unleash your f8 rook.',
                hint: 'Push the f-pawn two squares to challenge White’s center and open the f-file.',
                explanation: 'f5 challenges e4 and prepares to open the f-file straight toward White’s king.',
                fen: 'r1bq1rk1/ppp2ppp/2np4/2b1p3/4P3/2NP1N2/PPP1BPPP/R1BQ1RK1 b - - 0 8',
                solutionUci: 'f7f5',
                expectedSan: 'f5',
            },
        ],
    },
    {
        name: 'Tactical Skirmishes',
        code: 'MG-2',
        tag: 'Tactics',
        shortDescription: 'Forks, pins, discovered attacks, and sharp tactical turning points.',
        whitePreviewFen: 'r2q1rk1/ppp2ppp/2n2n2/3p4/1b1P4/2N2N2/PPP2PPP/R1BQR1K1 w - - 0 10',
        blackPreviewFen: 'r1bq1rk1/ppp2ppp/2n5/3p4/3Pn3/2PB1N2/PP3PPP/R1BQ1RK1 b - - 0 9',
        whiteDrills: [
            {
                title: 'Royal Fork Setup',
                instruction: 'Black’s king and rook sit on a forkable family square. Strike on f7!',
                hint: 'Capture the f7 pawn with your knight on g5 to fork queen and rook.',
                explanation: 'Nxf7 forks Black’s queen on d8 and rook on h8, winning decisive material.',
                fen: 'r1bqk2r/ppp2ppp/2np1n2/2b1p1N1/2B1P3/3P4/PPP2PPP/RNBQK2R w KQkq - 0 6',
                solutionUci: 'g5f7',
                expectedSan: 'Nxf7',
            },
            {
                title: 'Deadly Diagonal Pin',
                instruction: 'Pin Black’s f6 knight to the queen and ratchet up pressure on the center.',
                hint: 'Develop the c1 bishop to g5 pinning the knight to the d8 queen.',
                explanation: 'Bg5 creates an uncomfortable pin that restricts Black’s defensive options.',
                fen: 'r1bq1rk1/ppp1bppp/2n2n2/3pp3/3PP3/2N2N2/PPP2PPP/R1BQKB1R w KQ - 0 6',
                solutionUci: 'c1g5',
                expectedSan: 'Bg5',
            },
            {
                title: 'Tactical Rook Check',
                instruction: 'Black’s king is still stuck in the center. Seize the open e-file with check!',
                hint: 'Move your f1 rook to e1 giving check down the open file.',
                explanation: 'Re1+ pins the e-file and disrupts Black’s coordination before castling.',
                fen: 'r1bqk2r/ppp2ppp/2n2n2/2b5/3P4/2N2N2/PPP2PPP/R1BQ1RK1 w kq - 0 8',
                solutionUci: 'f1e1',
                expectedSan: 'Re1+',
            },
        ],
        blackDrills: [
            {
                title: 'Knight Fork on c2',
                instruction: 'White left the c2 square lightly guarded. Jump in with a crushing knight fork!',
                hint: 'Hop your knight from b4 to c2 forking the king and rook.',
                explanation: 'Nxc2+ forks White’s king on e1 and rook on a1, winning the exchange cleanly.',
                fen: 'r1bq1rk1/ppp2ppp/3p1n2/4p3/1n2P3/2NP1N2/PPP2PPP/R1BQKB1R b KQ - 0 7',
                solutionUci: 'b4c2',
                expectedSan: 'Nxc2+',
            },
            {
                title: 'Pin the f3 Knight',
                instruction: 'Pin White’s knight to the queen so you can increase pressure on d4.',
                hint: 'Place the c8 bishop on g4 pinning the f3 knight.',
                explanation: 'Bg4 undermines White’s control of d4 and forces concessions in the center.',
                fen: 'r1bq1rk1/ppp2ppp/2n2n2/3pp3/3P4/2N1PN2/PPP2PPP/R1BQKB1R b KQ - 0 6',
                solutionUci: 'c8g4',
                expectedSan: 'Bg4',
            },
            {
                title: 'Central Capture with Tempo',
                instruction: 'White’s e4 pawn is undefended. Capture it and threaten a fork on f2!',
                hint: 'Take on e4 with your knight from f6.',
                explanation: 'Nxe4 grabs a key central pawn and activates the knight right into White’s camp.',
                fen: 'r1bq1rk1/ppp2ppp/2n2n2/2b5/2B1P3/5N2/PPP2PPP/RNBQ1RK1 b - - 0 7',
                solutionUci: 'f6e4',
                expectedSan: 'Nxe4',
            },
        ],
    },
    {
        name: 'Central Pawn Breaks',
        code: 'MG-3',
        tag: 'Structure',
        shortDescription: 'Timing d4, e5, c4, and f5 pawn breaks to seize central space.',
        whitePreviewFen: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 0 9',
        blackPreviewFen: 'r1bq1rk1/pp2bppp/2n1pn2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R b KQ - 0 7',
        whiteDrills: [
            {
                title: 'Thematic e4 Central Break',
                instruction: 'Your pieces are developed behind the center. Push e4 to blow open the position!',
                hint: 'Advance the e3 pawn to e4 challenging Black’s d5 pawn.',
                explanation: 'e4 opens diagonals for your c1 bishop and challenges Black’s central stronghold.',
                fen: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQR1K1 w - - 0 10',
                solutionUci: 'e3e4',
                expectedSan: 'e4',
            },
            {
                title: 'Strike with d4',
                instruction: 'Your c3 pawn supports a powerful central thrust. Seize the center with d4!',
                hint: 'Push the d3 pawn forward to d4.',
                explanation: 'd4 claims central space and opens lines for both bishops and rooks.',
                fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 0 7',
                solutionUci: 'd3d4',
                expectedSan: 'd4',
            },
            {
                title: 'Crack the Chain with c4',
                instruction: 'Undermine Black’s d5 pawn immediately with the classic queenside break.',
                hint: 'Push the c-pawn from c3 to c4.',
                explanation: 'c4 pressures Black’s center and creates an open c-file for your rook.',
                fen: 'r1bq1rk1/pp2bppp/2n1pn2/3p4/3P4/2PBPN2/PP3PPP/RNBQ1RK1 w - - 0 8',
                solutionUci: 'c3c4',
                expectedSan: 'c4',
            },
        ],
        blackDrills: [
            {
                title: 'Thematic c5 Counter-Strike',
                instruction: 'Never stay passive against a d4 center. Challenge White’s pawn chain with c5!',
                hint: 'Advance your c7 pawn two squares to c5.',
                explanation: 'c5 strikes at the base of White’s center and frees your queen and queenside pieces.',
                fen: 'r1bq1rk1/pppn1ppp/4pn2/3p4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1 b - - 0 8',
                solutionUci: 'c7c5',
                expectedSan: 'c5',
            },
            {
                title: 'Break Free with d5',
                instruction: 'Strike directly at White’s e4 center with a timely central pawn break.',
                hint: 'Push your d6 pawn to d5.',
                explanation: 'd5 liberates Black’s pieces and fights immediately for equal central control.',
                fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 b - - 0 7',
                solutionUci: 'd6d5',
                expectedSan: 'd5',
            },
            {
                title: 'Liberating e5 Thrust',
                instruction: 'Challenge White’s central grip by pushing your e-pawn to e5.',
                hint: 'Advance e6 to e5.',
                explanation: 'e5 opens your c8 bishop’s diagonal and claims your fair share of the center.',
                fen: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1 b - - 0 9',
                solutionUci: 'e6e5',
                expectedSan: 'e5',
            },
        ],
    },
    {
        name: 'Open Files & Rook Lifts',
        code: 'MG-4',
        tag: 'Activity',
        shortDescription: 'Seizing open central files, doubling rooks, and invading the 7th rank.',
        whitePreviewFen: 'r2q1rk1/pp2bppp/2n1pn2/8/3P4/2N2N2/PP2BPPP/R1BQR1K1 w - - 0 11',
        blackPreviewFen: 'r2q1rk1/pp2bppp/2n1pn2/8/3P4/2N2N2/PP2BPPP/R1BQR1K1 b - - 0 11',
        whiteDrills: [
            {
                title: 'Claim the Open c-File',
                instruction: 'The c-file is wide open. Put your rook on the best active square immediately!',
                hint: 'Slide your a1 rook to c1.',
                explanation: 'Rc1 seizes the open file and prepares to invade on c7 once minor pieces clear.',
                fen: 'r2q1rk1/pp2bppp/2n1pn2/3p4/3P1B2/2N1PN2/PP2BPPP/R2Q1RK1 w - - 0 11',
                solutionUci: 'a1c1',
                expectedSan: 'Rc1',
            },
            {
                title: 'Invade the 7th Rank',
                instruction: 'Your rook dominates the open c-file. Crash onto the 7th rank to attack Black’s pawns!',
                hint: 'Advance the c1 rook straight to c7.',
                explanation: 'Rc7 penetrates the 7th rank, paralyzing Black’s pawns and tying down defenders.',
                fen: 'r4rk1/pp2bppp/4pn2/3p4/3P4/3BPN2/PP3PPP/2R2RK1 w - - 0 16',
                solutionUci: 'c1c7',
                expectedSan: 'Rc7',
            },
            {
                title: 'Centralize the Queen Rook',
                instruction: 'Centralize your remaining rook to take complete command of the d-file.',
                hint: 'Move the a1 rook to d1 supporting the d4 pawn and central files.',
                explanation: 'Rd1 brings your last inactive piece into play and coordinates both rooks.',
                fen: 'r2q1rk1/pp2bppp/2n1pn2/8/3P1B2/2N2N2/PP1QBPPP/R3R1K1 w - - 0 12',
                solutionUci: 'a1d1',
                expectedSan: 'Rd1',
            },
        ],
        blackDrills: [
            {
                title: 'Contest the Open c-File',
                instruction: 'Do not surrender the open c-file unchallenged. Bring your rook to c8!',
                hint: 'Move your a8 rook to c8.',
                explanation: 'Rc8 activates your queenside rook and fights directly for control of the open file.',
                fen: 'r2q1rk1/pp2bppp/2n1pn2/3p4/3P4/2N1PN2/PP2BPPP/2RQ1RK1 b - - 0 10',
                solutionUci: 'a8c8',
                expectedSan: 'Rc8',
            },
            {
                title: 'Invade the 2nd Rank',
                instruction: 'Your rook owns the c-file. Penetrate to the 2nd rank to tie down White’s pawns!',
                hint: 'Drop your c8 rook down to c2.',
                explanation: 'Rc2 hits b2 and puts relentless pressure on White’s entire 2nd rank.',
                fen: '2r2rk1/pp2bppp/4pn2/3p4/3P4/3BPN2/PP3PPP/3R1RK1 b - - 0 16',
                solutionUci: 'c8c2',
                expectedSan: 'Rc2',
            },
            {
                title: 'Centralize the f8 Rook',
                instruction: 'Place your rook on the half-open e-file to back up your center.',
                hint: 'Slide the f8 rook to e8.',
                explanation: 'Re8 improves your rook’s scope and prepares central counterplay.',
                fen: 'r2q1rk1/ppp2ppp/2np1n2/2b5/2B1P3/2NP1N2/PPP2PPP/R1BQR1K1 b - - 0 9',
                solutionUci: 'f8e8',
                expectedSan: 'Re8',
            },
        ],
    },
    {
        name: 'Queen Trades & Transitions',
        code: 'MG-5',
        tag: 'Transitions',
        shortDescription: 'Knowing when to trade queens to convert an extra pawn or structural edge.',
        whitePreviewFen: 'r4rk1/ppp2ppp/2n2n2/3q4/3P4/2N2N2/PP3PPP/R2Q1RK1 w - - 0 13',
        blackPreviewFen: 'r4rk1/ppp2ppp/2n2n2/3q4/3P4/2N2N2/PP3PPP/R2Q1RK1 b - - 0 13',
        whiteDrills: [
            {
                title: 'Simplify While Ahead',
                instruction: 'You are up a clean pawn. Offer a queen trade to strip away Black’s counterplay!',
                hint: 'Capture the queen on d5 or offer the trade with Nxd5? Wait — offer Qb3/Qd4? Trade queens directly with Qxd5!',
                explanation: 'Qxd5 simplifies into a clean endgame where your extra material decides.',
                fen: 'r4rk1/pp3ppp/2n2n2/3q4/8/2N2N2/PP3PPP/R2Q1RK1 w - - 0 14',
                solutionUci: 'd1d5',
                expectedSan: 'Qxd5',
            },
            {
                title: 'Force the Queen Trade',
                instruction: 'Bring your queen to d4 to challenge Black’s active queen and centralize.',
                hint: 'Slide your queen from d1 to d4.',
                explanation: 'Qd4 centralizes your queen and forces either a favorable trade or a retreat.',
                fen: 'r4rk1/pp3ppp/2n2n2/2q5/8/2N2N2/PP3PPP/R2Q1RK1 w - - 0 14',
                solutionUci: 'd1d4',
                expectedSan: 'Qd4',
            },
            {
                title: 'Capture & Transition',
                instruction: 'Recapture with the knight to enter a dominant, well-coordinated endgame.',
                hint: 'Take on d5 with your c3 knight.',
                explanation: 'Nxd5 centralizes the knight with gain of time and leaves your structure rock solid.',
                fen: 'r4rk1/pp3ppp/2n2n2/3p4/8/2N2N2/PP3PPP/R4RK1 w - - 0 15',
                solutionUci: 'c3d5',
                expectedSan: 'Nxd5',
            },
        ],
        blackDrills: [
            {
                title: 'Trade Queens Under Pressure',
                instruction: 'White is building an attack. Trade queens directly to extinguish all threats!',
                hint: 'Capture White’s queen on d4.',
                explanation: 'Qxd4 eliminates White’s attacking potential and steers into a comfortable endgame.',
                fen: 'r2q1rk1/pp3ppp/2n2n2/8/3Q4/2N2N2/PP3PPP/R4RK1 b - - 0 14',
                solutionUci: 'd8d4',
                expectedSan: 'Qxd4',
            },
            {
                title: 'Centralize and Challenge',
                instruction: 'Bring your queen to the center to neutralize White’s initiative.',
                hint: 'Move the queen from d8 to d5.',
                explanation: 'Qd5 controls key central squares and invites simplification on your terms.',
                fen: 'r2q1rk1/pp3ppp/2n2n2/8/8/2N2N2/PP2QPPP/R4RK1 b - - 0 14',
                solutionUci: 'd8d5',
                expectedSan: 'Qd5',
            },
            {
                title: 'Activate the Rook Post-Trade',
                instruction: 'Queens are off! Immediately place your rook on the open d-file.',
                hint: 'Slide the f8 rook to d8.',
                explanation: 'Rd8 seizes the open d-file right as the game transitions into the endgame.',
                fen: 'r4rk1/pp3ppp/2n2n2/8/8/2N2N2/PP3PPP/R4RK1 b - - 0 15',
                solutionUci: 'f8d8',
                expectedSan: 'Rd8',
            },
        ],
    },
    {
        name: 'Opposite-Side Castling',
        code: 'MG-6',
        tag: 'Sharp',
        shortDescription: 'Pawn-storm races when kings castle on opposite flanks.',
        whitePreviewFen: 'r1bq1rk1/pp1nbppp/2p1pn2/3p4/3P4/2N1BN2/PPPQ1PPP/2KR1B1R w - - 0 10',
        blackPreviewFen: 'r1bq1rk1/pp1nbppp/2p1pn2/3p4/3P2P1/2N1BN2/PPPQ1P1P/2KR1B1R b - - 0 10',
        whiteDrills: [
            {
                title: 'Launch the g4 Pawn Storm',
                instruction: 'Kings are on opposite wings — every tempo counts! Start the kingside pawn storm.',
                hint: 'Push your g2 pawn two squares to g4.',
                explanation: 'g4 starts a fast pawn avalanche toward Black’s castled king.',
                fen: 'r1bq1rk1/pp1nbppp/2p1pn2/3p4/3P4/2N1BN2/PPPQ1PPP/2KR1B1R w - - 0 10',
                solutionUci: 'g2g4',
                expectedSan: 'g4',
            },
            {
                title: 'Push h4 to Pry Open the h-File',
                instruction: 'Keep the momentum rolling — send the h-pawn forward to crack Black’s shelter!',
                hint: 'Advance the h2 pawn to h4.',
                explanation: 'h4 prepares h5 and opens the h-file for your h1 rook.',
                fen: 'r1bq1rk1/pp1nbppp/2p1pn2/3p4/3P2P1/2N1BN2/PPPQ1P1P/2KR1B1R w - - 0 11',
                solutionUci: 'h2h4',
                expectedSan: 'h4',
            },
            {
                title: 'Tuck the King Safely on b1',
                instruction: 'Before opening lines, slide your king to the safest corner square.',
                hint: 'Move the king from c1 to b1.',
                explanation: 'Kb1 sidesteps c-file checks and protects the a2 pawn before the storm erupts.',
                fen: '2kr1b1r/pppq1ppp/2n1bn2/3p4/3P4/2P1PN2/PP1NBPPP/R1BQ1RK1 w - - 0 10',
                solutionUci: 'g1h1',
                expectedSan: 'Kh1',
            },
        ],
        blackDrills: [
            {
                title: 'Counter-Storm with b5',
                instruction: 'White castled queenside! Race immediately with your queenside pawn storm.',
                hint: 'Push your b7 pawn two squares to b5.',
                explanation: 'b5 launches counterplay directly against White’s c1 king before g4-g5 hits.',
                fen: 'r1bq1rk1/pp1nbppp/2p1pn2/3p4/3P2P1/2N1BN2/PPPQ1P1P/2KR1B1R b - - 0 10',
                solutionUci: 'b7b5',
                expectedSan: 'b5',
            },
            {
                title: 'Open the c-File Against c1',
                instruction: 'Break open lines straight toward White’s king on the queenside.',
                hint: 'Push your c6 pawn to c5.',
                explanation: 'c5 opens the c-file for your rook to aim right at White’s castled king.',
                fen: 'r1bq1rk1/p2nbppp/2p1pn2/1p1p4/3P2P1/2N1BN2/PPPQ1P1P/2KR1B1R b - - 0 11',
                solutionUci: 'c6c5',
                expectedSan: 'c5',
            },
            {
                title: 'Bring the Rook to the b-File',
                instruction: 'Back up your queenside pawn advance with rook power.',
                hint: 'Slide the a8 rook to b8.',
                explanation: 'Rb8 supports b4 and prepares to burst open the b-file against White’s king.',
                fen: 'r1bq1rk1/p2nbppp/4pn2/1ppp4/3P2PP/2N1BN2/PPPQ1P2/2KR1B1R b - - 0 12',
                solutionUci: 'a8b8',
                expectedSan: 'Rb8',
            },
        ],
    },
    {
        name: 'Outposts & Minor Pieces',
        code: 'MG-7',
        tag: 'Positional',
        shortDescription: 'Planting knights on permanent central outposts and activating bishops.',
        whitePreviewFen: 'r1bq1rk1/pp2bppp/2n1p3/3pP3/3P4/2N2N2/PP2BPPP/R1BQ1RK1 w - - 0 10',
        blackPreviewFen: 'r1bq1rk1/pp2bppp/2n1pn2/8/3PP3/2N2N2/PP2BPPP/R1BQ1RK1 b - - 0 10',
        whiteDrills: [
            {
                title: 'Plant the Knight on e5',
                instruction: 'No enemy pawn can easily kick your knight from e5. Occupy the central outpost!',
                hint: 'Hop your f3 knight into the dominant e5 square.',
                explanation: 'Ne5 establishes a monster central outpost radiating pressure across both wings.',
                fen: 'r1bq1rk1/pp2bppp/2n1pn2/3p4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 0 9',
                solutionUci: 'f3e5',
                expectedSan: 'Ne5',
            },
            {
                title: 'Sink the Knight into d5',
                instruction: 'Black left a permanent hole on d5. Jump your knight straight into it!',
                hint: 'Move the c3 knight to d5.',
                explanation: 'Nd5 dominates the center, hitting key squares in Black’s camp.',
                fen: 'r1bq1rk1/pp2bppp/3p1n2/4p3/4P3/2N2N2/PPP1BPPP/R1BQ1RK1 w - - 0 9',
                solutionUci: 'c3d5',
                expectedSan: 'Nd5',
            },
            {
                title: 'Activate the Bishop to f4',
                instruction: 'Place your dark-squared bishop on an active central diagonal.',
                hint: 'Develop the c1 bishop to f4.',
                explanation: 'Bf4 controls the h2-b8 diagonal and puts pressure on d6 and c7.',
                fen: 'r1bq1rk1/pp2bppp/2np1n2/4p3/4P3/2N2N2/PPP1BPPP/R1BQ1RK1 w - - 0 8',
                solutionUci: 'c1f4',
                expectedSan: 'Bf4',
            },
        ],
        blackDrills: [
            {
                title: 'Occupy the e4 Outpost',
                instruction: 'White left the e4 square unguarded by pawns. Anchor your knight there!',
                hint: 'Jump your f6 knight to e4.',
                explanation: 'Ne4 plants a strong central outpost and activates Black’s minor pieces.',
                fen: 'r1bq1rk1/pp2bppp/2n1pn2/3p4/3P4/2N1PN2/PP2BPPP/R1BQ1RK1 b - - 0 9',
                solutionUci: 'f6e4',
                expectedSan: 'Ne4',
            },
            {
                title: 'Leap to d4',
                instruction: 'White weakened the d4 square. Sink your knight right into the heart of the board!',
                hint: 'Move the c6 knight to d4.',
                explanation: 'Nd4 creates a powerful outpost pressuring e2, c2, and f3.',
                fen: 'r1bq1rk1/pp2bppp/2np1n2/4p3/4P3/2N2N2/PPP1BPPP/R1BQ1RK1 b - - 0 8',
                solutionUci: 'c6d4',
                expectedSan: 'Nd4',
            },
            {
                title: 'Activate the Bishop to f5',
                instruction: 'Develop your light-squared bishop onto an active central diagonal.',
                hint: 'Place your c8 bishop on f5 controlling the h7-b1 diagonal.',
                explanation: 'Bf5 activates your bishop outside the pawn chain and connects your rooks.',
                fen: 'r1bq1rk1/pp2bppp/2n2n2/3p4/2PP4/2N2N2/PP2BPPP/R1BQ1RK1 b - - 0 8',
                solutionUci: 'c8f5',
                expectedSan: 'Bf5',
            },
        ],
    },
    {
        name: 'Defensive Consolidation',
        code: 'MG-8',
        tag: 'Defense',
        shortDescription: 'Neutralizing threats calmly, defending key squares, and counter-striking.',
        whitePreviewFen: 'r1b2rk1/ppp2ppp/2np4/2b1p3/2B1P1nq/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 9',
        blackPreviewFen: 'r1b2rk1/ppp2ppp/2np1n2/2b1p1NQ/2B1P3/3P4/PPP2PPP/RNB2RK1 b - - 0 8',
        whiteDrills: [
            {
                title: 'Kick the Attacking Knight',
                instruction: 'Black’s g4 knight eyes f2 and h2. Push it back calmly while creating luft!',
                hint: 'Advance h2 to h3 to question the g4 knight.',
                explanation: 'h3 forces the intruder back and creates a safe escape square for your king.',
                fen: 'r1bq1rk1/ppp2ppp/2np4/2b1p3/2B1P1n1/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 8',
                solutionUci: 'h2h3',
                expectedSan: 'h3',
            },
            {
                title: 'Defend f2 & Neutralize',
                instruction: 'Bring your dark-squared bishop to e3 to challenge Black’s dangerous c5 bishop!',
                hint: 'Move the c1 bishop to e3.',
                explanation: 'Be3 neutralizes Black’s pressure on the a7-g1 diagonal and fortifies f2.',
                fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7',
                solutionUci: 'c1e3',
                expectedSan: 'Be3',
            },
            {
                title: 'Defend with the Queen',
                instruction: 'Connect your rooks and reinforce the e4 pawn calmly.',
                hint: 'Place the queen on e2.',
                explanation: 'Qe2 defends e4, sidesteps pins, and connects both rooks cleanly.',
                fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7',
                solutionUci: 'd1e2',
                expectedSan: 'Qe2',
            },
        ],
        blackDrills: [
            {
                title: 'Neutralize the g5 Knight',
                instruction: 'White’s knight on g5 eyes f7 and h7. Push it away immediately!',
                hint: 'Advance h7 to h6.',
                explanation: 'h6 forces White’s knight to make a decision and stops Qh5-h7 mating ideas.',
                fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p1N1/2B1P3/2NP4/PPP2PPP/R1BQ1RK1 b - - 0 7',
                solutionUci: 'h7h6',
                expectedSan: 'h6',
            },
            {
                title: 'Challenge the Italian Bishop',
                instruction: 'White’s c4 bishop aims right at f7. Offer a trade with Be6!',
                hint: 'Develop your c8 bishop to e6.',
                explanation: 'Be6 neutralizes White’s strongest attacking piece and strengthens d5.',
                fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 b - - 0 7',
                solutionUci: 'c8e6',
                expectedSan: 'Be6',
            },
            {
                title: 'Solidify with Qe7',
                instruction: 'Protect f7 and connect your rooks cleanly without weakening your king.',
                hint: 'Move the queen from d8 to e7.',
                explanation: 'Qe7 reinforces f7, clears d8 for a rook, and keeps Black’s structure airtight.',
                fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 b - - 0 7',
                solutionUci: 'd8e7',
                expectedSan: 'Qe7',
            },
        ],
    },
];

export const ENDGAME_TOPICS: PhaseTopicMeta[] = [
    {
        name: 'Rook Endgames',
        code: 'EG-1',
        tag: 'Classic',
        shortDescription: 'Active rooks, cutting off the enemy king, and Lucena & Philidor technique.',
        whitePreviewFen: '8/3k1P2/8/3K4/8/8/r7/4R3 w - - 0 50',
        blackPreviewFen: '4r3/R7/8/8/3k4/8/3K1p2/8 b - - 0 50',
        whiteDrills: [
            {
                title: 'Rook Behind the Passed Pawn',
                instruction: 'Follow Tarrasch’s golden rule: place your rook behind your passed a-pawn!',
                hint: 'Slide the rook from e1 to a1 to support the pawn all the way to a8.',
                explanation: 'Ra1 puts the rook behind your passed pawn so its scope grows with every push.',
                fen: '8/5pk1/6p1/P6p/8/6P1/5PKP/r3R3 w - - 0 42',
                solutionUci: 'e1a1',
                expectedSan: 'Ra1',
            },
            {
                title: 'Cut Off the Enemy King',
                instruction: 'Prevent Black’s king from approaching your passed pawn by cutting it off along the file!',
                hint: 'Move the rook from e1 to e4? Better — slide to d1 to slice the board in half.',
                explanation: 'Rd1 cuts Black’s king off from the kingside and clears the path for your pawn.',
                fen: '8/2k2P2/8/5K2/8/8/r7/4R3 w - - 0 48',
                solutionUci: 'e1d1',
                expectedSan: 'Rd1',
            },
            {
                title: 'Lucena Bridge Building',
                instruction: 'Your pawn sits on the 7th rank! Lift your rook to the 4th rank to build the winning bridge.',
                hint: 'Move the rook from e1 to e4 so it can shield your king from checks.',
                explanation: 'Re4! prepares the classic Lucena bridge, blocking vertical checks so the pawn promotes.',
                fen: '3K4/3P1k2/8/8/8/8/1r6/4R3 w - - 0 55',
                solutionUci: 'e1e4',
                expectedSan: 'Re4',
            },
        ],
        blackDrills: [
            {
                title: 'Philidor 6th-Rank Defense',
                instruction: 'Keep White’s king off the 6th rank with the classic Philidor defensive setup!',
                hint: 'Move your rook from a2 to a6 to guard the entire 6th rank.',
                explanation: 'Ra6 stops White’s king from advancing to e6; once the pawn pushes to e6, switch to back-rank checks.',
                fen: '4k3/8/8/4PK2/8/8/r7/4R3 b - - 0 45',
                solutionUci: 'a2a6',
                expectedSan: 'Ra6',
            },
            {
                title: 'Rook Behind the Passed Pawn',
                instruction: 'Put your rook behind your passed a-pawn so it supports promotion from afar.',
                hint: 'Move your e8 rook to a8 behind the a4 pawn.',
                explanation: 'Ra8 maximizes rook activity while escorting the passed pawn toward a1.',
                fen: '4r3/5pk1/6p1/7p/p7/6P1/5PKP/R7 b - - 0 42',
                solutionUci: 'e8a8',
                expectedSan: 'Ra8',
            },
            {
                title: 'Active 2nd-Rank Invasion',
                instruction: 'In rook endgames, activity beats passivity! Drop your rook onto White’s 2nd rank.',
                hint: 'Move the d8 rook straight down to d2.',
                explanation: 'Rd2 attacks both f2 and b2 simultaneously and forces White onto the defensive.',
                fen: '3r4/5pk1/6p1/7p/8/6P1/1P3PKP/3R4 b - - 0 40',
                solutionUci: 'd8d2',
                expectedSan: 'Rd2',
            },
        ],
    },
    {
        name: 'Pawn Endgames',
        code: 'EG-2',
        tag: 'Essential',
        shortDescription: 'Direct opposition, key squares, king marches, and promotion races.',
        whitePreviewFen: '8/4k3/8/4PK2/8/8/8/8 w - - 0 50',
        blackPreviewFen: '8/8/8/8/4pk2/8/4K3/8 b - - 0 50',
        whiteDrills: [
            {
                title: 'Take Direct Opposition',
                instruction: 'Advance your king directly in front of the pawn to seize the key squares and win!',
                hint: 'Step your king forward to e6 taking key-square control ahead of your pawn.',
                explanation: 'Ke6! takes the key squares ahead of the pawn and forces Black’s king aside.',
                fen: '4k3/8/8/4PK2/8/8/8/8 w - - 0 50',
                solutionUci: 'f5e6',
                expectedSan: 'Ke6',
            },
            {
                title: 'King Leads the Pawn',
                instruction: 'Never push the pawn prematurely when your king can march in front first!',
                hint: 'Advance your king from e4 to e5.',
                explanation: 'Ke5 keeps the king in front of the pawn, guaranteeing control of the promotion path.',
                fen: '8/4k3/8/8/4K3/4P3/8/8 w - - 0 46',
                solutionUci: 'e4e5',
                expectedSan: 'Ke5',
            },
            {
                title: 'Create an Outside Passed Pawn',
                instruction: 'Break through on the queenside to create an unstoppable passed pawn!',
                hint: 'Push your a5 pawn forward to a6.',
                explanation: 'a6! creates a distant passed pawn that decoys Black’s king away from the center.',
                fen: '8/1p3pk1/6p1/P6p/6P1/5P2/6K1/8 w - - 0 44',
                solutionUci: 'a5a6',
                expectedSan: 'a6',
            },
        ],
        blackDrills: [
            {
                title: 'Hold Direct Opposition',
                instruction: 'White is trying to escort their pawn. Step straight in front of White’s king to draw!',
                hint: 'Move your king from d7 to e7 taking direct opposition.',
                explanation: 'Ke7! seizes direct opposition and blocks White’s king from reaching the 6th rank.',
                fen: '8/3k4/8/4K3/4P3/8/8/8 b - - 0 48',
                solutionUci: 'd7e7',
                expectedSan: 'Ke7',
            },
            {
                title: 'March the King Ahead',
                instruction: 'Lead your passed pawn with your king to control the critical key squares.',
                hint: 'Step your king forward to e4.',
                explanation: 'Ke4 puts your king directly ahead of your e5 pawn to secure promotion.',
                fen: '8/8/4p3/4k3/8/8/4K3/8 b - - 0 46',
                solutionUci: 'e5e4',
                expectedSan: 'Ke4',
            },
            {
                title: 'Stop the Passed Pawn in Time',
                instruction: 'Step inside the square of White’s passed pawn before it runs away!',
                hint: 'Move your king diagonally to e6.',
                explanation: 'Ke6 enters the square of the a4 pawn just in time to catch it.',
                fen: '8/5k2/8/8/P7/8/5K2/8 b - - 0 44',
                solutionUci: 'f7e6',
                expectedSan: 'Ke6',
            },
        ],
    },
    {
        name: 'Queen Endgames',
        code: 'EG-3',
        tag: 'Sharp',
        shortDescription: 'Centralizing the queen, pushing passed pawns, and escaping perpetual check.',
        whitePreviewFen: '6k1/5pp1/7p/2q5/8/1P3Q2/5PPP/6K1 w - - 0 40',
        blackPreviewFen: '6k1/5pp1/7p/2q5/8/1P3Q2/5PPP/6K1 b - - 0 40',
        whiteDrills: [
            {
                title: 'Centralize the Queen',
                instruction: 'In queen endgames, a centralized queen dominates the whole board. Claim d5!',
                hint: 'Move your queen from f3 to d5 controlling both wings and supporting your pawn.',
                explanation: 'Qd5 centralizes the queen, stops checks, and escorts your passed b-pawn.',
                fen: '6k1/5pp1/7p/2q5/8/1P3Q2/5PPP/6K1 w - - 0 40',
                solutionUci: 'f3d5',
                expectedSan: 'Qd5',
            },
            {
                title: 'Push the Passed Pawn',
                instruction: 'Your queen shields the path. Advance your passed pawn closer to promotion!',
                hint: 'Push the b4 pawn forward to b5.',
                explanation: 'b5 forces Black’s queen into a passive blockading role.',
                fen: '6k1/5pp1/7p/3Q4/1P6/8/2q2PPP/6K1 w - - 0 43',
                solutionUci: 'b4b5',
                expectedSan: 'b5',
            },
            {
                title: 'Create Safe King Luft',
                instruction: 'Before pushing forward, eliminate back-rank checkmate threats cleanly.',
                hint: 'Advance g2 to g3 so your king always has a safe shelter.',
                explanation: 'g3 prevents back-rank checks and frees your queen to go on the offensive.',
                fen: '6k1/5pp1/7p/8/1P6/3q4/3Q1PPP/6K1 w - - 0 41',
                solutionUci: 'g2g3',
                expectedSan: 'g3',
            },
        ],
        blackDrills: [
            {
                title: 'Centralize with Check',
                instruction: 'Grab the initiative immediately with a centralizing check!',
                hint: 'Slide your queen from c5 to c1 giving check on the back rank.',
                explanation: 'Qc1+ forces White’s king into the corner and lets your queen dominate the board.',
                fen: '6k1/5pp1/7p/2q5/1P6/5Q2/5PPP/6K1 b - - 0 40',
                solutionUci: 'c5c1',
                expectedSan: 'Qc1+',
            },
            {
                title: 'Blockade & Attack',
                instruction: 'Keep White’s passed pawn under control from an active central square.',
                hint: 'Move your queen from c2 to c4.',
                explanation: 'Qc4 centralizes powerfully, attacks b4, and keeps White’s queen tied down.',
                fen: '6k1/5pp1/7p/8/1P6/5Q2/2q2PPP/6K1 b - - 0 41',
                solutionUci: 'c2c4',
                expectedSan: 'Qc4',
            },
            {
                title: 'Push Your Own Passed Pawn',
                instruction: 'Counterattack by advancing your passed a-pawn!',
                hint: 'Push a5 to a4.',
                explanation: 'a4 creates instant counterplay in a race where every move counts.',
                fen: '6k1/5pp1/7p/p7/8/5Q2/2q2PPP/6K1 b - - 0 42',
                solutionUci: 'a5a4',
                expectedSan: 'a4',
            },
        ],
    },
    {
        name: 'Bishop Endgames',
        code: 'EG-4',
        tag: 'Technique',
        shortDescription: 'Same-color & opposite-color bishop technique and pawn-color harmony.',
        whitePreviewFen: '8/5pk1/3b2p1/4p2p/4P2P/3B2P1/5PK1/8 w - - 0 40',
        blackPreviewFen: '8/5pk1/3b2p1/4p2p/4P2P/3B2P1/5PK1/8 b - - 0 40',
        whiteDrills: [
            {
                title: 'Activate the King First',
                instruction: 'In bishop endgames, king activity is decisive. March your king toward the center!',
                hint: 'Step your king from g2 to f3.',
                explanation: 'Kf3 brings your king toward e4/d5 to penetrate Black’s pawn structure.',
                fen: '8/5pk1/3b2p1/4p2p/4P2P/3B2P1/5PK1/8 w - - 0 40',
                solutionUci: 'g2f3',
                expectedSan: 'Kf3',
            },
            {
                title: 'Target Fixed Pawns',
                instruction: 'Black’s pawns sit on light squares matching your bishop. Swing out to attack!',
                hint: 'Place your bishop on c4 eyeing f7.',
                explanation: 'Bc4 puts direct pressure on the weak f7 pawn and forces Black’s king to stay passive.',
                fen: '8/5pk1/3b2p1/4p2p/4P2P/3B1KP1/5P2/8 w - - 0 41',
                solutionUci: 'd3c4',
                expectedSan: 'Bc4',
            },
            {
                title: 'Push the Passed Pawn on Opposite Color',
                instruction: 'Keep your passed pawn safe from Black’s dark-squared bishop by advancing it!',
                hint: 'Advance the a4 pawn to a5.',
                explanation: 'a5 gains space and moves the pawn closer to promotion on a light square.',
                fen: '8/5pk1/3b2p1/7p/P3P2P/3B1KP1/5P2/8 w - - 0 42',
                solutionUci: 'a4a5',
                expectedSan: 'a5',
            },
        ],
        blackDrills: [
            {
                title: 'Centralize the King',
                instruction: 'Bring your king toward the center to contest key squares.',
                hint: 'Move your king from g7 to f6.',
                explanation: 'Kf6 activates your king and protects the f7 and e5 squares.',
                fen: '8/5pk1/3b2p1/4p2p/4P2P/3B2P1/5PK1/8 b - - 0 40',
                solutionUci: 'g7f6',
                expectedSan: 'Kf6',
            },
            {
                title: 'Active Bishop Diagonal',
                instruction: 'Swing your bishop to c5 to pressure White’s f2 pawn directly.',
                hint: 'Move the d6 bishop to c5.',
                explanation: 'Bc5 targets f2 and ties down White’s king and bishop.',
                fen: '8/5pk1/3b2p1/4p2p/4P2P/3B1KP1/5P2/8 b - - 0 41',
                solutionUci: 'd6c5',
                expectedSan: 'Bc5',
            },
            {
                title: 'Blockade on Your Bishop’s Color',
                instruction: 'Stop White’s passed pawn cold by controlling the square right in front of it!',
                hint: 'Move the bishop to b4 to watch the a5 square.',
                explanation: 'Bb4 keeps the passed pawn under lockdown while staying active.',
                fen: '8/5pk1/3b2p1/7p/P3P2P/3B1KP1/5P2/8 b - - 0 42',
                solutionUci: 'd6b4',
                expectedSan: 'Bb4',
            },
        ],
    },
    {
        name: 'Knight Endgames',
        code: 'EG-5',
        tag: 'Tactical',
        shortDescription: 'Knight forks, outside passed pawns, and centralizing the king.',
        whitePreviewFen: '8/5pk1/4n1p1/7p/4N2P/6P1/5PK1/8 w - - 0 42',
        blackPreviewFen: '8/5pk1/4n1p1/7p/4N2P/6P1/5PK1/8 b - - 0 42',
        whiteDrills: [
            {
                title: 'Centralize Your King',
                instruction: 'Knight endgames behave like pawn endgames — rush your king toward the center!',
                hint: 'Step your king from g2 to f3.',
                explanation: 'Kf3 brings your king into the fight to support the knight and central squares.',
                fen: '8/5pk1/4n1p1/7p/4N2P/6P1/5PK1/8 w - - 0 42',
                solutionUci: 'g2f3',
                expectedSan: 'Kf3',
            },
            {
                title: 'Fork King and Pawn',
                instruction: 'Spot the sharp endgame knight fork to win material immediately!',
                hint: 'Jump the e4 knight to d6 or f6 — here, hop to f6 checking or pressuring g8/d7: play Ng5 to challenge the e6 knight!',
                explanation: 'Ng5 challenges Black’s knight and threatens to simplify into a winning pawn endgame.',
                fen: '8/5pk1/4n1p1/7p/4N2P/5KP1/5P2/8 w - - 0 43',
                solutionUci: 'e4g5',
                expectedSan: 'Ng5',
            },
            {
                title: 'Push the Outside Passed Pawn',
                instruction: 'Knights struggle against rook pawns! Push your a-pawn immediately.',
                hint: 'Advance a4 to a5.',
                explanation: 'a5 stretches Black’s knight across the whole board where short-range knights suffer.',
                fen: '8/5pk1/4n1p1/7p/P3N2P/5KP1/5P2/8 w - - 0 43',
                solutionUci: 'a4a5',
                expectedSan: 'a5',
            },
        ],
        blackDrills: [
            {
                title: 'Centralize the Knight to d4',
                instruction: 'Leap your knight onto a dominant central square with check!',
                hint: 'Move the e6 knight to d4.',
                explanation: 'Nd4 activates the knight powerfully and restricts White’s king.',
                fen: '8/5pk1/4n1p1/7p/4N2P/5KP1/5P2/8 b - - 0 42',
                solutionUci: 'e6d4',
                expectedSan: 'Nd4+',
            },
            {
                title: 'Activate the Black King',
                instruction: 'Bring your king toward the center to contest key squares.',
                hint: 'Step the king from g7 to f6.',
                explanation: 'Kf6 defends e5 and prepares to invade alongside your knight.',
                fen: '8/5pk1/4n1p1/7p/3N3P/6P1/5PK1/8 b - - 0 42',
                solutionUci: 'g7f6',
                expectedSan: 'Kf6',
            },
            {
                title: 'Push the Rook Pawn',
                instruction: 'Exploit a knight’s weakness against edge pawns by pushing your a-pawn!',
                hint: 'Advance a5 to a4.',
                explanation: 'a4 creates a dangerous outside runner that forces White’s knight off the center.',
                fen: '8/5pk1/4n1p1/p6p/4N2P/5KP1/5P2/8 b - - 0 43',
                solutionUci: 'a5a4',
                expectedSan: 'a4',
            },
        ],
    },
    {
        name: 'Minor Piece Imbalances',
        code: 'EG-6',
        tag: 'Strategy',
        shortDescription: 'Bishop vs Knight endgames — using open boards for bishops and outposts for knights.',
        whitePreviewFen: '8/pp3pk1/4n1p1/7p/7P/3B2P1/PP3PK1/8 w - - 0 40',
        blackPreviewFen: '8/pp3pk1/3b2p1/7p/7P/4N1P1/PP3PK1/8 b - - 0 40',
        whiteDrills: [
            {
                title: 'Dominate Both Wings with the Bishop',
                instruction: 'With pawns on both sides of the board, your bishop outclasses the knight. Activate it!',
                hint: 'Place the d3 bishop on e4 to control the long diagonal and hit b7.',
                explanation: 'Be4 hits b7 from afar while still watching the kingside — classic bishop dominance.',
                fen: '8/pp3pk1/4n1p1/7p/7P/3B2P1/PP3PK1/8 w - - 0 40',
                solutionUci: 'd3e4',
                expectedSan: 'Be4',
            },
            {
                title: 'Bring the King In',
                instruction: 'Support your bishop by marching your king toward the center.',
                hint: 'Step your king from g2 to f3.',
                explanation: 'Kf3 prepares Ke4-d5, squeezing Black’s knight out of active squares.',
                fen: '8/pp3pk1/4n1p1/7p/4B2P/6P1/PP3PK1/8 w - - 0 41',
                solutionUci: 'g2f3',
                expectedSan: 'Kf3',
            },
            {
                title: 'Anchor the Knight on d5',
                instruction: 'When playing Knight vs Bishop, grab a permanent central outpost!',
                hint: 'Jump your e3 knight into d5.',
                explanation: 'Nd5 sits on a dark square untouchable by White/Black’s opposite-color bishop.',
                fen: '8/pp3pk1/3b2p1/7p/7P/4N1P1/PP3PK1/8 w - - 0 40',
                solutionUci: 'e3d5',
                expectedSan: 'Nd5',
            },
        ],
        blackDrills: [
            {
                title: 'Activate the Long-Range Bishop',
                instruction: 'Put your bishop on the long diagonal to target White’s pawns on both wings.',
                hint: 'Slide the d6 bishop to e5.',
                explanation: 'Be5 eyes b2 while remaining ready to defend the kingside.',
                fen: '8/pp3pk1/3b2p1/7p/7P/4N1P1/PP3PK1/8 b - - 0 40',
                solutionUci: 'd6e5',
                expectedSan: 'Be5',
            },
            {
                title: 'Plant the Knight Centrally',
                instruction: 'When fighting a bishop, place your knight on a central square that dominates the board.',
                hint: 'Move the e6 knight to d4.',
                explanation: 'Nd4 controls key squares and prepares to infiltrate White’s camp.',
                fen: '8/pp3pk1/4n1p1/7p/7P/3B2P1/PP3PK1/8 b - - 0 40',
                solutionUci: 'e6d4',
                expectedSan: 'Nd4',
            },
            {
                title: 'Centralize the King',
                instruction: 'Step your king into the center to back up your minor piece.',
                hint: 'Move your king from g7 to f6.',
                explanation: 'Kf6 strengthens your structure and keeps White’s king out.',
                fen: '8/pp3pk1/3b2p1/7p/7P/4N1P1/PP3PK1/8 b - - 0 40',
                solutionUci: 'g7f6',
                expectedSan: 'Kf6',
            },
        ],
    },
    {
        name: 'Heavy Piece Conversions',
        code: 'EG-7',
        tag: 'Technical',
        shortDescription: 'Converting Rook + Minor Piece and Queen + Rook advantages smoothly.',
        whitePreviewFen: '3r2k1/pp3ppp/2n5/8/8/2B5/PP3PPP/3R2K1 w - - 0 32',
        blackPreviewFen: '3r2k1/pp3ppp/2n5/8/8/2B5/PP3PPP/3R2K1 b - - 0 32',
        whiteDrills: [
            {
                title: 'Trade Rooks When Ahead',
                instruction: 'Simplify the position cleanly by trading off Black’s only active rook!',
                hint: 'Capture the d8 rook with your d1 rook.',
                explanation: 'Rxd8+ trades off Black’s counterplay and leaves a smooth technical conversion.',
                fen: '3r2k1/pp3ppp/2n5/8/8/2B5/PP3PPP/3R2K1 w - - 0 32',
                solutionUci: 'd1d8',
                expectedSan: 'Rxd8+',
            },
            {
                title: '7th-Rank Invasion',
                instruction: 'Seize the 7th rank with your rook to attack Black’s pawns from behind!',
                hint: 'Advance the d1 rook straight to d7.',
                explanation: 'Rd7 hits b7 and ties Black’s rook and knight into knots.',
                fen: '2r3k1/pp3ppp/2n5/8/8/2B5/PP3PPP/3R2K1 w - - 0 33',
                solutionUci: 'd1d7',
                expectedSan: 'Rd7',
            },
            {
                title: 'Coordinate Queen and Rook',
                instruction: 'Line up your heavy pieces on the open d-file to overwhelm Black’s defense.',
                hint: 'Move the queen to d3 supporting the d1 rook.',
                explanation: 'Qd3 doubles heavy pieces cleanly on the open file with decisive pressure.',
                fen: '2r3k1/pp3ppp/2q5/8/8/8/PP2QPPP/3R2K1 w - - 0 33',
                solutionUci: 'e2d3',
                expectedSan: 'Qd3',
            },
        ],
        blackDrills: [
            {
                title: 'Trade Down to a Drawn/Winning Endgame',
                instruction: 'Eliminate White’s active d1 rook immediately.',
                hint: 'Capture the rook on d1.',
                explanation: 'Rxd1+ removes White’s main threat and lets your pieces breathe.',
                fen: '3r2k1/pp3ppp/2n5/8/8/2B5/PP3PPP/3R2K1 b - - 0 32',
                solutionUci: 'd8d1',
                expectedSan: 'Rxd1+',
            },
            {
                title: 'Invade the 2nd Rank',
                instruction: 'Crash onto White’s 2nd rank to attack the b2 pawn and create instant counterplay!',
                hint: 'Drop the d8 rook down to d2.',
                explanation: 'Rd2 puts immediate pressure on b2 and f2.',
                fen: '3r2k1/pp3ppp/2n5/8/8/2B5/PP3PPP/2R3K1 b - - 0 33',
                solutionUci: 'd8d2',
                expectedSan: 'Rd2',
            },
            {
                title: 'Activate the King Safely',
                instruction: 'Create luft and step your king toward the center to avoid back-rank mates.',
                hint: 'Move the king from g8 to f8.',
                explanation: 'Kf8 brings the king closer to the center and eliminates back-rank tactics.',
                fen: '2r3k1/pp3ppp/2n5/8/8/2B5/PP3PPP/3R2K1 b - - 0 33',
                solutionUci: 'g8f8',
                expectedSan: 'Kf8',
            },
        ],
    },
    {
        name: 'Checkmating Technique',
        code: 'EG-8',
        tag: 'Finish',
        shortDescription: 'Clean rook mates, queen-king boxes, and back-rank finishes without stalemate.',
        whitePreviewFen: '4k3/8/4K3/8/8/8/8/R7 w - - 0 60',
        blackPreviewFen: 'r7/8/8/8/8/4k3/8/4K3 b - - 0 60',
        whiteDrills: [
            {
                title: 'King & Rook Checkmate',
                instruction: 'Your king already holds opposition! Deliver the clean back-rank checkmate.',
                hint: 'Slide the rook from a1 all the way up to a8.',
                explanation: 'Ra8# is textbook king-and-rook checkmate — your king covers d7, e7, and f7.',
                fen: '4k3/8/4K3/8/8/8/8/R7 w - - 0 60',
                solutionUci: 'a1a8',
                expectedSan: 'Ra8#',
            },
            {
                title: 'Queen & King Finish',
                instruction: 'Your king protects the mating square. Deliver checkmate right in front of Black’s king!',
                hint: 'Move the queen from b7 to e7.',
                explanation: 'Qe7# ends the game cleanly with zero stalemate risk.',
                fen: '4k3/1Q6/4K3/8/8/8/8/8 w - - 0 60',
                solutionUci: 'b7e7',
                expectedSan: 'Qe7#',
            },
            {
                title: 'Ladder Checkmate',
                instruction: 'Your rooks own the 7th rank. Deliver the clean ladder checkmate on the 8th!',
                hint: 'Slide the a6 rook to a8.',
                explanation: 'Ra8# completes the classic two-rook ladder mate.',
                fen: '4k3/1R6/R7/8/8/8/8/4K3 w - - 0 58',
                solutionUci: 'a6a8',
                expectedSan: 'Ra8#',
            },
        ],
        blackDrills: [
            {
                title: 'King & Rook Checkmate',
                instruction: 'Your king holds direct opposition on e3. Deliver the winning checkmate!',
                hint: 'Drop your a8 rook straight down to a1.',
                explanation: 'Ra1# delivers a clean back-rank mate supported by your king on e3.',
                fen: 'r7/8/8/8/8/4k3/8/4K3 b - - 0 60',
                solutionUci: 'a8a1',
                expectedSan: 'Ra1#',
            },
            {
                title: 'Queen & King Finish',
                instruction: 'Bring your queen directly to e2 protected by your king for checkmate!',
                hint: 'Slide the queen from b2 to e2.',
                explanation: 'Qe2# finishes cleanly with your king guarding every escape square.',
                fen: '8/8/8/8/8/4k3/1q6/4K3 b - - 0 60',
                solutionUci: 'b2e2',
                expectedSan: 'Qe2#',
            },
            {
                title: 'Ladder Checkmate',
                instruction: 'Your rooks control the 2nd rank. Deliver ladder checkmate on the 1st rank!',
                hint: 'Drop the a3 rook down to a1.',
                explanation: 'Ra1# finishes the classic two-rook rolling checkmate.',
                fen: '4k3/8/8/8/8/r7/1r6/4K3 b - - 0 58',
                solutionUci: 'a3a1',
                expectedSan: 'Ra1#',
            },
        ],
    },
];

export function getPhaseCatalog(phase: PhaseKind): PhaseTopicMeta[] {
    return phase === 'middlegame' ? MIDDLEGAME_TOPICS : ENDGAME_TOPICS;
}

// ----------------------------------------------------------------------
// Real Chess.com Game Classifier for Middlegame & Endgame
// ----------------------------------------------------------------------

function countMaterial(pos: ChessPosition): {
    queens: number;
    rooks: number;
    bishops: number;
    knights: number;
    pawns: number;
    nonPawnWhite: number;
    nonPawnBlack: number;
} {
    let queens = 0;
    let rooks = 0;
    let bishops = 0;
    let knights = 0;
    let pawns = 0;
    let nonPawnWhite = 0;
    let nonPawnBlack = 0;

    for (let r = 0; r < 8; r++) {
        for (let f = 0; f < 8; f++) {
            const p = pos.board[r][f];
            if (!p) continue;
            if (p.type === 'q') {
                queens += 1;
                if (p.color === 'w') nonPawnWhite += 9;
                else nonPawnBlack += 9;
            } else if (p.type === 'r') {
                rooks += 1;
                if (p.color === 'w') nonPawnWhite += 5;
                else nonPawnBlack += 5;
            } else if (p.type === 'b') {
                bishops += 1;
                if (p.color === 'w') nonPawnWhite += 3;
                else nonPawnBlack += 3;
            } else if (p.type === 'n') {
                knights += 1;
                if (p.color === 'w') nonPawnWhite += 3;
                else nonPawnBlack += 3;
            } else if (p.type === 'p') {
                pawns += 1;
            }
        }
    }
    return { queens, rooks, bishops, knights, pawns, nonPawnWhite, nonPawnBlack };
}

function classifyMiddlegameGame(game: AnalyzedGame): { topicName: string; previewFen: string } | null {
    // Only games reaching at least move 10 (ply 20) have a meaningful middlegame
    if (game.sanMoves.length < 20) return null;

    const mgSlice = game.sanMoves.slice(18, Math.min(game.sanMoves.length, 56));
    const fullPrefix = game.sanMoves.slice(0, Math.min(game.sanMoves.length, 32));
    const snapPly = Math.min(game.sanMoves.length, 28);
    const replayed = replaySanMoves(game.sanMoves, snapPly);
    const snapPos = replayed.positions[replayed.positions.length - 1];
    const previewFen = snapPos ? positionToFen(snapPos) : game.openingPreviewFen || INITIAL_FEN;

    // 1. Opposite-side castling detection
    const whiteShort = fullPrefix.some((m, idx) => idx % 2 === 0 && m === 'O-O');
    const whiteLong = fullPrefix.some((m, idx) => idx % 2 === 0 && m === 'O-O-O');
    const blackShort = fullPrefix.some((m, idx) => idx % 2 === 1 && m === 'O-O');
    const blackLong = fullPrefix.some((m, idx) => idx % 2 === 1 && m === 'O-O-O');
    if ((whiteShort && blackLong) || (whiteLong && blackShort)) {
        return { topicName: 'Opposite-Side Castling', previewFen };
    }

    // 2. Queen trades in middlegame (no queens left by move 16–26)
    if (snapPos) {
        const mat = countMaterial(snapPos);
        if (mat.queens === 0) {
            return { topicName: 'Queen Trades & Transitions', previewFen };
        }
    }

    // 3. Kingside Attacks (queen/knight/bishop checks or captures on g/h/f7/f2)
    const kingsideHits = mgSlice.filter((m) =>
        /^[QNB].*[gh][2-7]|^[QNB]x[fg][27]|^[gh][45]/.test(m)
    ).length;
    if (kingsideHits >= 2) {
        return { topicName: 'Kingside Attacks', previewFen };
    }

    // 4. Tactical Skirmishes (lots of checks / captures in middlegame)
    const checks = mgSlice.filter((m) => m.includes('+') || m.includes('#')).length;
    const captures = mgSlice.filter((m) => m.includes('x')).length;
    if (checks >= 2 || captures >= 7) {
        return { topicName: 'Tactical Skirmishes', previewFen };
    }

    // 5. Open Files & Rook Lifts
    const rookMoves = mgSlice.filter((m) => /^R[a-h1-8]?x?[cde][1-8]/.test(m)).length;
    if (rookMoves >= 2) {
        return { topicName: 'Open Files & Rook Lifts', previewFen };
    }

    // 6. Outposts & Minor Pieces
    const outposts = mgSlice.filter((m) => /^[NB]x?[de][45]|^Nx?[cf][45]/.test(m)).length;
    if (outposts >= 2) {
        return { topicName: 'Outposts & Minor Pieces', previewFen };
    }

    // 7. Central Pawn Breaks
    const breaks = mgSlice.filter((m) => /^[cdef]x?[de][45]|^[de][45]/.test(m)).length;
    if (breaks >= 2) {
        return { topicName: 'Central Pawn Breaks', previewFen };
    }

    return { topicName: 'Defensive Consolidation', previewFen };
}

function classifyEndgameGame(game: AnalyzedGame): { topicName: string; previewFen: string } | null {
    // Games qualify for endgame if they reach move 25+ (ply 50) OR finish with endgame material
    const minPly = 48;
    const isLong = game.sanMoves.length >= minPly;

    const checkPly = Math.min(game.sanMoves.length, Math.max(46, Math.floor(game.sanMoves.length * 0.72)));
    const replayed = replaySanMoves(game.sanMoves, checkPly);
    const pos = replayed.positions[replayed.positions.length - 1];
    if (!pos) return null;

    const mat = countMaterial(pos);
    const isLowMaterial = mat.nonPawnWhite <= 13 && mat.nonPawnBlack <= 13;
    if (!isLong && !isLowMaterial) return null;

    const previewFen = positionToFen(pos);

    // Checkmating finish with very low material
    if (
        game.resultCode === 'checkmated' ||
        (game.outcome === 'win' && game.terminationLabel.toLowerCase().includes('checkmate') && mat.nonPawnWhite + mat.nonPawnBlack <= 16)
    ) {
        if (mat.pawns <= 4 && mat.queens + mat.rooks <= 2) {
            return { topicName: 'Checkmating Technique', previewFen };
        }
    }

    // Pure Pawn Endgame
    if (mat.queens === 0 && mat.rooks === 0 && mat.bishops === 0 && mat.knights === 0) {
        return { topicName: 'Pawn Endgames', previewFen };
    }

    // Pure Rook Endgame
    if (mat.queens === 0 && mat.rooks >= 1 && mat.bishops === 0 && mat.knights === 0) {
        return { topicName: 'Rook Endgames', previewFen };
    }

    // Pure Queen Endgame
    if (mat.queens >= 1 && mat.rooks === 0 && mat.bishops === 0 && mat.knights === 0) {
        return { topicName: 'Queen Endgames', previewFen };
    }

    // Pure Bishop Endgame
    if (mat.queens === 0 && mat.rooks === 0 && mat.bishops >= 1 && mat.knights === 0) {
        return { topicName: 'Bishop Endgames', previewFen };
    }

    // Pure Knight Endgame
    if (mat.queens === 0 && mat.rooks === 0 && mat.bishops === 0 && mat.knights >= 1) {
        return { topicName: 'Knight Endgames', previewFen };
    }

    // Minor Piece Imbalances (Bishop vs Knight without rooks/queens)
    if (mat.queens === 0 && mat.rooks === 0 && mat.bishops >= 1 && mat.knights >= 1) {
        return { topicName: 'Minor Piece Imbalances', previewFen };
    }

    // Heavy Piece Conversions (Rook + Minor, Queen + Rook, etc.)
    return { topicName: 'Heavy Piece Conversions', previewFen };
}

type PhaseStatsInternalResult = {
    topics: PhaseTopicStat[];
    totalPhaseGames: number;
    overallWinRate: number;
    wins: number;
    draws: number;
    losses: number;
    previewFenByGameId: Map<string, string>;
};

const EMPTY_GAMES_CACHE_KEY: AnalyzedGame[] = [];
const phaseStatsCache = new WeakMap<AnalyzedGame[], Map<string, PhaseStatsInternalResult>>();
const hydratedLessonCache = new WeakMap<AnalyzedGame[], Map<string, OpeningLessonItem>>();

function getGamesCacheKey(games: AnalyzedGame[]): AnalyzedGame[] {
    return games.length === 0 ? EMPTY_GAMES_CACHE_KEY : games;
}

function buildPhaseStatsInternal(
    phase: PhaseKind,
    games: AnalyzedGame[],
    color: PieceColor
): PhaseStatsInternalResult {
    const gamesKey = getGamesCacheKey(games);
    const cacheKey = `${phase}:${color}`;
    let byKey = phaseStatsCache.get(gamesKey);
    if (!byKey) {
        byKey = new Map();
        phaseStatsCache.set(gamesKey, byKey);
    }
    const cached = byKey.get(cacheKey);
    if (cached) return cached;

    const catalog = getPhaseCatalog(phase);
    const colorGames = games.filter((g) => g.playerColor === color);

    const bucketMap = new Map<string, { games: AnalyzedGame[]; previewFen: string }>();
    for (const meta of catalog) {
        bucketMap.set(meta.name, {
            games: [],
            previewFen: color === 'w' ? meta.whitePreviewFen : meta.blackPreviewFen,
        });
    }

    const previewFenByGameId = new Map<string, string>();
    let totalPhaseGames = 0;
    let totalWins = 0;
    let totalDraws = 0;
    let totalLosses = 0;

    for (const game of colorGames) {
        const classified =
            phase === 'middlegame' ? classifyMiddlegameGame(game) : classifyEndgameGame(game);
        if (!classified) continue;

        previewFenByGameId.set(game.id, classified.previewFen);
        const bucket = bucketMap.get(classified.topicName);
        if (!bucket) continue;

        if (bucket.games.length === 0 && classified.previewFen !== INITIAL_FEN) {
            bucket.previewFen = classified.previewFen;
        }
        bucket.games.push(game);
        totalPhaseGames += 1;
        if (game.outcome === 'win') totalWins += 1;
        else if (game.outcome === 'draw') totalDraws += 1;
        else totalLosses += 1;
    }

    const topics: PhaseTopicStat[] = catalog.map((meta) => {
        const bucket = bucketMap.get(meta.name)!;
        const list = bucket.games;
        const count = list.length;
        const w = list.filter((g) => g.outcome === 'win').length;
        const d = list.filter((g) => g.outcome === 'draw').length;
        const l = list.filter((g) => g.outcome === 'loss').length;
        const accList = list
            .map((g) => g.playerAccuracy)
            .filter((v): v is number => v !== null);
        const avgAccuracy =
            accList.length > 0
                ? Math.round((accList.reduce((a, b) => a + b, 0) / accList.length) * 10) / 10
                : null;

        return {
            phase,
            name: meta.name,
            code: meta.code,
            tag: meta.tag,
            shortDescription: meta.shortDescription,
            color,
            games: count,
            wins: w,
            draws: d,
            losses: l,
            winRate: count > 0 ? Math.round((w / count) * 100) : 0,
            drawRate: count > 0 ? Math.round((d / count) * 100) : 0,
            lossRate: count > 0 ? Math.round((l / count) * 100) : 0,
            sharePct: totalPhaseGames > 0 ? Math.round((count / totalPhaseGames) * 100) : 0,
            avgAccuracy,
            previewFen: bucket.previewFen,
            recentGames: list.slice(0, 12),
        };
    });

    const overallWinRate = totalPhaseGames > 0 ? Math.round((totalWins / totalPhaseGames) * 100) : 0;

    const result: PhaseStatsInternalResult = {
        topics,
        totalPhaseGames,
        overallWinRate,
        wins: totalWins,
        draws: totalDraws,
        losses: totalLosses,
        previewFenByGameId,
    };
    byKey.set(cacheKey, result);
    return result;
}

export function buildPhaseStats(
    phase: PhaseKind,
    games: AnalyzedGame[],
    color: PieceColor
): {
    topics: PhaseTopicStat[];
    totalPhaseGames: number;
    overallWinRate: number;
    wins: number;
    draws: number;
    losses: number;
} {
    const res = buildPhaseStatsInternal(phase, games, color);
    return {
        topics: res.topics,
        totalPhaseGames: res.totalPhaseGames,
        overallWinRate: res.overallWinRate,
        wins: res.wins,
        draws: res.draws,
        losses: res.losses,
    };
}

// ----------------------------------------------------------------------
// Build Full 10-Tier Phase Course Plan (Lazy Per-Lesson Walkthrough Hydration)
// ----------------------------------------------------------------------

interface TaggedPhaseDrill {
    title: string;
    instruction: string;
    hint: string;
    explanation: string;
    fen: string;
    solutionUci: string;
    expectedSan: string;
    sourceTopic: string;
}

export interface BuildPhaseCoursePlanOptions {
    /**
     * When set, only this lesson runs full 2-ply walkthrough generation (used by PhaseLessonView).
     * When omitted (and `hydrateAll` is false), all lessons return instant lightweight metadata
     * with exact position counts so PhaseCourseView loads in < 5ms instead of computing 40 lessons.
     */
    hydrateLessonId?: string;
    /** Force full 2-ply walkthrough hydration for every lesson across all 10 tiers. */
    hydrateAll?: boolean;
}

function makePlaceholderSteps(
    lessonId: string,
    count: number,
    color: PieceColor,
    sourceLabel: string,
    previewFen: string = INITIAL_FEN
): OpeningLessonStep[] {
    return Array.from({ length: count }, (_, idx) => ({
        id: `${lessonId}-slot-${idx}`,
        title: `Position ${idx + 1}`,
        instruction: '',
        hint: '',
        explanation: '',
        fen: previewFen,
        playerColor: color,
        solutionUci: '',
        expectedSan: '',
        highlightSquares: [],
        sourceLabel,
    }));
}

export function buildPhaseCoursePlan(
    phase: PhaseKind,
    topicName: string,
    color: PieceColor,
    allGames: AnalyzedGame[],
    options?: BuildPhaseCoursePlanOptions
): PhaseCoursePlan {
    const hydrateLessonId = options?.hydrateLessonId;
    const hydrateAll = options?.hydrateAll ?? false;
    const catalog = getPhaseCatalog(phase);
    const meta =
        catalog.find((t) => t.name.toLowerCase() === topicName.toLowerCase()) ?? catalog[0];
    const tiersMeta = getPhaseTiers(phase);

    const stats = buildPhaseStatsInternal(phase, allGames, color);
    const topicStat = stats.topics.find((t) => t.name === meta.name);
    const matchingGames = topicStat?.recentGames ?? [];

    const totalGames = topicStat?.games ?? 0;
    const wins = topicStat?.wins ?? 0;
    const draws = topicStat?.draws ?? 0;
    const losses = topicStat?.losses ?? 0;
    const winRate = topicStat?.winRate ?? 0;

    // Primary signature master drills for this exact topic
    const primaryDrills: TaggedPhaseDrill[] = (
        color === 'w' ? meta.whiteDrills : meta.blackDrills
    ).map((d) => ({ ...d, sourceTopic: meta.name }));

    // Complementary master drills from sibling topics in the same phase (interleaved by drill index
    // so every lesson pairs distinct patterns without repeating the same positions across a tier)
    const siblingTopics = catalog.filter((t) => t.name !== meta.name);
    const siblingDrills: TaggedPhaseDrill[] = [];
    for (let slot = 0; slot < 3; slot += 1) {
        for (const sibling of siblingTopics) {
            const list = color === 'w' ? sibling.whiteDrills : sibling.blackDrills;
            if (list[slot]) {
                siblingDrills.push({ ...list[slot], sourceTopic: sibling.name });
            }
        }
    }

    const lessonTemplates: Array<{
        suffix: string;
        titleLabel: string;
        kind: 'lesson' | 'drill' | 'boss';
        stepCount: number;
        xp: number;
    }> = [
        { suffix: 'core', titleLabel: 'Game Review & Better Play', kind: 'lesson', stepCount: 5, xp: 15 },
        { suffix: 'critical', titleLabel: 'Critical Turning Points', kind: 'drill', stepCount: 5, xp: 20 },
        { suffix: 'precision', titleLabel: 'Fix Your Tough Games', kind: 'drill', stepCount: 5, xp: 25 },
        { suffix: 'mastery', titleLabel: 'Mastery Check', kind: 'boss', stepCount: 6, xp: 35 },
    ];

    // Build ordered game pools from user's real Chess.com games (preferring this topic,
    // then falling back to other games in the same color that reached this phase)
    const minPhasePlies = phase === 'middlegame' ? 20 : 40;
    const matchingGameIds = new Set(matchingGames.map((m) => m.id));
    const otherColorGames = allGames.filter(
        (g) =>
            g.playerColor === color &&
            g.sanMoves.length >= minPhasePlies &&
            !matchingGameIds.has(g.id)
    );
    const allPhaseGames = [...matchingGames, ...otherColorGames];
    const lossGames = allPhaseGames.filter((g) => g.outcome === 'loss');
    const winGames = allPhaseGames.filter((g) => g.outcome === 'win');
    const topRatedGames = [...allPhaseGames].sort((a, b) => b.opponentRating - a.opponentRating);
    const deepGames = [...allPhaseGames].sort((a, b) => b.moveCount - a.moveCount);

    const getPoolForSlot = (tierId: OpeningTierId, lIdx: number): AnalyzedGame[] => {
        if (lIdx === 2 && lossGames.length > 0) {
            return [...lossGames, ...allPhaseGames];
        }
        switch (tierId) {
            case 'starter':
                return allPhaseGames;
            case 'beginner':
                return lossGames.length > 0 ? [...lossGames, ...allPhaseGames] : allPhaseGames;
            case 'expert':
            case 'legend':
                return topRatedGames;
            case 'graduate':
            case 'grandmaster':
                return deepGames;
            case 'master':
                return winGames.length > 0 ? [...winGames, ...topRatedGames] : topRatedGames;
            default:
                return allPhaseGames;
        }
    };

    const targetParity = color === 'w' ? 0 : 1;
    const gamesKey = getGamesCacheKey(allGames);
    let lessonCacheMap = hydratedLessonCache.get(gamesKey);
    if (!lessonCacheMap) {
        lessonCacheMap = new Map();
        hydratedLessonCache.set(gamesKey, lessonCacheMap);
    }

    const tiers = tiersMeta.map((tier, tierIdx) => {
        const usedGameKeysInTier = new Set<string>();
        const allCuratedForTopic = [...primaryDrills, ...siblingDrills];

        const lessons: OpeningLessonItem[] = lessonTemplates.map((tpl, lIdx) => {
            const lessonId = `${phase}-${tier.id}-${tpl.suffix}`;
            const pool = getPoolForSlot(tier.id, lIdx);
            const desiredPlayerMoves = Math.max(5, tpl.stepCount);
            const colorWord = color === 'w' ? 'White' : 'Black';

            // Progressive starting ply per lesson so Lessons 1..4 teach distinct moments
            const slotPlyShift = lIdx * 4;
            const rawDesiredStart = tier.minPly + slotPlyShift;

            let chosenGame: AnalyzedGame | null = null;
            for (let pass = 0; pass < 2 && !chosenGame; pass += 1) {
                for (let i = 0; i < pool.length; i += 1) {
                    const cand = pool[(i + tierIdx * 3 + lIdx) % pool.length];
                    if (!cand || cand.sanMoves.length < minPhasePlies) continue;
                    const key = `${cand.id}:${rawDesiredStart}`;
                    if (pass === 0 && (usedGameKeysInTier.has(cand.id) || usedGameKeysInTier.has(key))) {
                        continue;
                    }
                    if (pass === 1 && usedGameKeysInTier.has(key)) continue;
                    chosenGame = cand;
                    usedGameKeysInTier.add(cand.id);
                    usedGameKeysInTier.add(key);
                    break;
                }
            }

            const lessonCacheKey = `${phase}:${color}:${meta.name}:${lessonId}`;
            const cachedHydrated = lessonCacheMap!.get(lessonCacheKey);
            if (cachedHydrated) {
                return cachedHydrated;
            }

            const shouldHydrate = hydrateAll || hydrateLessonId === lessonId;

            if (!shouldHydrate) {
                // Instant lightweight metadata for PhaseCourseView (no 2-ply chess search!)
                if (chosenGame) {
                    const maxStart = Math.max(
                        phase === 'middlegame' ? 14 : 32,
                        chosenGame.sanMoves.length - desiredPlayerMoves * 2
                    );
                    let startPly = Math.min(rawDesiredStart, maxStart);
                    if (startPly % 2 !== targetParity) {
                        startPly = startPly > 0 ? startPly - 1 : startPly + 1;
                    }
                    startPly = Math.max(0, Math.min(startPly, chosenGame.sanMoves.length - 4));

                    const gameLabel = `vs ${chosenGame.opponentName} (${chosenGame.opponentRating})`;
                    const firstMoveNum = Math.floor(startPly / 2) + 1;
                    const lastMoveNum = firstMoveNum + desiredPlayerMoves - 1;
                    const stageTitles = [
                        `${tier.name} Game Plan · ${gameLabel}`,
                        `Critical Sequence · ${gameLabel}`,
                        chosenGame.outcome === 'loss'
                            ? `Fix Your Loss · ${gameLabel}`
                            : `Sharpen Play · ${gameLabel}`,
                        `${tier.name} Mastery Check · ${gameLabel}`,
                    ];

                    const rep = replaySanMoves(chosenGame.sanMoves, startPly);
                    const snapPos = rep.positions[rep.positions.length - 1];
                    const lessonPreviewFen = snapPos
                        ? positionToFen(snapPos)
                        : (stats.previewFenByGameId.get(chosenGame.id) ??
                          (color === 'w' ? meta.whitePreviewFen : meta.blackPreviewFen));

                    return {
                        id: lessonId,
                        tierId: tier.id,
                        order: lIdx + 1,
                        title: stageTitles[lIdx] ?? `${tier.name} · ${gameLabel}`,
                        subtitle: `From your game (moves ${firstMoveNum}–${lastMoveNum}) · Better-play coaching`,
                        kind: tpl.kind,
                        xpReward: tpl.xp,
                        isPersonalized: true,
                        sourceGameId: chosenGame.id,
                        sourceLabel: gameLabel,
                        walkthrough: [],
                        steps: makePlaceholderSteps(
                            lessonId,
                            desiredPlayerMoves,
                            color,
                            gameLabel,
                            lessonPreviewFen
                        ),
                    };
                }

                const drill =
                    allCuratedForTopic.length > 0
                        ? allCuratedForTopic[(tierIdx * 4 + lIdx) % allCuratedForTopic.length]
                        : null;
                const fallbackSource = drill
                    ? `${drill.sourceTopic} · Master Sequence`
                    : `${meta.name} · Master Curriculum`;
                const drillPreviewFen =
                    drill?.fen ?? (color === 'w' ? meta.whitePreviewFen : meta.blackPreviewFen);
                return {
                    id: lessonId,
                    tierId: tier.id,
                    order: lIdx + 1,
                    title:
                        lIdx === 3
                            ? `${tier.name} Mastery Check`
                            : (drill?.title ?? `${tier.name} · ${tpl.titleLabel}`),
                    subtitle: drill
                        ? drill.instruction
                        : `Curated ${meta.name.toLowerCase()} sequence`,
                    kind: tpl.kind,
                    xpReward: tpl.xp,
                    isPersonalized: false,
                    sourceLabel: fallbackSource,
                    walkthrough: [],
                    steps: makePlaceholderSteps(
                        lessonId,
                        desiredPlayerMoves,
                        color,
                        fallbackSource,
                        drillPreviewFen
                    ),
                };
            }

            let walkthrough: WalkthroughStep[] = [];
            let steps: OpeningLessonStep[] = [];
            let isPersonalized = false;
            let firstSourceGameId: string | undefined;
            let sourceLabel = `${meta.name} · Master Curriculum`;
            let lessonTitle =
                lIdx === 3
                    ? `${tier.name} Mastery Check`
                    : `${tier.name} · ${tpl.titleLabel}`;
            let subtitle = `Curated ${meta.name.toLowerCase()} sequence · ${desiredPlayerMoves} moves`;

            if (chosenGame) {
                const maxStart = Math.max(
                    phase === 'middlegame' ? 14 : 32,
                    chosenGame.sanMoves.length - desiredPlayerMoves * 2
                );
                let startPly = Math.min(rawDesiredStart, maxStart);
                if (startPly % 2 !== targetParity) {
                    startPly = startPly > 0 ? startPly - 1 : startPly + 1;
                }
                startPly = Math.max(0, Math.min(startPly, chosenGame.sanMoves.length - 4));

                const gameLabel = `vs ${chosenGame.opponentName} (${chosenGame.opponentRating})`;
                const improved = buildImprovedGameWalkthrough({
                    gameSanMoves: chosenGame.sanMoves,
                    startPly,
                    desiredPlayerMoves,
                    playerColor: color,
                    openingName: meta.name,
                    sourceLabel: gameLabel,
                    idPrefix: lessonId,
                });

                const moveSteps = improved.steps.filter((w) => !w.isPlanStep);
                const playerSteps = moveSteps.filter((w) => w.isPlayerMove);

                if (playerSteps.length >= 4) {
                    walkthrough = improved.steps;
                    isPersonalized = true;
                    firstSourceGameId = chosenGame.id;
                    sourceLabel = gameLabel;

                    const firstMoveNum = moveSteps[0]?.moveNumber ?? 1;
                    const lastMoveNum = moveSteps[moveSteps.length - 1]?.moveNumber ?? firstMoveNum;

                    const stageTitles = [
                        `${tier.name} Game Plan · ${gameLabel}`,
                        `Critical Sequence · ${gameLabel}`,
                        chosenGame.outcome === 'loss'
                            ? `Fix Your Loss · ${gameLabel}`
                            : `Sharpen Play · ${gameLabel}`,
                        `${tier.name} Mastery Check · ${gameLabel}`,
                    ];
                    lessonTitle = stageTitles[lIdx] ?? `${tier.name} · ${gameLabel}`;

                    const upgradeNote =
                        improved.upgradeCount > 0
                            ? `Coach teaches ${improved.upgradeCount} stronger ${improved.upgradeCount === 1 ? 'move' : 'moves'} & full follow-up`
                            : `Reinforces strong ${meta.name.toLowerCase()} play & ${phase} plan`;
                    subtitle = `Moves ${firstMoveNum}–${lastMoveNum} from your game · ${upgradeNote}`;

                    steps = playerSteps.map((w) => ({
                        id: w.id,
                        title: `${gameLabel} · Move ${w.moveNumber}`,
                        instruction: w.isBetterMoveUpgrade
                            ? `In your game (${gameLabel}), you played ${w.playedInGameSan}. Play the stronger move we learned.`
                            : `Play ${colorWord}'s strongest continuation on move ${w.moveNumber} (${gameLabel}).`,
                        hint: w.hint,
                        explanation: w.explanation,
                        fen: w.beforeFen,
                        playerColor: color,
                        solutionUci: w.uci,
                        expectedSan: w.san,
                        highlightSquares: [w.from, w.to],
                        sourceLabel: gameLabel,
                        playedInGameSan: w.playedInGameSan,
                        isUpgrade: w.isBetterMoveUpgrade,
                    }));
                }
            }

            // Fallback when the user has no real Chess.com games reaching this phase:
            // expand a curated master drill into a full 5+ move continuous sequence
            if (walkthrough.length === 0 && allCuratedForTopic.length > 0) {
                const drill =
                    allCuratedForTopic[(tierIdx * 4 + lIdx) % allCuratedForTopic.length];
                walkthrough = buildContinuationWalkthroughFromFen({
                    startFen: drill.fen,
                    firstMoveUci: drill.solutionUci,
                    firstExplanation: drill.explanation,
                    firstHint: drill.hint,
                    desiredPlayerMoves,
                    playerColor: color,
                    topicName: meta.name,
                    idPrefix: lessonId,
                });

                const moveSteps = walkthrough.filter((w) => !w.isPlanStep);
                steps = moveSteps
                    .filter((w) => w.isPlayerMove)
                    .map((w) => ({
                        id: w.id,
                        title: `${drill.title} · Move ${w.moveNumber}`,
                        instruction: `Play ${colorWord}'s strongest continuation in ${drill.title}.`,
                        hint: w.hint,
                        explanation: w.explanation,
                        fen: w.beforeFen,
                        playerColor: color,
                        solutionUci: w.uci,
                        expectedSan: w.san,
                        highlightSquares: [w.from, w.to],
                        sourceLabel: `${drill.sourceTopic} · Master Sequence`,
                    }));

                lessonTitle = lIdx === 3 ? `${tier.name} Mastery Check` : drill.title;
                subtitle = `${drill.instruction} · ${steps.length}-move master sequence`;
                sourceLabel = `${drill.sourceTopic} · Master Sequence`;
            }

            const hydratedItem: OpeningLessonItem = {
                id: lessonId,
                tierId: tier.id,
                order: lIdx + 1,
                title: lessonTitle,
                subtitle,
                kind: tpl.kind,
                xpReward: tpl.xp,
                isPersonalized,
                sourceGameId: firstSourceGameId,
                sourceLabel,
                walkthrough,
                steps,
            };
            lessonCacheMap!.set(lessonCacheKey, hydratedItem);
            return hydratedItem;
        });

        return { meta: tier, lessons };
    });

    const snapshots: PhaseGameSnapshot[] = matchingGames.slice(0, 12).map((g) => {
        const cachedFen = stats.previewFenByGameId.get(g.id);
        let previewFen = cachedFen ?? g.finalFen;
        if (!cachedFen) {
            const snapPly =
                phase === 'middlegame'
                    ? Math.min(g.sanMoves.length, 28)
                    : Math.min(g.sanMoves.length, Math.max(46, Math.floor(g.sanMoves.length * 0.72)));
            const rep = replaySanMoves(g.sanMoves, snapPly);
            const pos = rep.positions[rep.positions.length - 1];
            previewFen = pos ? positionToFen(pos) : g.finalFen;
        }
        return {
            id: g.id,
            label: `vs ${g.opponentName} (${g.opponentRating})`,
            outcome: g.outcome,
            opponentName: g.opponentName,
            opponentRating: g.opponentRating,
            moveCount: g.moveCount,
            previewFen,
            sampleGame: g,
        };
    });

    const weakGames = snapshots.filter((s) => s.outcome === 'loss');

    const colorWord = color === 'w' ? 'White' : 'Black';
    const personalizedNote =
        totalGames === 0
            ? `Curated ${meta.name} curriculum as ${colorWord}. Play more games reaching this ${phase} theme on Chess.com or Lichess.org to unlock personalized game drills.`
            : winRate < 48
              ? `Analyzed ${totalGames} ${colorWord} games in ${meta.name} (${winRate}% win rate). Starter fixes core patterns, and Pro drills your ${losses} losses.`
              : `Analyzed ${totalGames} ${colorWord} games in ${meta.name} (${winRate}% win rate). Starter reinforces winning ideas while Pro sharpens deeper precision.`;

    return {
        phase,
        topicName: meta.name,
        code: meta.code,
        tag: meta.tag,
        shortDescription: meta.shortDescription,
        color,
        totalGames,
        winRate,
        wins,
        draws,
        losses,
        personalizedNote,
        tiers,
        weakGames,
        snapshots,
    };
}

// ----------------------------------------------------------------------
// Per-User Completion Persistence in localStorage
// ----------------------------------------------------------------------

function progressKey(
    userId: number | string | undefined,
    phase: PhaseKind,
    color: PieceColor,
    topicName: string
): string {
    const uid = userId ?? 'guest';
    return `mule-chess:${phase}-progress:${uid}:${color}:${topicName.toLowerCase()}`;
}

function startedPhaseKey(
    userId: number | string | undefined,
    phase: PhaseKind,
    color: PieceColor,
    topicName: string
): string {
    const uid = userId ?? 'guest';
    return `mule-chess:${phase}-started:${uid}:${color}:${topicName.toLowerCase()}`;
}

interface StoredPhaseStartedMeta {
    topicName?: string;
    tierId: OpeningTierId;
    updatedAt: number;
}

export interface StartedPhaseTopicSummary {
    topicName: string;
    phase: PhaseKind;
    color: PieceColor;
    progress: OpeningTrainingProgress;
}

const PHASE_LESSON_SUFFIXES = ['core', 'critical', 'precision', 'mastery'] as const;

function readPhaseStartedMeta(
    userId: number | string | undefined,
    phase: PhaseKind,
    color: PieceColor,
    topicName: string
): StoredPhaseStartedMeta | null {
    try {
        const raw = window.localStorage.getItem(startedPhaseKey(userId, phase, color, topicName));
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<StoredPhaseStartedMeta>;
        if (!parsed || typeof parsed.tierId !== 'string') return null;
        return {
            topicName:
                typeof parsed.topicName === 'string' && parsed.topicName.trim()
                    ? parsed.topicName.trim()
                    : undefined,
            tierId: parsed.tierId as OpeningTierId,
            updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
        };
    } catch {
        return null;
    }
}

export function markPhaseTopicStarted(
    userId: number | string | undefined,
    phase: PhaseKind,
    color: PieceColor,
    topicName: string,
    tierId: OpeningTierId = 'starter'
): void {
    const now = Date.now();
    try {
        const payload: StoredPhaseStartedMeta = {
            topicName,
            tierId,
            updatedAt: now,
        };
        window.localStorage.setItem(
            startedPhaseKey(userId, phase, color, topicName),
            JSON.stringify(payload)
        );
        window.dispatchEvent(new Event('mule-gems-updated'));
    } catch {
        // Ignore storage quota issues
    }
    if (userId) {
        void upsertCourseProgress({
            courseType: phase,
            color,
            topicName,
            startedTierId: tierId,
            updatedAt: now,
        }).catch(() => null);
    }
}

export function loadCompletedPhaseLessons(
    userId: number | string | undefined,
    phase: PhaseKind,
    color: PieceColor,
    topicName: string
): Set<string> {
    try {
        const raw = window.localStorage.getItem(progressKey(userId, phase, color, topicName));
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
    } catch {
        return new Set();
    }
}

export function saveCompletedPhaseLessons(
    userId: number | string | undefined,
    phase: PhaseKind,
    color: PieceColor,
    topicName: string,
    completed: Set<string>
): void {
    const now = Date.now();
    const existingMeta = readPhaseStartedMeta(userId, phase, color, topicName);
    try {
        window.localStorage.setItem(
            progressKey(userId, phase, color, topicName),
            JSON.stringify(Array.from(completed))
        );
        if (completed.size === 0) {
            window.localStorage.removeItem(startedPhaseKey(userId, phase, color, topicName));
        } else {
            const payload: StoredPhaseStartedMeta = {
                topicName: existingMeta?.topicName ?? topicName,
                tierId: existingMeta?.tierId ?? 'starter',
                updatedAt: now,
            };
            window.localStorage.setItem(
                startedPhaseKey(userId, phase, color, topicName),
                JSON.stringify(payload)
            );
        }
        window.dispatchEvent(new Event('mule-gems-updated'));
    } catch {
        // Ignore storage quota issues
    }
    if (userId) {
        if (completed.size === 0) {
            void deleteCourseProgress(phase, color, topicName).catch(() => null);
        } else {
            void upsertCourseProgress({
                courseType: phase,
                color,
                topicName: existingMeta?.topicName ?? topicName,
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

export function getPhaseTrainingProgress(
    userId: number | string | undefined,
    phase: PhaseKind,
    color: PieceColor,
    topicName: string
): OpeningTrainingProgress | null {
    const completed = loadCompletedPhaseLessons(userId, phase, color, topicName);
    const startedMeta = readPhaseStartedMeta(userId, phase, color, topicName);

    if (completed.size === 0 && !startedMeta) {
        return null;
    }

    const tiersMeta = getPhaseTiers(phase);
    const lessonsPerTier = PHASE_LESSON_SUFFIXES.length;
    const countsByTier = tiersMeta.map((tier) => {
        let count = 0;
        for (const suffix of PHASE_LESSON_SUFFIXES) {
            if (completed.has(`${phase}-${tier.id}-${suffix}`)) {
                count += 1;
            }
        }
        return count;
    });

    const totalLessons = tiersMeta.length * lessonsPerTier;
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
            countsByTier[highestWithProgress] >= lessonsPerTier &&
            highestWithProgress + 1 < tiersMeta.length
        ) {
            activeTierIndex = highestWithProgress + 1;
        } else {
            activeTierIndex = highestWithProgress;
        }
    } else if (startedMeta) {
        const idx = tiersMeta.findIndex((t) => t.id === startedMeta.tierId);
        activeTierIndex = idx >= 0 ? idx : 0;
    }

    const currentTier = tiersMeta[activeTierIndex];
    const completedInTier = countsByTier[activeTierIndex];
    const allCompleted = totalCompleted >= totalLessons;

    return {
        currentTier,
        tierIndex: activeTierIndex,
        completedInTier,
        totalInTier: lessonsPerTier,
        totalCompleted,
        totalLessons,
        allCompleted,
        updatedAt: startedMeta?.updatedAt ?? 0,
    };
}

function titleCaseTopicName(raw: string): string {
    return raw.replace(/(^|[\s-])([a-z])/g, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);
}

export function listStartedPhaseTopics(
    userId: number | string | undefined,
    phase: PhaseKind,
    color: PieceColor
): StartedPhaseTopicSummary[] {
    const uid = userId ?? 'guest';
    const progressPrefix = `mule-chess:${phase}-progress:${uid}:${color}:`;
    const startedPrefix = `mule-chess:${phase}-started:${uid}:${color}:`;
    const topicKeys = new Set<string>();

    try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
            const key = window.localStorage.key(i);
            if (!key) continue;
            if (key.startsWith(progressPrefix)) {
                const nameKey = key.slice(progressPrefix.length).trim();
                if (nameKey) topicKeys.add(nameKey);
            } else if (key.startsWith(startedPrefix)) {
                const nameKey = key.slice(startedPrefix.length).trim();
                if (nameKey) topicKeys.add(nameKey);
            }
        }
    } catch {
        return [];
    }

    const results: StartedPhaseTopicSummary[] = [];
    for (const nameKey of topicKeys) {
        const meta = readPhaseStartedMeta(userId, phase, color, nameKey);
        const displayName = meta?.topicName || titleCaseTopicName(nameKey);
        const progress = getPhaseTrainingProgress(userId, phase, color, displayName);
        if (!progress) continue;
        results.push({
            topicName: displayName,
            phase,
            color,
            progress,
        });
    }

    results.sort(
        (a, b) =>
            compareOpeningProgressDesc(a.progress, b.progress) ||
            a.topicName.localeCompare(b.topicName)
    );
    return results;
}
