import type {
    ChessComStats,
    ChessComProfile,
    ChessComRawGame,
    ChessComOverviewData,
} from './type';

const CHESS_COM_BASE = 'https://api.chess.com/pub';
const CACHE_TTL_MS = 5 * 60 * 1000;

const memoryCache = new Map<string, ChessComOverviewData>();

function normalizeUsername(username: string): string {
    return username.trim().toLowerCase();
}

async function fetchChessComJson<T>(url: string): Promise<T> {
    const res = await fetch(url, {
        headers: {
            Accept: 'application/json',
        },
    });
    if (res.status === 404) {
        throw new Error('CHESS_COM_NOT_FOUND');
    }
    if (!res.ok) {
        throw new Error(`CHESS_COM_HTTP_${res.status}`);
    }
    return (await res.json()) as T;
}

export async function fetchChessComProfile(username: string): Promise<ChessComProfile> {
    const normalized = normalizeUsername(username);
    if (!normalized) throw new Error('CHESS_COM_NOT_FOUND');
    return fetchChessComJson<ChessComProfile>(
        `${CHESS_COM_BASE}/player/${encodeURIComponent(normalized)}`
    );
}

export async function fetchChessComStats(username: string): Promise<ChessComStats> {
    const normalized = normalizeUsername(username);
    if (!normalized) return {};
    return fetchChessComJson<ChessComStats>(
        `${CHESS_COM_BASE}/player/${encodeURIComponent(normalized)}/stats`
    );
}

export async function verifyChessComAccount(
    username: string
): Promise<{ profile: ChessComProfile; stats: ChessComStats }> {
    const profile = await fetchChessComProfile(username);
    const stats = await fetchChessComStats(username).catch(() => ({} as ChessComStats));
    return { profile, stats };
}

export function clearChessComCache(username?: string) {
    if (username) {
        memoryCache.delete(normalizeUsername(username));
    } else {
        memoryCache.clear();
    }
}

export async function fetchChessComOverview(
    username: string,
    options?: { forceRefresh?: boolean; maxArchives?: number; maxGames?: number }
): Promise<ChessComOverviewData> {
    const normalized = normalizeUsername(username);
    if (!normalized) throw new Error('CHESS_COM_NOT_FOUND');

    const forceRefresh = options?.forceRefresh ?? false;
    const maxArchives = options?.maxArchives ?? 4;
    const maxGames = options?.maxGames ?? 200;

    if (!forceRefresh) {
        const cached = memoryCache.get(normalized);
        if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
            return cached;
        }
    }

    const [profile, stats, archivesRes] = await Promise.all([
        fetchChessComProfile(normalized),
        fetchChessComStats(normalized).catch(() => ({} as ChessComStats)),
        fetchChessComJson<{ archives?: string[] }>(
            `${CHESS_COM_BASE}/player/${encodeURIComponent(normalized)}/games/archives`
        ).catch(() => ({ archives: [] })),
    ]);

    const allArchives = archivesRes.archives ?? [];
    const recentArchives = allArchives.slice(-maxArchives).reverse();

    const archiveResults = await Promise.all(
        recentArchives.map((archiveUrl) =>
            fetchChessComJson<{ games?: ChessComRawGame[] }>(archiveUrl).catch(() => ({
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
    return overview;
}
