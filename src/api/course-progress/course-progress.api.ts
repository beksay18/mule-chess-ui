import { axios } from '../http';
import { ENDPOINTS } from '../constant';

export type CourseType = 'opening' | 'middlegame' | 'endgame';

export interface CourseProgressItem {
    courseType: CourseType;
    color: 'w' | 'b';
    topicName: string;
    startedTierId: string;
    completedLessons: string[];
    gemUnlockedTiers: string[];
    bossDefeatedLessons?: string[];
    updatedAt: number;
}

export interface UpsertCourseProgressPayload {
    courseType: CourseType;
    color: 'w' | 'b';
    topicName: string;
    startedTierId?: string;
    completedLessons?: string[];
    gemUnlockedTiers?: string[];
    bossDefeatedLessons?: string[];
    replace?: boolean;
    updatedAt?: number;
}

export const fetchCourseProgress = (): Promise<{ items: CourseProgressItem[] }> =>
    axios
        .getWithRetries<{ items: CourseProgressItem[] }>(ENDPOINTS.COURSE_PROGRESS.ROOT)
        .then(({ data }) => data);

export const upsertCourseProgress = (
    payload: UpsertCourseProgressPayload
): Promise<CourseProgressItem> =>
    axios
        .putWithRetries<CourseProgressItem, UpsertCourseProgressPayload>(
            ENDPOINTS.COURSE_PROGRESS.ROOT,
            payload
        )
        .then(({ data }) => data);

export interface SyncAllProgressPayload {
    items: UpsertCourseProgressPayload[];
    learnProgress?: Record<string, number>;
    puzzleState?: Record<string, unknown> | null;
    purchasedGems?: number;
    spentGems?: number;
}

export interface SyncAllProgressResponse {
    items: CourseProgressItem[];
    learnProgress?: Record<string, number>;
    puzzleState?: Record<string, unknown> | null;
    purchasedGems?: number;
    spentGems?: number;
    lessonGemRewards?: Record<string, number>;
}

export const syncCourseProgress = (
    payload: SyncAllProgressPayload
): Promise<SyncAllProgressResponse> =>
    axios
        .postWithRetries<SyncAllProgressResponse, SyncAllProgressPayload>(
            ENDPOINTS.COURSE_PROGRESS.SYNC,
            payload,
            undefined
        )
        .then(({ data }) => data);

export const saveLearnProgressRemote = (
    learnProgress: Record<string, number>,
    replace = false
): Promise<{ learnProgress: Record<string, number> }> =>
    axios
        .putWithRetries<
            { learnProgress: Record<string, number> },
            { learnProgress: Record<string, number>; replace: boolean }
        >(ENDPOINTS.COURSE_PROGRESS.LEARN, { learnProgress, replace })
        .then(({ data }) => data);

export interface PuzzleLeaderboardEntry {
    rank: number;
    userId: number;
    displayName: string;
    initials: string;
    handle?: string | null;
    solvedCount: number;
    puzzlePoints?: number;
    rating: number;
    bestStreak: number;
    isCurrentUser: boolean;
}

export interface PuzzleLeaderboardResponse {
    topSolvers: PuzzleLeaderboardEntry[];
    myRank: PuzzleLeaderboardEntry | null;
    totalRankedPlayers: number;
}

export const fetchPuzzleLeaderboard = (): Promise<PuzzleLeaderboardResponse> =>
    axios
        .getWithRetries<PuzzleLeaderboardResponse>(ENDPOINTS.COURSE_PROGRESS.PUZZLES_LEADERBOARD)
        .then(({ data }) => data);

export const savePuzzleStateRemote = (
    puzzleState: unknown
): Promise<{ puzzleState: Record<string, unknown> }> =>
    axios
        .putWithRetries<{ puzzleState: Record<string, unknown> }, { puzzleState: unknown }>(
            ENDPOINTS.COURSE_PROGRESS.PUZZLES,
            { puzzleState }
        )
        .then(({ data }) => data);

