import { saveLearnProgressRemote } from 'src/api/course-progress';
import type { PieceColor } from './chess-engine';

export type LearnTabId = 'basics' | 'practice';

export type LearnIconId =
    | 'rook'
    | 'bishop'
    | 'queen'
    | 'king'
    | 'knight'
    | 'pawn'
    | 'capture'
    | 'protection'
    | 'combat'
    | 'check'
    | 'escape'
    | 'mate'
    | 'setup'
    | 'castling'
    | 'enpassant'
    | 'stalemate'
    | 'value'
    | 'check2'
    | 'fork'
    | 'pin'
    | 'skewer'
    | 'discovered'
    | 'endgame'
    | 'patterns';

export interface LearnStage {
    id: string;
    title: string;
    prompt: string;
    hint: string;
    explanation: string;
    fen: string;
    playerColor: PieceColor;
    mode: 'stars' | 'puzzle';
    // Star-capture mode fields
    starSquares?: string[];
    parMoves?: number;
    // Puzzle mode fields
    solutionMoves?: string[];
    acceptAnyMate?: boolean;
    acceptAnyCheck?: boolean;
    acceptAnyEscape?: boolean;
    acceptAnyStalemate?: boolean;
    /** Accept moving the piece on this square to any square not attacked by the opponent */
    acceptAnySafeMoveFrom?: string;
    hintUci?: string;
}

export interface LearnModule {
    id: string;
    tab: LearnTabId;
    category: string;
    title: string;
    subtitle: string;
    icon: LearnIconId;
    stages: LearnStage[];
}

export interface LearnCategoryGroup {
    tab: LearnTabId;
    name: string;
    modules: LearnModule[];
}

