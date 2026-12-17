import { useMemo, useState, useEffect, useCallback } from 'react';
import { getEffectiveChessComUsername } from 'src/api';
import {
    fetchChessComOverview,
    getCachedChessComOverview,
    type ChessComOverviewData,
} from 'src/api/chess-com';
import { analyzePlayerGames, type PlayerAnalysisSummary } from 'src/utils/chess-analysis';

// Cache parsed game analysis per fetched overview object so navigating across
// Openings, Middlegame, Endgame, and Lesson routes reuses the exact analysis in 0ms.
const analysisByOverviewCache = new WeakMap<ChessComOverviewData, PlayerAnalysisSummary>();

function getMemoizedAnalysis(
    overview: ChessComOverviewData,
    username: string
): PlayerAnalysisSummary {
    const cached = analysisByOverviewCache.get(overview);
    if (cached) return cached;
    const computed = analyzePlayerGames(overview.games, overview.profile.username || username);
    analysisByOverviewCache.set(overview, computed);
    return computed;
}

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
    const [overview, setOverview] = useState<ChessComOverviewData | null>(() =>
        getCachedChessComOverview(getEffectiveChessComUsername())
    );
    const [loading, setLoading] = useState<boolean>(() => {
        const name = getEffectiveChessComUsername();
        return Boolean(name) && !getCachedChessComOverview(name);
    });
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

        if (refreshTick === 0) {
            const cached = getCachedChessComOverview(chessComUsername);
            if (cached) {
                setOverview(cached);
                setLoading(false);
                setError('');
                return undefined;
            }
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
        return getMemoizedAnalysis(overview, chessComUsername);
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
