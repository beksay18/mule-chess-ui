import type { PieceColor } from './chess-engine';

export type McoCategoryId =
    | 'double-king-pawn'
    | 'semi-open'
    | 'double-queen-pawn'
    | 'other-queen-pawn'
    | 'indian'
    | 'flank';

export type OpeningStyleTag = 'Sharp' | 'Positional' | 'Solid' | 'Gambit' | 'Hypermodern';

export type McoEvalSymbol = '=' | '⩲' | '⩱' | '±' | '∓' | '∞' | '⩲/∞';

export interface McoCategoryMeta {
    id: McoCategoryId;
    roman: string;
    title: string;
    shortTitle: string;
    signature: string;
    description: string;
    accent: string;
}

export const MCO_CATEGORIES: McoCategoryMeta[] = [
    {
        id: 'double-king-pawn',
        roman: 'I',
        title: 'Double King Pawn',
        shortTitle: '1. e4 e5',
        signature: '1. e4 e5',
        description: 'Classical open games featuring rapid development, central tactics, and direct king attacks.',
        accent: '#ea580c',
    },
    {
        id: 'semi-open',
        roman: 'II',
        title: 'Semi-Open Games',
        shortTitle: 'Semi-Open (1. e4)',
        signature: '1. e4 (c5 / e6 / c6 / d5 / Nf6)',
        description: 'Asymmetrical counterattacking defenses against 1.e4 — from the Sicilian to the French and Caro-Kann.',
        accent: '#2563eb',
    },
    {
        id: 'double-queen-pawn',
        roman: 'III',
        title: 'Double Queen Pawn',
        shortTitle: '1. d4 d5',
        signature: '1. d4 d5 2. c4',
        description: 'Strategic central battles over the d5 square in the Queen’s Gambit, Slav, Semi-Slav, and Tarrasch.',
        accent: '#0d9488',
    },
    {
        id: 'other-queen-pawn',
        roman: 'IV',
        title: 'Other Queen Pawn',
        shortTitle: 'Other 1. d4',
        signature: '1. d4 (London / Dutch / Trompowsky)',
        description: 'Practical 1.d4 systems and dynamic counter-defenses outside the classical Queen’s Gambit.',
        accent: '#7c3aed',
    },
    {
        id: 'indian',
        roman: 'V',
        title: 'Indian Openings',
        shortTitle: 'Indian (1. d4 Nf6)',
        signature: '1. d4 Nf6 2. c4',
        description: 'Hypermodern piece control over the center: King’s Indian, Nimzo-Indian, Grünfeld, Catalan, and Benoni.',
        accent: '#059669',
    },
    {
        id: 'flank',
        roman: 'VI',
        title: 'Flank Openings',
        shortTitle: 'Flank (1. c4 / 1. Nf3)',
        signature: '1. c4 / 1. Nf3 / 1. f4 / 1. b3',
        description: 'Flexible wing openings that control central squares from the flanks and transpose into rich structures.',
        accent: '#d97706',
    },
];

export interface RepertoireVariation {
    name: string;
    subtitle: string;
    moves: string[];
    /** Optional starting ply (0-based) so advanced tiers start deeper in the theory */
    startPly?: number;
    /** Optional ending ply (0-based, inclusive) */
    endPly?: number;
    /** Standard ECO code for this variation (e.g., B90, C89, D37) */
    eco?: string;
    /** Classic MCO/BCO-style positional evaluation symbol */
    mcoEval?: McoEvalSymbol;
    /** Reference opening book source */
    bookSource?: 'MCO-15' | 'BCO' | 'MCO-15 · BCO';
    /** Exact chapter / page reference in MCO-15 and/or BCO (from the two shared PDFs) */
    bookRef?: string;
    /** Variation character tag */
    style?: 'Main Line' | 'Sharp' | 'Positional' | 'Solid' | 'Gambit' | 'Sideline';
    /** Concise coaching takeaway shown in Explorer & Lessons */
    keyIdea?: string;
}

export interface OpeningBookFamily {
    id: string;
    name: string;
    match: RegExp;
    category: McoCategoryId;
    ecoRange: string;
    /** Verified MCO-15 chapter & page range (Modern Chess Openings, 15th Ed.) */
    mcoRef?: string;
    /** Verified BCO chapter & page range (Batsford Chess Openings, Kasparov & Keene) */
    bcoRef?: string;
    signatureMoves: string;
    previewMoves: string[];
    recommendedFor: PieceColor | 'both';
    style: OpeningStyleTag;
    summary: string;
    whitePlan: string;
    blackPlan: string;
    typicalTrap: string;
    /** Ordered from Starter (tier 0) through Legend (tier 9), 4 distinct lessons per tier */
    lines: RepertoireVariation[];
}

export function getMcoEvalLabel(symbol?: McoEvalSymbol): string {
    switch (symbol) {
        case '=':
            return 'Equal';
        case '⩲':
            return 'White slightly better';
        case '⩱':
            return 'Black slightly better';
        case '±':
            return 'White clear edge';
        case '∓':
            return 'Black clear edge';
        case '∞':
            return 'Unclear & sharp';
        case '⩲/∞':
            return 'Dynamic edge for White';
        default:
            return 'Balanced theory';
    }
}