export const LEARN_MODULES: LearnModule[] = [
    // =========================================================================
    // CHESS BASICS — CHESS PIECES (Star-Capture Gameplay, Lichess Style)
    // =========================================================================
    {
        id: 'rook',
        tab: 'basics',
        category: 'CHESS PIECES',
        title: 'The rook',
        subtitle: 'It moves in straight lines',
        icon: 'rook',
        stages: [
            {
                id: 'rook-1',
                title: 'Straight Ahead',
                prompt: 'Click the rook and slide straight up the file to collect the gem!',
                hint: 'Move your rook from d4 straight up to d7.',
                explanation: 'Rooks travel any number of unobstructed squares horizontally or vertically.',
                fen: '8/8/8/8/3R4/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['d7'],
                parMoves: 1,
                hintUci: 'd4d7',
            },
            {
                id: 'rook-2',
                title: 'Two Directions',
                prompt: 'Collect both gems! The fewer moves you make, the more points you win.',
                hint: 'Go right to g4 first, then straight up to g7 (or up then right).',
                explanation: 'Great! Planning your turns lets a rook sweep files and ranks in minimum moves.',
                fen: '8/8/8/8/2R5/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['g4', 'g7'],
                parMoves: 2,
                hintUci: 'c4g4',
            },
            {
                id: 'rook-3',
                title: 'The Square Sweep',
                prompt: 'Collect all three gems in just 3 straight-line moves.',
                hint: 'Start by sliding left to a2, then up to a7, then right to f7.',
                explanation: 'Clean routing! Rooks shine on open files and ranks.',
                fen: '8/8/8/8/8/8/5R2/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['a2', 'a7', 'f7'],
                parMoves: 3,
                hintUci: 'f2a2',
            },
            {
                id: 'rook-4',
                title: 'Rank & File Chain',
                prompt: 'The fewer moves you make, the more points you win!',
                hint: 'Slide up to g7, then right to h7, or capture f8 and g8 efficiently.',
                explanation: 'Awesome! You lined up the rook to clear every gem smoothly.',
                fen: '8/6R1/8/8/8/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['g8', 'f8', 'f2', 'b2'],
                parMoves: 4,
                hintUci: 'g7g8',
            },
            {
                id: 'rook-5',
                title: 'Two Rooks Teamwork',
                prompt: 'You have two rooks! Use whichever rook reaches each gem fastest.',
                hint: 'Use the a1 rook for a6 and the h1 rook for h5 and d5.',
                explanation: 'Connected rooks dominate the entire board together.',
                fen: '8/8/8/8/8/8/8/R6R w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['a6', 'h5', 'd5', 'd6'],
                parMoves: 4,
                hintUci: 'a1a6',
            },
        ],
    },
    {
        id: 'bishop',
        tab: 'basics',
        category: 'CHESS PIECES',
        title: 'The bishop',
        subtitle: 'It moves diagonally',
        icon: 'bishop',
        stages: [
            {
                id: 'bishop-1',
                title: 'Diagonal Glide',
                prompt: 'Slide your bishop diagonally to grab the gem!',
                hint: 'Move the bishop from c2 diagonally up-right to g6.',
                explanation: 'Bishops move diagonally across squares of the same color.',
                fen: '8/8/8/8/8/8/2B5/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['g6'],
                parMoves: 1,
                hintUci: 'c2g6',
            },
            {
                id: 'bishop-2',
                title: 'Zig-Zag Diagonal',
                prompt: 'Collect both gems along the dark-square diagonals.',
                hint: 'Slide to f5 first, then diagonally up-left to d7.',
                explanation: 'Nice! Notice your bishop stays on dark squares the entire time.',
                fen: '8/8/8/8/8/8/2B5/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['f5', 'd7'],
                parMoves: 2,
                hintUci: 'c2f5',
            },
            {
                id: 'bishop-3',
                title: 'Three-Gem Diamond',
                prompt: 'Sweep all three gems in 3 crisp diagonal hops.',
                hint: 'Move b1 → e4 → b7 → g2 in 3 crisp diagonal hops.',
                explanation: 'A bishop slices effortlessly from corner to corner on long diagonals.',
                fen: '8/8/8/8/8/8/8/1B6 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['e4', 'b7', 'g2'],
                parMoves: 3,
                hintUci: 'b1e4',
            },
            {
                id: 'bishop-4',
                title: 'The Bishop Pair',
                prompt: 'One bishop controls light squares and one controls dark squares. Collect all 4 gems!',
                hint: 'Use the c1 dark-squared bishop for f4 & c7, and f1 light-squared bishop for c4 & f7.',
                explanation: 'Together, the bishop pair covers every single square on the board!',
                fen: '8/8/8/8/8/8/8/2B2B2 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['f4', 'c7', 'c4', 'f7'],
                parMoves: 4,
                hintUci: 'c1f4',
            },
        ],
    },
    {
        id: 'queen',
        tab: 'basics',
        category: 'CHESS PIECES',
        title: 'The queen',
        subtitle: 'Queen = rook + bishop',
        icon: 'queen',
        stages: [
            {
                id: 'queen-1',
                title: 'Straight & Diagonal',
                prompt: 'The queen moves like both a rook and a bishop! Grab both gems in 2 moves.',
                hint: 'Move diagonally to g4, then straight up to g7.',
                explanation: 'Combining straight and diagonal lines makes the queen the most powerful piece.',
                fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['g4', 'g7'],
                parMoves: 2,
                hintUci: 'd1g4',
            },
            {
                id: 'queen-2',
                title: 'Three-Move Blitz',
                prompt: 'Clear all three gems in just 3 moves.',
                hint: 'Go d4 → d8 → a5 → f5.',
                explanation: 'Crisp! Look how quickly the queen pivots across the entire board.',
                fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['d8', 'a5', 'f5'],
                parMoves: 3,
                hintUci: 'd4d8',
            },
            {
                id: 'queen-3',
                title: 'Royal Sweep',
                prompt: 'Plan an exact 4-move path to collect all 4 gems.',
                hint: 'Start at a1 → a6 → e6 → h3 → d3.',
                explanation: 'Zero wasted moves! The queen commands 8 directions from any central square.',
                fen: '8/8/8/8/8/8/8/Q7 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['a6', 'e6', 'h3', 'd3'],
                parMoves: 4,
                hintUci: 'a1a6',
            },
            {
                id: 'queen-4',
                title: 'Gem Constellation',
                prompt: 'Collect all 5 gems efficiently with your queen.',
                hint: 'Start from e1 → b4 → b7 → e7 → h4 → e4.',
                explanation: 'Masterful queen geometry!',
                fen: '8/8/8/8/8/8/8/4Q3 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['b4', 'b7', 'e7', 'h4', 'e4'],
                parMoves: 5,
                hintUci: 'e1b4',
            },
        ],
    },
    {
        id: 'king',
        tab: 'basics',
        category: 'CHESS PIECES',
        title: 'The king',
        subtitle: 'The most important piece',
        icon: 'king',
        stages: [
            {
                id: 'king-1',
                title: 'One Step Any Way',
                prompt: 'The king steps 1 square in any direction. Walk to the gem!',
                hint: 'Step diagonally from d4 to e5, then to f6.',
                explanation: 'Diagonal king steps cover both a rank and a file in a single move!',
                fen: '8/8/8/8/3K4/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['f6'],
                parMoves: 2,
                hintUci: 'd4e5',
            },
            {
                id: 'king-2',
                title: 'Collect the Trio',
                prompt: 'Grab all three neighboring gems in 3 steps.',
                hint: 'Step e4 → d5 → e6 → f5.',
                explanation: 'The king controls all 8 surrounding squares—crucial in endgames.',
                fen: '8/8/8/8/4K3/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['d5', 'e6', 'f5'],
                parMoves: 3,
                hintUci: 'e4d5',
            },
            {
                id: 'king-3',
                title: 'Shortest Path',
                prompt: 'Remember: diagonal steps save moves! Collect both gems in 4 steps.',
                hint: 'Step c3 → d4 → e5 → f4 → g3.',
                explanation: 'Using diagonals is the secret to active king marches in endgames.',
                fen: '8/8/8/8/8/2K5/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['e5', 'g3'],
                parMoves: 4,
                hintUci: 'c3d4',
            },
            {
                id: 'king-4',
                title: 'Watch Out for Danger',
                prompt: 'A king can never step into check! Navigate around the enemy rook to grab both gems.',
                hint: 'Avoid the a-file and 8th rank controlled by the rook on a8.',
                explanation: 'Smart! Keeping your king off attacked lines is the #1 rule of chess.',
                fen: 'r7/8/8/8/3K4/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['d5', 'e6'],
                parMoves: 2,
                hintUci: 'd4d5',
            },
        ],
    },
    {
        id: 'knight',
        tab: 'basics',
        category: 'CHESS PIECES',
        title: 'The knight',
        subtitle: 'It moves in an L shape',
        icon: 'knight',
        stages: [
            {
                id: 'knight-1',
                title: 'The L-Jump',
                prompt: 'Knights move 2 squares in one direction and 1 square perpendicular. Collect the gem!',
                hint: 'Jump your knight from d4 to e6.',
                explanation: 'Notice a knight always lands on the opposite square color from where it started!',
                fen: '8/8/8/8/3N4/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['e6'],
                parMoves: 1,
                hintUci: 'd4e6',
            },
            {
                id: 'knight-2',
                title: 'Double Leap',
                prompt: 'Collect both gems in 2 crisp L-shaped jumps.',
                hint: 'Jump c3 → d5 → f6.',
                explanation: 'Great! Visualizing knight hops two moves ahead wins tons of tactics.',
                fen: '8/8/8/8/8/2N5/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['d5', 'f6'],
                parMoves: 2,
                hintUci: 'c3d5',
            },
            {
                id: 'knight-3',
                title: 'Jumping Over Pieces',
                prompt: 'Knights are the ONLY piece that can leap right over other pieces!',
                hint: 'Leap right over the pawn wall: b1 → c3 → d5.',
                explanation: 'Closed positions with locked pawns are a knight’s playground.',
                fen: '8/8/8/8/8/8/PPP5/1N6 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['c3', 'd5'],
                parMoves: 2,
                hintUci: 'b1c3',
            },
            {
                id: 'knight-4',
                title: 'Knight Tour Mini',
                prompt: 'Chain 4 knight jumps to clear every gem!',
                hint: 'Start e4 → f6 → d7 → b6 → c4.',
                explanation: 'Awesome knight vision!',
                fen: '8/8/8/8/4N3/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['f6', 'd7', 'b6', 'c4'],
                parMoves: 4,
                hintUci: 'e4f6',
            },
        ],
    },
    {
        id: 'pawn',
        tab: 'basics',
        category: 'CHESS PIECES',
        title: 'The pawn',
        subtitle: 'It moves forward only',
        icon: 'pawn',
        stages: [
            {
                id: 'pawn-1',
                title: 'First Move Double Jump',
                prompt: 'From its starting rank, a pawn can leap 2 squares straight ahead!',
                hint: 'Push your e2 pawn straight to e4.',
                explanation: 'The two-square opening push lets pawns claim central space fast.',
                fen: '8/8/8/8/8/8/4P3/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['e4'],
                parMoves: 1,
                hintUci: 'e2e4',
            },
            {
                id: 'pawn-2',
                title: 'Diagonal Capture',
                prompt: 'Pawns march straight, but they capture 1 square diagonally forward!',
                hint: 'Collect the gem on e5 with your d4 pawn, then grab f6.',
                explanation: 'Pawns guard and strike the two diagonal squares right in front of them.',
                fen: '8/8/8/8/3P4/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['e5', 'f6'],
                parMoves: 2,
                hintUci: 'd4e5',
            },
            {
                id: 'pawn-3',
                title: 'Pawn Promotion!',
                prompt: 'Reach the 8th rank and your pawn transforms into a Queen—then grab the last gem!',
                hint: 'Push e6 → e7 → e8 (auto-promotes to Queen!), then sweep to b5.',
                explanation: 'A humble pawn reaching the final rank becomes a mighty Queen!',
                fen: '8/8/4P3/8/8/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['e8', 'b5'],
                parMoves: 3,
                hintUci: 'e6e7',
            },
            {
                id: 'pawn-4',
                title: 'Two-Pawn Squad',
                prompt: 'Use both pawns to clear all 3 gems in 3 moves.',
                hint: 'Push c2 → c4, then capture b5, and push f2 → f4.',
                explanation: 'Pawns work best as coordinated duos controlling adjacent files.',
                fen: '8/8/8/8/8/8/2P2P2/8 w - - 0 1',
                playerColor: 'w',
                mode: 'stars',
                starSquares: ['c4', 'b5', 'f4'],
                parMoves: 3,
                hintUci: 'c2c4',
            },
        ],
    },

    // =========================================================================
    // CHESS BASICS — FUNDAMENTALS
    // =========================================================================
    {
        id: 'capture',
        tab: 'basics',
        category: 'FUNDAMENTALS',
        title: 'Capture',
        subtitle: 'Take the enemy pieces',
        icon: 'capture',
        stages: [
            {
                id: 'capture-1',
                title: 'Free Rook!',
                prompt: 'Spot the undefended black rook and capture it with your bishop.',
                hint: 'Your bishop on b2 aims straight down the long diagonal to g7.',
                explanation: 'Always scan long diagonals for loose, undefended pieces!',
                fen: '4k3/6r1/8/8/8/8/1B6/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['b2g7'],
                hintUci: 'b2g7',
            },
            {
                id: 'capture-2',
                title: 'Knight Snipe',
                prompt: 'Capture the undefended black queen with your knight!',
                hint: 'Jump your knight from d4 to f5 to win the queen.',
                explanation: 'Knights ambush pieces from unexpected L-shaped angles.',
                fen: '4k3/8/8/5q2/3N4/8/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['d4f5'],
                hintUci: 'd4f5',
            },
            {
                id: 'capture-3',
                title: 'Pick the Undefended Piece',
                prompt: 'One black bishop is guarded by the pawn on f6, the other is completely free. Capture the safe one!',
                hint: 'The bishop on c5 is undefended—take it with your rook on c1.',
                explanation: 'Capturing an undefended piece wins clean material instead of trading.',
                fen: '4k3/8/5p2/2b3b1/8/8/8/2R1K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['c1c5'],
                hintUci: 'c1c5',
            },
        ],
    },
    {
        id: 'protection',
        tab: 'basics',
        category: 'FUNDAMENTALS',
        title: 'Protection',
        subtitle: 'Keep your pieces safe',
        icon: 'protection',
        stages: [
            {
                id: 'protection-1',
                title: 'Save the Knight',
                prompt: 'Black’s rook on e8 is attacking your knight on e4! Move your knight to any safe square.',
                hint: 'Jump your knight off the e-file to a safe square (for example, from e4 to c3).',
                explanation: 'Moving an attacked piece to a safe square keeps your army intact!',
                fen: '4r1k1/8/8/8/4N3/8/8/6K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnySafeMoveFrom: 'e4',
                solutionMoves: ['e4c3'],
                hintUci: 'e4c3',
            },
            {
                id: 'protection-2',
                title: 'Defend with a Pawn',
                prompt: 'Your bishop on c4 is attacked by Black’s rook on c8. Support it cleanly with a pawn!',
                hint: 'Push your b2 pawn to b3 so it protects the bishop on c4.',
                explanation: 'Pawn chains give cheap, rock-solid protection to your minor pieces.',
                fen: '2r3k1/8/8/8/2B5/8/1P6/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['b2b3'],
                hintUci: 'b2b3',
            },
            {
                id: 'protection-3',
                title: 'Rescue the Rook',
                prompt: 'Your rook on d4 is threatened by Black’s bishop on g7. Move your rook to any safe square!',
                hint: 'Move your rook off the g7–a1 diagonal to any safe square (for example, down to d1).',
                explanation: 'Never let a 3-point bishop capture a 5-point rook for free!',
                fen: '6k1/6b1/8/8/3R4/8/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnySafeMoveFrom: 'd4',
                solutionMoves: ['d4d1'],
                hintUci: 'd4d1',
            },
        ],
    },
    {
        id: 'combat',
        tab: 'basics',
        category: 'FUNDAMENTALS',
        title: 'Combat',
        subtitle: 'Capture and defend pieces',
        icon: 'combat',
        stages: [
            {
                id: 'combat-1',
                title: 'Win the Exchange',
                prompt: 'Your bishop can capture Black’s rook on f7—do it to win material!',
                hint: 'Capture the rook on f7 with your bishop on c4.',
                explanation: 'Winning a rook (5 pts) with a bishop (3 pts) is called winning the exchange.',
                fen: '6k1/5r2/8/8/2B5/8/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['c4f7'],
                hintUci: 'c4f7',
            },
            {
                id: 'combat-2',
                title: 'Capture the Attacker',
                prompt: 'Black’s knight on d5 threatens your queen on b4—eliminate the attacker immediately!',
                hint: 'Capture the knight on d5 with your bishop on g2.',
                explanation: 'The best defense is often capturing the piece attacking you!',
                fen: '6k1/8/8/3n4/1Q6/8/6B1/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['g2d5'],
                hintUci: 'g2d5',
            },
            {
                id: 'combat-3',
                title: 'Two-Move Clean Up',
                prompt: 'Capture the undefended rook first, then take the remaining knight!',
                hint: 'Take the rook on a6 with your queen on d3.',
                explanation: 'Clinical calculation—taking the highest-value target first maximizes gain.',
                fen: '6k1/8/r7/8/8/3Q4/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['d3a6'],
                hintUci: 'd3a6',
            },
        ],
    },
    {
        id: 'check-in-one',
        tab: 'basics',
        category: 'FUNDAMENTALS',
        title: 'Check in one',
        subtitle: "Attack the opponent's king",
        icon: 'check',
        stages: [
            {
                id: 'check1-1',
                title: 'Rook Check',
                prompt: 'Put the black king in check in 1 move!',
                hint: 'Slide your rook to the 8th rank or onto the e-file.',
                explanation: 'Check! The enemy king must immediately escape the attack.',
                fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyCheck: true,
                hintUci: 'a1a8',
            },
            {
                id: 'check1-2',
                title: 'Bishop Check',
                prompt: 'Give check along the diagonal with your bishop!',
                hint: 'Move your bishop from f1 to b5 to check the king on e8!',
                explanation: 'Diagonal checks slice right through open positions.',
                fen: '4k3/8/8/8/8/8/8/4KB2 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyCheck: true,
                hintUci: 'f1b5',
            },
            {
                id: 'check1-3',
                title: 'Knight Check',
                prompt: 'Deliver a sneaky L-shaped check to the black king!',
                hint: 'Jump your knight from d5 to f6 or c7.',
                explanation: 'Knight checks cannot be blocked—the king must move or capture the knight!',
                fen: '4k3/8/8/3N4/8/8/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyCheck: true,
                hintUci: 'd5f6',
            },
            {
                id: 'check1-4',
                title: 'Queen Check',
                prompt: 'Attack the black king from afar with your queen!',
                hint: 'Swing your queen onto the h5–e8 diagonal!',
                explanation: 'Queens generate checks from almost any sector of the board.',
                fen: '4k3/3p2p1/8/8/8/8/8/3QK3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyCheck: true,
                hintUci: 'd1h5',
            },
        ],
    },
    {
        id: 'out-of-check',
        tab: 'basics',
        category: 'FUNDAMENTALS',
        title: 'Out of check',
        subtitle: 'Defend your king',
        icon: 'escape',
        stages: [
            {
                id: 'escape-1',
                title: '1. Move the King',
                prompt: 'Your king is in check from the rook on e8! Step off the e-file to safety.',
                hint: 'Step your king to d1, f1, d2, or f2.',
                explanation: 'Stepping away is the first way to escape check (CPR: Capture, Protect/Block, Run).',
                fen: '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyEscape: true,
                hintUci: 'e1f1',
            },
            {
                id: 'escape-2',
                title: '2. Block the Check',
                prompt: 'Your king is boxed in on the back rank—interpose your bishop to block the check!',
                hint: 'Move your bishop from c2 to e4 (or d3/e2) to shield the king.',
                explanation: 'Blocking stops sliding checks from rooks, bishops, and queens.',
                fen: '4r1k1/8/8/8/8/8/2BP1P2/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyEscape: true,
                hintUci: 'c2e4',
            },
            {
                id: 'escape-3',
                title: '3. Capture the Checker',
                prompt: 'Black’s queen is checking your king on e2—capture it with your rook!',
                hint: 'Your rook on a2 can capture the checking queen on e2.',
                explanation: 'Capturing the attacker escapes check AND wins the enemy queen!',
                fen: '6k1/8/8/8/8/8/R3q3/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['a2e2'],
                hintUci: 'a2e2',
            },
        ],
    },
    {
        id: 'mate-in-one',
        tab: 'basics',
        category: 'FUNDAMENTALS',
        title: 'Mate in one',
        subtitle: "Defeat the opponent's king",
        icon: 'mate',
        stages: [
            {
                id: 'mate1-1',
                title: 'Back-Rank Checkmate',
                prompt: 'Black’s own pawns trap their king on the 8th rank! Deliver checkmate in 1 move.',
                hint: 'Slide your rook straight up to e8!',
                explanation: 'Checkmate! Back-rank mates are one of the most common finishes in chess.',
                fen: '6k1/5ppp/8/8/8/8/8/4R1K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyMate: true,
                hintUci: 'e1e8',
            },
            {
                id: 'mate1-2',
                title: 'Queen Kiss of Death',
                prompt: 'Your king protects the g7 square—land your queen right in front of Black’s king for mate!',
                hint: 'Move your queen from a1 diagonally to g7.',
                explanation: 'Protected by your king, the queen takes away every escape square.',
                fen: '6k1/8/6K1/8/8/8/8/Q7 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyMate: true,
                hintUci: 'a1g7',
            },
            {
                id: 'mate1-3',
                title: 'Two-Rook Ladder Mate',
                prompt: 'One rook cuts off the 7th rank—deliver checkmate on the 8th rank with your other rook!',
                hint: 'Slide the a1 rook up to a8.',
                explanation: 'The lawnmower / ladder mate is effortless once you learn it!',
                fen: '4k3/7R/8/8/8/8/8/R3K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyMate: true,
                hintUci: 'a1a8',
            },
            {
                id: 'mate1-4',
                title: 'Queen & Bishop Battery',
                prompt: 'Your bishop on c4 guards f7—strike with your queen for checkmate!',
                hint: 'Move your queen from h5 to f7.',
                explanation: 'The classic f7 checkmate (Scholar’s Mate motif)!',
                fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyMate: true,
                hintUci: 'h5f7',
            },
        ],
    },

    // =========================================================================
    // CHESS BASICS — INTERMEDIATE
    // =========================================================================
    {
        id: 'board-setup',
        tab: 'basics',
        category: 'INTERMEDIATE',
        title: 'Board setup',
        subtitle: 'How the game starts',
        icon: 'setup',
        stages: [
            {
                id: 'setup-1',
                title: 'Claim the Center on Move 1',
                prompt: 'From the starting board, open with the classic King’s Pawn push to e4!',
                hint: 'Push the e2 pawn two squares to e4.',
                explanation: '1. e4 immediately fights for central squares and frees your queen and bishop.',
                fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['e2e4'],
                hintUci: 'e2e4',
            },
            {
                id: 'setup-2',
                title: 'Develop Knights Before Bishops',
                prompt: 'After 1. e4 e5, develop your kingside knight toward the center attacking the e5 pawn!',
                hint: 'Jump your g1 knight to f3.',
                explanation: '2. Nf3 develops a piece, attacks e5, and prepares kingside castling.',
                fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['g1f3'],
                hintUci: 'g1f3',
            },
            {
                id: 'setup-3',
                title: 'Activate Your Bishop',
                prompt: 'Develop your light-squared bishop to c4 targeting Black’s weakest pawn on f7!',
                hint: 'Slide your f1 bishop to c4.',
                explanation: 'The Italian Bishop on c4 aims straight at f7 and clears the way to castle.',
                fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['f1c4'],
                hintUci: 'f1c4',
            },
        ],
    },
    {
        id: 'castling',
        tab: 'basics',
        category: 'INTERMEDIATE',
        title: 'Castling',
        subtitle: 'The special king move',
        icon: 'castling',
        stages: [
            {
                id: 'castle-1',
                title: 'Kingside Castling (O-O)',
                prompt: 'Move your king TWO squares toward the h1 rook to castle kingside!',
                hint: 'Move the king from e1 to g1—the rook hops over automatically.',
                explanation: 'Castling tucks your king to safety and brings the rook into the center in one move!',
                fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['e1g1'],
                hintUci: 'e1g1',
            },
            {
                id: 'castle-2',
                title: 'Queenside Castling (O-O-O)',
                prompt: 'The queenside is completely clear—castle long by moving your king 2 squares left!',
                hint: 'Move your king from e1 to c1.',
                explanation: 'Queenside castling places your rook immediately on the active central d-file!',
                fen: 'r3k2r/ppp2ppp/2n5/3p4/3P4/2N1B3/PPP1QPPP/R3K2R w KQkq - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['e1c1'],
                hintUci: 'e1c1',
            },
            {
                id: 'castle-3',
                title: 'Clear the Path First',
                prompt: 'You can’t castle yet because the f1 bishop is in the way. Develop it to d3 so you can castle next!',
                hint: 'Move the f1 bishop to d3.',
                explanation: 'Always clear the squares between your king and rook early to castle quickly.',
                fen: 'r1bqk2r/pppp1ppp/2n2n2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 4',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['f1d3'],
                hintUci: 'f1d3',
            },
        ],
    },
    {
        id: 'en-passant',
        tab: 'basics',
        category: 'INTERMEDIATE',
        title: 'En passant',
        subtitle: 'The special pawn move',
        icon: 'enpassant',
        stages: [
            {
                id: 'ep-1',
                title: 'Capture in Passing',
                prompt: 'Black just jumped their d-pawn 2 squares from d7 to d5 right beside your e5 pawn! Capture it en passant.',
                hint: 'Move your e5 pawn diagonally to d6 to capture the d5 pawn!',
                explanation: 'En passant ("in passing") must be played immediately on the very next turn.',
                fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['e5d6'],
                hintUci: 'e5d6',
            },
            {
                id: 'ep-2',
                title: 'En Passant on the Kingside',
                prompt: 'Black just pushed g7–g5 next to your f5 pawn. Snatch it en passant!',
                hint: 'Move your f5 pawn diagonally to g6.',
                explanation: 'En passant prevents pawns from sneaking past an enemy pawn on the 5th rank.',
                fen: '4k3/8/8/5Pp1/8/8/8/4K3 w - g6 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['f5g6'],
                hintUci: 'f5g6',
            },
            {
                id: 'ep-3',
                title: 'En Passant as Black',
                prompt: 'White just played c2–c4 next to your d4 pawn! Capture it en passant as Black.',
                hint: 'Move your d4 pawn diagonally down-left to c3.',
                explanation: 'Black captures en passant from the 4th rank onto the 3rd rank!',
                fen: '4k3/8/8/8/2Pp4/8/8/4K3 b - c3 0 1',
                playerColor: 'b',
                mode: 'puzzle',
                solutionMoves: ['d4c3'],
                hintUci: 'd4c3',
            },
        ],
    },
    {
        id: 'stalemate',
        tab: 'basics',
        category: 'INTERMEDIATE',
        title: 'Stalemate',
        subtitle: 'The game is a draw',
        icon: 'stalemate',
        stages: [
            {
                id: 'stale-1',
                title: 'Spot the Stalemate Trap',
                prompt: 'Watch out! Playing Qf7 would stalemate Black. Play Qa8# for checkmate instead!',
                hint: 'Avoid Qf7 (stalemate) — slide your queen to a8 for checkmate.',
                explanation: 'When winning big, always give check or leave the enemy king a legal move so you never stalemate!',
                fen: '7k/8/5KQ1/8/8/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyMate: true,
                hintUci: 'g6g7',
            },
            {
                id: 'stale-2',
                title: 'Spot a Stalemate Position',
                prompt: 'Practice recognizing stalemate: play Qg6 to see how leaving Black with zero legal moves (and no check!) results in a draw.',
                hint: 'Move your queen from g2 to g6.',
                explanation: 'Stalemate occurs when the side to move is NOT in check and has ZERO legal moves.',
                fen: '7k/8/5K2/8/8/8/6Q1/8 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyStalemate: true,
                hintUci: 'g2g6',
            },
            {
                id: 'stale-3',
                title: 'Avoid Stalemate, Deliver Mate',
                prompt: 'Careful—Qg6 would be a draw by stalemate! Find the winning checkmate in 1 move.',
                hint: 'Move your queen to g7 for checkmate instead of stalemating!',
                explanation: 'Great restraint! Checking before moving saves countless winning games.',
                fen: '7k/5K2/8/8/8/8/8/6Q1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyMate: true,
                hintUci: 'g1g7',
            },
        ],
    },

    // =========================================================================
    // CHESS BASICS — ADVANCED
    // =========================================================================
    {
        id: 'piece-value',
        tab: 'basics',
        category: 'ADVANCED',
        title: 'Piece value',
        subtitle: 'Evaluate piece strength',
        icon: 'value',
        stages: [
            {
                id: 'val-1',
                title: 'Pick the Best Target',
                prompt: 'Pawn = 1, Knight/Bishop = 3, Rook = 5, Queen = 9. Capture the highest-value undefended piece!',
                hint: 'Your knight on d4 can capture a pawn (b5), a bishop (e6), or a rook (f5). Take the rook!',
                explanation: 'A rook (5 points) is worth much more than a bishop (3) or pawn (1).',
                fen: '6k1/8/4b3/1p3r2/3N4/8/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['d4f5'],
                hintUci: 'd4f5',
            },
            {
                id: 'val-2',
                title: 'Queen Beats Rook',
                prompt: 'Your bishop attacks both a rook and a queen—grab the 9-point prize!',
                hint: 'Capture the black queen on g7 with your bishop on c3.',
                explanation: 'Always count point values before choosing between two captures.',
                fen: '6k1/6q1/8/r7/8/2B5/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['c3g7'],
                hintUci: 'c3g7',
            },
            {
                id: 'val-3',
                title: 'Good Trade vs Bad Trade',
                prompt: 'Trading your 3-point bishop for a 5-point rook gains +2 points. Make the winning trade!',
                hint: 'Capture the rook on f6 with your bishop on c3.',
                explanation: 'Winning +2 points of material is often enough to win the entire endgame.',
                fen: '6k1/4p3/5r2/8/8/2B5/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['c3f6'],
                hintUci: 'c3f6',
            },
        ],
    },
    {
        id: 'check-in-two',
        tab: 'basics',
        category: 'ADVANCED',
        title: 'Check in two',
        subtitle: 'Two moves to give a check',
        icon: 'check2',
        stages: [
            {
                id: 'check2-1',
                title: 'Knight Two-Step Check',
                prompt: 'Plan two moves ahead: jump your knight closer so it can check the king on move 2!',
                hint: 'Slide your rook from a1 to a7 first, then deliver check on a8!',
                explanation: 'Two-move planning is the bridge to deep tactical calculation!',
                fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['a1a7', 'g8f8', 'a7a8'],
                hintUci: 'a1a7',
            },
            {
                id: 'check2-2',
                title: 'Clear & Check',
                prompt: 'Move your knight out of the way to open the file, then check with the rook!',
                hint: 'Jump your knight from d4 to f5 to clear the d-file, then check with Rd8+!',
                explanation: 'Clearing lines for your heavy pieces unlocks devastating checks.',
                fen: '6k1/5ppp/8/8/3N4/8/8/3R2K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['d4f5', 'g8h8', 'd1d8'],
                hintUci: 'd4f5',
            },
            {
                id: 'check2-3',
                title: 'Mate in Two!',
                prompt: 'Force Black’s king into the corner with a check, then deliver checkmate on move 2!',
                hint: 'Start with Re8+ (Black must block with Rook or step aside—here Kh7, then Qh5#!).',
                explanation: 'Forcing moves (checks!) limit your opponent to just one reply.',
                fen: '6k1/5pp1/7p/8/8/8/4Q3/4R1K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['e2e8', 'g8h7', 'e8e4'],
                hintUci: 'e2e8',
            },
        ],
    },

    // =========================================================================
    // PRACTICE SECTION — CHECKMATES, TACTICAL MOTIFS & ENDGAMES (Lichess Style)
    // =========================================================================
    {
        id: 'practice-checkmates-1',
        tab: 'practice',
        category: 'CHECKMATES',
        title: 'Piece Checkmates I',
        subtitle: 'Queen, Rook & Ladder finishes',
        icon: 'mate',
        stages: [
            {
                id: 'pm1-1',
                title: 'Rook & King Checkmate',
                prompt: 'White’s king faces Black’s king directly (opposition!). Slide the rook to the 8th rank for checkmate.',
                hint: 'Move your rook from a1 to a8.',
                explanation: 'King opposition takes away all three escape squares on the 7th rank!',
                fen: '4k3/8/4K3/8/8/8/8/R7 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyMate: true,
                hintUci: 'a1a8',
            },
            {
                id: 'pm1-2',
                title: 'Two-Bishop Checkmate',
                prompt: 'Black’s king is cornered on h8—deliver checkmate with your light-squared bishop!',
                hint: 'Move your dark-squared bishop from d2 to c3 for checkmate!',
                explanation: 'The bishop pair weaves an airtight net around a cornered king.',
                fen: '7k/8/4B1K1/8/8/8/3B4/8 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyMate: true,
                hintUci: 'd2c3',
            },
            {
                id: 'pm1-3',
                title: 'Queen Corridor Mate',
                prompt: 'Deliver checkmate along the h-file with your queen!',
                hint: 'Slide your queen from e4 to h7—protected by your knight on f6 for checkmate!',
                explanation: 'A knight on f6 and queen on h7 form one of chess’s deadliest mating nets.',
                fen: '5r1k/6pp/5N2/8/4Q3/8/8/6K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyMate: true,
                hintUci: 'e4h7',
            },
            {
                id: 'pm1-4',
                title: 'Back-Rank Sacrifice',
                prompt: 'Deflect Black’s defending rook by checking on d8, then recapture for checkmate!',
                hint: 'Play Qd8+! After Rxd8, recapture with Rxd8#.',
                explanation: 'Deflection & back-rank mate is a staple tactical combo at every rating.',
                fen: '4r1k1/5ppp/8/8/8/8/3Q4/3R2K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['d2d8', 'e8d8', 'd1d8'],
                hintUci: 'd2d8',
            },
        ],
    },
    {
        id: 'practice-patterns',
        tab: 'practice',
        category: 'CHECKMATES',
        title: 'Checkmate Patterns',
        subtitle: 'Smothered, Arabian & Boden mates',
        icon: 'patterns',
        stages: [
            {
                id: 'pp-1',
                title: 'Smothered Mate',
                prompt: 'Black’s king is completely boxed in by its own rook and pawns. Deliver checkmate with the knight!',
                hint: 'Jump your knight from g5 to f7!',
                explanation: 'Smothered Mate! The knight leaps over Black’s own defenders to seal the game.',
                fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyMate: true,
                hintUci: 'g5f7',
            },
            {
                id: 'pp-2',
                title: 'Arabian Mate',
                prompt: 'Your knight on f6 covers h7 and g8—bring your rook to h7 for the classic Arabian Mate!',
                hint: 'Slide your rook from a7 to h7.',
                explanation: 'Rook + Knight in the corner is called the Arabian Mate—one of the oldest patterns in chess.',
                fen: '7k/R7/5N2/8/8/8/8/6K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyMate: true,
                hintUci: 'a7h7',
            },
            {
                id: 'pp-3',
                title: 'Opera Mate',
                prompt: 'Paul Morphy’s famous Opera Mate: your bishop on g5 covers d8—slide the rook to d8 for mate!',
                hint: 'Play Rd8#!',
                explanation: 'Rook on the back rank supported by a diagonal bishop = the Opera Mate.',
                fen: '4kb1r/p4ppp/1n2q3/4p1B1/4P3/1Q6/PPP2PPP/3R2K1 w k - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                acceptAnyMate: true,
                hintUci: 'd1d8',
            },
        ],
    },
    {
        id: 'practice-fork',
        tab: 'practice',
        category: 'TACTICAL MOTIFS',
        title: 'The Fork',
        subtitle: 'Attack two pieces at once',
        icon: 'fork',
        stages: [
            {
                id: 'fork-1',
                title: 'Royal Knight Fork',
                prompt: 'Find the single knight jump that attacks BOTH the black king and queen!',
                hint: 'Jump your knight from e5 to f7, attacking both the king on e8 and queen on g8!',
                explanation: 'A Royal Fork (King + Queen) forces the king to move so you win the queen next!',
                fen: '4k1q1/8/8/4N3/8/8/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['e5f7'],
                hintUci: 'e5f7',
            },
            {
                id: 'fork-2',
                title: 'Family Fork on c7',
                prompt: 'Jump your knight to c7 to fork Black’s king on e8 and rook on a8!',
                hint: 'Move your knight from d5 to c7.',
                explanation: 'The c7 square is a nightmare fork outpost against an uncastled king!',
                fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['d5c7'],
                hintUci: 'd5c7',
            },
            {
                id: 'fork-3',
                title: 'Queen Double Attack',
                prompt: 'Deliver check with your queen while simultaneously attacking the undefended rook on a5!',
                hint: 'Move your queen from d1 to a4, giving check while attacking the undefended rook on a5!',
                explanation: 'Queen checks that double-attack loose pieces are instant material winners.',
                fen: '4k3/8/8/r7/8/8/8/3QK3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['d1a4'],
                hintUci: 'd1a4',
            },
            {
                id: 'fork-4',
                title: 'Pawn Fork!',
                prompt: 'Even a humble pawn can fork two pieces at once! Push your pawn to attack both the knight and bishop.',
                hint: 'Push your d4 pawn forward to d5!',
                explanation: 'Pawn forks are devastating because both enemy pieces are worth 3× the pawn!',
                fen: '6k1/8/2n1b3/8/3P4/8/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['d4d5'],
                hintUci: 'd4d5',
            },
        ],
    },
    {
        id: 'practice-pin',
        tab: 'practice',
        category: 'TACTICAL MOTIFS',
        title: 'The Pin',
        subtitle: 'Immobilize an enemy defender',
        icon: 'pin',
        stages: [
            {
                id: 'pin-1',
                title: 'Pin the Queen to the King',
                prompt: 'Use your rook to pin Black’s queen directly to the king on the e-file!',
                hint: 'Slide your rook from a1 to e1.',
                explanation: 'An absolute pin! Black’s queen cannot leave the e-file because the king stands behind it.',
                fen: '4k3/8/4q3/8/8/8/8/R5K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['a1e1'],
                hintUci: 'a1e1',
            },
            {
                id: 'pin-2',
                title: 'Diagonal Pin',
                prompt: 'Pin Black’s rook on d6 to the king on g8 with your bishop!',
                hint: 'Move your bishop from e2 to c4 to pin the d6 rook directly to the king on g8!',
                explanation: 'Bishops excel at diagonal pins that freeze rooks and knights in place.',
                fen: '6k1/8/3r4/8/8/8/4B3/6K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['e2c4'],
                hintUci: 'e2c4',
            },
            {
                id: 'pin-3',
                title: 'Pile Up on the Pinned Piece',
                prompt: 'Black’s knight on f6 is pinned to the king on g8 by your bishop? Attack the pinned rook on e7 with your pawn!',
                hint: 'Push d5 to d6, winning the pinned knight on e7!',
                explanation: '"PP on the PP" — Put Pressure on the Pinned Piece with a cheap pawn!',
                fen: '4k3/4n3/8/3P4/8/8/8/4R1K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['d5d6'],
                hintUci: 'd5d6',
            },
        ],
    },
    {
        id: 'practice-skewer',
        tab: 'practice',
        category: 'TACTICAL MOTIFS',
        title: 'The Skewer',
        subtitle: 'Pierce through a high-value piece',
        icon: 'skewer',
        stages: [
            {
                id: 'skewer-1',
                title: 'Rook Skewer',
                prompt: 'Check the black king on the 8th rank so it must move—exposing the rook behind it!',
                hint: 'Slide your rook from a1 to a8!',
                explanation: 'A skewer is a reverse pin: the valuable king must step aside, leaving the rook behind to fall.',
                fen: '4k2r/8/8/8/8/8/8/R5K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['a1a8', 'e8e7', 'a8h8'],
                hintUci: 'a1a8',
            },
            {
                id: 'skewer-2',
                title: 'Bishop Diagonal Skewer',
                prompt: 'Skewer Black’s king on d5 and queen on g8 along the long dark diagonal!',
                hint: 'Move your bishop from d1 to b3 to check the king and skewer the queen!',
                explanation: 'Once the king steps off the diagonal, your bishop scoops up the queen!',
                fen: '6q1/8/8/3k4/8/8/8/3B1K2 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['d1b3'],
                hintUci: 'd1b3',
            },
            {
                id: 'skewer-3',
                title: 'Queen Skewer',
                prompt: 'Check Black’s king on the diagonal to win the undefended rook hiding on h8!',
                hint: 'Move your queen from b1 to b2 to check Black’s king on e5 and skewer the rook on h8!',
                explanation: 'Always look for lined-up enemy kings and rooks on the same diagonal or file.',
                fen: '7r/8/8/4k3/8/8/8/1Q4K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['b1b2'],
                hintUci: 'b1b2',
            },
        ],
    },
    {
        id: 'practice-discovered',
        tab: 'practice',
        category: 'TACTICAL MOTIFS',
        title: 'Discovered Attack',
        subtitle: 'Unleash a hidden attacker',
        icon: 'discovered',
        stages: [
            {
                id: 'disc-1',
                title: 'Discovered Check Wins the Queen',
                prompt: 'Your rook on e1 lines up with Black’s king on e8! Move your bishop on e4 to attack Black’s queen while unveiling check!',
                hint: 'Slide your bishop from e4 to c6—unveiling check from your rook while attacking Black’s queen on a4!',
                explanation: 'Discovered checks are lethal: the moving piece attacks anything for free while the king handles the hidden check!',
                fen: '4k3/8/8/8/q3B3/8/8/4R1K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['e4c6', 'e8f7', 'c6a4'],
                hintUci: 'e4c6',
            },
            {
                id: 'disc-2',
                title: 'Knight Discovered Check',
                prompt: 'Unveil your rook’s check on the e-file while jumping your knight to attack Black’s queen on b4!',
                hint: 'Jump your knight from e5 to c6+ (discovered check + attacks Qb4!), then capture b4!',
                explanation: 'Moving the knight delivers discovered check AND wins the queen on the next move!',
                fen: '4k3/8/8/4N3/1q6/8/8/4R1K1 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['e5c6', 'e8f7', 'c6b4'],
                hintUci: 'e5c6',
            },
        ],
    },
    {
        id: 'practice-endgames',
        tab: 'practice',
        category: 'ENDGAMES',
        title: 'King & Pawn Endgames',
        subtitle: 'Opposition & promoting pawns',
        icon: 'endgame',
        stages: [
            {
                id: 'end-1',
                title: 'Take the Opposition',
                prompt: 'Step your king directly in front of your pawn to seize key squares ahead of it!',
                hint: 'Advance your king from e4 to e5 (or d5/f5) ahead of the pawn.',
                explanation: 'In King + Pawn endgames, your king MUST lead the pawn—never push the pawn first blindly!',
                fen: '4k3/8/8/8/4K3/4P3/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['e4e5'],
                hintUci: 'e4e5',
            },
            {
                id: 'end-2',
                title: 'Unstoppable Passed Pawn',
                prompt: 'Black’s king is outside the "square of the pawn"! Sprint straight to promotion.',
                hint: 'Push your a5 pawn forward to a6!',
                explanation: 'The Rule of the Square lets you calculate pawn races instantly without counting every move.',
                fen: '8/8/8/P5k1/8/8/8/4K3 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['a5a6', 'g5f6', 'a6a7'],
                hintUci: 'a5a6',
            },
            {
                id: 'end-3',
                title: 'Promote with Check!',
                prompt: 'Push your pawn to the 8th rank to crown a new Queen with check!',
                hint: 'Promote the e7 pawn to e8.',
                explanation: 'Promoting with check keeps the initiative and prevents counterplay!',
                fen: '7k/4P3/5K2/8/8/8/8/8 w - - 0 1',
                playerColor: 'w',
                mode: 'puzzle',
                solutionMoves: ['e7e8q'],
                hintUci: 'e7e8',
            },
        ],
    },
];

