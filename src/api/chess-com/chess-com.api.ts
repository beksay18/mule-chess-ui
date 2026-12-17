import type {
    ChessComStats,
    ChessComProfile,
    ChessComRawGame,
    ChessComOverviewData,
} from './type';

const CHESS_COM_BASE = 'https://api.chess.com/pub';
const CACHE_TTL_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 12_000;
const STORAGE_CACHE_PREFIX = 'mule-chess:chesscom-cache:';

const memoryCache = new Map<string, ChessComOverviewData>();

function normalizeUsername(username: string): string {
    return username.trim().toLowerCase();
}

function readPersistedOverview(normalized: string): ChessComOverviewData | null {
    try {
        const raw = window.localStorage.getItem(`${STORAGE_CACHE_PREFIX}${normalized}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as ChessComOverviewData;
        if (parsed && parsed.profile && Array.isArray(parsed.games)) {
            return parsed;
        }
        return null;
    } catch {
        return null;
    }
}

function savePersistedOverview(normalized: string, overview: ChessComOverviewData) {
    try {
        // Keep storage compact by trimming cached games to the most recent 60
        const compact: ChessComOverviewData = {
            ...overview,
            games: overview.games.slice(0, 60),
        };
        window.localStorage.setItem(`${STORAGE_CACHE_PREFIX}${normalized}`, JSON.stringify(compact));
    } catch {
        // Ignore quota / private mode errors
    }
}

async function fetchChessComJson<T>(url: string, externalSignal?: AbortSignal): Promise<T> {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
        if (externalSignal.aborted) {
            window.clearTimeout(timeoutId);
            throw new DOMException('Aborted', 'AbortError');
        }
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    try {
        const res = await fetch(url, {
            headers: {
                Accept: 'application/json',
            },
            signal: controller.signal,
        });
        if (res.status === 404) {
            throw new Error('CHESS_COM_NOT_FOUND');
        }
        if (!res.ok) {
            throw new Error(`CHESS_COM_HTTP_${res.status}`);
        }
        return (await res.json()) as T;
    } catch (err) {
        if (err instanceof Error && err.name === 'AbortError' && !externalSignal?.aborted) {
            throw new Error('CHESS_COM_TIMEOUT');
        }
        throw err;
    } finally {
        window.clearTimeout(timeoutId);
        externalSignal?.removeEventListener('abort', onExternalAbort);
    }
}

export async function fetchChessComProfile(
    username: string,
    signal?: AbortSignal
): Promise<ChessComProfile> {
    const normalized = normalizeUsername(username);
    if (!normalized) throw new Error('CHESS_COM_NOT_FOUND');
    return fetchChessComJson<ChessComProfile>(
        `${CHESS_COM_BASE}/player/${encodeURIComponent(normalized)}`,
        signal
    );
}

export async function fetchChessComStats(
    username: string,
    signal?: AbortSignal
): Promise<ChessComStats> {
    const normalized = normalizeUsername(username);
    if (!normalized) return {};
    return fetchChessComJson<ChessComStats>(
        `${CHESS_COM_BASE}/player/${encodeURIComponent(normalized)}/stats`,
        signal
    );
}

export async function verifyChessComAccount(
    username: string
): Promise<{ profile: ChessComProfile; stats: ChessComStats }> {
    const profile = await fetchChessComProfile(username);
    const stats = await fetchChessComStats(username).catch(() => ({} as ChessComStats));
    return { profile, stats };
}

export function getCachedChessComOverview(username: string): ChessComOverviewData | null {
    const normalized = normalizeUsername(username);
    if (!normalized) return null;
    const cachedMemory = memoryCache.get(normalized);
    if (cachedMemory && Date.now() - cachedMemory.fetchedAt < CACHE_TTL_MS) {
        return cachedMemory;
    }
    return null;
}

export function clearChessComCache(username?: string) {
    if (username) {
        const normalized = normalizeUsername(username);
        memoryCache.delete(normalized);
        try {
            window.localStorage.removeItem(`${STORAGE_CACHE_PREFIX}${normalized}`);
        } catch {
            // Ignore storage errors
        }
    } else {
        memoryCache.clear();
        try {
            const keysToRemove: string[] = [];
            for (let i = 0; i < window.localStorage.length; i += 1) {
                const key = window.localStorage.key(i);
                if (key?.startsWith(STORAGE_CACHE_PREFIX)) {
                    keysToRemove.push(key);
                }
            }
            for (const key of keysToRemove) {
                window.localStorage.removeItem(key);
            }
        } catch {
            // Ignore storage errors
        }
    }
}

export async function fetchChessComOverview(
    username: string,
    options?: {
        forceRefresh?: boolean;
        maxArchives?: number;
        maxGames?: number;
        signal?: AbortSignal;
    }
): Promise<ChessComOverviewData> {
    const normalized = normalizeUsername(username);
    if (!normalized) throw new Error('CHESS_COM_NOT_FOUND');

    const forceRefresh = options?.forceRefresh ?? false;
    const maxArchives = options?.maxArchives ?? 4;
    const maxGames = options?.maxGames ?? 200;
    const signal = options?.signal;

    const cachedMemory = memoryCache.get(normalized);
    if (!forceRefresh && cachedMemory && Date.now() - cachedMemory.fetchedAt < CACHE_TTL_MS) {
        return cachedMemory;
    }

    const persistedFallback = cachedMemory ?? readPersistedOverview(normalized);

    try {
        const [profile, stats, archivesRes] = await Promise.all([
            fetchChessComProfile(normalized, signal),
            fetchChessComStats(normalized, signal).catch(() => ({} as ChessComStats)),
            fetchChessComJson<{ archives?: string[] }>(
                `${CHESS_COM_BASE}/player/${encodeURIComponent(normalized)}/games/archives`,
                signal
            ).catch(() => ({ archives: [] })),
        ]);

        const allArchives = archivesRes.archives ?? [];
        const recentArchives = allArchives.slice(-maxArchives).reverse();

        const archiveResults = await Promise.all(
            recentArchives.map((archiveUrl) =>
                fetchChessComJson<{ games?: ChessComRawGame[] }>(archiveUrl, signal).catch(() => ({
                    games: [],
                }))
            )
        );

        const games: ChessComRawGame[] = [];
        for (const bucket of archiveResults) {
            const list = (bucket.games ?? [])
                .filter((g) => g.rules === 'chess')
                .sort((a, b) => (b.end_time || 0) - (a.end_time || 0));
            for (const g of list) {
                games.push(g);
                if (games.length >= maxGames) break;
            }
            if (games.length >= maxGames) break;
        }

        const overview: ChessComOverviewData = {
            profile,
            stats,
            games,
            fetchedAt: Date.now(),
            archivesCount: allArchives.length,
        };

        memoryCache.set(normalized, overview);
        savePersistedOverview(normalized, overview);
        return overview;
    } catch (err) {
        if (signal?.aborted) {
            throw err;
        }
        if (err instanceof Error && err.message === 'CHESS_COM_NOT_FOUND') {
            throw err;
        }
        if (persistedFallback) {
            memoryCache.set(normalized, persistedFallback);
            return persistedFallback;
        }
        throw err;
    }
}
