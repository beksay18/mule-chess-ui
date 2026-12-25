import { axios } from '../http';
import { ENDPOINTS } from '../constant';

export interface PuzzleCmsTaskDto {
    id?: number;
    puzzleKey: string;
    orderIndex: number;
    slotNumber: number;
    title: string;
    motif: string;
    mateIn: number;
    rating: number;
    fen: string;
    moves: string[];
    sanMoves?: string[];
    playerColor: 'w' | 'b';
    hint: string;
    explanation: string;
    enabled: boolean;
}

export interface PuzzleCmsTierDto {
    id?: number;
    tierIndex: number;
    tierId: string;
    name: string;
    mateIn: number;
    tagline: string;
    description: string;
    accentColor: string;
    minRating: number;
    maxRating: number;
    hintCostGems: number;
    enabled: boolean;
    customOnly: boolean;
    puzzles: PuzzleCmsTaskDto[];
    updatedAt?: number | null;
}

export interface AdminPuzzleTiersResponse {
    summary: {
        totalTiers: number;
        enabledTiers: number;
        totalBuiltInPuzzles: number;
        totalCustomPuzzles: number;
    };
    tiers: PuzzleCmsTierDto[];
}

export interface PlayerPuzzleConfigResponse {
    tiers: PuzzleCmsTierDto[];
}

export const getPlayerPuzzleCmsConfig = (): Promise<PlayerPuzzleConfigResponse> =>
    axios
        .getWithRetries<PlayerPuzzleConfigResponse>(ENDPOINTS.PUZZLE_CMS.PLAYER_CONFIG)
        .then(({ data }) => data);

export const getAdminPuzzleTiers = (): Promise<AdminPuzzleTiersResponse> =>
    axios
        .getWithRetries<AdminPuzzleTiersResponse>(ENDPOINTS.PUZZLE_CMS.ADMIN_TIERS)
        .then(({ data }) => data);

export const saveAdminPuzzleTier = (
    tierIndex: number,
    payload: {
        name: string;
        mateIn: number;
        tagline: string;
        description: string;
        accentColor: string;
        minRating: number;
        maxRating: number;
        hintCostGems: number;
        enabled: boolean;
        customOnly: boolean;
        puzzles: PuzzleCmsTaskDto[];
    }
): Promise<{ tier: PuzzleCmsTierDto }> =>
    axios
        .putWithRetries<{ tier: PuzzleCmsTierDto }, typeof payload>(
            ENDPOINTS.PUZZLE_CMS.ADMIN_SAVE_TIER(tierIndex),
            payload
        )
        .then(({ data }) => data);

export const resetAdminPuzzleTier = (tierIndex: number): Promise<{ tier: PuzzleCmsTierDto }> =>
    axios
        .postWithRetries<{ tier: PuzzleCmsTierDto }, Record<string, never>>(
            ENDPOINTS.PUZZLE_CMS.ADMIN_RESET_TIER(tierIndex),
            {},
            undefined
        )
        .then(({ data }) => data);
