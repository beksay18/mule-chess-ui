import { useMemo, useState, useEffect, useCallback } from 'react';
import {
    getEffectiveLichessUsername,
    getEffectiveChessComUsername,
} from 'src/api';
import {
    fetchChessComOverview,
    getCachedChessComOverview,
    type ChessComOverviewData,
} from 'src/api/chess-com';
import {
    fetchLichessOverview,
    getCachedLichessOverview,
    type LichessOverviewData,
} from 'src/api/lichess';
import { analyzePlayerGames, type PlayerAnalysisSummary } from 'src/utils/chess-analysis';

// Cache parsed game analysis per merged overview object so navigating across
// Openings, Middlegame, Endgame, and Lesson routes reuses the exact analysis in 0ms.
const analysisByOverviewCache = new WeakMap<ChessComOverviewData, PlayerAnalysisSummary>();

function getMemoizedAnalysis(
    overview: ChessComOverviewData,
    usernames: string[]
): PlayerAnalysisSummary {
    const cached = analysisByOverviewCache.get(overview);
    if (cached) return cached;
    const computed = analyzePlayerGames(overview.games, usernames);
    analysisByOverviewCache.set(overview, computed);
    return computed;
}

function mergeOverviews(
    chessCom: ChessComOverviewData | null,
    lichess: LichessOverviewData | null
): ChessComOverviewData | null {
    if (!chessCom && !lichess) return null;
    if (chessCom && !lichess) return chessCom;
    if (!chessCom && lichess) return lichess;

    const cc = chessCom!;
    const li = lichess!;

    // Deduplicate and merge games newest-first across both Chess.com and Lichess
    const seenUrls = new Set<string>();
    const mergedGames = [...cc.games, ...li.games]
        .filter((g) => {
            const key = g.url || g.uuid || '';
            if (!key) return true;
            if (seenUrls.has(key)) return false;
            seenUrls.add(key);
            return true;
        })
        .sort((a, b) => b.end_time - a.end_time);

    return {
        profile: cc.profile,
        stats: {
            chess_blitz: cc.stats.chess_blitz ?? li.stats.chess_blitz,
            chess_rapid: cc.stats.chess_rapid ?? li.stats.chess_rapid,
            chess_bullet: cc.stats.chess_bullet ?? li.stats.chess_bullet,
            chess_daily: cc.stats.chess_daily ?? li.stats.chess_daily,
            tactics: cc.stats.tactics,
        },
        games: mergedGames,
        fetchedAt: Math.max(cc.fetchedAt, li.fetchedAt),
        archivesCount: cc.archivesCount + li.archivesCount,
    };
}

function readInitialCachedOverview(chessComUser: string, lichessUser: string) {
    const cc = chessComUser ? getCachedChessComOverview(chessComUser) : null;
    const li = lichessUser ? getCachedLichessOverview(lichessUser) : null;
    // Only consider fully cached if every connected platform has a fresh cache entry
    if (chessComUser && !cc) return null;
    if (lichessUser && !li) return null;
    return mergeOverviews(cc, li);
}

export interface UseChessComDataResult {
    /** Effective handle for display & backward compatibility (Chess.com handle or Lichess handle) */
    chessComUsername: string;
    /** Explicit Chess.com username (empty if only Lichess is connected) */
    chessComHandle: string;
    /** Explicit Lichess.org username (empty if only Chess.com is connected) */
    lichessUsername: string;
    hasConnectedAccount: boolean;
    overview: ChessComOverviewData | null;
    analysis: PlayerAnalysisSummary | null;
    loading: boolean;
    error: string;
    refresh: () => void;
}

