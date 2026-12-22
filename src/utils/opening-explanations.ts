import type { BoardArrow, SquareHighlight } from 'src/components/chess-board';
import {
    parseFen,
    isOnBoard,
    applyUciMove,
    isKingInCheck,
    positionToFen,
    coordsToSquare,
    squareToCoords,
    findKingSquare,
    replaySanMoves,
    type PieceType,
    type ChessMove,
    type PieceColor,
    isSquareAttacked,
    type ChessPosition,
    getLegalMovesForSquare,
} from './chess-engine';

export interface WalkthroughStep {
    id: string;
    plyIndex: number;
    moveNumber: number;
    moverColor: PieceColor;
    isPlayerMove: boolean;
    /** True for strategic "The plan" summary cards shown at the end of Explanations (not played in Practice) */
    isPlanStep?: boolean;
    /** True for the centered "The plan" title card that introduces the plan slides */
    planHeading?: boolean;
    /** Present when this step upgrades a weaker move you played in your real Chess.com game */
    playedInGameSan?: string;
    isBetterMoveUpgrade?: boolean;
    beforeFen: string;
    afterFen: string;
    from: string;
    to: string;
    uci: string;
    san: string;
    evaluation: string;
    explanation: string;
    arrows: BoardArrow[];
    squareHighlights?: SquareHighlight[];
    hint: string;
}

interface CuratedMoveNote {
    evalScore: string;
    /** Explanation when White is the learner */
    whiteText: string;
    /** Explanation when Black is the learner */
    blackText: string;
    arrows?: BoardArrow[];
    hint?: string;
}

/**
 * Curated move-by-move coaching notes keyed by exact SAN prefix (space-separated).
 * Covers the flagship classical openings with tactical arrows and evaluations.
 */