export const saveGemWalletRemote = (payload: {
    purchasedGems?: number;
    spentGems?: number;
    replace?: boolean;
}): Promise<{ purchasedGems: number; spentGems: number }> =>
    axios
        .putWithRetries<
            { purchasedGems: number; spentGems: number },
            { purchasedGems?: number; spentGems?: number; replace?: boolean }
        >(ENDPOINTS.COURSE_PROGRESS.GEMS, payload)
        .then(({ data }) => data);

export const deleteCourseProgress = (
    courseType: CourseType,
    color: 'w' | 'b',
    topicName: string
): Promise<{ deleted: boolean }> => {
    const qs = new URLSearchParams({ courseType, color, topicName });
    return axios
        .deleteWithRetries<{ deleted: boolean }>(
            `${ENDPOINTS.COURSE_PROGRESS.ROOT}?${qs.toString()}`
        )
        .then(({ data }) => data);
};

const COURSE_TYPES: CourseType[] = ['opening', 'middlegame', 'endgame'];
const COLORS: Array<'w' | 'b'> = ['w', 'b'];

function titleCaseName(raw: string): string {
    return raw.replace(/(^|[\s-])([a-z])/g, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);
}

function readLocalStringArray(key: string): string[] {
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
    } catch {
        return [];
    }
}

function readLocalStartedMeta(key: string): { name?: string; tierId?: string; updatedAt?: number } | null {
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object') return null;
        const name =
            typeof parsed.openingName === 'string'
                ? parsed.openingName
                : typeof parsed.topicName === 'string'
                  ? parsed.topicName
                  : undefined;
        return {
            name: name?.trim() || undefined,
            tierId: typeof parsed.tierId === 'string' ? parsed.tierId : undefined,
            updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : undefined,
        };
    } catch {
        return null;
    }
}

/**
 * Collects any existing localStorage progress (openings, middlegame, endgame + gem-unlocked tiers)
 * so it can be merged into the database on first load or across devices.
 */
function collectLocalCourseProgress(userId: number): UpsertCourseProgressPayload[] {
    const uid = String(userId);
    const itemsMap = new Map<string, UpsertCourseProgressPayload>();

    const ensureEntry = (courseType: CourseType, color: 'w' | 'b', topicKey: string) => {
        const mapKey = `${courseType}:${color}:${topicKey}`;
        let existing = itemsMap.get(mapKey);
        if (!existing) {
            existing = {
                courseType,
                color,
                topicName: titleCaseName(topicKey),
                completedLessons: [],
                gemUnlockedTiers: [],
                bossDefeatedLessons: [],
            };
            itemsMap.set(mapKey, existing);
        }
        return existing;
    };

    try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
            const key = window.localStorage.key(i);
            if (!key) continue;

            for (const courseType of COURSE_TYPES) {
                for (const color of COLORS) {
                    const progressPrefix = `mule-chess:${courseType}-progress:${uid}:${color}:`;
                    const startedPrefix = `mule-chess:${courseType}-started:${uid}:${color}:`;
                    const gemPrefix = `mule-chess:gem-unlocked-tiers:${uid}:${courseType}:${color}:`;
                    const bossPrefix = `mule-chess:${courseType}-boss:${uid}:${color}:`;

                    if (key.startsWith(progressPrefix)) {
                        const topicKey = key.slice(progressPrefix.length).trim();
                        if (!topicKey) continue;
                        const lessons = readLocalStringArray(key);
                        if (lessons.length === 0) continue;
                        const entry = ensureEntry(courseType, color, topicKey);
                        entry.completedLessons = Array.from(
                            new Set([...(entry.completedLessons ?? []), ...lessons])
                        );
                    } else if (key.startsWith(startedPrefix)) {
                        const topicKey = key.slice(startedPrefix.length).trim();
                        if (!topicKey) continue;
                        const meta = readLocalStartedMeta(key);
                        if (!meta) continue;
                        const entry = ensureEntry(courseType, color, topicKey);
                        if (meta.name) entry.topicName = meta.name;
                        if (meta.tierId) entry.startedTierId = meta.tierId;
                        if (meta.updatedAt) entry.updatedAt = meta.updatedAt;
                    } else if (key.startsWith(gemPrefix)) {
                        const topicKey = key.slice(gemPrefix.length).trim();
                        if (!topicKey) continue;
                        const tiers = readLocalStringArray(key);
                        if (tiers.length === 0) continue;
                        const entry = ensureEntry(courseType, color, topicKey);
                        entry.gemUnlockedTiers = Array.from(
                            new Set([...(entry.gemUnlockedTiers ?? []), ...tiers])
                        );
                    } else if (key.startsWith(bossPrefix)) {
                        const topicKey = key.slice(bossPrefix.length).trim();
                        if (!topicKey) continue;
                        const bossLessons = readLocalStringArray(key);
                        if (bossLessons.length === 0) continue;
                        const entry = ensureEntry(courseType, color, topicKey);
                        entry.bossDefeatedLessons = Array.from(
                            new Set([...(entry.bossDefeatedLessons ?? []), ...bossLessons])
                        );
                    }
                }
            }
        }
    } catch {
        return [];
    }

    return Array.from(itemsMap.values());
}

