import { useMemo, useState, useEffect, useCallback } from 'react';
import {
    getCurrentUser,
    getEffectiveLichessUsername,
    getEffectiveChessComUsername,
} from 'src/api';
import {
    fetchChessComOverview,
    type ChessComOverviewData,
} from 'src/api/chess-com';
import {
    fetchLichessOverview,
    type LichessOverviewData,
} from 'src/api/lichess';
import {
    discoverPlayerOpenings,
    type OpeningSourcePlatform,
    type DiscoveredOpeningInput,
} from 'src/api/opening-cms';
import {
    getPlayerChessSnapshot,
    savePlayerChessSnapshot,
    refreshPlayerChessSnapshot,
} from 'src/api/player-chess-data';
import {
    analyzePlayerGames,
    isPlaceholderOpeningName,
    type PlayerAnalysisSummary,
} from 'src/utils/chess-analysis';

// Cache parsed game analysis per merged overview object so navigating across
// Openings, Middlegame, Endgame, and Lesson routes reuses the exact analysis in 0ms.
const analysisByOverviewCache = new WeakMap<ChessComOverviewData, PlayerAnalysisSummary>();

// In-memory cache of the latest database snapshot per (userId, chessComHandle, lichessUsername)
// so switching between Openings, Middlegame, Endgame, and Dashboard renders instantly from DB data.
const dbSnapshotMemoryCache = new Map<
    string,
    { overview: ChessComOverviewData; lastSyncedAt: number | null }
>();

// Track opening sets already reported to /openings-cms/discover in this browser session
const reportedDiscoverySignatures = new Set<string>();

function formatSignatureMoves(sanMoves: string[]): string {
    const slice = sanMoves.slice(0, 6);
    if (slice.length === 0) return '';
    const parts: string[] = [];
    for (let i = 0; i < slice.length; i += 2) {
        const moveNo = Math.floor(i / 2) + 1;
        const w = slice[i];
        const b = slice[i + 1];
        parts.push(b ? `${moveNo}. ${w} ${b}` : `${moveNo}. ${w}`);
    }
    return parts.join(' ');
}

function buildCacheKey(userId: number | string | undefined, cc: string, li: string): string {
    return `${userId ?? 'guest'}:${cc.trim().toLowerCase()}:${li.trim().toLowerCase()}`;
}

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

function handlesMatchSnapshot(
    snapshotCc: string | null | undefined,
    snapshotLi: string | null | undefined,
    expectedCc: string,
    expectedLi: string
): boolean {
    const norm = (v?: string | null) => (v ?? '').trim().toLowerCase();
    return norm(snapshotCc) === norm(expectedCc) && norm(snapshotLi) === norm(expectedLi);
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
    lastSyncedAt: number | null;
    loading: boolean;
    error: string;
    refresh: () => void;
}