const CURATED_LINE_NOTES: Record<string, CuratedMoveNote> = {
    // ── Common 1st moves ────────────────────────────────────────────────
    e4: {
        evalScore: '+0.19',
        whiteText: "You take the centre with the king's pawn and open lines for your queen and bishop.",
        blackText: "White takes the centre with the king's pawn and opens lines for the queen and bishop.",
        hint: "Push your king's pawn two squares to claim the centre (e4).",
    },
    d4: {
        evalScore: '+0.22',
        whiteText: "You claim the centre with the queen's pawn, already protected by your queen, and open your dark-squared bishop.",
        blackText: "White claims the centre with the queen's pawn and opens the dark-squared bishop.",
        hint: "Claim the centre with your queen's pawn (d4).",
    },
    c4: {
        evalScore: '+0.18',
        whiteText: 'The English Opening. You fight for the d5 central square from the flank while keeping your centre flexible.',
        blackText: 'White opens with the English, fighting for d5 from the flank.',
        arrows: [{ from: 'c4', to: 'd5', color: 'orange' }],
        hint: 'Fight for the d5 square from the flank with c4.',
    },
    Nf3: {
        evalScore: '+0.18',
        whiteText: 'You develop the kingside knight first, controlling e5 and d4 without committing your central pawns yet.',
        blackText: 'White develops the knight early to control e5 and d4 flexibly.',
        hint: 'Develop your kingside knight to f3.',
    },

    // ── Sicilian Defense (Open Sicilian / Najdorf & Classical) ──────────
    'e4 c5': {
        evalScore: '+0.28',
        whiteText: 'The Sicilian Defence. Black fights for d4 from the side instead of copying your move.',
        blackText: 'The Sicilian Defence. You fight for d4 from the side instead of copying White, creating an asymmetrical battle.',
        arrows: [{ from: 'c5', to: 'd4', color: 'orange' }],
        hint: 'Challenge the d4 square from the side with c5.',
    },
    'e4 c5 Nf3': {
        evalScore: '+0.28',
        whiteText: 'Your knight develops and prepares d4.',
        blackText: 'White develops the knight and prepares to open the centre with d4.',
        hint: 'Develop your kingside knight to prepare d4.',
    },
    'e4 c5 Nf3 d6': {
        evalScore: '+0.28',
        whiteText: 'Black covers e5 and prepares ...Nf6.',
        blackText: 'You cover e5, open your light-squared bishop, and prepare ...Nf6.',
        hint: 'Control e5 and clear a diagonal for your c8 bishop with d6.',
    },
    'e4 c5 Nf3 d6 Nc3': {
        evalScore: '+0.26',
        whiteText: 'Your knight develops and guards e4. d4 comes next.',
        blackText: 'White develops the queenside knight to guard e4 and prepare d4.',
        hint: 'Develop your queenside knight to c3 to support e4.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6': {
        evalScore: '+0.28',
        whiteText: 'Black develops and attacks e4, which your c3 knight defends.',
        blackText: 'You develop the knight to its best square and put pressure on the e4 pawn.',
        hint: 'Develop your kingside knight to f6 to challenge e4.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4': {
        evalScore: '+0.28',
        whiteText: 'You open the centre, the main idea against the Sicilian.',
        blackText: 'White strikes in the centre with d4, the main attacking idea against the Sicilian.',
        hint: 'Strike in the centre with d4 to open lines for your pieces.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4': {
        evalScore: '+0.28',
        whiteText: 'Black trades the c-pawn for your d-pawn. Take back now, or ...dxc3 wins your knight.',
        blackText: 'You trade your flank c-pawn for White’s central d-pawn, gaining a central pawn majority and opening the c-file.',
        arrows: [{ from: 'd4', to: 'c3', color: 'red' }],
        hint: 'Trade your flank c-pawn for the central d-pawn (cxd4).',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4': {
        evalScore: '+0.28',
        whiteText: 'You take back with the knight, which now stands strongly in the centre. This is the Open Sicilian.',
        blackText: 'White recaptures with the knight in the centre, reaching the Open Sicilian.',
        hint: 'Recapture on d4 with your f3 knight to centralize it.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6': {
        evalScore: '+0.25',
        whiteText: 'The Najdorf. Black takes away b5 from your pieces and prepares queenside expansion with ...b5.',
        blackText: 'The Najdorf! You stop Bb5 and Nb5 and prepare queenside counterplay with ...b5 or ...e5.',
        arrows: [{ from: 'a6', to: 'b5', color: 'orange' }],
        hint: 'Play the signature Najdorf move a6 to control b5.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6 Bg5': {
        evalScore: '+0.26',
        whiteText: 'You develop actively and put immediate pressure on Black’s f6 knight—the sharpest test of the Najdorf.',
        blackText: 'White develops the bishop to g5, aiming straight at your f6 knight.',
        arrows: [{ from: 'g5', to: 'f6', color: 'green' }],
        hint: 'Develop your dark-squared bishop aggressively to g5.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6 Bg5 e6': {
        evalScore: '+0.24',
        whiteText: 'The main reply. Black opens the f8 bishop and covers d5 and f5, but with the e7 pawn gone your bishop pins the f6 knight to the queen on d8.',
        blackText: 'You open the f8 bishop and guard d5 and f5, accepting a temporary pin on your f6 knight.',
        arrows: [{ from: 'g5', to: 'd8', color: 'green' }],
        hint: 'Play e6 to control d5 and open a path for your f8 bishop.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6 Bg5 e6 f4': {
        evalScore: '+0.24',
        whiteText: 'Your f-pawn takes space and backs a later e5 push against the pinned knight. The pin already bites: 7...Nxe4 loses the queen to 8.Bxd8.',
        blackText: 'White grabs kingside space and prepares a dangerous e5 push against your pinned knight.',
        arrows: [{ from: 'e4', to: 'e5', color: 'green' }],
        hint: 'Advance the f-pawn to f4 to support an eventual e5 push.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6 Bg5 e6 f4 Be7': {
        evalScore: '+0.42',
        whiteText: 'Black breaks the pin on the f6 knight and gets ready to castle.',
        blackText: 'You break the pin on your f6 knight and prepare to castle safely.',
        hint: 'Develop the bishop to e7 to break the pin and prepare castling.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6 Bg5 e6 f4 Be7 Qf3': {
        evalScore: '+0.40',
        whiteText: 'Your queen steps up to support e4, eye the long diagonal, and clear the back rank for queenside castling.',
        blackText: 'White brings the queen to f3 to clear the back rank for O-O-O and back up an e5 push.',
        arrows: [{ from: 'e1', to: 'c1', color: 'green' }],
        hint: 'Place the queen on f3 to prepare O-O-O and support the centre.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6 Bg5 e6 f4 Be7 Qf3 Qc7': {
        evalScore: '+0.46',
        whiteText: "Black's queen takes the half-open c-file and prepares ...Nbd7 and ...b5.",
        blackText: 'Your queen takes the half-open c-file, watching e5 and preparing ...Nbd7 and ...b5.',
        hint: 'Step the queen to c7 to take the half-open c-file.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O': {
        evalScore: '+0.43',
        whiteText: 'You castle long. The rook comes to the d-file, facing d6, and your kingside pawns are free to storm forward.',
        blackText: 'White castles long, bringing the rook to the d-file and freeing the kingside pawns to storm forward.',
        hint: 'Castle queenside (O-O-O) to put the rook on the d-file and free your kingside pawns.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7': {
        evalScore: '+0.43',
        whiteText: "Black's last knight develops. It covers e5 and backs up f6, so after Bxf6 a knight can take back.",
        blackText: 'Your last knight develops to d7, covering e5 and backing up the f6 knight.',
        hint: 'Develop your queenside knight to d7 to reinforce e5 and f6.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7 g4': {
        evalScore: '+0.43',
        whiteText: 'The pawn storm begins. Your g-pawn wants to reach g5 and chase the f6 knight, once the bishop has made way.',
        blackText: 'White launches the kingside pawn storm with g4, aiming for g5 next.',
        hint: 'Launch the kingside pawn storm with g4.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7 g4 b5': {
        evalScore: '+0.43',
        whiteText: 'Black starts the queenside counterplay, and ...b4 will push your c3 knight around. The pawn is not free: 11.Bxb5 axb5 12.Ndxb5 Qb8 costs a piece for two pawns.',
        blackText: 'You start queenside counterplay with ...b5, threatening ...b4 against White’s c3 knight.',
        arrows: [{ from: 'b5', to: 'b4', color: 'orange' }],
        hint: 'Launch your queenside counterplay with b5.',
    },
    'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7 g4 b5 Bxf6': {
        evalScore: '+0.43',
        whiteText: 'You trade the bishop for the knight to clear g5 for your pawn. If the knight takes back, 11...Nxf6 12.g5 chases it again, to d7, and 13.f5 comes next.',
        blackText: 'White trades the bishop for your f6 knight to clear g5 for the pawn storm.',
        arrows: [{ from: 'g4', to: 'g5', color: 'green' }],
        hint: 'Trade on f6 (Bxf6) to clear g5 for your pawn storm.',
    },
    // Alternative move order: 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6
    'e4 c5 Nf3 d6 d4': {
        evalScore: '+0.28',
        whiteText: 'You open the centre immediately, the main idea against the Sicilian.',
        blackText: 'White immediately opens the centre with d4.',
        hint: 'Open the centre with d4.',
    },
    'e4 c5 Nf3 d6 d4 cxd4': {
        evalScore: '+0.28',
        whiteText: 'Black trades the flank c-pawn for your central d-pawn. Recapture right away.',
        blackText: 'You trade your c-pawn for White’s central d-pawn to open the c-file.',
        hint: 'Capture on d4 with your c-pawn.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4': {
        evalScore: '+0.28',
        whiteText: 'You recapture with the knight, placing it strongly in the centre. This is the Open Sicilian.',
        blackText: 'White recaptures with the knight in the centre.',
        hint: 'Recapture on d4 with your knight.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6': {
        evalScore: '+0.26',
        whiteText: 'Black develops the knight with tempo by attacking your undefended e4 pawn.',
        blackText: 'You develop the knight with tempo, attacking White’s e4 pawn.',
        arrows: [{ from: 'f6', to: 'e4', color: 'red' }],
        hint: 'Develop your knight to f6 and attack e4.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3': {
        evalScore: '+0.26',
        whiteText: 'You develop the queenside knight to defend e4 and reinforce the centre.',
        blackText: 'White develops the knight to c3 to protect the e4 pawn.',
        hint: 'Defend e4 naturally by developing Nc3.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6': {
        evalScore: '+0.25',
        whiteText: 'The Najdorf (MCO-15 p. 246 · BCO p. 254). Black takes away b5 from your pieces and prepares queenside expansion with ...b5 or ...e5.',
        blackText: 'The Najdorf! You stop Bb5 and Nb5 and prepare dynamic counterplay with ...b5 or ...e5.',
        arrows: [{ from: 'a6', to: 'b5', color: 'orange' }],
        hint: 'Play the signature Najdorf move a6 to control b5.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5': {
        evalScore: '+0.26',
        whiteText: 'The sharpest classical test of the Najdorf (MCO-15 p. 246 · BCO p. 256): your bishop pressures f6 and prepares f4, Qf3, and O-O-O.',
        blackText: 'White plays the sharpest main line (6.Bg5), aiming directly at your f6 knight.',
        arrows: [{ from: 'g5', to: 'f6', color: 'green' }],
        hint: 'Develop your dark-squared bishop aggressively to g5.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6': {
        evalScore: '+0.24',
        whiteText: 'The main reply. Black blunts the a2-g8 diagonal, covers d5, and prepares ...Be7, accepting a temporary pin on f6.',
        blackText: 'You cover d5 and open the f8 bishop, accepting a temporary pin on your f6 knight.',
        arrows: [{ from: 'g5', to: 'd8', color: 'green' }],
        hint: 'Play e6 to control d5 and open a path for your f8 bishop.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4': {
        evalScore: '+0.24',
        whiteText: 'Your f-pawn claims kingside space and backs a central e5 push against the pinned knight (7...Nxe4?? loses the queen to 8.Bxd8).',
        blackText: 'White claims kingside space and prepares e5 against your pinned knight.',
        arrows: [{ from: 'e4', to: 'e5', color: 'green' }],
        hint: 'Advance f4 to take space and support e5.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7': {
        evalScore: '+0.35',
        whiteText: 'Black breaks the pin on f6 and prepares to castle or bring the queen to c7.',
        blackText: 'You break the pin on your f6 knight and get ready to coordinate your queenside.',
        hint: 'Develop the bishop to e7 to break the pin.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3': {
        evalScore: '+0.38',
        whiteText: 'Your queen supports e4, eyes the long diagonal, and clears the first rank for queenside castling (BCO p. 258).',
        blackText: 'White puts the queen on f3 to prepare O-O-O and back up an eventual e5 push.',
        arrows: [{ from: 'e1', to: 'c1', color: 'green' }],
        hint: 'Place the queen on f3 to prepare O-O-O.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7': {
        evalScore: '+0.40',
        whiteText: 'Black claims the half-open c-file, guards e5, and prepares ...Nbd7 and ...b5.',
        blackText: 'Your queen takes the c-file, guards e5, and prepares ...Nbd7 and ...b5.',
        hint: 'Step the queen to c7 to take the c-file.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O': {
        evalScore: '+0.42',
        whiteText: 'You castle long: your rook pressures the backward d6 pawn while freeing your kingside pawns to storm forward.',
        blackText: 'White castles long, aiming the d1 rook at d6 and unleashing the kingside pawn storm.',
        hint: 'Castle queenside (O-O-O) to activate the rook on the d-file.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7': {
        evalScore: '+0.40',
        whiteText: 'Black reinforces f6 and e5 so a knight can recapture after Bxf6.',
        blackText: 'You develop the b8 knight to d7, covering e5 and supporting f6.',
        hint: 'Develop your knight to d7 to reinforce e5 and f6.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7 g4': {
        evalScore: '+0.40',
        whiteText: 'The classic Najdorf pawn storm begins: g4 prepares g5 to drive away Black’s f6 defender.',
        blackText: 'White launches the kingside pawn storm with g4, aiming for g5.',
        hint: 'Launch the kingside pawn storm with g4.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7 g4 b5': {
        evalScore: '+0.40',
        whiteText: 'Black launches queenside counterplay with ...b5 (threatening ...b4). The pawn is poisoned: 11.Bxb5 axb5 12.Ndxb5 Qb8 loses a piece for two pawns.',
        blackText: 'You launch queenside counterplay with ...b5, preparing ...b4 and ...Bb7.',
        arrows: [{ from: 'b5', to: 'b4', color: 'orange' }],
        hint: 'Start your queenside counterplay with b5.',
    },
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7 g4 b5 Bxf6': {
        evalScore: '+0.42',
        whiteText: 'You trade on f6 to clear g5 for your pawn storm: after 11...Nxf6 12.g5 Nd7 13.f5, White’s attack hits full speed.',
        blackText: 'White trades on f6 to clear g5 and accelerate the kingside attack.',
        arrows: [{ from: 'g4', to: 'g5', color: 'green' }],
        hint: 'Trade on f6 (Bxf6) to clear g5 for the pawn storm.',
    },

    // ── Sicilian against 2...Nc6 (Classical / Richter-Rauzer) ───────────
    'e4 c5 Nf3 Nc6': {
        evalScore: '+0.26',
        whiteText: 'Black develops the knight first to control d4 and e5. Time to open the centre.',
        blackText: 'You develop the knight actively to fight for d4 and e5 right away.',
        arrows: [{ from: 'c6', to: 'd4', color: 'orange' }],
        hint: 'Develop Nc6 to add extra control over d4.',
    },
    'e4 c5 Nf3 Nc6 d4': {
        evalScore: '+0.28',
        whiteText: 'You strike in the centre immediately with d4, entering the Open Sicilian.',
        blackText: 'White opens the centre immediately with d4.',
        hint: 'Strike in the centre right away with d4.',
    },
    'e4 c5 Nf3 Nc6 d4 cxd4': {
        evalScore: '+0.28',
        whiteText: 'Black trades the flank c-pawn for your central d-pawn. Recapture with the knight.',
        blackText: 'You capture White’s d-pawn to open the c-file and gain a central pawn majority.',
        hint: 'Capture the central pawn with cxd4.',
    },
    'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4': {
        evalScore: '+0.28',
        whiteText: 'Your knight centralizes strongly on d4 with active diagonals open for your bishops.',
        blackText: 'White recaptures on d4 with a commanding central knight.',
        hint: 'Recapture on d4 with your knight.',
    },
    'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6': {
        evalScore: '+0.28',
        whiteText: 'Black develops with tempo, attacking your undefended e4 pawn.',
        blackText: 'You develop the kingside knight with tempo against e4.',
        arrows: [{ from: 'f6', to: 'e4', color: 'red' }],
        hint: 'Develop Nf6 and attack the e4 pawn.',
    },
    'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3': {
        evalScore: '+0.28',
        whiteText: 'You defend e4 naturally while bringing your second knight into the fight.',
        blackText: 'White develops Nc3 to defend e4 and reinforce d5.',
        hint: 'Defend e4 by developing your knight to c3.',
    },
    'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6': {
        evalScore: '+0.30',
        whiteText: 'The Classical Sicilian. Black controls e5 and opens the c8 bishop—now you can launch the sharp Richter-Rauzer.',
        blackText: 'You play d6 to cover e5 and enter the Classical Sicilian.',
        hint: 'Play d6 to guard e5 and open your light-squared bishop.',
    },
    'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6 Bg5': {
        evalScore: '+0.36',
        whiteText: 'The Richter-Rauzer Attack! You pressure f6 immediately, threatening to double Black’s pawns and preparing Qd2 and O-O-O.',
        blackText: 'White launches the Richter-Rauzer with Bg5, putting immediate pressure on f6.',
        arrows: [{ from: 'g5', to: 'f6', color: 'green' }],
        hint: 'Play the Richter-Rauzer move Bg5 to pressure the f6 knight.',
    },
    'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6 Bg5 e6': {
        evalScore: '+0.34',
        whiteText: 'Black blocks the d5 square and opens the f8 bishop, leaving the f6 knight pinned to the queen.',
        blackText: 'You play e6 to lock down d5 and free your dark-squared bishop.',
        arrows: [{ from: 'g5', to: 'd8', color: 'green' }],
        hint: 'Control d5 and free your f8 bishop with e6.',
    },
    'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6 Bg5 e6 Qd2': {
        evalScore: '+0.38',
        whiteText: 'Your queen steps up to back up the g5 bishop and clear the back rank for queenside castling.',
        blackText: 'White plays Qd2 to prepare O-O-O and put pressure along the d-file.',
        arrows: [{ from: 'e1', to: 'c1', color: 'green' }],
        hint: 'Develop Qd2 to clear the back rank for O-O-O.',
    },
    'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6 Bg5 e6 Qd2 a6': {
        evalScore: '+0.36',
        whiteText: 'Black prevents Nb5 and prepares queenside expansion with ...b5 or ...Bd7.',
        blackText: 'You stop Nb5 and keep ...b5 counterplay ready.',
        arrows: [{ from: 'a6', to: 'b5', color: 'orange' }],
        hint: 'Play a6 to stop Nb5 and prepare queenside counterplay.',
    },
    'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6 Bg5 e6 Qd2 a6 O-O-O': {
        evalScore: '+0.40',
        whiteText: 'You castle queenside, placing your rook directly opposite Black’s backward d6 pawn and preparing f4.',
        blackText: 'White castles long, lining up the rook against d6 and getting ready to push f4.',
        arrows: [{ from: 'd1', to: 'd6', color: 'green' }],
        hint: 'Castle queenside (O-O-O) to target d6 with your rook.',
    },

    // ── Sicilian against 2...e6 (Taimanov / Kan) ────────────────────────
    'e4 c5 Nf3 e6': {
        evalScore: '+0.26',
        whiteText: 'Black chooses the flexible ...e6 Sicilian (Taimanov or Kan), keeping the d-pawn back to stay solid.',
        blackText: 'You keep your pawn structure flexible with ...e6, preparing ...Nc6 and ...Qc7.',
        arrows: [{ from: 'e6', to: 'd5', color: 'orange' }],
        hint: 'Play the flexible ...e6 to cover d5 and open your f8 bishop.',
    },
    'e4 c5 Nf3 e6 d4': {
        evalScore: '+0.28',
        whiteText: 'Just like against 2...d6, opening the centre with d4 gives your pieces the most space and activity.',
        blackText: 'White opens the centre right away with d4.',
        hint: 'Open the centre with d4.',
    },
    'e4 c5 Nf3 e6 d4 cxd4': {
        evalScore: '+0.28',
        whiteText: 'Black trades the c-pawn for your d-pawn. Take back cleanly with the knight.',
        blackText: 'You trade your flank pawn for White’s central d-pawn.',
        hint: 'Capture on d4 with cxd4.',
    },
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4': {
        evalScore: '+0.28',
        whiteText: 'Your knight lands strongly in the centre, controlling b5, c6, and f5.',
        blackText: 'White recaptures with the knight in the centre.',
        hint: 'Recapture on d4 with your knight.',
    },
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6': {
        evalScore: '+0.28',
        whiteText: 'The Taimanov Sicilian. Black develops naturally and prepares ...Qc7 and ...a6.',
        blackText: 'The Taimanov! You develop Nc6 and keep ...Qc7 and ...Nf6 ready.',
        hint: 'Develop your knight to c6 to enter the Taimanov.',
    },
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3': {
        evalScore: '+0.30',
        whiteText: 'You develop the second knight to protect e4 and keep full control over d5.',
        blackText: 'White develops Nc3, supporting e4 and keeping pieces flexible.',
        hint: 'Develop Nc3 to defend e4 and control d5.',
    },
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7': {
        evalScore: '+0.32',
        whiteText: 'Black’s signature Taimanov move—the queen controls e5 and stops your pieces from jumping into b5 or d6.',
        blackText: 'Your queen claims the c-file and controls the critical e5 square.',
        arrows: [{ from: 'c7', to: 'e5', color: 'orange' }],
        hint: 'Play the signature Taimanov move Qc7 to control e5.',
    },
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3': {
        evalScore: '+0.36',
        whiteText: 'The English Attack setup! You reinforce d4 and prepare Qd2, O-O-O, and a kingside attack.',
        blackText: 'White develops Be3, preparing Qd2 and queenside castling.',
        arrows: [{ from: 'e3', to: 'a7', color: 'green' }],
        hint: 'Develop your dark-squared bishop solidly to e3.',
    },
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6': {
        evalScore: '+0.34',
        whiteText: 'Black takes away b5 from your pieces and gets ready for ...Nf6 and ...Bb4.',
        blackText: 'You stop Nb5/Bb5 with ...a6 before developing your kingside.',
        arrows: [{ from: 'a6', to: 'b5', color: 'orange' }],
        hint: 'Play a6 to prevent Nb5 and prepare ...b5.',
    },
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6 Qd2': {
        evalScore: '+0.38',
        whiteText: 'Your queen connects with the e3 bishop and clears the first rank so you can castle queenside next.',
        blackText: 'White plays Qd2, ready to castle long and push f3 and g4.',
        arrows: [{ from: 'e1', to: 'c1', color: 'green' }],
        hint: 'Develop Qd2 to prepare O-O-O.',
    },
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6 Qd2 Nf6': {
        evalScore: '+0.36',
        whiteText: 'Black develops the kingside knight, eyeing g4 and preparing ...Bb4.',
        blackText: 'You develop Nf6 to fight for the centre and prepare ...Bb4.',
        hint: 'Develop your kingside knight to f6.',
    },
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6 Qd2 Nf6 O-O-O': {
        evalScore: '+0.42',
        whiteText: 'You castle queenside with a commanding lead in development—next comes f3, g4, and attacking down the centre and kingside.',
        blackText: 'White castles long and is ready to launch f3 and g4.',
        arrows: [
            { from: 'f2', to: 'f3', color: 'green' },
            { from: 'g2', to: 'g4', color: 'green' },
        ],
        hint: 'Castle queenside (O-O-O) to activate your rook and prepare f3/g4.',
    },

    // ── Italian Game & Ruy Lopez ────────────────────────────────────────
    'e4 e5': {
        evalScore: '+0.20',
        whiteText: 'Black mirrors your move, claiming an equal share of the centre and opening lines for the queen and bishop.',
        blackText: 'You claim an equal share of the centre and free your dark-squared bishop and queen.',
        hint: 'Match White in the centre with e5.',
    },
    'e4 e5 Nf3': {
        evalScore: '+0.24',
        whiteText: 'You develop your knight with tempo, immediately attacking Black’s undefended e5 pawn.',
        blackText: 'White develops the knight and puts immediate pressure on your e5 pawn.',
        arrows: [{ from: 'f3', to: 'e5', color: 'red' }],
        hint: 'Develop your kingside knight to attack e5.',
    },
    'e4 e5 Nf3 Nc6': {
        evalScore: '+0.24',
        whiteText: 'Black develops the knight naturally to defend the e5 pawn and fight for d4.',
        blackText: 'You develop a piece while defending e5 and keeping an eye on d4.',
        arrows: [{ from: 'c6', to: 'e5', color: 'green' }],
        hint: 'Develop Nc6 to protect your e5 pawn.',
    },
    'e4 e5 Nf3 Nc6 Bc4': {
        evalScore: '+0.22',
        whiteText: 'The Italian Game. Your bishop develops to an active diagonal pointing right at Black’s weakest square, f7.',
        blackText: 'The Italian Game. White aims the bishop at your vulnerable f7 pawn.',
        arrows: [{ from: 'c4', to: 'f7', color: 'orange' }],
        hint: 'Aim your bishop at the f7 square with Bc4.',
    },
    'e4 e5 Nf3 Nc6 Bc4 Bc5': {
        evalScore: '+0.20',
        whiteText: 'The Giuoco Piano. Black develops the bishop actively too, targeting your f2 square and preparing to castle.',
        blackText: 'You mirror White’s active bishop placement, eyeing f2 and preparing kingside castling.',
        arrows: [{ from: 'c5', to: 'f2', color: 'orange' }],
        hint: 'Develop your dark-squared bishop actively to c5.',
    },
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3': {
        evalScore: '+0.24',
        whiteText: 'You prepare to build a full pawn centre with d4 while creating a safe retreat square for your bishop on c2.',
        blackText: 'White prepares to strike with d4 and gain central space.',
        arrows: [{ from: 'c3', to: 'd4', color: 'green' }],
        hint: 'Play c3 to support a future d4 push.',
    },
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6': {
        evalScore: '+0.20',
        whiteText: 'Black develops the second knight and counterattacks your e4 pawn immediately.',
        blackText: 'You develop the kingside knight with tempo, attacking White’s e4 pawn.',
        arrows: [{ from: 'f6', to: 'e4', color: 'red' }],
        hint: 'Develop your knight to f6 and challenge White’s e4 pawn.',
    },
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3': {
        evalScore: '+0.22',
        whiteText: 'You solidly defend e4 and open your dark-squared bishop—the steady Giuoco Pianissimo approach.',
        blackText: 'White defends e4 solidly with d3, keeping the centre flexible.',
        hint: 'Support e4 solidly with d3.',
    },
    'e4 e5 Nf3 Nc6 Bb5': {
        evalScore: '+0.28',
        whiteText: 'The Ruy Lopez. You pressure the c6 knight that defends Black’s e5 pawn and clear the path for castling.',
        blackText: 'The Ruy Lopez. White puts indirect pressure on your e5 pawn by attacking its c6 defender.',
        arrows: [{ from: 'b5', to: 'c6', color: 'orange' }],
        hint: 'Play Bb5 to put pressure on the defender of e5.',
    },
    'e4 e5 Nf3 Nc6 Bb5 a6': {
        evalScore: '+0.26',
        whiteText: 'The Morphy Defence. Black asks your bishop an immediate question and gains the option of ...b5 later.',
        blackText: 'You question White’s bishop right away so you can break any pin later with ...b5.',
        arrows: [{ from: 'a6', to: 'b5', color: 'red' }],
        hint: 'Challenge the b5 bishop immediately with a6.',
    },
    'e4 e5 Nf3 Nc6 Bb5 a6 Ba4': {
        evalScore: '+0.26',
        whiteText: 'You keep the bishop on the a4–e8 diagonal, maintaining long-term pressure against c6 and e5.',
        blackText: 'White retreats the bishop to a4, keeping pressure on your queenside.',
        arrows: [{ from: 'a4', to: 'c6', color: 'orange' }],
        hint: 'Retreat the bishop to a4 to keep the diagonal pressure.',
    },
    'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6': {
        evalScore: '+0.24',
        whiteText: 'Black develops the kingside knight and attacks e4, preparing to castle.',
        blackText: 'You develop your knight actively, putting pressure on White’s e4 pawn.',
        arrows: [{ from: 'f6', to: 'e4', color: 'red' }],
        hint: 'Develop Nf6 and challenge the e4 pawn.',
    },
    'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O': {
        evalScore: '+0.26',
        whiteText: 'You castle safely first—if Black grabs e4, Re1 wins back the pawn with a strong central lead.',
        blackText: 'White castles calmly, trusting the tactical defence of e4 via Re1.',
        arrows: [{ from: 'f1', to: 'e1', color: 'green' }],
        hint: 'Castle kingside (O-O) to protect your king and activate the rook.',
    },

    // ── French Defense ──────────────────────────────────────────────────
    'e4 e6': {
        evalScore: '+0.25',
        whiteText: 'The French Defence. Black prepares a solid ...d5 counterstrike in the centre.',
        blackText: 'The French Defence. You support a solid ...d5 counterstrike in the centre on the next move.',
        arrows: [{ from: 'e6', to: 'd5', color: 'orange' }],
        hint: 'Prepare a supported ...d5 push by playing e6.',
    },
    'e4 e6 d4': {
        evalScore: '+0.26',
        whiteText: 'You seize the full pawn centre while Black lets you.',
        blackText: 'White takes the full centre with both central pawns.',
        hint: 'Claim the full centre by pushing d4.',
    },
    'e4 e6 d4 d5': {
        evalScore: '+0.24',
        whiteText: 'Black immediately challenges your e4 pawn—now you decide whether to defend, advance, or trade.',
        blackText: 'You strike at White’s e4 pawn, forcing a decision in the centre.',
        arrows: [{ from: 'd5', to: 'e4', color: 'red' }],
        hint: 'Challenge White’s centre immediately with d5.',
    },
    'e4 e6 d4 d5 Nc3': {
        evalScore: '+0.26',
        whiteText: 'You defend e4 by developing a knight—the most classical and ambitious response to the French.',
        blackText: 'White develops the knight to defend e4 and maintain central tension.',
        hint: 'Defend e4 while developing with Nc3.',
    },
    'e4 e6 d4 d5 Nc3 Nf6': {
        evalScore: '+0.26',
        whiteText: 'Black develops the knight and adds a second attacker to your e4 pawn.',
        blackText: 'You develop actively and put fresh pressure on White’s e4 pawn.',
        arrows: [{ from: 'f6', to: 'e4', color: 'red' }],
        hint: 'Develop Nf6 to add a second attacker to e4.',
    },
    'e4 e6 d4 d5 Nc3 Nf6 e5': {
        evalScore: '+0.28',
        whiteText: 'You grab kingside space and drive Black’s knight away from its ideal f6 square.',
        blackText: 'White advances e5 to gain space and kick your f6 knight.',
        arrows: [{ from: 'e5', to: 'f6', color: 'red' }],
        hint: 'Push e5 to gain space and kick the f6 knight.',
    },

    // ── Caro-Kann Defense ───────────────────────────────────────────────
    'e4 c6': {
        evalScore: '+0.26',
        whiteText: 'The Caro-Kann Defence. Black prepares ...d5 without blocking the light-squared c8 bishop.',
        blackText: 'The Caro-Kann! You prepare ...d5 while keeping your light-squared bishop free to develop.',
        arrows: [{ from: 'c6', to: 'd5', color: 'orange' }],
        hint: 'Prepare ...d5 while keeping your c8 bishop open with c6.',
    },
    'e4 c6 d4': {
        evalScore: '+0.28',
        whiteText: 'You claim the full centre with both central pawns.',
        blackText: 'White occupies the centre with both e4 and d4.',
        hint: 'Take the full centre with d4.',
    },
    'e4 c6 d4 d5': {
        evalScore: '+0.24',
        whiteText: 'Black challenges e4 with a solid pawn chain.',
        blackText: 'You strike at e4 while keeping your pawn structure rock-solid.',
        arrows: [{ from: 'd5', to: 'e4', color: 'red' }],
        hint: 'Challenge the e4 pawn with d5.',
    },

    // ── Scandinavian Defense ────────────────────────────────────────────
    'e4 d5': {
        evalScore: '+0.40',
        whiteText: 'The Scandinavian Defence. Black challenges your e4 pawn on move one.',
        blackText: 'The Scandinavian Defence. You challenge White’s e4 pawn immediately to open the d-file.',
        arrows: [{ from: 'd5', to: 'e4', color: 'red' }],
        hint: 'Challenge White’s e4 pawn right away with d5.',
    },
    'e4 d5 exd5': {
        evalScore: '+0.42',
        whiteText: 'Capturing on d5 is best—it forces Black’s queen out early where your pieces can gain tempo against it.',
        blackText: 'White captures on d5, inviting your queen into the centre.',
        hint: 'Capture the d5 pawn (exd5).',
    },
    'e4 d5 exd5 Qxd5': {
        evalScore: '+0.45',
        whiteText: 'Black wins back the pawn with the queen, giving you a clean target to develop against.',
        blackText: 'You recapture immediately with the queen before retreating to a safe square.',
        hint: 'Recapture on d5 with your queen.',
    },
    'e4 d5 exd5 Qxd5 Nc3': {
        evalScore: '+0.48',
        whiteText: 'You develop the knight with tempo by attacking Black’s queen right away.',
        blackText: 'White develops the knight with tempo, forcing your queen to pick a safe square.',
        arrows: [{ from: 'c3', to: 'd5', color: 'red' }],
        hint: 'Develop Nc3 with tempo against the Black queen.',
    },

    // ── Queen's Gambit & London System ──────────────────────────────────
    'd4 d5': {
        evalScore: '+0.22',
        whiteText: 'Black stakes an equal claim in the centre and stops e4 for now.',
        blackText: 'You match White in the centre and prevent White from playing e4 freely.',
        hint: 'Stake your claim in the centre with d5.',
    },
    'd4 d5 c4': {
        evalScore: '+0.28',
        whiteText: "The Queen's Gambit. You attack Black’s central d5 pawn from the flank to lure it away from the centre.",
        blackText: "The Queen's Gambit. White offers the c4 pawn to deflect your central d5 pawn.",
        arrows: [{ from: 'c4', to: 'd5', color: 'orange' }],
        hint: 'Challenge Black’s d5 pawn from the flank with c4.',
    },
    'd4 d5 c4 e6': {
        evalScore: '+0.26',
        whiteText: "The Queen's Gambit Declined. Black reinforces d5 solidly and opens the f8 bishop.",
        blackText: "You decline the gambit and reinforce d5 solidly while opening your dark-squared bishop.",
        arrows: [{ from: 'e6', to: 'd5', color: 'green' }],
        hint: 'Reinforce d5 solidly with e6.',
    },
    'd4 d5 Bf4': {
        evalScore: '+0.15',
        whiteText: 'The London System. You get your dark-squared bishop outside the pawn chain before playing e3.',
        blackText: 'White chooses the London System, placing the dark-squared bishop outside the pawn chain early.',
        arrows: [{ from: 'f4', to: 'c7', color: 'orange' }],
        hint: 'Develop your dark-squared bishop outside the pawn chain to f4.',
    },
    'd4 d5 Bf4 Nf6': {
        evalScore: '+0.15',
        whiteText: 'Black develops the kingside knight and controls e4.',
        blackText: 'You develop smoothly and take control over the e4 square.',
        hint: 'Develop your kingside knight to f6.',
    },
    'd4 d5 Bf4 Nf6 e3': {
        evalScore: '+0.14',
        whiteText: 'You build the solid London pyramid, backing up d4 and opening your light-squared bishop.',
        blackText: 'White reinforces d4 and opens the f1 bishop—the classic London setup.',
        hint: 'Reinforce d4 and open your light-squared bishop with e3.',
    },

    // ── King's Indian / Indian Defenses ─────────────────────────────────
    'd4 Nf6': {
        evalScore: '+0.22',
        whiteText: 'Black develops flexibly first, controlling e4 without committing central pawns yet.',
        blackText: 'You develop the knight immediately to stop e4 and stay flexible.',
        arrows: [{ from: 'f6', to: 'e4', color: 'orange' }],
        hint: 'Develop Nf6 to control e4 flexibly.',
    },
    'd4 Nf6 c4': {
        evalScore: '+0.26',
        whiteText: 'You claim more central space and prepare Nc3 and e4.',
        blackText: 'White grabs space on the queenside and fights for d5.',
        arrows: [{ from: 'c4', to: 'd5', color: 'orange' }],
        hint: 'Claim central space with c4.',
    },
    'd4 Nf6 c4 g6': {
        evalScore: '+0.30',
        whiteText: "Black prepares to fianchetto the bishop on g7 to fire down the long diagonal.",
        blackText: "You prepare to fianchetto your bishop on g7 so it rules the long h8–a1 diagonal.",
        arrows: [{ from: 'f8', to: 'g7', color: 'green' }],
        hint: 'Prepare a kingside fianchetto with g6.',
    },
    'd4 Nf6 c4 g6 Nc3': {
        evalScore: '+0.32',
        whiteText: 'You develop the knight and prepare to claim the full centre with e4.',
        blackText: 'White develops the knight and prepares to expand with e4.',
        arrows: [{ from: 'e2', to: 'e4', color: 'green' }],
        hint: 'Develop Nc3 to prepare an e4 push.',
    },
    'd4 Nf6 c4 g6 Nc3 Bg7': {
        evalScore: '+0.32',
        whiteText: 'Black completes the fianchetto, aiming the bishop at d4 and preparing to castle.',
        blackText: 'Your dragon-like bishop lands on g7, pressuring d4 and clearing the path to castle.',
        arrows: [{ from: 'g7', to: 'd4', color: 'orange' }],
        hint: 'Fianchetto your bishop on g7.',
    },
    'd4 Nf6 c4 g6 Nc3 Bg7 e4': {
        evalScore: '+0.35',
        whiteText: 'You build a broad pawn centre—the main space advantage against the King’s Indian.',
        blackText: 'White occupies the full centre; you will counterattack it soon with ...d6 and ...e5 or ...c5.',
        hint: 'Claim the full centre with e4.',
    },

    // ── Scotch & Vienna ─────────────────────────────────────────────────
    'e4 e5 Nf3 Nc6 d4': {
        evalScore: '+0.24',
        whiteText: 'The Scotch Game. You open the centre right away to create active piece play.',
        blackText: 'The Scotch Game. White strikes in the centre immediately.',
        arrows: [{ from: 'd4', to: 'e5', color: 'red' }],
        hint: 'Strike in the centre immediately with d4.',
    },
    'e4 e5 Nc3': {
        evalScore: '+0.15',
        whiteText: 'The Vienna Game. You guard e4 flexibly and keep the option of launching an aggressive f4 push.',
        blackText: 'The Vienna Game. White protects e4 and keeps the f-pawn free to advance.',
        arrows: [{ from: 'f2', to: 'f4', color: 'green' }],
        hint: 'Develop Nc3 to guard e4 and keep f4 open.',
    },
};

const PIECE_VALUES: Record<PieceType, number> = {
    p: 1,
    n: 3,
    b: 3.1,
    r: 5,
    q: 9,
    k: 0,
};

const PIECE_LABELS: Record<PieceType, string> = {
    p: 'pawn',
    n: 'knight',
    b: 'bishop',
    r: 'rook',
    q: 'queen',
    k: 'king',
};

const CENTER_SQUARES = new Set(['d4', 'e4', 'd5', 'e5']);
const EXTENDED_CENTER = new Set(['c3', 'd3', 'e3', 'f3', 'c4', 'f4', 'c5', 'f5', 'c6', 'd6', 'e6', 'f6']);

function formatEval(score: number): string {
    const clamped = Math.max(-9.9, Math.min(9.9, score));
    const rounded = Math.round(clamped * 100) / 100;
    if (Math.abs(rounded) < 0.03) return '0.00';
    return `${rounded > 0 ? '+' : ''}${rounded.toFixed(2)}`;
}

/**
 * Lightweight positional & material evaluator for coaching display.
 * Positive values favor White, negative favor Black (standard chess convention).
 */
export function estimatePositionEvaluation(pos: ChessPosition): string {
    let score = 0.2; // Slight opening first-move tempo for White

    for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
            const p = pos.board[r][f];
            if (!p) continue;
            const sign = p.color === 'w' ? 1 : -1;
            score += sign * PIECE_VALUES[p.type];

            const sq = coordsToSquare(r, f);
            if (CENTER_SQUARES.has(sq)) {
                score += sign * (p.type === 'p' ? 0.14 : 0.12);
            } else if (EXTENDED_CENTER.has(sq) && (p.type === 'n' || p.type === 'b')) {
                score += sign * 0.07;
            }

            // Penalize undeveloped minor pieces slightly after move 3
            if (pos.fullmove >= 3 && (p.type === 'n' || p.type === 'b')) {
                const backRank = p.color === 'w' ? 7 : 0;
                if (r === backRank) score -= sign * 0.05;
            }

            // Castled king safety bonus
            if (p.type === 'k') {
                const homeRank = p.color === 'w' ? 7 : 0;
                if (r === homeRank && (f === 6 || f === 2)) {
                    score += sign * 0.16;
                }
            }
        }
    }

    return formatEval(score);
}

function getPieceAt(pos: ChessPosition, square: string) {
    const [r, f] = squareToCoords(square);
    if (!isOnBoard(r, f)) return null;
    return pos.board[r][f];
}

function findDirectTargets(
    pos: ChessPosition,
    fromSquare: string,
    moverColor: PieceColor
): Array<{ square: string; pieceType: PieceType; value: number; defended: boolean }> {
    const piece = getPieceAt(pos, fromSquare);
    if (!piece) return [];

    const enemy: PieceColor = moverColor === 'w' ? 'b' : 'w';
    const [r0, f0] = squareToCoords(fromSquare);
    const targets: Array<{ square: string; pieceType: PieceType; value: number; defended: boolean }> = [];

    const recordIfEnemy = (r: number, f: number) => {
        if (!isOnBoard(r, f)) return;
        const target = pos.board[r][f];
        if (target && target.color === enemy && target.type !== 'k') {
            targets.push({
                square: coordsToSquare(r, f),
                pieceType: target.type,
                value: PIECE_VALUES[target.type],
                defended: isSquareAttacked(pos.board, r, f, enemy),
            });
        }
    };

    if (piece.type === 'p') {
        const dir = moverColor === 'w' ? -1 : 1;
        recordIfEnemy(r0 + dir, f0 - 1);
        recordIfEnemy(r0 + dir, f0 + 1);
    } else if (piece.type === 'n') {
        const jumps = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1],
        ];
        jumps.forEach(([dr, df]) => recordIfEnemy(r0 + dr, f0 + df));
    } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
        const dirs: number[][] = [];
        if (piece.type === 'b' || piece.type === 'q') {
            dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
        }
        if (piece.type === 'r' || piece.type === 'q') {
            dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
        }
        for (const [dr, df] of dirs) {
            let r = r0 + dr;
            let f = f0 + df;
            while (isOnBoard(r, f)) {
                const cell = pos.board[r][f];
                if (cell) {
                    if (cell.color === enemy && cell.type !== 'k') {
                        recordIfEnemy(r, f);
                    }
                    break;
                }
                r += dr;
                f += df;
            }
        }
    }

    targets.sort((a, b) => Number(a.defended) - Number(b.defended) || b.value - a.value);
    return targets;
}

function findPinFromSquare(
    pos: ChessPosition,
    fromSquare: string,
    moverColor: PieceColor
): { pinnedSq: string; pinnedType: PieceType; behindSq: string; behindType: PieceType } | null {
    const piece = getPieceAt(pos, fromSquare);
    if (!piece || (piece.type !== 'b' && piece.type !== 'r' && piece.type !== 'q')) return null;

    const enemy: PieceColor = moverColor === 'w' ? 'b' : 'w';
    const [r0, f0] = squareToCoords(fromSquare);
    const dirs: number[][] = [];
    if (piece.type === 'b' || piece.type === 'q') {
        dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    if (piece.type === 'r' || piece.type === 'q') {
        dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }

    for (const [dr, df] of dirs) {
        let r = r0 + dr;
        let f = f0 + df;
        let firstEnemy: { sq: string; type: PieceType } | null = null;
        while (isOnBoard(r, f)) {
            const cell = pos.board[r][f];
            if (cell) {
                if (cell.color !== enemy) break;
                if (!firstEnemy) {
                    if (cell.type === 'k') break;
                    firstEnemy = { sq: coordsToSquare(r, f), type: cell.type };
                } else {
                    if (
                        cell.type === 'k' ||
                        cell.type === 'q' ||
                        PIECE_VALUES[cell.type] > PIECE_VALUES[firstEnemy.type] + 1
                    ) {
                        return {
                            pinnedSq: firstEnemy.sq,
                            pinnedType: firstEnemy.type,
                            behindSq: coordsToSquare(r, f),
                            behindType: cell.type,
                        };
                    }
                    break;
                }
            }
            r += dr;
            f += df;
        }
    }
    return null;
}

function generateDynamicCoaching(params: {
    beforePos: ChessPosition;
    afterPos: ChessPosition;
    move: ChessMove;
    san: string;
    moverColor: PieceColor;
    playerColor: PieceColor;
    openingName: string;
}): { explanation: string; arrows: BoardArrow[]; hint: string; evaluation: string } {
    const { beforePos, afterPos, move, san, moverColor, playerColor, openingName } = params;
    const isPlayer = moverColor === playerColor;
    const actor = isPlayer ? 'You' : moverColor === 'w' ? 'White' : 'Black';
    const possessive = isPlayer ? 'your' : moverColor === 'w' ? "White's" : "Black's";
    const oppPossessive = isPlayer
        ? moverColor === 'w'
            ? "Black's"
            : "White's"
        : 'your';
    const verb = (plural: string, singular: string) => (isPlayer ? plural : singular);

    const movedPiece = getPieceAt(beforePos, move.from);
    const capturedPiece = getPieceAt(beforePos, move.to);
    const isCapture = san.includes('x') || Boolean(capturedPiece);
    const isCastleShort = san.startsWith('O-O') && !san.startsWith('O-O-O');
    const isCastleLong = san.startsWith('O-O-O');
    const enemyColor: PieceColor = moverColor === 'w' ? 'b' : 'w';
    const givesCheck = isKingInCheck(afterPos, enemyColor);
    const evaluation = estimatePositionEvaluation(afterPos);

    const arrows: BoardArrow[] = [];
    const pieceName = movedPiece ? PIECE_LABELS[movedPiece.type] : 'piece';

    // 1. Castling
    if (isCastleShort || isCastleLong) {
        const side = isCastleLong ? 'queenside' : 'kingside';
        const rookSq =
            moverColor === 'w'
                ? isCastleLong
                    ? 'd1'
                    : 'f1'
                : isCastleLong
                  ? 'd8'
                  : 'f8';
        const rookTarget =
            moverColor === 'w'
                ? isCastleLong
                    ? 'd4'
                    : 'e1'
                : isCastleLong
                  ? 'd5'
                  : 'e8';
        arrows.push({ from: rookSq, to: rookTarget, color: 'green' });
        return {
            evaluation,
            arrows,
            explanation: `${actor} ${verb('castle', 'castles')} ${side}, tucking ${possessive} king into safety and activating the rook toward the centre.`,
            hint: `Castle ${side} (${isCastleLong ? 'O-O-O' : 'O-O'}) to safeguard your king and connect your rooks.`,
        };
    }

    // 2. Check
    if (givesCheck) {
        const kingSq = findKingSquare(afterPos.board, enemyColor);
        if (kingSq) {
            arrows.push({ from: move.to, to: kingSq, color: 'red' });
        }
        return {
            evaluation,
            arrows,
            explanation: `${actor} ${verb('play', 'plays')} ${san} with check, forcing an immediate answer and keeping the initiative in the ${openingName}.`,
            hint: `Look for a forcing check with your ${pieceName} on ${move.from} toward ${move.to}.`,
        };
    }

    // Check tactical targets & pins created by the move
    const targets = findDirectTargets(afterPos, move.to, moverColor);
    const pin = findPinFromSquare(afterPos, move.to, moverColor);

    // 3. Captures
    if (isCapture) {
        const capName = capturedPiece ? PIECE_LABELS[capturedPiece.type] : 'pawn';
        const topThreat = targets.find(
            (t) =>
                !t.defended ||
                t.value > (movedPiece ? PIECE_VALUES[movedPiece.type] : 1)
        );
        if (topThreat) {
            arrows.push({ from: move.to, to: topThreat.square, color: 'red' });
            return {
                evaluation,
                arrows,
                explanation: `${actor} ${verb('capture', 'captures')} the ${capName} on ${move.to} and immediately ${verb('threaten', 'threatens')} ${oppPossessive} ${PIECE_LABELS[topThreat.pieceType]} on ${topThreat.square}.`,
                hint: `Capture on ${move.to} with your ${pieceName} to create immediate pressure.`,
            };
        }
        return {
            evaluation,
            arrows,
            explanation: `${actor} ${verb('capture', 'captures')} on ${move.to} with the ${pieceName}, clarifying the ${CENTER_SQUARES.has(move.to) ? 'central' : 'tactical'} tension.`,
            hint: `Capture on ${move.to} with the ${pieceName} from ${move.from}.`,
        };
    }

    // 4. Pin created
    if (pin) {
        arrows.push({ from: move.to, to: pin.behindSq, color: 'green' });
        return {
            evaluation,
            arrows,
            explanation: `${actor} ${verb('place', 'places')} the ${pieceName} on ${move.to}, pinning ${oppPossessive} ${PIECE_LABELS[pin.pinnedType]} on ${pin.pinnedSq} against the ${PIECE_LABELS[pin.behindType]} on ${pin.behindSq}.`,
            hint: `Move your ${pieceName} from ${move.from} to ${move.to} to create a pin.`,
        };
    }

    // 5. Threat against a meaningful enemy piece
    const strongThreat = targets.find(
        (t) =>
            !t.defended ||
            t.value > (movedPiece ? PIECE_VALUES[movedPiece.type] : 1) ||
            t.pieceType === 'q'
    );
    if (strongThreat) {
        arrows.push({ from: move.to, to: strongThreat.square, color: 'red' });
        return {
            evaluation,
            arrows,
            explanation: `${actor} ${verb('play', 'plays')} ${san}, putting direct pressure on ${oppPossessive} ${PIECE_LABELS[strongThreat.pieceType]} on ${strongThreat.square}.`,
            hint: `Move your ${pieceName} to ${move.to} to attack ${oppPossessive} ${PIECE_LABELS[strongThreat.pieceType]} on ${strongThreat.square}.`,
        };
    }

    // 6. Pawn advances
    if (movedPiece?.type === 'p') {
        const [rTo, fTo] = squareToCoords(move.to);
        const dir = moverColor === 'w' ? -1 : 1;
        // Highlight key central square controlled by the pawn
        const controlledCenter = [-1, 1]
            .map((df) => (isOnBoard(rTo + dir, fTo + df) ? coordsToSquare(rTo + dir, fTo + df) : null))
            .find((sq): sq is string => Boolean(sq && (CENTER_SQUARES.has(sq) || EXTENDED_CENTER.has(sq))));
        if (controlledCenter) {
            arrows.push({ from: move.to, to: controlledCenter, color: 'orange' });
        }

        if (CENTER_SQUARES.has(move.to)) {
            return {
                evaluation,
                arrows,
                explanation: `${actor} ${verb('claim', 'claims')} central space with ${san}, opening diagonals for ${possessive} pieces.`,
                hint: `Advance the pawn from ${move.from} to claim the centre on ${move.to}.`,
            };
        }

        if (move.to[0] === 'a' || move.to[0] === 'h') {
            return {
                evaluation,
                arrows,
                explanation: `${actor} ${verb('push', 'pushes')} ${san} to control the key flank square${controlledCenter ? ` ${controlledCenter}` : ''} and prevent enemy piece intrusions.`,
                hint: `Play the prophylactic pawn move ${san} (${move.from} → ${move.to}).`,
            };
        }

        return {
            evaluation,
            arrows,
            explanation: `${actor} ${verb('advance', 'advances')} ${san}, reinforcing ${possessive} pawn structure${controlledCenter ? ` and fighting for ${controlledCenter}` : ''}.`,
            hint: `Push your pawn from ${move.from} to ${move.to} (${san}).`,
        };
    }

    // 7. Piece development / repositioning
    const fromRank = Number(move.from[1]);
    const isDeveloping =
        (moverColor === 'w' && fromRank === 1) || (moverColor === 'b' && fromRank === 8);

    if (targets.length > 0) {
        arrows.push({ from: move.to, to: targets[0].square, color: 'orange' });
    }

    if (isDeveloping && (movedPiece?.type === 'n' || movedPiece?.type === 'b')) {
        return {
            evaluation,
            arrows,
            explanation: `${actor} ${verb('develop', 'develops')} the ${pieceName} to ${move.to}, bringing a fresh piece into the battle for the centre.`,
            hint: `Develop your ${pieceName} from ${move.from} to ${move.to}.`,
        };
    }

    if (movedPiece?.type === 'r') {
        const targetRank = moverColor === 'w' ? '7' : '2';
        arrows.push({ from: move.to, to: `${move.to[0]}${targetRank}`, color: 'green' });
        return {
            evaluation,
            arrows,
            explanation: `${actor} ${verb('bring', 'brings')} the rook onto the ${move.to[0]}-file with ${san}, boosting central coordination.`,
            hint: `Activate your rook along the ${move.to[0]}-file with ${san}.`,
        };
    }

    return {
        evaluation,
        arrows,
        explanation: `${actor} ${verb('reposition', 'repositions')} the ${pieceName} to ${move.to} (${san}), improving piece coordination for the next phase of the ${openingName}.`,
        hint: `Move your ${pieceName} from ${move.from} to ${move.to} (${san}).`,
    };
}

interface PlanCardSpec {
    text: string;
    arrows?: BoardArrow[];
    squareHighlights?: SquareHighlight[];
}

function buildCuratedExactPlan(
    fullPrefixKey: string,
    playerColor: PieceColor
): PlanCardSpec[] | null {
    // Sicilian Najdorf 6.Bg5 ... 11.Bxf6 (matches flagship sharp Open Sicilian plan)
    if (
        fullPrefixKey ===
        'e4 c5 Nf3 d6 Nc3 Nf6 d4 cxd4 Nxd4 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7 g4 b5 Bxf6'
    ) {
        if (playerColor === 'w') {
            return [
                {
                    text: 'Black takes back on f6.',
                    squareHighlights: [
                        { square: 'd7', color: 'orange' },
                        { square: 'e7', color: 'orange' },
                        { square: 'f6', color: 'orange' },
                    ],
                },
                {
                    text: "After 11...Nxf6 you play 12.g5 Nd7 13.f5, and h4 follows, so your pawns open lines toward Black's king, which is still in the centre.",
                    arrows: [
                        { from: 'f4', to: 'f5', color: 'green' },
                        { from: 'g4', to: 'g5', color: 'green' },
                        { from: 'h2', to: 'h4', color: 'green' },
                    ],
                },
                {
                    text: 'If the bishop takes back instead, 11...Bxf6, you can strike with 12.Bxb5.',
                    arrows: [
                        { from: 'e7', to: 'f6', color: 'red' },
                        { from: 'f1', to: 'b5', color: 'green' },
                    ],
                },
                {
                    text: "Black's counterplay is ...b4 against your c3 knight; answer it with Nce2 and keep the storm going.",
                    squareHighlights: [{ square: 'b4', color: 'orange' }],
                    arrows: [{ from: 'c3', to: 'e2', color: 'green' }],
                },
            ];
        }
        return [
            {
                text: 'Recapture on f6 with the knight (11...Nxf6) rather than the bishop so b5 stays defended.',
                squareHighlights: [
                    { square: 'd7', color: 'orange' },
                    { square: 'f6', color: 'orange' },
                ],
                arrows: [{ from: 'd7', to: 'f6', color: 'green' }],
            },
            {
                text: "Watch out for White's kingside pawn storm (g5, f5, h4) aimed at your king in the centre.",
                arrows: [
                    { from: 'f4', to: 'f5', color: 'red' },
                    { from: 'g4', to: 'g5', color: 'red' },
                    { from: 'h2', to: 'h4', color: 'red' },
                ],
            },
            {
                text: 'Your counterplay is queenside expansion with ...b4 and ...Bb7, hitting the c3 knight and opening lines against White’s king.',
                squareHighlights: [{ square: 'b4', color: 'orange' }],
                arrows: [
                    { from: 'b5', to: 'b4', color: 'green' },
                    { from: 'c8', to: 'b7', color: 'green' },
                ],
            },
        ];
    }

    return null;
}

function buildDynamicPlanCards(
    finalPos: ChessPosition,
    playerColor: PieceColor,
    openingName: string
): PlanCardSpec[] {
    const cards: PlanCardSpec[] = [];
    const enemyColor: PieceColor = playerColor === 'w' ? 'b' : 'w';
    const isWhite = playerColor === 'w';
    const homeRank = isWhite ? 7 : 0;
    const oppHomeRank = isWhite ? 0 : 7;

    const hasPiece = (sq: string, color: PieceColor, type?: PieceType) => {
        const p = getPieceAt(finalPos, sq);
        return Boolean(p && p.color === color && (!type || p.type === type));
    };

    // 1. King safety / Castling or Pawn storm plan
    const kingSq = findKingSquare(finalPos.board, playerColor);
    const enemyKingSq = findKingSquare(finalPos.board, enemyColor);
    const kingUncastled = kingSq === (isWhite ? 'e1' : 'e8');

    if (kingUncastled) {
        const castleTarget = isWhite ? 'g1' : 'g8';
        const bishopSq = isWhite ? 'f1' : 'f8';
        const knightSq = isWhite ? 'g1' : 'g8';
        const highlights: SquareHighlight[] = [{ square: kingSq, color: 'orange' }];
        const arrows: BoardArrow[] = [];

        if (hasPiece(bishopSq, playerColor, 'b')) {
            highlights.push({ square: bishopSq, color: 'orange' });
            arrows.push({ from: bishopSq, to: isWhite ? 'e2' : 'e7', color: 'green' });
        }
        if (hasPiece(knightSq, playerColor, 'n')) {
            arrows.push({ from: knightSq, to: isWhite ? 'f3' : 'f6', color: 'green' });
        }
        if (arrows.length === 0) {
            arrows.push({ from: kingSq, to: castleTarget, color: 'green' });
        }

        cards.push({
            text: `Finish developing your remaining minor pieces and castle to get your king out of the centre and connect your rooks.`,
            squareHighlights: highlights,
            arrows,
        });
    } else if (kingSq && enemyKingSq) {
        const [, myKf] = squareToCoords(kingSq);
        const [, oppKf] = squareToCoords(enemyKingSq);
        // Opposite-side castling or enemy king still in center -> flank/central attack!
        const oppUncastled = enemyKingSq === (isWhite ? 'e8' : 'e1');
        if (oppUncastled || Math.abs(myKf - oppKf) >= 3) {
            const stormArrows: BoardArrow[] = [];
            const candidates: Array<[string, string]> = isWhite
                ? [
                      ['f4', 'f5'],
                      ['g4', 'g5'],
                      ['e4', 'e5'],
                      ['h2', 'h4'],
                  ]
                : [
                      ['b5', 'b4'],
                      ['c5', 'c4'],
                      ['d6', 'd5'],
                      ['e6', 'e5'],
                  ];
            for (const [from, to] of candidates) {
                if (hasPiece(from, playerColor, 'p') && !getPieceAt(finalPos, to)) {
                    stormArrows.push({ from, to, color: 'green' });
                }
                if (stormArrows.length >= 3) break;
            }
            cards.push({
                text: oppUncastled
                    ? `With your king tucked away while the opponent's king is still in the centre, push pawns and open files straight toward ${enemyKingSq}.`
                    : `With kings on opposite flanks, launch a fast pawn storm to pry open lines against the enemy king on ${enemyKingSq}.`,
                squareHighlights: [{ square: enemyKingSq, color: 'orange' }],
                arrows: stormArrows,
            });
        }
    }

    // 2. Central pawn break / activity plan
    const breakCandidates: Array<{ from: string; to: string; note: string }> = isWhite
        ? [
              { from: 'd2', to: 'd4', note: 'Strike in the centre with d4 to claim space and open lines for your bishops.' },
              { from: 'e4', to: 'e5', note: 'Look for a well-timed e5 push to gain kingside space and drive back enemy defenders.' },
              { from: 'c2', to: 'c4', note: 'Expand with c4 to fight for central dark squares and open the c-file.' },
              { from: 'f2', to: 'f4', note: 'Back up the centre with f4 to support a kingside initiative.' },
              { from: 'd4', to: 'd5', note: 'Advance d5 when supported to cramp the opponent and carve out central outposts.' },
          ]
        : [
              { from: 'c7', to: 'c5', note: 'Challenge the centre from the flank with ...c5 to activate your queenside pieces.' },
              { from: 'd6', to: 'd5', note: 'Aim for the freeing ...d5 central break once your pieces are coordinated.' },
              { from: 'e6', to: 'e5', note: 'Contest central space with ...e5 when your king is safe.' },
              { from: 'b7', to: 'b5', note: 'Expand on the queenside with ...b5 to gain space and create counterplay.' },
              { from: 'c6', to: 'c5', note: 'Strike back at the centre with ...c5 to open lines for your rooks and queen.' },
          ];

    const matchedBreak = breakCandidates.find(
        (b) => hasPiece(b.from, playerColor, 'p') && !getPieceAt(finalPos, b.to)
    );
    if (matchedBreak) {
        cards.push({
            text: matchedBreak.note,
            squareHighlights: [{ square: matchedBreak.to, color: 'orange' }],
            arrows: [{ from: matchedBreak.from, to: matchedBreak.to, color: 'green' }],
        });
    } else {
        // Highlight undeveloped minor pieces or rooks to centralize
        const devHighlights: SquareHighlight[] = [];
        const devArrows: BoardArrow[] = [];
        for (let f = 0; f < 8; f += 1) {
            const p = finalPos.board[homeRank][f];
            if (p && p.color === playerColor && (p.type === 'n' || p.type === 'b' || p.type === 'r')) {
                const sq = coordsToSquare(homeRank, f);
                devHighlights.push({ square: sq, color: 'orange' });
                if (p.type === 'r') {
                    const targetFile = f < 4 ? 'd' : 'e';
                    const targetSq = `${targetFile}${isWhite ? '1' : '8'}`;
                    if (sq !== targetSq) devArrows.push({ from: sq, to: targetSq, color: 'green' });
                }
                if (devHighlights.length >= 2) break;
            }
        }
        cards.push({
            text: `Bring your remaining back-rank pieces into the game and place your rooks on central or half-open files in this ${openingName} structure.`,
            squareHighlights: devHighlights,
            arrows: devArrows,
        });
    }

    // 3. Opponent counterplay / key target to watch
    const oppTargets: Array<{ from: string; to: string; desc: string }> = [];
    for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
            const cell = finalPos.board[r][f];
            if (!cell || cell.color !== enemyColor || r === oppHomeRank) continue;
            const sq = coordsToSquare(r, f);
            const hits = findDirectTargets(finalPos, sq, enemyColor);
            if (hits.length > 0) {
                oppTargets.push({
                    from: sq,
                    to: hits[0].square,
                    desc: `Watch your opponent's ${PIECE_LABELS[cell.type]} on ${sq} eyeing your ${PIECE_LABELS[hits[0].pieceType]} on ${hits[0].square}—keep it well defended before pushing forward.`,
                });
            }
        }
    }

    if (oppTargets.length > 0) {
        const top = oppTargets[0];
        cards.push({
            text: top.desc,
            squareHighlights: [{ square: top.to, color: 'orange' }],
            arrows: [{ from: top.from, to: top.to, color: 'red' }],
        });
    } else {
        cards.push({
            text: `Keep an eye on your opponent's central pawn breaks and piece trades; maintain solid control of the centre as you transition from the ${openingName} into the middlegame.`,
            squareHighlights: [
                { square: 'd4', color: 'orange' },
                { square: 'e4', color: 'orange' },
                { square: 'd5', color: 'orange' },
                { square: 'e5', color: 'orange' },
            ],
        });
    }

    return cards;
}

/**
 * Builds a contiguous ply-by-ply walkthrough from a SAN move list,
 * ending with green "The plan" strategic cards before Practice begins.
 */
export function buildWalkthroughFromSanSequence(params: {
    sanMoves: string[];
    startPly: number;
    endPly: number;
    playerColor: PieceColor;
    openingName: string;
    idPrefix: string;
}): WalkthroughStep[] {
    const { sanMoves, startPly, endPly, playerColor, openingName, idPrefix } = params;
    const clampedEnd = Math.min(endPly, sanMoves.length - 1);
    if (clampedEnd < startPly || startPly < 0) return [];

    const replayed = replaySanMoves(sanMoves, clampedEnd + 1);
    const steps: WalkthroughStep[] = [];

    for (let ply = startPly; ply <= clampedEnd; ply += 1) {
        const beforePos = replayed.positions[ply];
        const afterPos = replayed.positions[ply + 1];
        const move = replayed.moves[ply];
        const san = sanMoves[ply];
        if (!beforePos || !afterPos || !move || !san) break;

        const moverColor = beforePos.turn;
        const prefixKey = sanMoves
            .slice(0, ply + 1)
            .map((m) => m.replace(/[+#!?]+$/g, ''))
            .join(' ');
        const curated = CURATED_LINE_NOTES[prefixKey];

        let explanation: string;
        let evaluation: string;
        let arrows: BoardArrow[];
        let hint: string;

        if (curated) {
            explanation = playerColor === 'w' ? curated.whiteText : curated.blackText;
            evaluation = curated.evalScore;
            arrows = curated.arrows ? [...curated.arrows] : [];
            hint = curated.hint ?? `Play ${san} (${move.from} → ${move.to}).`;
        } else {
            const dynamic = generateDynamicCoaching({
                beforePos,
                afterPos,
                move,
                san,
                moverColor,
                playerColor,
                openingName,
            });
            explanation = dynamic.explanation;
            evaluation = dynamic.evaluation;
            arrows = dynamic.arrows;
            hint = dynamic.hint;
        }

        steps.push({
            id: `${idPrefix}-ply-${ply}`,
            plyIndex: ply,
            moveNumber: Math.floor(ply / 2) + 1,
            moverColor,
            isPlayerMove: moverColor === playerColor,
            beforeFen: positionToFen(beforePos),
            afterFen: positionToFen(afterPos),
            from: move.from,
            to: move.to,
            uci: move.uci,
            san,
            evaluation,
            explanation,
            arrows,
            hint,
        });
    }

    // Append "The plan" strategic summary slides on the final position
    if (steps.length > 0) {
        const lastStep = steps[steps.length - 1];
        const finalPos = replayed.positions[lastStep.plyIndex + 1];
        if (finalPos) {
            const fullPrefixKey = sanMoves
                .slice(0, lastStep.plyIndex + 1)
                .map((m) => m.replace(/[+#!?]+$/g, ''))
                .join(' ');

            const planCards =
                buildCuratedExactPlan(fullPrefixKey, playerColor) ??
                buildDynamicPlanCards(finalPos, playerColor, openingName);

            // Title slide: "The plan"
            steps.push({
                id: `${idPrefix}-plan-intro`,
                plyIndex: lastStep.plyIndex,
                moveNumber: lastStep.moveNumber,
                moverColor: playerColor,
                isPlayerMove: false,
                isPlanStep: true,
                planHeading: true,
                beforeFen: lastStep.afterFen,
                afterFen: lastStep.afterFen,
                from: '',
                to: '',
                uci: '',
                san: 'Plan',
                evaluation: lastStep.evaluation,
                explanation: 'The plan',
                arrows: [],
                squareHighlights: [],
                hint: '',
            });

            planCards.forEach((card, idx) => {
                steps.push({
                    id: `${idPrefix}-plan-${idx + 1}`,
                    plyIndex: lastStep.plyIndex,
                    moveNumber: lastStep.moveNumber,
                    moverColor: playerColor,
                    isPlayerMove: false,
                    isPlanStep: true,
                    beforeFen: lastStep.afterFen,
                    afterFen: lastStep.afterFen,
                    from: '',
                    to: '',
                    uci: '',
                    san: `Plan ${idx + 1}`,
                    evaluation: lastStep.evaluation,
                    explanation: card.text,
                    arrows: card.arrows ?? [],
                    squareHighlights: card.squareHighlights ?? [],
                    hint: '',
                });
            });
        }
    }

    return steps;
}

/**
 * Generates visual arrows + evaluation for a single-move Middlegame/Endgame position
 * so PhaseLessonView can also run an Explanations walkthrough before Practice.
 */
export function buildPositionExplanationMeta(params: {
    beforePos: ChessPosition;
    afterPos: ChessPosition;
    solutionUci: string;
    san: string;
    playerColor: PieceColor;
    topicName: string;
    fallbackExplanation: string;
}): { evaluation: string; arrows: BoardArrow[]; explanation: string } {
    const { beforePos, afterPos, solutionUci, san, playerColor, topicName, fallbackExplanation } = params;
    const from = solutionUci.slice(0, 2);
    const to = solutionUci.slice(2, 4);
    const dynamic = generateDynamicCoaching({
        beforePos,
        afterPos,
        move: { from, to, uci: solutionUci },
        san,
        moverColor: beforePos.turn,
        playerColor,
        openingName: topicName,
    });

    // Always include a clear green arrow showing the key move if no tactical arrow was added,
    // or pair the key move arrow with any threat/pin arrow.
    const hasMoveArrow = dynamic.arrows.some((a) => a.from === from && a.to === to);
    const arrows: BoardArrow[] = hasMoveArrow
        ? dynamic.arrows
        : [{ from, to, color: 'green' }, ...dynamic.arrows];

    return {
        evaluation: dynamic.evaluation,
        arrows,
        explanation: fallbackExplanation || dynamic.explanation,
    };
}

// ----------------------------------------------------------------------
// Training Move Comparison & Inline Engine Analysis Helpers
// ----------------------------------------------------------------------

export function formatUciToSan(position: ChessPosition, uci: string): string {
    const clean = uci.trim().toLowerCase();
    if (clean.length < 4) return uci;
    const from = clean.slice(0, 2);
    const to = clean.slice(2, 4);
    const promo = clean.length >= 5 ? clean[4].toUpperCase() : '';

    const piece = getPieceAt(position, from);
    if (!piece) return `${from}${to}`;

    const nextPos = applyUciMove(position, clean);
    const enemyColor: PieceColor = piece.color === 'w' ? 'b' : 'w';
    const checkSuffix = nextPos && isKingInCheck(nextPos, enemyColor) ? '+' : '';

    // Castling
    if (piece.type === 'k') {
        const [, ff] = squareToCoords(from);
        const [, tf] = squareToCoords(to);
        if (tf - ff === 2) return `O-O${checkSuffix}`;
        if (ff - tf === 2) return `O-O-O${checkSuffix}`;
    }

    const target = getPieceAt(position, to);
    const isEnPassant = piece.type === 'p' && position.enPassant === to && !target;
    const isCapture = Boolean(target) || isEnPassant;

    if (piece.type === 'p') {
        const promoSuffix = promo ? `=${promo}` : '';
        return `${isCapture ? `${from[0]}x` : ''}${to}${promoSuffix}${checkSuffix}`;
    }

    const letter = piece.type.toUpperCase();

    // Minimal disambiguation if another piece of same type can also reach `to`
    let needFile = false;
    let needRank = false;
    for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
            const other = position.board[r][f];
            if (!other || other.color !== piece.color || other.type !== piece.type) continue;
            const sq = coordsToSquare(r, f);
            if (sq === from) continue;
            const moves = getLegalMovesForSquare(position, sq);
            if (moves.some((m) => m.to === to)) {
                if (sq[0] !== from[0]) {
                    needFile = true;
                } else {
                    needRank = true;
                }
            }
        }
    }

    const disambig = `${needFile ? from[0] : ''}${needRank ? from[1] : ''}`;
    return `${letter}${disambig}${isCapture ? 'x' : ''}${to}${checkSuffix}`;
}

function scorePositionNumeric(pos: ChessPosition): number {
    let score = 0.19; // Slight first-move White advantage
    let nonPawnPieces = 0;

    for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
            const p = pos.board[r][f];
            if (p && p.type !== 'p' && p.type !== 'k') nonPawnPieces += 1;
        }
    }
    const isEndgame = nonPawnPieces <= 6;

    for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
            const p = pos.board[r][f];
            if (!p) continue;
            const sign = p.color === 'w' ? 1 : -1;
            score += sign * PIECE_VALUES[p.type];

            const sq = coordsToSquare(r, f);
            if (CENTER_SQUARES.has(sq)) {
                score += sign * (p.type === 'p' ? 0.14 : 0.12);
            } else if (EXTENDED_CENTER.has(sq) && (p.type === 'n' || p.type === 'b')) {
                score += sign * 0.08;
            }

            // Discourage moving the queen out too early
            if (pos.fullmove <= 5 && p.type === 'q') {
                const homeRank = p.color === 'w' ? 7 : 0;
                if (r !== homeRank) score -= sign * 0.18;
            }

            if (!isEndgame && pos.fullmove >= 2 && (p.type === 'n' || p.type === 'b')) {
                const backRank = p.color === 'w' ? 7 : 0;
                if (r === backRank) score -= sign * 0.06;
            }

            // Rook on 7th rank bonus
            if (p.type === 'r') {
                if ((p.color === 'w' && r === 1) || (p.color === 'b' && r === 6)) {
                    score += sign * 0.22;
                }
            }

            if (p.type === 'k') {
                if (isEndgame) {
                    // Active central king in endgames
                    const distFromCenter = Math.abs(r - 3.5) + Math.abs(f - 3.5);
                    score += sign * (0.28 - distFromCenter * 0.05);
                } else {
                    const homeRank = p.color === 'w' ? 7 : 0;
                    if (r === homeRank && (f === 6 || f === 2)) {
                        score += sign * 0.18;
                    }
                }
            }

            // Advanced pawn bonus in endgames
            if (isEndgame && p.type === 'p') {
                const advance = p.color === 'w' ? 6 - r : r - 1;
                if (advance >= 2) {
                    score += sign * advance * 0.09;
                }
            }

            // Hanging piece penalty if the side to move can capture it undefended
            if (p.color !== pos.turn && p.type !== 'k') {
                const attackedByMover = isSquareAttacked(pos.board, r, f, pos.turn);
                if (attackedByMover) {
                    const defended = isSquareAttacked(pos.board, r, f, p.color);
                    const loss = defended
                        ? Math.max(0, PIECE_VALUES[p.type] - 1.5) * 0.35
                        : PIECE_VALUES[p.type] * 0.72;
                    score -= sign * loss;
                }
            }
        }
    }

    return Math.max(-9.9, Math.min(9.9, score));
}

function parseEvalString(evalStr?: string | null): number | null {
    if (!evalStr) return null;
    const n = Number.parseFloat(evalStr);
    return Number.isFinite(n) ? n : null;
}

export type MoveComparisonQuality = 'good' | 'slight_mistake' | 'mistake';

export interface TrainingMoveComparison {
    playedUci: string;
    playedSan: string;
    playedFrom: string;
    playedTo: string;
    recommendedUci: string;
    recommendedSan: string;
    recommendedFrom: string;
    recommendedTo: string;
    engineEval: string;
    yourEval: string;
    quality: MoveComparisonQuality;
}

export function compareTrainingMove(params: {
    position: ChessPosition;
    playedUci: string;
    recommendedUci: string;
    recommendedSan: string;
    recommendedEval?: string;
}): TrainingMoveComparison {
    const { position, playedUci, recommendedUci, recommendedSan, recommendedEval } = params;
    const moverSign = position.turn === 'w' ? 1 : -1;

    const recAfter = applyUciMove(position, recommendedUci);
    const playedAfter = applyUciMove(position, playedUci);

    const recRawScore = recAfter ? scorePositionNumeric(recAfter) : scorePositionNumeric(position);
    const playedRawScore = playedAfter ? scorePositionNumeric(playedAfter) : recRawScore - moverSign * 0.4;

    const anchorScore = parseEvalString(recommendedEval) ?? recRawScore;
    // Relative delta from mover's viewpoint (positive means played move is worse than recommended)
    const rawDrop = (recRawScore - playedRawScore) * moverSign;
    const normalizedDrop = Math.max(0.08, rawDrop);
    const displayedYourScore = anchorScore - moverSign * normalizedDrop;

    let quality: MoveComparisonQuality = 'slight_mistake';
    if (normalizedDrop <= 0.18) {
        quality = 'good';
    } else if (normalizedDrop > 0.65) {
        quality = 'mistake';
    }

    return {
        playedUci,
        playedSan: formatUciToSan(position, playedUci),
        playedFrom: playedUci.slice(0, 2),
        playedTo: playedUci.slice(2, 4),
        recommendedUci,
        recommendedSan,
        recommendedFrom: recommendedUci.slice(0, 2),
        recommendedTo: recommendedUci.slice(2, 4),
        engineEval: formatEval(anchorScore),
        yourEval: formatEval(displayedYourScore),
        quality,
    };
}

export interface EngineCandidateLine {
    rank: 1 | 2 | 3;
    san: string;
    uci: string;
    from: string;
    to: string;
    evalText: string;
    pv: string;
}

export interface PositionAnalysisResult {
    evalText: string;
    verdict: string;
    whiteBarPct: number;
    lines: EngineCandidateLine[];
}

function getAllLegalMoves(position: ChessPosition): ChessMove[] {
    const moves: ChessMove[] = [];
    for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
            const p = position.board[r][f];
            if (p && p.color === position.turn) {
                moves.push(...getLegalMovesForSquare(position, coordsToSquare(r, f)));
            }
        }
    }
    return moves;
}

function buildShortGreedyPv(startPos: ChessPosition, firstMoveUci: string, maxReplies = 5): string {
    let cur = applyUciMove(startPos, firstMoveUci);
    if (!cur) return '';
    const tokens: string[] = [];

    for (let ply = 0; ply < maxReplies; ply += 1) {
        const legal = getAllLegalMoves(cur);
        if (legal.length === 0) break;
        const moverSign = cur.turn === 'w' ? 1 : -1;
        let bestMove = legal[0];
        let bestScore = -Infinity;

        for (const m of legal) {
            const after = applyUciMove(cur, m.uci);
            if (!after) continue;
            const sc = scorePositionNumeric(after) * moverSign;
            if (sc > bestScore) {
                bestScore = sc;
                bestMove = m;
            }
        }

        tokens.push(formatUciToSan(cur, bestMove.uci));
        const next = applyUciMove(cur, bestMove.uci);
        if (!next) break;
        cur = next;
    }

    return tokens.join(' ');
}

function describeEvalVerdict(score: number): string {
    if (score >= 1.75) return 'White is winning';
    if (score >= 0.7) return 'White is better';
    if (score >= 0.15) return 'White is slightly better';
    if (score <= -1.75) return 'Black is winning';
    if (score <= -0.7) return 'Black is better';
    if (score <= -0.15) return 'Black is slightly better';
    return 'Equal position';
}

export function analyzePositionTopLines(params: {
    position: ChessPosition;
    recommendedUci?: string;
    recommendedSan?: string;
    recommendedEval?: string;
    upcomingSans?: string[];
}): PositionAnalysisResult {
    const { position, recommendedUci, recommendedSan, recommendedEval, upcomingSans = [] } = params;
    const moverSign = position.turn === 'w' ? 1 : -1;

    const legal = getAllLegalMoves(position);
    const scored = legal
        .map((m) => {
            const after = applyUciMove(position, m.uci);
            const raw = after ? scorePositionNumeric(after) : 0;
            return {
                move: m,
                rawScore: raw,
                moverScore: raw * moverSign,
            };
        })
        .sort((a, b) => b.moverScore - a.moverScore);

    const recClean = recommendedUci?.slice(0, 4).toLowerCase();
    const recEntry = recClean
        ? scored.find((s) => s.move.uci.slice(0, 4).toLowerCase() === recClean)
        : undefined;

    const topScore = parseEvalString(recommendedEval) ?? (recEntry?.rawScore ?? scored[0]?.rawScore ?? 0);
    const baseRawForDelta = recEntry?.rawScore ?? scored[0]?.rawScore ?? topScore;

    const lines: EngineCandidateLine[] = [];

    // Rank 1: recommended / learned move (if legal in this position)
    if (recEntry) {
        const pvTail =
            upcomingSans.length > 0
                ? upcomingSans.slice(0, 8).join(' ')
                : buildShortGreedyPv(position, recEntry.move.uci, 6);
        lines.push({
            rank: 1,
            san: recommendedSan || formatUciToSan(position, recEntry.move.uci),
            uci: recEntry.move.uci,
            from: recEntry.move.from,
            to: recEntry.move.to,
            evalText: formatEval(topScore),
            pv: pvTail,
        });
    }

    // Fill remaining up to 3 top candidate lines
    for (const item of scored) {
        if (lines.length >= 3) break;
        if (lines.some((l) => l.uci.slice(0, 4) === item.move.uci.slice(0, 4))) continue;
        const delta = (baseRawForDelta - item.rawScore) * moverSign;
        const displayScore = topScore - moverSign * Math.max(0, delta);
        lines.push({
            rank: (lines.length + 1) as 1 | 2 | 3,
            san: formatUciToSan(position, item.move.uci),
            uci: item.move.uci,
            from: item.move.from,
            to: item.move.to,
            evalText: formatEval(displayScore),
            pv: buildShortGreedyPv(position, item.move.uci, 6),
        });
    }

    // Map [-4, +4] cleanly to [8%, 92%] White advantage bar
    const whiteBarPct = Math.round(
        Math.max(8, Math.min(92, 50 + (topScore / 4) * 42))
    );

    return {
        evalText: formatEval(topScore),
        verdict: describeEvalVerdict(topScore),
        whiteBarPct,
        lines,
    };
}

// ----------------------------------------------------------------------
// Better-Play Evaluator for Real Chess.com Game Positions
// ----------------------------------------------------------------------

export interface BetterMoveEvaluation {
    bestMove: ChessMove;
    bestSan: string;
    bestEval: string;
    bestScore: number;
    playedSan: string;
    playedEval: string;
    playedScore: number;
    /** True when the coach recommends a meaningfully stronger move than what was played in the game */
    isUpgrade: boolean;
    gain: number;
}

function evaluateAfterOpponentReply(
    afterMovePos: ChessPosition,
    moverSign: number
): number {
    const oppLegal = getAllLegalMoves(afterMovePos);
    if (oppLegal.length === 0) {
        // Checkmate vs stalemate
        return isKingInCheck(afterMovePos, afterMovePos.turn) ? moverSign * 9.9 : 0;
    }

    // Fast 1-ply opponent reply scan: evaluate all captures, checks, and top positional replies
    // so we immediately detect recaptures, hanging pieces, and tactical refutations.
    let worstForMover = scorePositionNumeric(afterMovePos);
    const oppSign = -moverSign;

    // Prioritize captures and checks first
    const prioritized: ChessMove[] = [];
    const quiet: ChessMove[] = [];
    for (const m of oppLegal) {
        const target = getPieceAt(afterMovePos, m.to);
        if (target || m.promotion) {
            prioritized.push(m);
        } else {
            quiet.push(m);
        }
    }

    // Check all captures/promotions + up to 8 quiet moves for fast 2-ply accuracy
    const sample =
        prioritized.length >= 12
            ? prioritized.slice(0, 14)
            : [...prioritized, ...quiet.slice(0, Math.min(8, quiet.length))];

    let bestOppScore = -Infinity;
    let bestOppRaw = worstForMover;

    for (const reply of sample) {
        const afterReply = applyUciMove(afterMovePos, reply.uci);
        if (!afterReply) continue;
        const sc = scorePositionNumeric(afterReply);
        if (sc * oppSign > bestOppScore) {
            bestOppScore = sc * oppSign;
            bestOppRaw = sc;
        }
    }

    worstForMover = bestOppRaw;
    return worstForMover;
}

export function findBetterMoveInPosition(params: {
    position: ChessPosition;
    playedUci: string;
    bookMoveSan?: string;
    upgradeThreshold?: number;
}): BetterMoveEvaluation | null {
    const { position, playedUci, bookMoveSan, upgradeThreshold = 0.4 } = params;
    const legal = getAllLegalMoves(position);
    if (legal.length === 0) return null;

    const moverSign = position.turn === 'w' ? 1 : -1;
    const enemyColor: PieceColor = position.turn === 'w' ? 'b' : 'w';

    // Stage 1: Fast 1-ply ranking across all legal moves
    const quickScored = legal.map((move) => {
        const after = applyUciMove(position, move.uci);
        if (!after) return { move, after: null, quick: -99 * moverSign };
        if (isKingInCheck(after, enemyColor) && getAllLegalMoves(after).length === 0) {
            return { move, after, quick: moverSign * 9.9 };
        }
        return { move, after, quick: scorePositionNumeric(after) };
    });

    const playedClean = playedUci.slice(0, 4).toLowerCase();
    const playedEntry =
        quickScored.find((e) => e.move.uci.slice(0, 4).toLowerCase() === playedClean) ??
        quickScored[0];

    // Check if a curated master book move is legal in this exact position
    let bookEntry: (typeof quickScored)[number] | null = null;
    if (bookMoveSan) {
        const cleanBook = bookMoveSan.replace(/[+#!?]+$/g, '');
        bookEntry =
            quickScored.find(
                (e) =>
                    formatUciToSan(position, e.move.uci).replace(/[+#!?]+$/g, '') === cleanBook
            ) ?? null;
    }

    // Stage 2: True 2-ply minimax check on the top 5 candidates + playedMove + bookMove
    const topCandidates = [...quickScored]
        .sort((a, b) => b.quick * moverSign - a.quick * moverSign)
        .slice(0, 5);

    if (!topCandidates.some((c) => c.move.uci === playedEntry.move.uci)) {
        topCandidates.push(playedEntry);
    }
    if (bookEntry && !topCandidates.some((c) => c.move.uci === bookEntry.move.uci)) {
        topCandidates.push(bookEntry);
    }

    const evalCache = new Map<string, number>();
    const evaluate2Ply = (entry: (typeof quickScored)[number]): number => {
        const cached = evalCache.get(entry.move.uci);
        if (cached !== undefined) return cached;
        let score: number;
        if (!entry.after) {
            score = -99 * moverSign;
        } else if (Math.abs(entry.quick) >= 9.8) {
            score = entry.quick;
        } else {
            score = evaluateAfterOpponentReply(entry.after, moverSign);
        }
        evalCache.set(entry.move.uci, score);
        return score;
    };

    const playedScore = evaluate2Ply(playedEntry);
    const playedSan = formatUciToSan(position, playedEntry.move.uci);

    let bestMove = playedEntry.move;
    let bestScore = playedScore;

    for (const cand of topCandidates) {
        const sc = evaluate2Ply(cand);
        if (sc * moverSign > bestScore * moverSign + 0.001) {
            bestScore = sc;
            bestMove = cand.move;
        }
    }

    // Prefer the master book move in opening positions when it's competitive with the top 2-ply move
    if (bookEntry) {
        const bookScore = evaluate2Ply(bookEntry);
        if (bookScore * moverSign >= bestScore * moverSign - 0.22) {
            bestMove = bookEntry.move;
            bestScore = bookScore;
        }
    }

    const gain = (bestScore - playedScore) * moverSign;
    const isDifferent = bestMove.uci.slice(0, 4).toLowerCase() !== playedClean;
    const isBookUpgrade = Boolean(
        bookEntry && bestMove.uci === bookEntry.move.uci && isDifferent && gain >= 0.08
    );
    const isUpgrade = isDifferent && (gain >= upgradeThreshold || isBookUpgrade);

    const chosenMove = isUpgrade ? bestMove : playedEntry.move;
    const chosenScore = isUpgrade ? bestScore : playedScore;

    return {
        bestMove: chosenMove,
        bestSan: formatUciToSan(position, chosenMove.uci),
        bestEval: formatEval(chosenScore),
        bestScore: chosenScore,
        playedSan,
        playedEval: formatEval(playedScore),
        playedScore,
        isUpgrade,
        gain: Math.max(0, gain),
    };
}

/**
 * Builds a continuous walkthrough starting from a real Chess.com game position,
 * automatically upgrading weak moves from the user's game to stronger master/engine play
 * and continuing cleanly with strong replies for at least `desiredPlayerMoves` moves.
 */
export function buildImprovedGameWalkthrough(params: {
    gameSanMoves: string[];
    startPly: number;
    desiredPlayerMoves: number;
    playerColor: PieceColor;
    openingName: string;
    sourceLabel: string;
    idPrefix: string;
    bookMap?: Map<string, string>;
}): { steps: WalkthroughStep[]; upgradeCount: number } {
    const {
        gameSanMoves,
        startPly,
        desiredPlayerMoves,
        playerColor,
        openingName,
        sourceLabel,
        idPrefix,
        bookMap,
    } = params;

    const replayedBase = replaySanMoves(gameSanMoves, startPly);
    if (replayedBase.positions.length <= startPly) {
        return { steps: [], upgradeCount: 0 };
    }

    let currentPos = replayedBase.positions[startPly];
    const historySans = gameSanMoves
        .slice(0, startPly)
        .map((m) => m.replace(/[+#!?]+$/g, ''));

    const steps: WalkthroughStep[] = [];
    let divergedFromGame = false;
    let playerMovesCollected = 0;
    let upgradeCount = 0;
    let ply = startPly;
    const maxPlies = desiredPlayerMoves * 2 + 2;

    while (playerMovesCollected < desiredPlayerMoves && steps.length < maxPlies) {
        const moverColor = currentPos.turn;
        const isPlayer = moverColor === playerColor;
        const prefixBefore = historySans.join(' ');
        const bookRecSan = bookMap?.get(prefixBefore);

        let chosenMove: ChessMove | null = null;
        let chosenSan = '';
        let playedInGameSan: string | undefined;
        let playedInGameMove: ChessMove | null = null;
        let isUpgrade = false;
        let evalOverride: string | undefined;
        let playedEvalStr: string | undefined;

        const legal = getAllLegalMoves(currentPos);
        if (legal.length === 0) break;

        if (!divergedFromGame && ply < gameSanMoves.length) {
            // Find the exact move played in the user's Chess.com game
            const rawGameSan = gameSanMoves[ply].replace(/[+#!?]+$/g, '');
            const gameMove =
                legal.find(
                    (m) => formatUciToSan(currentPos, m.uci).replace(/[+#!?]+$/g, '') === rawGameSan
                ) ?? null;

            if (gameMove) {
                if (isPlayer) {
                    const evalRes = findBetterMoveInPosition({
                        position: currentPos,
                        playedUci: gameMove.uci,
                        bookMoveSan: bookRecSan,
                        upgradeThreshold: 0.32,
                    });

                    if (evalRes && evalRes.isUpgrade) {
                        chosenMove = evalRes.bestMove;
                        chosenSan = evalRes.bestSan;
                        playedInGameSan = evalRes.playedSan;
                        playedInGameMove = gameMove;
                        evalOverride = evalRes.bestEval;
                        playedEvalStr = evalRes.playedEval;
                        isUpgrade = true;
                        divergedFromGame = true;
                        upgradeCount += 1;
                    } else {
                        chosenMove = gameMove;
                        chosenSan = formatUciToSan(currentPos, gameMove.uci);
                        evalOverride = evalRes?.bestEval;
                    }
                } else {
                    chosenMove = gameMove;
                    chosenSan = formatUciToSan(currentPos, gameMove.uci);
                }
            } else {
                divergedFromGame = true;
            }
        }

        // If we branched to teach better play (or ran past game length), pick strong engine/book continuations
        if (!chosenMove) {
            const evalRes = findBetterMoveInPosition({
                position: currentPos,
                playedUci: legal[0].uci,
                bookMoveSan: bookRecSan,
                upgradeThreshold: 0.01,
            });
            if (!evalRes) break;
            chosenMove = evalRes.bestMove;
            chosenSan = evalRes.bestSan;
            evalOverride = evalRes.bestEval;
        }

        const afterPos = applyUciMove(currentPos, chosenMove.uci);
        if (!afterPos) break;

        const nextHistory = [...historySans, chosenSan.replace(/[+#!?]+$/g, '')];
        const curated = CURATED_LINE_NOTES[nextHistory.join(' ')];

        let explanation: string;
        let evaluation: string;
        let arrows: BoardArrow[];
        let hint: string;

        if (curated) {
            explanation = playerColor === 'w' ? curated.whiteText : curated.blackText;
            evaluation = curated.evalScore;
            arrows = curated.arrows ? [...curated.arrows] : [];
            hint = curated.hint ?? `Play ${chosenSan} (${chosenMove.from} → ${chosenMove.to}).`;
        } else {
            const dynamic = generateDynamicCoaching({
                beforePos: currentPos,
                afterPos,
                move: chosenMove,
                san: chosenSan,
                moverColor,
                playerColor,
                openingName,
            });
            explanation = dynamic.explanation;
            evaluation = evalOverride ?? dynamic.evaluation;
            arrows = dynamic.arrows;
            hint = dynamic.hint;
        }

        if (isUpgrade && playedInGameSan && playedInGameMove) {
            explanation = `In your game (${sourceLabel}), you played ${playedInGameSan} (${playedEvalStr ?? evaluation}). ${chosenSan} (${evaluation}) is stronger: ${explanation}`;
            // Keep clean tactical/plan arrows from dynamic analysis (lastMove already highlights the played squares)
            if (arrows.length === 0) {
                arrows = [{ from: chosenMove.from, to: chosenMove.to, color: 'green' }];
            }
            hint = `Instead of ${playedInGameSan} from your game, play the stronger ${chosenSan} (${chosenMove.from} → ${chosenMove.to}).`;
        }

        steps.push({
            id: `${idPrefix}-ply-${ply}`,
            plyIndex: ply,
            moveNumber: Math.floor(ply / 2) + 1,
            moverColor,
            isPlayerMove: isPlayer,
            playedInGameSan,
            isBetterMoveUpgrade: isUpgrade,
            beforeFen: positionToFen(currentPos),
            afterFen: positionToFen(afterPos),
            from: chosenMove.from,
            to: chosenMove.to,
            uci: chosenMove.uci,
            san: chosenSan,
            evaluation,
            explanation,
            arrows,
            hint,
        });

        if (isPlayer) {
            playerMovesCollected += 1;
        }

        currentPos = afterPos;
        historySans.push(chosenSan.replace(/[+#!?]+$/g, ''));
        ply += 1;
    }

    // Append green "The plan" summary cards on the final board position
    if (steps.length > 0) {
        const lastStep = steps[steps.length - 1];
        const fullPrefixKey = historySans.join(' ');
        const planCards =
            buildCuratedExactPlan(fullPrefixKey, playerColor) ??
            buildDynamicPlanCards(currentPos, playerColor, openingName);

        steps.push({
            id: `${idPrefix}-plan-intro`,
            plyIndex: lastStep.plyIndex,
            moveNumber: lastStep.moveNumber,
            moverColor: playerColor,
            isPlayerMove: false,
            isPlanStep: true,
            planHeading: true,
            beforeFen: lastStep.afterFen,
            afterFen: lastStep.afterFen,
            from: '',
            to: '',
            uci: '',
            san: 'Plan',
            evaluation: lastStep.evaluation,
            explanation: 'The plan',
            arrows: [],
            squareHighlights: [],
            hint: '',
        });

        planCards.forEach((card, idx) => {
            steps.push({
                id: `${idPrefix}-plan-${idx + 1}`,
                plyIndex: lastStep.plyIndex,
                moveNumber: lastStep.moveNumber,
                moverColor: playerColor,
                isPlayerMove: false,
                isPlanStep: true,
                beforeFen: lastStep.afterFen,
                afterFen: lastStep.afterFen,
                from: '',
                to: '',
                uci: '',
                san: `Plan ${idx + 1}`,
                evaluation: lastStep.evaluation,
                explanation: card.text,
                arrows: card.arrows ?? [],
                squareHighlights: card.squareHighlights ?? [],
                hint: '',
            });
        });
    }

    return { steps, upgradeCount };
}

/**
 * Builds a continuous 5+ player-move walkthrough starting from any arbitrary FEN position
 * (used for curated Middlegame & Endgame drill fallbacks when the user has few real games).
 */
export function buildContinuationWalkthroughFromFen(params: {
    startFen: string;
    firstMoveUci: string;
    firstExplanation: string;
    firstHint: string;
    desiredPlayerMoves: number;
    playerColor: PieceColor;
    topicName: string;
    idPrefix: string;
}): WalkthroughStep[] {
    const {
        startFen,
        firstMoveUci,
        firstExplanation,
        firstHint,
        desiredPlayerMoves,
        playerColor,
        topicName,
        idPrefix,
    } = params;

    let currentPos = parseFen(startFen);
    const steps: WalkthroughStep[] = [];
    let playerMovesCollected = 0;
    let ply = (currentPos.fullmove - 1) * 2 + (currentPos.turn === 'b' ? 1 : 0);
    const maxPlies = desiredPlayerMoves * 2 + 2;

    while (playerMovesCollected < desiredPlayerMoves && steps.length < maxPlies) {
        const legal = getAllLegalMoves(currentPos);
        if (legal.length === 0) break;

        const moverColor = currentPos.turn;
        const isPlayer = moverColor === playerColor;
        let chosenMove: ChessMove | null = null;
        let evalText: string | undefined;

        if (steps.length === 0) {
            const cleanFirst = firstMoveUci.slice(0, 4).toLowerCase();
            chosenMove =
                legal.find((m) => m.uci.slice(0, 4).toLowerCase() === cleanFirst) ?? legal[0];
        } else {
            const evalRes = findBetterMoveInPosition({
                position: currentPos,
                playedUci: legal[0].uci,
                upgradeThreshold: 0.01,
            });
            if (!evalRes) break;
            chosenMove = evalRes.bestMove;
            evalText = evalRes.bestEval;
        }

        const afterPos = applyUciMove(currentPos, chosenMove.uci);
        if (!afterPos) break;

        const san = formatUciToSan(currentPos, chosenMove.uci);
        const dynamic = generateDynamicCoaching({
            beforePos: currentPos,
            afterPos,
            move: chosenMove,
            san,
            moverColor,
            playerColor,
            openingName: topicName,
        });

        steps.push({
            id: `${idPrefix}-ply-${ply}`,
            plyIndex: ply,
            moveNumber: Math.floor(ply / 2) + 1,
            moverColor,
            isPlayerMove: isPlayer,
            beforeFen: positionToFen(currentPos),
            afterFen: positionToFen(afterPos),
            from: chosenMove.from,
            to: chosenMove.to,
            uci: chosenMove.uci,
            san,
            evaluation: evalText ?? dynamic.evaluation,
            explanation: steps.length === 0 && firstExplanation ? firstExplanation : dynamic.explanation,
            arrows: dynamic.arrows,
            hint: steps.length === 0 && firstHint ? firstHint : dynamic.hint,
        });

        if (isPlayer) playerMovesCollected += 1;
        currentPos = afterPos;
        ply += 1;
    }

    if (steps.length > 0) {
        const lastStep = steps[steps.length - 1];
        const planCards = buildDynamicPlanCards(currentPos, playerColor, topicName);

        steps.push({
            id: `${idPrefix}-plan-intro`,
            plyIndex: lastStep.plyIndex,
            moveNumber: lastStep.moveNumber,
            moverColor: playerColor,
            isPlayerMove: false,
            isPlanStep: true,
            planHeading: true,
            beforeFen: lastStep.afterFen,
            afterFen: lastStep.afterFen,
            from: '',
            to: '',
            uci: '',
            san: 'Plan',
            evaluation: lastStep.evaluation,
            explanation: 'The plan',
            arrows: [],
            squareHighlights: [],
            hint: '',
        });

        planCards.forEach((card, idx) => {
            steps.push({
                id: `${idPrefix}-plan-${idx + 1}`,
                plyIndex: lastStep.plyIndex,
                moveNumber: lastStep.moveNumber,
                moverColor: playerColor,
                isPlayerMove: false,
                isPlanStep: true,
                beforeFen: lastStep.afterFen,
                afterFen: lastStep.afterFen,
                from: '',
                to: '',
                uci: '',
                san: `Plan ${idx + 1}`,
                evaluation: lastStep.evaluation,
                explanation: card.text,
                arrows: card.arrows ?? [],
                squareHighlights: card.squareHighlights ?? [],
                hint: '',
            });
        });
    }

    return steps;
}

/**
 * Evaluates a real Middlegame or Endgame position from the user's Chess.com game
 * and teaches the BETTER move if a stronger play exists, or reinforces why the game move was best.
 */
export function buildBetterPlayPhaseStep(params: {
    id: string;
    beforePos: ChessPosition;
    playedMove: ChessMove;
    moveNumber: number;
    playerColor: PieceColor;
    topicName: string;
    sourceLabel: string;
}): {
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
    isUpgrade: boolean;
    playedInGameSan?: string;
} | null {
    const { id, beforePos, playedMove, moveNumber, playerColor, topicName, sourceLabel } = params;
    const evalRes = findBetterMoveInPosition({
        position: beforePos,
        playedUci: playedMove.uci,
        upgradeThreshold: 0.3,
    });
    if (!evalRes) return null;

    const afterPos = applyUciMove(beforePos, evalRes.bestMove.uci);
    if (!afterPos) return null;

    const dynamic = generateDynamicCoaching({
        beforePos,
        afterPos,
        move: evalRes.bestMove,
        san: evalRes.bestSan,
        moverColor: beforePos.turn,
        playerColor,
        openingName: topicName,
    });

    const isUpgrade = evalRes.isUpgrade;
    const title = isUpgrade
        ? `Better Play on Move ${moveNumber} (${sourceLabel})`
        : `Best Move on Move ${moveNumber} (${sourceLabel})`;

    const instruction = isUpgrade
        ? `In your game (${sourceLabel}), you played ${evalRes.playedSan}. Find the stronger continuation we just reviewed.`
        : `From your game (${sourceLabel}) on move ${moveNumber}. Play the strongest move in this ${topicName.toLowerCase()} position.`;

    const explanation = isUpgrade
        ? `In your game (${sourceLabel}) on move ${moveNumber}, you played ${evalRes.playedSan} (${evalRes.playedEval}). ${evalRes.bestSan} (${evalRes.bestEval}) is stronger: ${dynamic.explanation}`
        : `In your game (${sourceLabel}) on move ${moveNumber}, ${evalRes.bestSan} (${evalRes.bestEval}) is the strongest move: ${dynamic.explanation}`;

    const hint = isUpgrade
        ? `Instead of ${evalRes.playedSan}, look at ${evalRes.bestMove.from} → ${evalRes.bestMove.to} (${evalRes.bestSan}).`
        : dynamic.hint;

    return {
        id,
        title,
        instruction,
        hint,
        explanation,
        fen: positionToFen(beforePos),
        playerColor,
        solutionUci: evalRes.bestMove.uci,
        expectedSan: evalRes.bestSan,
        highlightSquares: [evalRes.bestMove.from, evalRes.bestMove.to],
        sourceLabel,
        isUpgrade,
        playedInGameSan: isUpgrade ? evalRes.playedSan : undefined,
    };
}