function collectLocalLearnProgress(userId: number): Record<string, number> {
    try {
        const raw = window.localStorage.getItem(`mule-chess:learn-basics-progress:${userId}`);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
    } catch {
        return {};
    }
}

function collectLocalPuzzleState(userId: number): Record<string, unknown> | null {
    try {
        const raw = window.localStorage.getItem(`mule-chess:puzzles-state:${userId}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    } catch {
        return null;
    }
}

function readLocalNonNegativeInt(key: string): number {
    try {
        const raw = window.localStorage.getItem(key);
        const val = raw ? parseInt(raw, 10) : 0;
        return Number.isFinite(val) && val > 0 ? val : 0;
    } catch {
        return 0;
    }
}

/**
 * Writes database-backed course, Learn Chess, Puzzles, and Gem wallet records into localStorage cache
 * and notifies UI listeners.
 */
function hydrateLocalAllProgress(userId: number, data: SyncAllProgressResponse) {
    const uid = String(userId);
    try {
        for (const item of data.items ?? []) {
            const topicKey = item.topicName.trim().toLowerCase();
            if (!topicKey) continue;

            const progressKey = `mule-chess:${item.courseType}-progress:${uid}:${item.color}:${topicKey}`;
            const startedKey = `mule-chess:${item.courseType}-started:${uid}:${item.color}:${topicKey}`;
            const gemKey = `mule-chess:gem-unlocked-tiers:${uid}:${item.courseType}:${item.color}:${topicKey}`;
            const bossKey = `mule-chess:${item.courseType}-boss:${uid}:${item.color}:${topicKey}`;

            if (Array.isArray(item.completedLessons) && item.completedLessons.length > 0) {
                window.localStorage.setItem(progressKey, JSON.stringify(item.completedLessons));
            }

            const startedPayload =
                item.courseType === 'opening'
                    ? {
                          openingName: item.topicName,
                          tierId: item.startedTierId || 'starter',
                          updatedAt: item.updatedAt || Date.now(),
                      }
                    : {
                          topicName: item.topicName,
                          tierId: item.startedTierId || 'starter',
                          updatedAt: item.updatedAt || Date.now(),
                      };
            window.localStorage.setItem(startedKey, JSON.stringify(startedPayload));

            if (Array.isArray(item.gemUnlockedTiers) && item.gemUnlockedTiers.length > 0) {
                window.localStorage.setItem(gemKey, JSON.stringify(item.gemUnlockedTiers));
            }

            if (Array.isArray(item.bossDefeatedLessons) && item.bossDefeatedLessons.length > 0) {
                window.localStorage.setItem(bossKey, JSON.stringify(item.bossDefeatedLessons));
            }
        }

        if (data.learnProgress && Object.keys(data.learnProgress).length > 0) {
            window.localStorage.setItem(
                `mule-chess:learn-basics-progress:${uid}`,
                JSON.stringify(data.learnProgress)
            );
        }

        if (data.puzzleState && Object.keys(data.puzzleState).length > 0) {
            window.localStorage.setItem(
                `mule-chess:puzzles-state:${uid}`,
                JSON.stringify(data.puzzleState)
            );
        }

        if (typeof data.purchasedGems === 'number' && data.purchasedGems > 0) {
            const localPurchased = readLocalNonNegativeInt(`mule-chess:purchased-gems:${uid}`);
            window.localStorage.setItem(
                `mule-chess:purchased-gems:${uid}`,
                String(Math.max(localPurchased, data.purchasedGems))
            );
        }

        if (typeof data.spentGems === 'number' && data.spentGems > 0) {
            const localSpent = readLocalNonNegativeInt(`mule-chess:spent-gems:${uid}`);
            window.localStorage.setItem(
                `mule-chess:spent-gems:${uid}`,
                String(Math.max(localSpent, data.spentGems))
            );
        }

        if (data.lessonGemRewards && Object.keys(data.lessonGemRewards).length > 0) {
            const rewardsKey = `mule-chess:course-lesson-gems:${uid}`;
            let mergedRewards: Record<string, number> = {};
            try {
                const rawExisting = window.localStorage.getItem(rewardsKey);
                if (rawExisting) {
                    const parsedExisting = JSON.parse(rawExisting);
                    if (parsedExisting && typeof parsedExisting === 'object') {
                        mergedRewards = { ...(parsedExisting as Record<string, number>) };
                    }
                }
            } catch {
                mergedRewards = {};
            }
            for (const [lessonId, xp] of Object.entries(data.lessonGemRewards)) {
                if (typeof xp === 'number' && Number.isFinite(xp) && xp > 0) {
                    mergedRewards[lessonId] = Math.floor(xp);
                }
            }
            window.localStorage.setItem(rewardsKey, JSON.stringify(mergedRewards));
        }

        window.dispatchEvent(new Event('mule-gems-updated'));
        window.dispatchEvent(new Event('mule-streak-updated'));
    } catch {
        // Ignore storage restrictions
    }
}

let inFlightSyncUserId: number | null = null;
let inFlightSyncPromise: Promise<CourseProgressItem[]> | null = null;

/**
 * Bi-directionally syncs Openings, Middlegame, Endgame, Learn Chess, Puzzles, and Gem wallet
 * progress with the backend database so switching browsers or computers restores everything.
 */
export function hydrateAndSyncCourseProgress(
    userId?: number,
    force = false
): Promise<CourseProgressItem[]> {
    if (!userId) return Promise.resolve([]);
    if (!force && inFlightSyncPromise && inFlightSyncUserId === userId) {
        return inFlightSyncPromise;
    }

    const payload: SyncAllProgressPayload = {
        items: collectLocalCourseProgress(userId),
        learnProgress: collectLocalLearnProgress(userId),
        puzzleState: collectLocalPuzzleState(userId),
        purchasedGems: readLocalNonNegativeInt(`mule-chess:purchased-gems:${userId}`),
        spentGems: readLocalNonNegativeInt(`mule-chess:spent-gems:${userId}`),
    };

    const request = syncCourseProgress(payload)
        .then((data) => {
            hydrateLocalAllProgress(userId, data);
            return data.items ?? [];
        })
        .catch(() => [])
        .finally(() => {
            if (inFlightSyncPromise === request) {
                inFlightSyncPromise = null;
                inFlightSyncUserId = null;
            }
        });

    inFlightSyncUserId = userId;
    inFlightSyncPromise = request;
    return request;
}
