export interface RepertoireVariation {
    name: string;
    subtitle: string;
    moves: string[];
    /** Optional starting ply (0-based) so advanced tiers start deeper in the theory */
    startPly?: number;
    /** Optional ending ply (0-based, inclusive) */
    endPly?: number;
}

interface OpeningBookFamily {
    match: RegExp;
    /** Ordered from Starter (tier 0) through Legend (tier 9), 4 distinct lessons per tier */
    lines: RepertoireVariation[];
}

/**
 * Progressive Opening Book Repertoire Library.
 * Every tier unlocks genuinely different book variations and sharper, deeper theory
 * (Starter -> Beginner -> Novice -> Apprentice -> Adept -> Graduate -> Expert -> Master -> Grandmaster -> Legend).
 */
export const OPENING_BOOK_FAMILIES: OpeningBookFamily[] = [
    // ════════════════════════════════════════════════════════════════════
    // 1. SICILIAN DEFENSE — Full 40 unique book lines (10 tiers x 4 lessons)
    // ════════════════════════════════════════════════════════════════════
    {
        match: /sicilian/i,
        lines: [
            // Tier 0: Starter — Core Open Sicilian Foundations
            {
                name: 'Najdorf Foundations (6.Bg5)',
                subtitle: 'Master the Open Sicilian setup, central d4 knight, and Bg5 pin.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'Nc3', 'Nf6', 'd4', 'cxd4', 'Nxd4', 'a6', 'Bg5', 'e6', 'f4', 'Be7'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Against 2...Nc6: Richter-Rauzer',
                subtitle: 'Punish the Classical Sicilian with Bg5, Qd2, and queenside castling.',
                moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'd6', 'Bg5', 'e6', 'Qd2', 'a6', 'O-O-O', 'Bd7'],
                startPly: 0,
                endPly: 14,
            },
            {
                name: 'Against 2...e6: Taimanov Setup',
                subtitle: 'Neutralize Black’s flexible ...e6 Sicilian with Be3, Qd2, and O-O-O.',
                moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nc6', 'Nc3', 'Qc7', 'Be3', 'a6', 'Qd2', 'Nf6', 'O-O-O', 'Bb4'],
                startPly: 0,
                endPly: 14,
            },
            {
                name: 'Najdorf Attack: Pawn Storm & Plan',
                subtitle: 'Continue from move 6 with Qf3, O-O-O, g4, Bxf6, and the full middlegame plan.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'Nc3', 'Nf6', 'd4', 'cxd4', 'Nxd4', 'a6', 'Bg5', 'e6', 'f4', 'Be7', 'Qf3', 'Qc7', 'O-O-O', 'Nbd7', 'g4', 'b5', 'Bxf6'],
                startPly: 10,
                endPly: 20,
            },

            // Tier 1: Beginner — Anti-Sicilians & Practical Systems
            {
                name: 'Alapin Sicilian (2.c3): Full Center',
                subtitle: 'Build a classical d4-e4 pawn centre without entering sharp Open Sicilian theory.',
                moves: ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'cxd4', 'Nf3', 'Nc6', 'cxd4', 'd6', 'Bc4', 'Nb6', 'Bb5', 'dxe5', 'Nxe5', 'Bd7'],
                startPly: 0,
                endPly: 14,
            },
            {
                name: 'Rossolimo Attack (3.Bb5 vs 2...Nc6)',
                subtitle: 'Fight for dark-square control and structural pressure against 2...Nc6.',
                moves: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6', 'O-O', 'Bg7', 'c3', 'Nf6', 'Re1', 'O-O', 'd4', 'cxd4', 'cxd4', 'd5', 'e5', 'Ne4'],
                startPly: 0,
                endPly: 14,
            },
            {
                name: 'Moscow Variation (3.Bb5+ vs 2...d6)',
                subtitle: 'Trade dark-squared bishops and seize central space with c3 and d4.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'Bb5+', 'Bd7', 'Bxd7+', 'Qxd7', 'O-O', 'Nc6', 'c3', 'Nf6', 'd4', 'Nxe4', 'd5', 'Ne5', 'Re1', 'Nf6'],
                startPly: 0,
                endPly: 14,
            },
            {
                name: 'Closed Sicilian (2.Nc3): Kingside Build',
                subtitle: 'Steer into a rich positional kingside attack with g3, Bg2, d3, and f4.',
                moves: ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'd6', 'f4', 'e6', 'Nf3', 'Nge7', 'O-O', 'O-O', 'Be3', 'Nd4'],
                startPly: 0,
                endPly: 16,
            },

            // Tier 2: Novice — Dragon & Accelerated Dragon Attacks
            {
                name: 'Sicilian Dragon: Yugoslav Attack',
                subtitle: 'Launch the fiercest weapon against the Dragon with Be3, f3, Qd2, Bc4, and O-O-O.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6', 'Bc4', 'Bd7', 'O-O-O'],
                startPly: 6,
                endPly: 18,
            },
            {
                name: 'Accelerated Dragon: Maróczy Bind',
                subtitle: 'Clamp down on d5 forever with 5.c4 to suffocate Black’s queenside counterplay.',
                moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'g6', 'c4', 'Bg7', 'Be3', 'Nf6', 'Nc3', 'O-O', 'Be2', 'd6', 'O-O', 'Bd7', 'Qd2'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Hyper-Accelerated Dragon (2...g6)',
                subtitle: 'Use the flexible c4 clamp and Be3-Be2 setup to keep a lasting space edge.',
                moves: ['e4', 'c5', 'Nf3', 'g6', 'd4', 'cxd4', 'Nxd4', 'Bg7', 'c4', 'Nc6', 'Be3', 'Nf6', 'Nc3', 'O-O', 'Be2', 'd6', 'O-O', 'Nxd4', 'Bxd4'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Dragon 9.O-O-O vs Central ...d5 Break',
                subtitle: 'Meet Black’s central counterstrike with sharp open-file tactics.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'Nc6', 'Qd2', 'O-O', 'O-O-O', 'd5', 'exd5', 'Nxd5', 'Nxc6'],
                startPly: 8,
                endPly: 20,
            },

            // Tier 3: Apprentice — Sveshnikov & Kalashnikov Battles
            {
                name: 'Sveshnikov Main Line (7.Bg5)',
                subtitle: 'Jump to b5, fight for the monster d5 outpost, and challenge Black’s pawn structure.',
                moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5', 'Nd5', 'Be7', 'Bxf6'],
                startPly: 6,
                endPly: 18,
            },
            {
                name: 'Sveshnikov Positional (7.Nd5)',
                subtitle: 'Establish an unshakeable queenside majority and squeeze Black’s dark squares.',
                moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Nd5', 'Nxd5', 'exd5', 'Nb8', 'c4', 'Be7', 'Bd3', 'O-O'],
                startPly: 6,
                endPly: 18,
            },
            {
                name: 'Kalashnikov Sicilian (4...e5 5.Nb5 d6)',
                subtitle: 'Punish Black’s delayed ...Nf6 with the c4 Maróczy clamp and rapid development.',
                moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'e5', 'Nb5', 'd6', 'c4', 'Be7', 'N1c3', 'a6', 'Na3', 'f5', 'exf5', 'Bxf5', 'Bd3'],
                startPly: 6,
                endPly: 18,
            },
            {
                name: 'Sveshnikov 9.Bxf6 gxf6: Fighting ...f5',
                subtitle: 'Shatter Black’s kingside pawns and anchor your knight on d5.',
                moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5', 'Bxf6', 'gxf6', 'Nd5', 'f5', 'c3'],
                startPly: 8,
                endPly: 20,
            },

            // Tier 4: Adept — Kan, Scheveningen & Paulsen Structures
            {
                name: 'Sicilian Kan (4...a6): Maróczy Clamp',
                subtitle: 'Lock down the centre with 5.c4 and leave Black cramped on the queenside.',
                moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'a6', 'c4', 'Nf6', 'Nc3', 'Bb4', 'Bd3', 'Nc6', 'Nxc6', 'dxc6', 'O-O', 'e5'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Sicilian Kan: Flexible Bd3 & Qe2',
                subtitle: 'Build a smooth attacking formation aiming straight at Black’s kingside.',
                moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'a6', 'Bd3', 'Nf6', 'O-O', 'Qc7', 'Qe2', 'd6', 'c4', 'g6', 'Nc3', 'Bg7'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Scheveningen: Keres Attack (6.g4)',
                subtitle: 'Strike immediately on the kingside before Black can organize ...Be7 and ...O-O.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e6', 'g4', 'h6', 'h4', 'Nc6', 'Rg1', 'd5', 'Bb5', 'Bd7', 'exd5'],
                startPly: 6,
                endPly: 18,
            },
            {
                name: 'Scheveningen: Classical 6.Be2 & f4',
                subtitle: 'Combine solid development with a dangerous kingside pawn storm via f4-Qe1-Qg3.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e6', 'Be2', 'Be7', 'O-O', 'O-O', 'f4', 'Nc6', 'Be3', 'Bd7', 'Qe1'],
                startPly: 6,
                endPly: 18,
            },

            // Tier 5: Graduate — Sharp Gambits & Aggressive Weapons
            {
                name: 'Smith-Morra Gambit (3.c3)',
                subtitle: 'Sacrifice a pawn for explosive piece development and open c- and d-files.',
                moves: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3', 'Nxc3', 'Nc6', 'Nf3', 'd6', 'Bc4', 'e6', 'O-O', 'Nf6', 'Qe2', 'Be7', 'Rd1', 'e5'],
                startPly: 0,
                endPly: 14,
            },
            {
                name: 'Grand Prix Attack (2.Nc3 & 3.f4)',
                subtitle: 'Bypass Sicilian theory and build a direct kingside mating attack.',
                moves: ['e4', 'c5', 'Nc3', 'Nc6', 'f4', 'g6', 'Nf3', 'Bg7', 'Bb5', 'Nd4', 'O-O', 'Nxb5', 'Nxb5', 'd5', 'exd5', 'a6', 'Nc3', 'Nf6'],
                startPly: 0,
                endPly: 14,
            },
            {
                name: 'Fischer-Sozin Attack (6.Bc4)',
                subtitle: 'Aim your bishop directly at e6 and f7 like Bobby Fischer.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'Nc6', 'Bc4', 'e6', 'Bb3', 'Be7', 'Be3', 'O-O', 'Qe2', 'a6', 'O-O-O'],
                startPly: 6,
                endPly: 18,
            },
            {
                name: 'Early e5 Advance vs 4...Nf6 & Bb4',
                subtitle: 'Punish Black’s kingside pin with e5, Bd2, and Qg4 attacking g7.',
                moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'Bb4', 'e5', 'Nd5', 'Bd2', 'Nxc3', 'bxc3', 'Be7', 'Qg4', 'O-O'],
                startPly: 6,
                endPly: 17,
            },

            // Tier 6: Expert — Najdorf English Attack & Modern 6th Moves
            {
                name: 'Najdorf English Attack (6.Be3 e5)',
                subtitle: 'Control d5 and launch a blistering kingside storm with f3, Qd2, and O-O-O.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6', 'f3', 'Be7', 'Qd2', 'O-O', 'O-O-O'],
                startPly: 8,
                endPly: 18,
            },
            {
                name: 'English Attack vs 6...e6 (g4 Storm)',
                subtitle: 'Meet Black’s solid ...e6 and ...b5 with rapid g4 kingside aggression.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e6', 'f3', 'b5', 'Qd2', 'Nbd7', 'g4', 'h6', 'O-O-O'],
                startPly: 8,
                endPly: 18,
            },
            {
                name: 'Karpov / Opocensky Najdorf (6.Be2 e5)',
                subtitle: 'Play a clean positional masterpiece targeting the hole on d5.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be2', 'e5', 'Nb3', 'Be7', 'O-O', 'O-O', 'Be3', 'Be6', 'Qd2'],
                startPly: 8,
                endPly: 18,
            },
            {
                name: 'Adams Attack (6.h3) vs Najdorf',
                subtitle: 'Use the modern GM weapon 6.h3 to prepare g4 and dominate the kingside.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'h3', 'e5', 'Nde2', 'Be7', 'g4', 'O-O', 'Bg2', 'b5', 'O-O', 'Bb7'],
                startPly: 8,
                endPly: 19,
            },

            // Tier 7: Master — Sharpest Najdorf 6.Bg5 Theory
            {
                name: 'Poisoned Pawn Variation (7...Qb6)',
                subtitle: 'Sacrifice the b2 pawn for raging initiative and central breakthrough with f5.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5', 'e6', 'f4', 'Qb6', 'Qd2', 'Qxb2', 'Rb1', 'Qa3', 'f5', 'Nc6'],
                startPly: 8,
                endPly: 19,
            },
            {
                name: 'Polugaevsky Variation (7...b5)',
                subtitle: 'Punish Black’s ambitious ...b5 with the forcing central thrust 8.e5!',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5', 'e6', 'f4', 'b5', 'e5', 'dxe5', 'fxe5', 'Qc7', 'Qe2', 'Nfd7'],
                startPly: 8,
                endPly: 19,
            },
            {
                name: 'Najdorf 6.Bg5 Main 8...h6 9.Bh4',
                subtitle: 'Keep the pin alive on the h4–d8 diagonal and prepare O-O-O.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5', 'e6', 'f4', 'Be7', 'Qf3', 'h6', 'Bh4', 'Qc7', 'O-O-O', 'Nbd7'],
                startPly: 8,
                endPly: 19,
            },
            {
                name: 'Najdorf 6.Bg5 Nbd7: Rapid Attack',
                subtitle: 'Outpace Black’s queenside ...b5 and ...Bb7 with Qf3, O-O-O, and Bd3.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5', 'Nbd7', 'f4', 'Qc7', 'Qf3', 'b5', 'O-O-O', 'Bb7', 'Bd3', 'e6'],
                startPly: 8,
                endPly: 19,
            },

            // Tier 8: Grandmaster — Tricky Sidelines & Concrete Punishments
            {
                name: 'Sicilian Four Knights (4...Nf6 5.Nc3 e6)',
                subtitle: 'Use Ndb5 and a3 to seize the bishop pair and central dark squares.',
                moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e6', 'Ndb5', 'Bb4', 'a3', 'Bxc3+', 'Nxc3', 'd5', 'exd5', 'exd5', 'Bd3'],
                startPly: 6,
                endPly: 18,
            },
            {
                name: 'Sicilian Pin Variation (5...Bb4)',
                subtitle: 'Exploit Black’s weakened dark squares with e5 and the sharp Qg4!',
                moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'Bb4', 'e5', 'Nd5', 'Qg4', 'g6', 'a3', 'Bxc3+', 'bxc3', 'Qc7'],
                startPly: 6,
                endPly: 17,
            },
            {
                name: "O'Kelly Sicilian (2...a6): Maróczy Punish",
                subtitle: 'Skip 3.d4? traps and take the whole centre cleanly with 3.c4!',
                moves: ['e4', 'c5', 'Nf3', 'a6', 'c4', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'e5', 'Nf5', 'd6', 'Ne3', 'Nf6', 'Nc3', 'Be7', 'Be2', 'O-O'],
                startPly: 2,
                endPly: 16,
            },
            {
                name: 'Nimzowitsch Sicilian (2...Nf6): 3.e5 Nd5',
                subtitle: 'Drive the knight around and win central space with Nc3 and d4.',
                moves: ['e4', 'c5', 'Nf3', 'Nf6', 'e5', 'Nd5', 'Nc3', 'e6', 'Nxd5', 'exd5', 'd4', 'Nc6', 'dxc5', 'Bxc5', 'Qxd5', 'Qb6', 'Bc4', 'Bxf2+'],
                startPly: 2,
                endPly: 17,
            },

            // Tier 9: Legend — Deep Super-GM Blueprints
            {
                name: 'Legend Najdorf: Full Kingside Breakthrough',
                subtitle: 'Execute the complete g4-Bxf6-g5-f5 pawn storm straight into Black’s king.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5', 'e6', 'f4', 'Be7', 'Qf3', 'Qc7', 'O-O-O', 'Nbd7', 'g4', 'b5', 'Bxf6', 'Nxf6', 'g5', 'Nd7', 'f5'],
                startPly: 14,
                endPly: 24,
            },
            {
                name: 'Legend Dragon: Yugoslav h4-h5 Assault',
                subtitle: 'Coordinate Bb3, O-O-O, and h4 to tear open the h-file against ...Rc8 and ...Ne5.',
                moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6', 'Bc4', 'Bd7', 'O-O-O', 'Rc8', 'Bb3', 'Ne5', 'h4', 'h5'],
                startPly: 12,
                endPly: 23,
            },
            {
                name: 'Legend Sveshnikov: 9.Nd5 Outpost Domination',
                subtitle: 'Master the grandmaster positional squeeze with c3, Nc2, and d5 control.',
                moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5', 'Nd5', 'Be7', 'Bxf6', 'Bxf6', 'c3', 'O-O', 'Nc2', 'Bg5'],
                startPly: 12,
                endPly: 23,
            },
            {
                name: 'Legend Taimanov: English Attack Endgame Squeeze',
                subtitle: 'Combine f3, Nb3, and Kb1 prophylaxis before launching the winning kingside attack.',
                moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nc6', 'Nc3', 'Qc7', 'Be3', 'a6', 'Qd2', 'Nf6', 'O-O-O', 'Bb4', 'f3', 'Ne5', 'Nb3', 'b5', 'Kb1', 'Be7'],
                startPly: 10,
                endPly: 21,
            },
        ],
    },

    // ════════════════════════════════════════════════════════════════════
    // 2. ITALIAN GAME — Progressive multi-tier book chapters
    // ════════════════════════════════════════════════════════════════════
    {
        match: /italian|bishop/i,
        lines: [
            // Tier 0: Starter
            {
                name: 'Giuoco Pianissimo: Solid Core',
                subtitle: 'Develop smoothly with Bc4, c3, d3, and O-O before striking in the centre.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Bb3', 'Ba7', 'h3'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Two Knights: Knight Attack (Ng5)',
                subtitle: 'Put immediate pressure on f7 against 3...Nf6 and seize the initiative.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5', 'Bb5+', 'c6', 'dxc6', 'bxc6', 'Be2', 'h6', 'Nf3'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Classical d4 Center Break',
                subtitle: 'Challenge Black’s centre immediately with c3 and d4 for open diagonals.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4', 'cxd4', 'Bb4+', 'Bd2', 'Bxd2+', 'Nbxd2', 'd5', 'exd5'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Evans Gambit: Rapid Attack',
                subtitle: 'Sacrifice the b-pawn for explosive development and central domination.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'c3', 'Ba5', 'd4', 'exd4', 'O-O', 'd6', 'cxd4', 'Bb6', 'Nc3'],
                startPly: 4,
                endPly: 16,
            },
            // Tier 1: Beginner
            {
                name: 'Fried Liver / Polerio Defense (5...Na5)',
                subtitle: 'Navigate Black’s active pawn sacrifice cleanly with Qf3 and d3.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5', 'Bb5+', 'c6', 'dxc6', 'bxc6', 'Qf3', 'Be7', 'Bd3', 'O-O'],
                startPly: 6,
                endPly: 17,
            },
            {
                name: 'Modern Italian: Nbd2-f1-g3 Manoeuvre',
                subtitle: 'Route your queenside knight to the kingside like Kasparov and Carlsen.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'a6', 'a4', 'O-O', 'Re1', 'Ba7', 'h3', 'h6', 'Nbd2', 'Re8', 'Nf1'],
                startPly: 8,
                endPly: 20,
            },
            {
                name: 'Hungarian Defense (3...Be7): Space Squeeze',
                subtitle: 'Punish Black’s passive bishop with an early d4 push.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Be7', 'd4', 'exd4', 'c3', 'Nf6', 'e5', 'Ne4', 'Bd5', 'Nc5', 'cxd4', 'Ne6', 'O-O'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Italian Four Knights (4.Nc3)',
                subtitle: 'Develop all four minor pieces harmoniously and target d5.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Nc3', 'Bc5', 'd3', 'd6', 'Bg5', 'h6', 'Bh4', 'Be6', 'Bb5', 'O-O', 'O-O'],
                startPly: 4,
                endPly: 16,
            },
            // Tier 2: Novice
            {
                name: 'Greco Attack (4.c3 Nf6 5.d4 exd4 6.cxd4)',
                subtitle: 'Handle the sharpest tactical check 6...Bb4+ with 7.Nc3!',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4', 'cxd4', 'Bb4+', 'Nc3', 'Nxe4', 'O-O', 'Bxc3', 'd5', 'Bf6', 'Re1'],
                startPly: 6,
                endPly: 18,
            },
            {
                name: 'Anti-Fried Liver (4.d3 Be7 5.O-O)',
                subtitle: 'Avoid messy complications and play a rich strategic battle.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Be7', 'O-O', 'O-O', 'Re1', 'd6', 'a4', 'Be6', 'Bxe6', 'fxe6', 'c3', 'Qd7'],
                startPly: 6,
                endPly: 17,
            },
            {
                name: 'Evans Gambit Declined (4...Bb6)',
                subtitle: 'Gain effortless queenside space and central control with a4 and c3.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4', 'Bb6', 'a4', 'a6', 'Nc3', 'Nf6', 'Nd5', 'Nxd5', 'exd5', 'Nxb4', 'c3'],
                startPly: 6,
                endPly: 16,
            },
            {
                name: 'Giuoco Piano: Queenside Expansion (b4)',
                subtitle: 'Gain space on both flanks with c3, Bb3, and an ambitious b4 push.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'a6', 'O-O', 'd6', 'Bb3', 'Ba7', 'Nbd2', 'O-O', 'h3', 'h6', 'Re1', 'Re8', 'Nf1'],
                startPly: 8,
                endPly: 20,
            },
        ],
    },

    // ════════════════════════════════════════════════════════════════════
    // 3. RUY LOPEZ / SPANISH — Progressive multi-tier book chapters
    // ════════════════════════════════════════════════════════════════════
    {
        match: /ruy lopez|spanish/i,
        lines: [
            // Tier 0: Starter
            {
                name: 'Morphy Defense: Classical Setup',
                subtitle: 'Maintain diagonal pressure with Bb5, Ba4, O-O, and Re1.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Against Berlin Defense (3...Nf6)',
                subtitle: 'Handle the ultra-solid Berlin cleanly with O-O and d4.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4', 'd4', 'Nd6', 'Bxc6', 'dxc6', 'dxe5', 'Nf5', 'Qxd8+', 'Kxd8', 'Nc3'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Against Classical 3...Bc5',
                subtitle: 'Build a full pawn centre with c3 and d4 against Black’s active bishop.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Bc5', 'c3', 'Nf6', 'O-O', 'O-O', 'd4', 'Bb6', 'Bg5', 'h6', 'Bh4', 'd6', 'Re1'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Closed Spanish: c3 & d4 Breakthrough',
                subtitle: 'Complete the classic Spanish manoeuvre with Bb3, c3, h3, Bc2, and d4.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'O-O', 'c3', 'd6', 'h3', 'Na5', 'Bc2', 'c5', 'd4'],
                startPly: 8,
                endPly: 20,
            },
            // Tier 1: Beginner
            {
                name: 'Ruy Lopez Exchange Variation (4.Bxc6)',
                subtitle: 'Damage Black’s queenside pawn structure immediately and play for a winning endgame.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O', 'f6', 'd4', 'exd4', 'Nxd4', 'c5', 'Nb3', 'Qxd1', 'Rxd1'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Anti-Marshall (8.a4): Stopping ...d5',
                subtitle: 'Sidestep Black’s sharp Marshall Attack by seizing queenside space first.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'O-O', 'a4', 'Bb7', 'd3', 'd6', 'Nbd2'],
                startPly: 8,
                endPly: 18,
            },
            {
                name: 'Open Spanish (5...Nxe4): Active Center',
                subtitle: 'Recover the e4 pawn with a huge lead in development using d4 and Re1.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Nxe4', 'd4', 'b5', 'Bb3', 'd5', 'dxe5', 'Be6', 'c3', 'Be7', 'Nbd2'],
                startPly: 6,
                endPly: 18,
            },
            {
                name: 'Steinitz Deferred (3...a6 4.Ba4 d6)',
                subtitle: 'Build an imposing pawn centre with c3, d4, and h3.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'd6', 'O-O', 'Bd7', 'c3', 'Nf6', 'Re1', 'Be7', 'd4', 'O-O', 'Nbd2'],
                startPly: 4,
                endPly: 16,
            },
            // Tier 2: Novice
            {
                name: 'Anti-Berlin (4.d3): Keeping Queens On',
                subtitle: 'Avoid the dry Berlin endgame and play a rich strategic middlegame.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'd3', 'Bc5', 'c3', 'O-O', 'O-O', 'd6', 'h3', 'a6', 'Ba4', 'Ba7', 'Re1'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Chigorin Spanish: Nbd2-f1-g3 Plan',
                subtitle: 'Execute the signature Spanish knight tour toward f5.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3', 'Na5', 'Bc2', 'c5', 'd4', 'Qc7', 'Nbd2'],
                startPly: 10,
                endPly: 22,
            },
            {
                name: 'Breyer Defense (9...Nb8): Central Tension',
                subtitle: 'Maintain control against Black’s ultra-solid knight reroute to d7.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3', 'Nb8', 'd4', 'Nbd7', 'Nbd2'],
                startPly: 10,
                endPly: 20,
            },
            {
                name: 'Arkhangelsk Defense (5...b5 6.Bb3 Bb7)',
                subtitle: 'Meet Black’s aggressive light-squared bishop with d3, c3, and Nbd2.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'b5', 'Bb3', 'Bb7', 'd3', 'Bc5', 'Nc3', 'd6', 'a4', 'b4', 'Nd5'],
                startPly: 6,
                endPly: 18,
            },
        ],
    },

    // ════════════════════════════════════════════════════════════════════
    // 4. FRENCH DEFENSE — Progressive multi-tier book chapters
    // ════════════════════════════════════════════════════════════════════
    {
        match: /french/i,
        lines: [
            // Tier 0: Starter
            {
                name: 'Classical French: Space & e5 Bind',
                subtitle: 'Build a strong central pawn chain and launch kingside pressure.',
                moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'e5', 'Nfd7', 'f4', 'c5', 'Nf3', 'Nc6', 'Be3', 'Qb6', 'Na4', 'Qa5+', 'c3'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Advance Variation: Pawn Chain Battle',
                subtitle: 'Lock the centre early with 3.e5 and defend d4 solidly with c3.',
                moves: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3', 'Nc6', 'Nf3', 'Qb6', 'a3', 'c4', 'Nbd2', 'Na5', 'Be2', 'Bd7', 'O-O'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Winawer Variation: Dark-Square Attack',
                subtitle: 'Answer 3...Bb4 cleanly with e5, a3, and sharp kingside play via Qg4.',
                moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4', 'e5', 'c5', 'a3', 'Bxc3+', 'bxc3', 'Ne7', 'Qg4', 'O-O', 'Bd3', 'Nbc6', 'Nf3'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Tarrasch Variation: Clean Development',
                subtitle: 'Avoid the Winawer pin with 3.Nd2 and fight for active piece squares.',
                moves: ['e4', 'e6', 'd4', 'd5', 'Nd2', 'c5', 'exd5', 'exd5', 'Ngf3', 'Nc6', 'Bb5', 'Bd6', 'O-O', 'Nge7', 'dxc5', 'Bxc5', 'Nb3'],
                startPly: 4,
                endPly: 16,
            },
            // Tier 1: Beginner
            {
                name: 'Exchange French: Active Piece Play',
                subtitle: 'Open the e-file cleanly and develop with tempo using Bd3, Nf3, and Bg5.',
                moves: ['e4', 'e6', 'd4', 'd5', 'exd5', 'exd5', 'Nf3', 'Nf6', 'Bd3', 'Bd6', 'O-O', 'O-O', 'Bg5', 'Bg4', 'Nbd2', 'Nbd7', 'c3'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Rubinstein French (3...dxe4): Space Lead',
                subtitle: 'Recapture on e4 and deploy your pieces aggressively toward the kingside.',
                moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nd7', 'Nf3', 'Ngf6', 'Nxf6+', 'Nxf6', 'Bd3', 'Be7', 'O-O', 'O-O', 'Qe2'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Tarrasch vs 3...Nf6 (4.e5 Nfd7)',
                subtitle: 'Reinforce d4 with c3 and build a rock-solid kingside attack.',
                moves: ['e4', 'e6', 'd4', 'd5', 'Nd2', 'Nf6', 'e5', 'Nfd7', 'Bd3', 'c5', 'c3', 'Nc6', 'Ne2', 'cxd4', 'cxd4', 'f6', 'exf6', 'Nxf6'],
                startPly: 4,
                endPly: 17,
            },
            {
                name: 'Classical Burn Variation (4.Bg5 dxe4)',
                subtitle: 'Use the Bg5 pin to seize space and keep Black’s pieces tangled.',
                moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'Bg5', 'dxe4', 'Nxe4', 'Be7', 'Bxf6', 'Bxf6', 'Nf3', 'O-O', 'Qd2', 'Nd7', 'O-O-O'],
                startPly: 4,
                endPly: 16,
            },
        ],
    },

    // ════════════════════════════════════════════════════════════════════
    // 5. CARO-KANN DEFENSE — Progressive multi-tier book chapters
    // ════════════════════════════════════════════════════════════════════
    {
        match: /caro/i,
        lines: [
            // Tier 0: Starter
            {
                name: 'Classical Caro-Kann: Space & Initiative',
                subtitle: 'Trade on e4, challenge the f5 bishop with Ng3, and push h4-h5.',
                moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5', 'Ng3', 'Bg6', 'h4', 'h6', 'Nf3', 'Nd7', 'h5', 'Bh7', 'Bd3'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Advance Variation: Short System',
                subtitle: 'Grab central space with 3.e5 and control d4 smoothly.',
                moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'Nf3', 'e6', 'Be2', 'c5', 'Be3', 'cxd4', 'Nxd4', 'Ne7', 'Nd2', 'Nbc6'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Exchange Variation: Carlsbad Structure',
                subtitle: 'Open the e-file and target the queenside with Bd3 and Bf4.',
                moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'Bd3', 'Nc6', 'c3', 'Nf6', 'Bf4', 'Bg4', 'Qb3', 'Qd7', 'Nd2', 'e6'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Two Knights Attack: Active Pieces',
                subtitle: 'Gain the bishop pair and rapid development against 3...Bg4.',
                moves: ['e4', 'c6', 'Nc3', 'd5', 'Nf3', 'Bg4', 'h3', 'Bxf3', 'Qxf3', 'e6', 'd4', 'Nf6', 'Bd3', 'dxe4', 'Nxe4', 'Nxe4', 'Qxe4'],
                startPly: 4,
                endPly: 16,
            },
            // Tier 1: Beginner
            {
                name: 'Advance Tal Variation (4.h4)',
                subtitle: 'Launch an immediate kingside attack to trap or harass Black’s f5 bishop.',
                moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'h4', 'h5', 'Bg5', 'Qb6', 'Bd3', 'Bxd3', 'Qxd3', 'e6', 'Nd2', 'c5', 'c4'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Panov-Botvinnik Attack (4.c4)',
                subtitle: 'Create sharp isolated-queen-pawn play with huge piece activity.',
                moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'c4', 'Nf6', 'Nc3', 'e6', 'Nf3', 'Bb4', 'cxd5', 'Nxd5', 'Qc2', 'Nc6', 'Bd3'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Fantasy Variation (3.f3)',
                subtitle: 'Reinforce e4 with f3 to build a massive pawn centre.',
                moves: ['e4', 'c6', 'd4', 'd5', 'f3', 'dxe4', 'fxe4', 'e5', 'Nf3', 'Bg4', 'Bc4', 'Nd7', 'O-O', 'Ngf6', 'c3', 'Bd6', 'Nbd2'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Karpov Variation (4...Nd7): Queenside Castle',
                subtitle: 'Meet Black’s solid ...Nd7 with Ng5/Bc4 pressure and rapid castling.',
                moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nd7', 'Nf3', 'Ngf6', 'Nxf6+', 'Nxf6', 'Bc4', 'Bf5', 'O-O', 'e6', 'Re1'],
                startPly: 4,
                endPly: 16,
            },
        ],
    },

    // ════════════════════════════════════════════════════════════════════
    // 6. SCANDINAVIAN DEFENSE — Progressive multi-tier book chapters
    // ════════════════════════════════════════════════════════════════════
    {
        match: /scandinavian/i,
        lines: [
            {
                name: 'Main Line 3...Qa5: Tempo & Development',
                subtitle: 'Develop rapidly against the early queen sortie with Nc3, d4, and Bc4.',
                moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'Bf5', 'Bc4', 'e6', 'Bd2', 'c6', 'Qe2', 'Bb4', 'O-O-O'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Modern 2...Nf6: Active Central Space',
                subtitle: 'Build a strong pawn centre with d4 and c4 when Black delays recapturing.',
                moves: ['e4', 'd5', 'exd5', 'Nf6', 'd4', 'Nxd5', 'Nf3', 'g6', 'Be2', 'Bg7', 'O-O', 'O-O', 'c4', 'Nb6', 'Nc3', 'Nc6'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Against 3...Qd6: Rapid Mobilization',
                subtitle: 'Keep the initiative with d4, Nf3, and harmonious kingside development.',
                moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qd6', 'd4', 'Nf6', 'Nf3', 'a6', 'g3', 'Bg4', 'Bg2', 'Nc6', 'O-O', 'O-O-O'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Against 3...Qd8: Space & Attack',
                subtitle: 'Convert your lead in development into a lasting queenside-castled attack.',
                moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qd8', 'd4', 'Nf6', 'Nf3', 'Bg4', 'h3', 'Bxf3', 'Qxf3', 'c6', 'Be3', 'e6', 'O-O-O'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Main 3...Qa5: Leonhardt Gambit Idea (4.b4)',
                subtitle: 'Gain extra tempo against Black’s queen and open lines for your rooks.',
                moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'c6', 'Nf3', 'Nf6', 'Bc4', 'Bf5', 'Ne5', 'e6', 'g4', 'Bg6', 'h4'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Modern 2...Nf6: 3.c4 Holding the Pawn',
                subtitle: 'Challenge Black’s ...c6 gambit with solid central development.',
                moves: ['e4', 'd5', 'exd5', 'Nf6', 'd4', 'Bg4', 'f3', 'Bf5', 'c4', 'e6', 'Nc3', 'exd5', 'g4', 'Be6', 'g5', 'Nfd7', 'cxd5'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Against 3...Qd6: Nb5 & Bf4 Squeeze',
                subtitle: 'Target c7 and harass Black’s exposed queen in the centre.',
                moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qd6', 'd4', 'Nf6', 'Nf3', 'c6', 'Ne5', 'Nbd7', 'Bf4', 'Nxe5', 'Bxe5', 'Qb4', 'Qd2'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Classical 3...Qa5: Ne5 Outpost Attack',
                subtitle: 'Plant a monster knight on e5 and launch a direct kingside pawn storm.',
                moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'c6', 'Bc4', 'Bf5', 'Bd2', 'e6', 'Ne5', 'Bb4', 'a3', 'Bxc3', 'Bxc3'],
                startPly: 6,
                endPly: 18,
            },
        ],
    },

    // ════════════════════════════════════════════════════════════════════
    // 7. QUEEN'S GAMBIT / SLAV — Progressive multi-tier book chapters
    // ════════════════════════════════════════════════════════════════════
    {
        match: /queen'?s gambit|slav/i,
        lines: [
            {
                name: "Queen's Gambit Declined: Pin & Pressure",
                subtitle: 'Press Black’s centre with c4, Nc3, and the classic Bg5 pin.',
                moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'h6', 'Bh4', 'b6', 'Rc1', 'Bb7'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Against Slav Defense (2...c6)',
                subtitle: 'Develop actively with Nf3, Nc3, and a4 to reclaim c4 with advantage.',
                moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'a4', 'Bf5', 'e3', 'e6', 'Bxc4', 'Bb4', 'O-O', 'O-O'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: "Queen's Gambit Accepted: Central Lead",
                subtitle: 'Win back the c4 pawn effortlessly while gaining rapid piece development.',
                moves: ['d4', 'd5', 'c4', 'dxc4', 'Nf3', 'Nf6', 'e3', 'e6', 'Bxc4', 'c5', 'O-O', 'a6', 'Qe2', 'b5', 'Bb3', 'Bb7'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Exchange QGD: Minority Attack Setup',
                subtitle: 'Clarify the centre early with cxd5 and prepare a queenside minority attack.',
                moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'cxd5', 'exd5', 'Bg5', 'Be7', 'e3', 'c6', 'Bd3', 'Nbd7', 'Qc2', 'O-O', 'Nf3'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Semi-Slav: Meran & Central Fight',
                subtitle: 'Control e4 and launch an active central plan against Black’s triangle setup.',
                moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'e6', 'e3', 'Nbd7', 'Bd3', 'dxc4', 'Bxc4', 'b5', 'Bd3', 'Bb7', 'O-O'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'QGD Ragozin (4...Bb4): Dark-Square Pressure',
                subtitle: 'Neutralize Black’s pin with Qa4+ and cxd5.',
                moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3', 'Bb4', 'Bg5', 'h6', 'Bxf6', 'Qxf6', 'e3', 'O-O', 'Rc1', 'c6', 'Bd3'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Tarrasch Defense (3...c5): Isolated Pawn Siege',
                subtitle: 'Blockade Black’s d5 pawn with g3, Bg2, and O-O.',
                moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'c5', 'cxd5', 'exd5', 'Nf3', 'Nc6', 'g3', 'Nf6', 'Bg2', 'Be7', 'O-O', 'O-O', 'Bg5'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'QGD Bf4 System (5.Bf4): Modern GM Weapon',
                subtitle: 'Develop the dark-squared bishop cleanly to f4 and pressure c7.',
                moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3', 'Be7', 'Bf4', 'O-O', 'e3', 'c5', 'dxc5', 'Bxc5', 'Qc2', 'Nc6', 'a3'],
                startPly: 4,
                endPly: 16,
            },
        ],
    },

    // ════════════════════════════════════════════════════════════════════
    // 8. LONDON SYSTEM — Progressive multi-tier book chapters
    // ════════════════════════════════════════════════════════════════════
    {
        match: /london/i,
        lines: [
            {
                name: 'Classical London vs ...c5',
                subtitle: 'Build the rock-solid d4-e3-c3 pyramid and claim the e5 outpost.',
                moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'e6', 'Nf3', 'c5', 'c3', 'Nc6', 'Nbd2', 'Bd6', 'Bg3', 'O-O', 'Bd3', 'b6', 'Ne5'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'London vs King’s Indian Setup',
                subtitle: 'Neutralize Black’s fianchetto bishop cleanly with e3, Nf3, Be2, and h3.',
                moves: ['d4', 'Nf6', 'Bf4', 'g6', 'e3', 'Bg7', 'Nf3', 'O-O', 'Be2', 'd6', 'h3', 'c5', 'c3', 'Nc6', 'O-O', 'b6'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'London vs ...Bd6 Trade: Opening the h-file',
                subtitle: 'Tuck your bishop on g3 so ...Bxg3 hxg3 opens the h-file for your rook.',
                moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'c5', 'c3', 'Nc6', 'Nd2', 'e6', 'Ngf3', 'Bd6', 'Bg3', 'O-O', 'Bd3', 'Qe7'],
                startPly: 2,
                endPly: 14,
            },
            {
                name: 'London Attacking Plan: Ne5 & f4',
                subtitle: 'Plant your knight on e5 and back it up with f4 for a direct kingside attack.',
                moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'c5', 'Nf3', 'Nc6', 'Nbd2', 'e6', 'c3', 'Bd6', 'Bg3', 'O-O', 'Bd3', 'Qe7', 'Ne5', 'Nd7', 'f4'],
                startPly: 6,
                endPly: 18,
            },
            {
                name: 'Jobava London (2.Nc3 & 3.Bf4)',
                subtitle: 'Threaten Nb5 against c7 and launch an ultra-dynamic attack.',
                moves: ['d4', 'd5', 'Nc3', 'Nf6', 'Bf4', 'e6', 'Nb5', 'Na6', 'e3', 'Be7', 'Nf3', 'O-O', 'Be2', 'c6', 'Nc3', 'Nc7', 'O-O'],
                startPly: 0,
                endPly: 14,
            },
            {
                name: 'London vs Early ...Qb6',
                subtitle: 'Defend b2 calmly with Qb3 or Nc3 and punish Black’s early queen sortie.',
                moves: ['d4', 'd5', 'Bf4', 'c5', 'e3', 'Nc6', 'c3', 'Qb6', 'Qb3', 'c4', 'Qc2', 'Bf5', 'Qc1', 'e6', 'Nd2', 'Nf6', 'Ngf3'],
                startPly: 2,
                endPly: 15,
            },
            {
                name: 'London vs ...Bf5 Symmetry: Breaking with c4',
                subtitle: 'Shatter Black’s copycat setup with an energetic c4 and Qb3.',
                moves: ['d4', 'd5', 'Bf4', 'Bf5', 'e3', 'e6', 'c4', 'Nf6', 'Nc3', 'Bb4', 'Qb3', 'c5', 'Nf3', 'O-O', 'dxc5', 'Nc6', 'Be2'],
                startPly: 2,
                endPly: 15,
            },
            {
                name: 'London Queenside Castle Attack (Qd2 & O-O-O)',
                subtitle: 'Aim directly at Black’s castled king with h4-h5 against ...g6.',
                moves: ['d4', 'Nf6', 'Bf4', 'g6', 'Nc3', 'd5', 'Qd2', 'Bg7', 'Bh6', 'O-O', 'h4', 'c5', 'Bxg7', 'Kxg7', 'e3', 'Nc6', 'O-O-O'],
                startPly: 4,
                endPly: 16,
            },
        ],
    },

    // ════════════════════════════════════════════════════════════════════
    // 9. KING'S INDIAN / MODERN / PIRC / BENONI
    // ════════════════════════════════════════════════════════════════════
    {
        match: /indian|modern|pirc|benoni/i,
        lines: [
            {
                name: "Classical King's Indian: Mar del Plata",
                subtitle: 'Claim the broad centre and prepare queenside counterplay after d5.',
                moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6', 'd5', 'Ne7'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Sämisch Attack (5.f3): Solid Fortress',
                subtitle: 'Reinforce e4 with f3 and launch a sharp opposite-sides castling battle.',
                moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f3', 'O-O', 'Be3', 'e5', 'd5', 'Nh5', 'Qd2', 'f5', 'O-O-O'],
                startPly: 2,
                endPly: 14,
            },
            {
                name: 'Pirc Defense: Austrian Attack',
                subtitle: 'Build an ambitious e4-d4-f4 pawn roller against Black’s hypermodern setup.',
                moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'f4', 'Bg7', 'Nf3', 'O-O', 'Bd3', 'Na6', 'O-O', 'c5', 'd5', 'Nc7'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Benoni Counterplay (...c5): Central Space',
                subtitle: 'Seize space with d5 and e4 when Black challenges your d4 pawn early.',
                moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'e6', 'Nc3', 'exd5', 'cxd5', 'd6', 'e4', 'g6', 'Nf3', 'Bg7', 'Be2', 'O-O', 'O-O'],
                startPly: 2,
                endPly: 14,
            },
            {
                name: 'Four Pawns Attack (5.f4)',
                subtitle: 'Seize maximum central territory and blast open the centre before Black castles.',
                moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f4', 'O-O', 'Nf3', 'c5', 'd5', 'e6', 'Be2', 'exd5', 'cxd5'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Fianchetto King’s Indian (g3 & Bg2)',
                subtitle: 'Neutralize Black’s g7 bishop cleanly and pressure the queenside.',
                moves: ['d4', 'Nf6', 'c4', 'g6', 'Nf3', 'Bg7', 'g3', 'O-O', 'Bg2', 'd6', 'O-O', 'Nc6', 'Nc3', 'a6', 'h3', 'Rb8', 'Be3'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Pirc 150 Attack (Be3, Qd2, O-O-O)',
                subtitle: 'Trade off Black’s key g7 defender with Bh6 and storm the kingside.',
                moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'Qd2', 'O-O', 'O-O-O', 'c6', 'Bh6', 'b5', 'f3', 'Qa5', 'Kb1'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Nimzo-Indian Classical (4.Qc2)',
                subtitle: 'Avoid doubled c-pawns and claim the bishop pair with a3 and e4.',
                moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'Qc2', 'O-O', 'a3', 'Bxc3+', 'Qxc3', 'b6', 'Bg5', 'Bb7', 'e3', 'd6', 'Ne2'],
                startPly: 4,
                endPly: 16,
            },
        ],
    },

    // ════════════════════════════════════════════════════════════════════
    // 10. VIENNA GAME
    // ════════════════════════════════════════════════════════════════════
    {
        match: /vienna/i,
        lines: [
            {
                name: 'Vienna Gambit (3.f4): Central Strike',
                subtitle: 'Challenge Black’s e5 pawn aggressively while keeping rapid development.',
                moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4', 'Nf3', 'Be7', 'd4', 'O-O', 'Bd3', 'f5', 'exf6', 'Nxf6', 'O-O'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Vienna Copycat Trap (3.Bc4 Nxe4)',
                subtitle: 'Punish greedy captures on e4 with the forcing Qh5 attack.',
                moves: ['e4', 'e5', 'Nc3', 'Nf6', 'Bc4', 'Nxe4', 'Qh5', 'Nd6', 'Bb3', 'Nc6', 'Nb5', 'g6', 'Qf3', 'f5', 'Qd5', 'Qe7'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Against 2...Nc6: Active Bc4 & f4',
                subtitle: 'Build a kingside attack cleanly when Black mirrors your knight.',
                moves: ['e4', 'e5', 'Nc3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Bc5', 'f4', 'd6', 'Nf3', 'Bg4', 'h3', 'Bxf3', 'Qxf3'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Vienna Four Knights: Pressure on e5',
                subtitle: 'Transition cleanly into a strong positional squeeze with Bb5 and d3.',
                moves: ['e4', 'e5', 'Nc3', 'Nf6', 'Nf3', 'Nc6', 'Bb5', 'Bb4', 'O-O', 'O-O', 'd3', 'd6', 'Bg5', 'Bxc3', 'bxc3', 'Qe7'],
                startPly: 4,
                endPly: 15,
            },
            {
                name: 'Vienna Gambit Accepted (3...exf4): e5 Push',
                subtitle: 'Drive Black’s f6 knight away and dominate the entire centre.',
                moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'exf4', 'e5', 'Qe7', 'Qe2', 'Ng8', 'Nf3', 'd6', 'Nd5', 'Qd8', 'exd6+', 'Be6', 'Nxc7+'],
                startPly: 2,
                endPly: 15,
            },
            {
                name: 'Vienna vs 2...Bc5: Rapid Development',
                subtitle: 'Expand smoothly with Nf3, Bc4, and d3 toward a kingside attack.',
                moves: ['e4', 'e5', 'Nc3', 'Bc5', 'Nf3', 'd6', 'Na4', 'Bb6', 'Nxb6', 'axb6', 'd4', 'exd4', 'Qxd4', 'Nf6', 'Bg5', 'Nc6', 'Bb5'],
                startPly: 2,
                endPly: 15,
            },
            {
                name: 'Mieses Vienna (3.g3): Positional Fianchetto',
                subtitle: 'Control d5 quietly with Bg2, Nge2, and O-O before striking with d4.',
                moves: ['e4', 'e5', 'Nc3', 'Nf6', 'g3', 'd5', 'exd5', 'Nxd5', 'Bg2', 'Nxc3', 'bxc3', 'Bd6', 'Nf3', 'O-O', 'O-O', 'Nc6', 'd4'],
                startPly: 2,
                endPly: 15,
            },
            {
                name: 'Vienna Gambit Main Line: 5.Qf3',
                subtitle: 'Target Black’s centralized e4 knight immediately with Qf3 and d3.',
                moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4', 'Qf3', 'Nc6', 'Bb5', 'Nxc3', 'bxc3', 'Qh4+', 'g3', 'Qe4+', 'Qxe4'],
                startPly: 4,
                endPly: 16,
            },
        ],
    },

    // ════════════════════════════════════════════════════════════════════
    // 11. SCOTCH / FOUR KNIGHTS / PETROV / PHILIDOR
    // ════════════════════════════════════════════════════════════════════
    {
        match: /scotch|four knights|petrov|philidor/i,
        lines: [
            {
                name: 'Classical Scotch: Mieses Attack',
                subtitle: 'Open the centre on move 3 and push e5 to seize space and initiative.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nxc6', 'bxc6', 'e5', 'Qe7', 'Qe2', 'Nd5', 'c4', 'Ba6'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Scotch vs 4...Bc5: Active Pieces',
                subtitle: 'Support d4 cleanly with Be3 and c3 to build an imposing pawn centre.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Bc5', 'Be3', 'Qf6', 'c3', 'Nge7', 'Bc4', 'Ne5', 'Be2', 'Qg6', 'O-O'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Petrov Defense: Classical Counter',
                subtitle: 'Keep an edge against 2...Nf6 with Nxe5, Nf3, d4, and Bd3.',
                moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'd4', 'd5', 'Bd3', 'Nc6', 'O-O', 'Be7', 'c4', 'Nb4'],
                startPly: 0,
                endPly: 13,
            },
            {
                name: 'Four Knights Scotch: Open Play',
                subtitle: 'Break open the centre with d4 after developing both knights harmoniously.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'd4', 'exd4', 'Nxd4', 'Bb4', 'Nxc6', 'bxc6', 'Bd3', 'd5', 'exd5', 'cxd5', 'O-O'],
                startPly: 4,
                endPly: 16,
            },
            {
                name: 'Scotch Gambit (4.Bc4): Rapid Attack',
                subtitle: 'Keep the tension and develop with blistering tempo toward f7.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Bc4', 'Bc5', 'c3', 'Nf6', 'O-O', 'Nxe4', 'cxd4', 'd5', 'dxc5', 'dxc4', 'Qe2'],
                startPly: 2,
                endPly: 15,
            },
            {
                name: 'Petrov Steinitz Attack (3.d4)',
                subtitle: 'Claim space immediately with d4 and Bd3 against the Petrov.',
                moves: ['e4', 'e5', 'Nf3', 'Nf6', 'd4', 'Nxe4', 'Bd3', 'd5', 'Nxe5', 'Nd7', 'Nxd7', 'Bxd7', 'O-O', 'Qh4', 'c4', 'O-O-O', 'c5'],
                startPly: 2,
                endPly: 15,
            },
            {
                name: 'Philidor Defense (2...d6): Central Cramp',
                subtitle: 'Open the centre early with 3.d4 and dominate Black’s passive pieces.',
                moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nc3', 'Be7', 'Bf4', 'O-O', 'Qd2', 'Re8', 'O-O-O', 'Bf8', 'f3'],
                startPly: 2,
                endPly: 15,
            },
            {
                name: 'Scotch vs 4...Qh4: Punishing the Early Queen',
                subtitle: 'Defend e4 calmly with Nc3 and exploit Black’s exposed queen.',
                moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Qh4', 'Nc3', 'Bb4', 'Be2', 'Qxe4', 'Nb5', 'Bxc3+', 'bxc3', 'Kd8', 'O-O'],
                startPly: 4,
                endPly: 16,
            },
        ],
    },
];