export function getCategoriesForTab(tab: LearnTabId): LearnCategoryGroup[] {
    const filtered = LEARN_MODULES.filter((m) => m.tab === tab);
    const map = new Map<string, LearnModule[]>();
    for (const mod of filtered) {
        const arr = map.get(mod.category) ?? [];
        arr.push(mod);
        map.set(mod.category, arr);
    }
    return Array.from(map.entries()).map(([name, modules]) => ({
        tab,
        name,
        modules,
    }));
}

export function getStageMaxGems(stage: LearnStage): number {
    if (stage.mode === 'stars') {
        return Math.max(1, stage.starSquares?.length ?? 1);
    }
    return 3;
}

export function getLearnModuleById(id: string): LearnModule | undefined {
    return LEARN_MODULES.find((m) => m.id === id);
}

// Progress storage: maps stageId -> earned stars (1..3)
export type LearnProgressMap = Record<string, number>;

function progressKey(userId?: number): string {
    return `mule-chess:learn-basics-progress:${userId || 'guest'}`;
}

export function loadLearnProgress(userId?: number): LearnProgressMap {
    try {
        const raw = window.localStorage.getItem(progressKey(userId));
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? (parsed as LearnProgressMap) : {};
    } catch {
        return {};
    }
}

export function saveLearnStageStars(
    userId: number | undefined,
    stageId: string,
    stars: number,
    maxGems = 3
): LearnProgressMap {
    const current = loadLearnProgress(userId);
    const clamped = Math.min(maxGems, Math.max(1, stars));
    const prev = Math.min(maxGems, current[stageId] || 0);
    const next: LearnProgressMap = {
        ...current,
        [stageId]: Math.max(prev, clamped),
    };
    try {
        window.localStorage.setItem(progressKey(userId), JSON.stringify(next));
        window.dispatchEvent(new Event('mule-gems-updated'));
    } catch {
        // Ignore storage restrictions
    }
    if (userId) {
        void saveLearnProgressRemote(next, false)
            .then(() => {
                window.dispatchEvent(new Event('mule-streak-updated'));
            })
            .catch(() => null);
    }
    return next;
}

export function clearLearnProgress(userId?: number): LearnProgressMap {
    try {
        window.localStorage.removeItem(progressKey(userId));
        window.dispatchEvent(new Event('mule-gems-updated'));
    } catch {
        // Ignore storage restrictions
    }
    if (userId) {
        void saveLearnProgressRemote({}, true).catch(() => null);
    }
    return {};
}