export function useChessComData(): UseChessComDataResult {
    const [chessComHandle, setChessComHandle] = useState<string>(() =>
        getEffectiveChessComUsername()
    );
    const [lichessUsername, setLichessUsername] = useState<string>(() =>
        getEffectiveLichessUsername()
    );
    const [overview, setOverview] = useState<ChessComOverviewData | null>(() =>
        readInitialCachedOverview(getEffectiveChessComUsername(), getEffectiveLichessUsername())
    );
    const [loading, setLoading] = useState<boolean>(() => {
        const cc = getEffectiveChessComUsername();
        const li = getEffectiveLichessUsername();
        return Boolean(cc || li) && !readInitialCachedOverview(cc, li);
    });
    const [error, setError] = useState('');
    const [refreshTick, setRefreshTick] = useState(0);

    useEffect(() => {
        const handleUserUpdated = () => {
            setChessComHandle(getEffectiveChessComUsername());
            setLichessUsername(getEffectiveLichessUsername());
        };
        window.addEventListener('current-user-updated', handleUserUpdated);
        return () => window.removeEventListener('current-user-updated', handleUserUpdated);
    }, []);

    useEffect(() => {
        if (!chessComHandle && !lichessUsername) {
            setOverview(null);
            setLoading(false);
            setError('');
            return undefined;
        }

        if (refreshTick === 0) {
            const cached = readInitialCachedOverview(chessComHandle, lichessUsername);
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

        const chessComPromise: Promise<ChessComOverviewData | null> = chessComHandle
            ? fetchChessComOverview(chessComHandle, {
                  forceRefresh: refreshTick > 0,
                  maxArchives: 4,
                  maxGames: 200,
                  signal: controller.signal,
              })
            : Promise.resolve(null);

        const lichessPromise: Promise<LichessOverviewData | null> = lichessUsername
            ? fetchLichessOverview(lichessUsername, {
                  forceRefresh: refreshTick > 0,
                  maxGames: 80,
                  signal: controller.signal,
              })
            : Promise.resolve(null);

        Promise.allSettled([chessComPromise, lichessPromise])
            .then(([ccResult, liResult]) => {
                if (cancelled || controller.signal.aborted) return;

                const ccData = ccResult.status === 'fulfilled' ? ccResult.value : null;
                const liData = liResult.status === 'fulfilled' ? liResult.value : null;
                const merged = mergeOverviews(ccData, liData);

                if (merged) {
                    setOverview(merged);
                    setError('');
                    return;
                }

                // Both failed (or the single connected platform failed)
                const ccErr = ccResult.status === 'rejected' ? (ccResult.reason as Error) : null;
                const liErr = liResult.status === 'rejected' ? (liResult.reason as Error) : null;

                if (ccErr?.message === 'CHESS_COM_NOT_FOUND') {
                    setError(
                        `We couldn't find a Chess.com account named "${chessComHandle}". Update it in Profile.`
                    );
                } else if (liErr?.message === 'LICHESS_NOT_FOUND') {
                    setError(
                        `We couldn't find a Lichess.org account named "${lichessUsername}". Update it in Profile.`
                    );
                } else if (
                    ccErr?.message === 'CHESS_COM_TIMEOUT' ||
                    liErr?.message === 'LICHESS_TIMEOUT'
                ) {
                    setError('Syncing games took too long. Click Retry to try again.');
                } else {
                    setError(
                        'Could not sync games from your connected chess account right now. Please try refreshing.'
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
    }, [chessComHandle, lichessUsername, refreshTick]);

    const connectedUsernames = useMemo(() => {
        const list: string[] = [];
        if (chessComHandle) list.push(chessComHandle);
        if (lichessUsername) list.push(lichessUsername);
        if (overview?.profile?.username) list.push(overview.profile.username);
        return list;
    }, [chessComHandle, lichessUsername, overview?.profile?.username]);

    const analysis = useMemo(() => {
        if (!overview || connectedUsernames.length === 0) return null;
        return getMemoizedAnalysis(overview, connectedUsernames);
    }, [overview, connectedUsernames]);

    const refresh = useCallback(() => {
        setRefreshTick((t) => t + 1);
    }, []);

    const effectiveDisplayHandle =
        chessComHandle && lichessUsername
            ? `${chessComHandle} & ${lichessUsername}`
            : chessComHandle || lichessUsername;

    return {
        chessComUsername: effectiveDisplayHandle,
        chessComHandle,
        lichessUsername,
        hasConnectedAccount: Boolean(chessComHandle || lichessUsername),
        overview,
        analysis,
        loading,
        error,
        refresh,
    };
}