export const DEFAULT_BOOK_LINES: RepertoireVariation[] = [
    {
        name: 'Classical Center Foundations',
        subtitle: 'Claim central space, develop both knights, and castle safely.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Bb3', 'Ba7'],
        startPly: 0,
        endPly: 13,
    },
    {
        name: 'Active Center Break (d4)',
        subtitle: 'Challenge the centre early to open diagonals for your bishops.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nxc6', 'bxc6', 'e5', 'Qe7', 'Qe2', 'Nd5', 'c4', 'Ba6'],
        startPly: 0,
        endPly: 13,
    },
    {
        name: 'Spanish Pressure (Bb5)',
        subtitle: 'Put lasting positional pressure on the defender of e5.',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O'],
        startPly: 0,
        endPly: 13,
    },
    {
        name: "Queen's Gambit Pressure (c4)",
        subtitle: 'Coordinate your minor pieces and fight for central dark squares.',
        moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'h6', 'Bh4', 'b6', 'Rc1', 'Bb7'],
        startPly: 0,
        endPly: 13,
    },
    {
        name: 'English Opening (1.c4): Flank Control',
        subtitle: 'Control d5 from the flank and fianchetto your light-squared bishop.',
        moves: ['c4', 'e5', 'Nc3', 'Nf6', 'g3', 'd5', 'cxd5', 'Nxd5', 'Bg2', 'Nb6', 'Nf3', 'Nc6', 'O-O', 'Be7', 'd3', 'O-O'],
        startPly: 0,
        endPly: 13,
    },
    {
        name: 'Réti Opening (1.Nf3): Hypermodern Setup',
        subtitle: 'Develop flexibly and strike at Black’s centre with c4 and b3.',
        moves: ['Nf3', 'd5', 'c4', 'e6', 'g3', 'Nf6', 'Bg2', 'Be7', 'O-O', 'O-O', 'b3', 'c5', 'Bb2', 'Nc6', 'e3', 'b6'],
        startPly: 0,
        endPly: 13,
    },
    {
        name: 'Catalan Opening: Long Diagonal Squeeze',
        subtitle: 'Combine Queen’s Gambit pressure with a powerful g2 bishop.',
        moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'Be7', 'Nf3', 'O-O', 'O-O', 'dxc4', 'Qc2', 'a6', 'Qxc4', 'b5', 'Qc2'],
        startPly: 2,
        endPly: 15,
    },
    {
        name: 'London Pyramid: Solid Attacking Setup',
        subtitle: 'Develop Bf4 before e3 and anchor a strong knight on e5.',
        moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'e6', 'Nf3', 'c5', 'c3', 'Nc6', 'Nbd2', 'Bd6', 'Bg3', 'O-O', 'Bd3', 'b6', 'Ne5'],
        startPly: 2,
        endPly: 15,
    },
];

export function getBookLinesForOpening(openingName: string): RepertoireVariation[] {
    for (const family of OPENING_BOOK_FAMILIES) {
        if (family.match.test(openingName)) {
            return family.lines;
        }
    }
    return DEFAULT_BOOK_LINES;
}

/**
 * Picks the 4 distinct Opening Book variations assigned to a specific tier (0..9),
 * ensuring Beginner never repeats Starter, Novice never repeats Beginner, and higher tiers
 * advance smoothly into deeper and sharper book chapters.
 */
export function getBookVariationsForTier(
    openingName: string,
    tierIdx: number
): RepertoireVariation[] {
    const lines = getBookLinesForOpening(openingName);
    const totalTiersInBank = Math.max(1, Math.floor(lines.length / 4));
    const chapterIdx = tierIdx % totalTiersInBank;
    const baseOffset = chapterIdx * 4;

    const result: RepertoireVariation[] = [];
    for (let i = 0; i < 4; i += 1) {
        result.push(lines[(baseOffset + i) % lines.length]);
    }
    return result;
}
