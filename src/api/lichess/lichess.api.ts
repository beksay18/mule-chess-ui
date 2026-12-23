import type {
    ChessComStats,
    ChessComProfile,
    ChessComRawGame,
    ChessComRatingBlock,
} from '../chess-com';
import type {
    LichessPerf,
    LichessUserProfile,
    LichessOverviewData,
    LichessVerifiedAccount,
} from './type';

const LICHESS_BASE = 'https://lichess.org/api';
const CACHE_TTL_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 14_000;
const STORAGE_CACHE_PREFIX = 'mule-chess:lichess-cache:';

const memoryCache = new Map<string, LichessOverviewData>();

function normalizeUsername(username: string): string {
    return username.trim().toLowerCase();
}

function readPersistedOverview(normalized: string): LichessOverviewData | null {
    try {
        const raw = window.localStorage.getItem(`${STORAGE_CACHE_PREFIX}${normalized}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as LichessOverviewData;
        if (parsed && parsed.profile && Array.isArray(parsed.games)) {
            return parsed;
        }
        return null;
    } catch {
        return null;
    }
}

function savePersistedOverview(normalized: string, overview: LichessOverviewData) {
    try {
        const compact: LichessOverviewData = {
            ...overview,
            games: overview.games.slice(0, 60),
        };
        window.localStorage.setItem(`${STORAGE_CACHE_PREFIX}${normalized}`, JSON.stringify(compact));
    } catch {
        // Ignore quota / private mode errors
    }
}

async function fetchLichessText(
    url: string,
    accept: string,
    externalSignal?: AbortSignal
): Promise<string> {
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
            headers: { Accept: accept },
            signal: controller.signal,
        });
        if (res.status === 404) {
            throw new Error('LICHESS_NOT_FOUND');
        }
        if (res.status === 429) {
            throw new Error('LICHESS_RATE_LIMITED');
        }
        if (!res.ok) {
            throw new Error(`LICHESS_HTTP_${res.status}`);
        }
        return await res.text();
    } catch (err) {
        if (err instanceof Error && err.name === 'AbortError' && !externalSignal?.aborted) {
            throw new Error('LICHESS_TIMEOUT');
        }
        throw err;
    } finally {
        window.clearTimeout(timeoutId);
        externalSignal?.removeEventListener('abort', onExternalAbort);
    }
}

function perfToRatingBlock(perf?: LichessPerf): ChessComRatingBlock | undefined {
    if (!perf || typeof perf.rating !== 'number') return undefined;
    return {
        last: {
            rating: perf.rating,
            date: Math.floor(Date.now() / 1000),
            rd: perf.rd,
        },
    };
}

export function mapLichessPerfsToStats(profile: LichessUserProfile): ChessComStats {
    const perfs = profile.perfs ?? {};
    return {
        chess_blitz: perfToRatingBlock(perfs.blitz),
        chess_rapid: perfToRatingBlock(perfs.rapid ?? perfs.classical),
        chess_bullet: perfToRatingBlock(perfs.bullet),
        chess_daily: perfToRatingBlock(perfs.correspondence),
    };
}

function mapLichessProfileToCompat(profile: LichessUserProfile): ChessComProfile {
    return {
        username: profile.username,
        player_id: 0,
        url: profile.url || `https://lichess.org/@/${encodeURIComponent(profile.username)}`,
        name: profile.profile?.realName || undefined,
        title: profile.title,
        joined: profile.createdAt ? Math.floor(profile.createdAt / 1000) : undefined,
        last_online: profile.seenAt ? Math.floor(profile.seenAt / 1000) : undefined,
    };
}

interface RawLichessNdjsonGame {
    id: string;
    rated?: boolean;
    variant?: string;
    speed?: string;
    status?: string;
    winner?: 'white' | 'black';
    createdAt?: number;
    lastMoveAt?: number;
    moves?: string;
    pgn?: string;
    clock?: { initial?: number; increment?: number };
    opening?: { eco?: string; name?: string; ply?: number };
    players?: {
        white?: {
            user?: { id?: string; name?: string };
            rating?: number;
            analysis?: { accuracy?: number };
        };
        black?: {
            user?: { id?: string; name?: string };
            rating?: number;
            analysis?: { accuracy?: number };
        };
    };
}

function mapLichessLossCode(status?: string): string {
    switch (status) {
        case 'mate':
            return 'checkmated';
        case 'outoftime':
        case 'timeout':
            return 'timeout';
        case 'resign':
            return 'resigned';
        case 'abandoned':
            return 'abandoned';
        default:
            return 'resigned';
    }
}

function mapLichessSideResults(
    winner?: 'white' | 'black',
    status?: string
): { whiteResult: string; blackResult: string } {
    if (winner === 'white') {
        return { whiteResult: 'win', blackResult: mapLichessLossCode(status) };
    }
    if (winner === 'black') {
        return { whiteResult: mapLichessLossCode(status), blackResult: 'win' };
    }
    if (status === 'stalemate') {
        return { whiteResult: 'stalemate', blackResult: 'stalemate' };
    }
    return { whiteResult: 'agreed', blackResult: 'agreed' };
}

function mapLichessSpeedToTimeClass(speed?: string): string {
    switch (speed) {
        case 'ultraBullet':
        case 'bullet':
            return 'bullet';
        case 'blitz':
            return 'blitz';
        case 'rapid':
        case 'classical':
            return 'rapid';
        case 'correspondence':
            return 'daily';
        default:
            return 'blitz';
    }
}

function normalizeLichessGame(raw: RawLichessNdjsonGame): ChessComRawGame | null {
    if (!raw?.id) return null;
    if (raw.variant && raw.variant !== 'standard') return null;

    const whiteName = raw.players?.white?.user?.name || raw.players?.white?.user?.id || 'Anonymous';
    const blackName = raw.players?.black?.user?.name || raw.players?.black?.user?.id || 'Anonymous';
    const { whiteResult, blackResult } = mapLichessSideResults(raw.winner, raw.status);

    const endMs = raw.lastMoveAt || raw.createdAt || Date.now();
    const timeControl =
        raw.clock && typeof raw.clock.initial === 'number'
            ? `${raw.clock.initial}+${raw.clock.increment ?? 0}`
            : '';

    let pgn = raw.pgn || '';
    if (!pgn && raw.moves) {
        const headers: string[] = [];
        if (raw.opening?.eco) headers.push(`[ECO "${raw.opening.eco}"]`);
        if (raw.opening?.name) headers.push(`[Opening "${raw.opening.name}"]`);
        pgn = `${headers.join('\n')}\n\n${raw.moves}`;
    } else if (pgn && raw.opening?.name && !/\[Opening\s+"/i.test(pgn)) {
        pgn = `[Opening "${raw.opening.name}"]\n${pgn}`;
    }

    const whiteAcc = raw.players?.white?.analysis?.accuracy;
    const blackAcc = raw.players?.black?.analysis?.accuracy;

    return {
        url: `https://lichess.org/${raw.id}`,
        uuid: `lichess-${raw.id}`,
        pgn,
        time_control: timeControl,
        end_time: Math.floor(endMs / 1000),
        rated: Boolean(raw.rated),
        time_class: mapLichessSpeedToTimeClass(raw.speed),
        rules: 'chess',
        eco: raw.opening?.name || raw.opening?.eco,
        accuracies:
            typeof whiteAcc === 'number' && typeof blackAcc === 'number'
                ? { white: whiteAcc, black: blackAcc }
                : undefined,
        white: {
            username: whiteName,
            rating: raw.players?.white?.rating || 0,
            result: whiteResult,
        },
        black: {
            username: blackName,
            rating: raw.players?.black?.rating || 0,
            result: blackResult,
        },
    };
}

export async function fetchLichessProfile(
    username: string,
    signal?: AbortSignal
): Promise<LichessUserProfile> {
    const normalized = normalizeUsername(username);
    if (!normalized) throw new Error('LICHESS_NOT_FOUND');
    const text = await fetchLichessText(
        `${LICHESS_BASE}/user/${encodeURIComponent(normalized)}`,
        'application/json',
        signal
    );
    const profile = JSON.parse(text) as LichessUserProfile;
    if (!profile?.username || profile.disabled) {
        throw new Error('LICHESS_NOT_FOUND');
    }
    return profile;
}

export async function verifyLichessAccount(username: string): Promise<LichessVerifiedAccount> {
    const profile = await fetchLichessProfile(username);
    return {
        profile,
        stats: mapLichessPerfsToStats(profile),
    };
}

export function getCachedLichessOverview(username: string): LichessOverviewData | null {
    const normalized = normalizeUsername(username);
    if (!normalized) return null;
    const cachedMemory = memoryCache.get(normalized);
    if (cachedMemory && Date.now() - cachedMemory.fetchedAt < CACHE_TTL_MS) {
        return cachedMemory;
    }
    return null;
}

export function clearLichessCache(username?: string) {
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

export async function fetchLichessOverview(
    username: string,
    options?: {
        forceRefresh?: boolean;
        maxGames?: number;
        signal?: AbortSignal;
    }
): Promise<LichessOverviewData> {
    const normalized = normalizeUsername(username);
    if (!normalized) throw new Error('LICHESS_NOT_FOUND');

    const forceRefresh = options?.forceRefresh ?? false;
    const maxGames = options?.maxGames ?? 80;
    const signal = options?.signal;

    if (!forceRefresh) {
        const mem = getCachedLichessOverview(normalized);
        if (mem) return mem;
    }

    try {
        const [lichessProfile, ndjson] = await Promise.all([
            fetchLichessProfile(normalized, signal),
            fetchLichessText(
                `${LICHESS_BASE}/games/user/${encodeURIComponent(normalized)}?max=${maxGames}&pgnInJson=true&opening=true&accuracy=true&perfType=bullet,blitz,rapid,classical`,
                'application/x-ndjson',
                signal
            ).catch(() => ''),
        ]);

        const games: ChessComRawGame[] = [];
        for (const line of ndjson.split('\n')) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            try {
                const parsed = JSON.parse(trimmed) as RawLichessNdjsonGame;
                const mapped = normalizeLichessGame(parsed);
                if (mapped) games.push(mapped);
            } catch {
                // Skip malformed NDJSON line
            }
        }
        games.sort((a, b) => b.end_time - a.end_time);

        const overview: LichessOverviewData = {
            profile: mapLichessProfileToCompat(lichessProfile),
            lichessProfile,
            stats: mapLichessPerfsToStats(lichessProfile),
            games,
            fetchedAt: Date.now(),
            archivesCount: games.length > 0 ? 1 : 0,
        };

        memoryCache.set(normalized, overview);
        savePersistedOverview(normalized, overview);
        return overview;
    } catch (err) {
        if (err instanceof Error && err.message === 'LICHESS_NOT_FOUND') {
            throw err;
        }
        const persisted = readPersistedOverview(normalized);
        if (persisted) {
            memoryCache.set(normalized, persisted);
            return persisted;
        }
        throw err;
    }
}