export function useChessComData(): UseChessComDataResult {
    const [userId, setUserId] = useState<number | undefined>(() => getCurrentUser()?.userId);
    const [chessComHandle, setChessComHandle] = useState<string>(() =>
        getEffectiveChessComUsername()
    );
    const [lichessUsername, setLichessUsername] = useState<string>(() =>
        getEffectiveLichessUsername()
    );

    const initialCacheKey = buildCacheKey(userId, chessComHandle, lichessUsername);
    const initialCached = dbSnapshotMemoryCache.get(initialCacheKey);

    const [overview, setOverview] = useState<ChessComOverviewData | null>(
        () => initialCached?.overview ?? null
    );
    const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(
        () => initialCached?.lastSyncedAt ?? null
    );
    const [loading, setLoading] = useState<boolean>(
        () => Boolean(chessComHandle || lichessUsername) && !initialCached
    );
    const [error, setError] = useState('');
    const [refreshTick, setRefreshTick] = useState(0);

    useEffect(() => {
        const handleUserUpdated = () => {
            setUserId(getCurrentUser()?.userId);
            setChessComHandle(getEffectiveChessComUsername());
            setLichessUsername(getEffectiveLichessUsername());
        };
        window.addEventListener('current-user-updated', handleUserUpdated);
        return () => window.removeEventListener('current-user-updated', handleUserUpdated);
    }, []);

    useEffect(() => {
        if (!chessComHandle && !lichessUsername) {
            setOverview(null);
            setLastSyncedAt(null);
            setLoading(false);
            setError('');
            return undefined;
        }

        const cacheKey = buildCacheKey(userId, chessComHandle, lichessUsername);
        const isManualRefresh = refreshTick > 0;

        if (!isManualRefresh) {
            const mem = dbSnapshotMemoryCache.get(cacheKey);
            if (mem) {
                setOverview(mem.overview);
                setLastSyncedAt(mem.lastSyncedAt);
                setLoading(false);
                setError('');
                return undefined;
            }
        }

        let cancelled = false;
        const controller = new AbortController();
        setLoading(true);
        setError('');

        const fetchBrowserFallbackAndSave = async () => {
            const chessComPromise: Promise<ChessComOverviewData | null> = chessComHandle
                ? fetchChessComOverview(chessComHandle, {
                      forceRefresh: isManualRefresh,
                      maxArchives: 4,
                      maxGames: 200,
                      signal: controller.signal,
                  })
                : Promise.resolve(null);

            const lichessPromise: Promise<LichessOverviewData | null> = lichessUsername
                ? fetchLichessOverview(lichessUsername, {
                      forceRefresh: isManualRefresh,
                      maxGames: 80,
                      signal: controller.signal,
                  })
                : Promise.resolve(null);

            const [ccResult, liResult] = await Promise.allSettled([
                chessComPromise,
                lichessPromise,
            ]);
            if (cancelled || controller.signal.aborted) return;

            const ccData = ccResult.status === 'fulfilled' ? ccResult.value : null;
            const liData = liResult.status === 'fulfilled' ? liResult.value : null;
            const merged = mergeOverviews(ccData, liData);

            if (merged) {
                const syncedAt = merged.fetchedAt || Date.now();
                dbSnapshotMemoryCache.set(cacheKey, {
                    overview: merged,
                    lastSyncedAt: syncedAt,
                });
                setOverview(merged);
                setLastSyncedAt(syncedAt);
                setError('');

                // Auto-save freshly fetched data into PostgreSQL
                if (userId) {
                    void savePlayerChessSnapshot({
                        chessComUsername: chessComHandle || undefined,
                        lichessUsername: lichessUsername || undefined,
                        overview: merged,
                    }).catch(() => null);
                }
                return;
            }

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
        };

        const run = async () => {
            try {
                if (userId) {
                    const res = isManualRefresh
                        ? await refreshPlayerChessSnapshot({
                              chessComUsername: chessComHandle || undefined,
                              lichessUsername: lichessUsername || undefined,
                          })
                        : await getPlayerChessSnapshot();

                    if (cancelled || controller.signal.aborted) return;

                    if (
                        res?.found &&
                        res.overview &&
                        handlesMatchSnapshot(
                            res.chessComUsername,
                            res.lichessUsername,
                            chessComHandle,
                            lichessUsername
                        )
                    ) {
                        const syncedAt = res.lastSyncedAt ?? res.overview.fetchedAt ?? Date.now();
                        dbSnapshotMemoryCache.set(cacheKey, {
                            overview: res.overview,
                            lastSyncedAt: syncedAt,
                        });
                        setOverview(res.overview);
                        setLastSyncedAt(syncedAt);
                        setError('');
                        return;
                    }
                }

                // Fallback: fetch directly from Chess.com / Lichess and autosave into PostgreSQL
                await fetchBrowserFallbackAndSave();
            } catch {
                if (cancelled || controller.signal.aborted) return;
                await fetchBrowserFallbackAndSave();
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        void run();

        return () => {
            cancelled = true;
            controller.abort();
        };
    }, [userId, chessComHandle, lichessUsername, refreshTick]);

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

    // Auto-register any new Chess.com / Lichess openings into Manager CMS as Unpublished
    useEffect(() => {
        if (!userId || !analysis) return;
        const combined = [...analysis.whiteOpenings, ...analysis.blackOpenings];
        if (combined.length === 0) return;

        const byName = new Map<
            string,
            {
                name: string;
                ecoCode: string;
                signatureMoves: string;
                previewFen: string;
                hasWhite: boolean;
                hasBlack: boolean;
                hasChessCom: boolean;
                hasLichess: boolean;
            }
        >();

        for (const op of combined) {
            if (isPlaceholderOpeningName(op.name)) continue;
            const key = op.name.trim().toLowerCase();
            const existing = byName.get(key) ?? {
                name: op.name.trim(),
                ecoCode: op.ecoCode || '',
                signatureMoves: '',
                previewFen: op.previewFen || '',
                hasWhite: false,
                hasBlack: false,
                hasChessCom: false,
                hasLichess: false,
            };
            if (op.color === 'w') existing.hasWhite = true;
            if (op.color === 'b') existing.hasBlack = true;
            if (!existing.ecoCode && op.ecoCode) existing.ecoCode = op.ecoCode;
            if (!existing.previewFen && op.previewFen) existing.previewFen = op.previewFen;
            for (const g of op.recentGames) {
                if (g.source === 'chess.com') existing.hasChessCom = true;
                if (g.source === 'lichess') existing.hasLichess = true;
                if (!existing.signatureMoves && g.sanMoves.length > 0) {
                    existing.signatureMoves = formatSignatureMoves(g.sanMoves);
                }
            }
            byName.set(key, existing);
        }

        if (byName.size === 0) return;

        const sortedKeys = Array.from(byName.keys()).sort();
        const signature = `${userId}:${sortedKeys.join('|')}`;
        if (reportedDiscoverySignatures.has(signature)) return;
        reportedDiscoverySignatures.add(signature);

        const payload: DiscoveredOpeningInput[] = Array.from(byName.values()).map((item) => {
            const sourcePlatform: OpeningSourcePlatform =
                item.hasChessCom && item.hasLichess
                    ? 'CHESS_COM_AND_LICHESS'
                    : item.hasLichess
                      ? 'LICHESS'
                      : 'CHESS_COM';
            const recommendedFor: 'w' | 'b' | 'both' =
                item.hasWhite && item.hasBlack ? 'both' : item.hasBlack ? 'b' : 'w';
            return {
                name: item.name,
                ecoCode: item.ecoCode,
                signatureMoves: item.signatureMoves,
                previewFen: item.previewFen,
                sourcePlatform,
                recommendedFor,
            };
        });

        void discoverPlayerOpenings(payload).catch(() => {
            reportedDiscoverySignatures.delete(signature);
        });
    }, [userId, analysis]);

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
        lastSyncedAt,
        loading,
        error,
        refresh,
    };
}
