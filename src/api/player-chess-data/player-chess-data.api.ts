import type { ChessComOverviewData } from '../chess-com';
import { axios } from '../http';
import { ENDPOINTS } from '../constant';

export interface PlayerChessSnapshotResponse {
    found: boolean;
    chessComUsername?: string | null;
    lichessUsername?: string | null;
    overview: ChessComOverviewData | null;
    gamesCount: number;
    lastSyncedAt: number | null;
    lastSyncSource: string | null;
    lastSyncStatus: string | null;
    lastError?: string | null;
}

export const getPlayerChessSnapshot = (): Promise<PlayerChessSnapshotResponse> =>
    axios
        .getWithRetries<PlayerChessSnapshotResponse>(ENDPOINTS.PLAYER_CHESS_DATA.BASE)
        .then(({ data }) => data);

export const refreshPlayerChessSnapshot = (payload?: {
    chessComUsername?: string;
    lichessUsername?: string;
}): Promise<PlayerChessSnapshotResponse> =>
    axios
        .postWithRetries<PlayerChessSnapshotResponse, typeof payload>(
            ENDPOINTS.PLAYER_CHESS_DATA.REFRESH,
            payload ?? {},
            undefined
        )
        .then(({ data }) => data);

export const savePlayerChessSnapshot = (payload: {
    chessComUsername?: string;
    lichessUsername?: string;
    overview: ChessComOverviewData;
}): Promise<PlayerChessSnapshotResponse> =>
    axios
        .putWithRetries<PlayerChessSnapshotResponse, typeof payload>(
            ENDPOINTS.PLAYER_CHESS_DATA.BASE,
            payload
        )
        .then(({ data }) => data);
