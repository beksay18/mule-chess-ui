import { useMemo, useState, useEffect, useCallback } from 'react';
import { getEffectiveChessComUsername } from 'src/api';
import {
    fetchChessComOverview,
    type ChessComOverviewData,
} from 'src/api/chess-com';
import { analyzePlayerGames, type PlayerAnalysisSummary } from 'src/utils/chess-analysis';

export interface UseChessComDataResult {
    chessComUsername: string;
    overview: ChessComOverviewData | null;
    analysis: PlayerAnalysisSummary | null;
    loading: boolean;
    error: string;
    refresh: () => void;
}

export function useChessComData(): UseChessComDataResult {
    const [chessComUsername, setChessComUsername] = useState<string>(() =>
        getEffectiveChessComUsername()
    );
    const [overview, setOverview] = useState<ChessComOverviewData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [refreshTick, setRefreshTick] = useState(0);

    useEffect(() => {
        const handleUserUpdated = () => {
            setChessComUsername(getEffectiveChessComUsername());
        };
        window.addEventListener('current-user-updated', handleUserUpdated);
        return () => window.removeEventListener('current-user-updated', handleUserUpdated);
    }, []);

    useEffect(() => {
        if (!chessComUsername) {
            setOverview(null);
            setLoading(false);
            setError('');
            return undefined;
        }

        let cancelled = false;
        const controller = new AbortController();
        setLoading(true);
        setError('');

        fetchChessComOverview(chessComUsername, {
            forceRefresh: refreshTick > 0,
            maxArchives: 4,
            maxGames: 200,
            signal: controller.signal,
        })
            .then((data) => {
                if (!cancelled) {
                    setOverview(data);
                }
            })
            .catch((err: Error) => {
                if (cancelled || controller.signal.aborted) return;
                if (err.message === 'CHESS_COM_NOT_FOUND') {
                    setError(
                        `We couldn't find a Chess.com account named "${chessComUsername}". Update it in Profile.`
                    );
                } else if (err.message === 'CHESS_COM_TIMEOUT') {
                    setError(
                        'Chess.com took too long to respond. Click Retry to try syncing again.'
                    );
                } else {
                    setError(
                        'Could not sync games from Chess.com right now. Please try refreshing.'
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
            controller.abort();
        };
    }, [chessComUsername, refreshTick]);

    const analysis = useMemo(() => {
        if (!overview || !chessComUsername) return null;
        return analyzePlayerGames(overview.games, overview.profile.username || chessComUsername);
    }, [overview, chessComUsername]);

    const refresh = useCallback(() => {
        setRefreshTick((t) => t + 1);
    }, []);

    return {
        chessComUsername,
        overview,
        analysis,
        loading,
        error,
        refresh,
    };
}
