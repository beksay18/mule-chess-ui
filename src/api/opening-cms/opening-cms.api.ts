import { axios } from '../http';
import { ENDPOINTS } from '../constant';

export type OpeningTaskType =
    | 'THEORY'
    | 'MOVE_RECOGNITION'
    | 'PUZZLE'
    | 'QUIZ'
    | 'PRACTICE_GAME'
    | 'REVIEW';

export type CurriculumSection = 'OPENING' | 'MIDDLEGAME' | 'ENDGAME';

export type OpeningSourcePlatform = 'CHESS_COM_AND_LICHESS' | 'CHESS_COM' | 'LICHESS';

export interface OpeningCmsTaskDto {
    id?: number;
    taskKey: string;
    orderIndex: number;
    taskType: OpeningTaskType;
    title: string;
    subtitle: string;
    keyIdea: string;
    eco: string;
    xpReward: number;
    enabled: boolean;
    moves: string[];
    startPly?: number | null;
    endPly?: number | null;
    fen?: string | null;
    solutionSan?: string | null;
    solutionUci?: string | null;
    instruction?: string | null;
    hint?: string | null;
    explanation?: string | null;
    quizQuestion?: string | null;
    quizOptions?: string[];
    correctOptionIndex?: number | null;
}

export interface OpeningCmsUnitDto {
    id?: number;
    unitIndex: number;
    tierId: string;
    title: string;
    tagline: string;
    focusDescription: string;
    accentColor: string;
    isPro: boolean;
    enabled: boolean;
    allowedTaskTypes: OpeningTaskType[];
    tasksCustomized: boolean;
    tasks: OpeningCmsTaskDto[];
    updatedAt?: number | null;
}

export interface OpeningCmsItemDto {
    id: number;
    slug: string;
    section?: CurriculumSection;
    name: string;
    ecoRange: string;
    category: string;
    signatureMoves: string;
    previewFen: string;
    sourcePlatform: OpeningSourcePlatform;
    recommendedFor: 'w' | 'b' | 'both' | string;
    style: string;
    summary: string;
    published: boolean;
    sortOrder: number;
    unitCount: number;
    enabledUnitCount: number;
    taskCount: number;
    customizedUnitsCount: number;
    updatedAt: number | null;
}

export interface AdminOpeningListResponse {
    summary: {
        totalOpenings: number;
        chessComOpenings: number;
        lichessOpenings: number;
        publishedOpenings: number;
        unpublishedOpenings?: number;
        customizedOpenings: number;
    };
    openings: OpeningCmsItemDto[];
}

export interface AdminOpeningDetailResponse {
    opening: OpeningCmsItemDto;
    units: OpeningCmsUnitDto[];
}

export interface PlayerOpeningPlanResponse {
    found: boolean;
    opening: OpeningCmsItemDto | null;
    units: OpeningCmsUnitDto[];
}

export interface PlayerOpeningCatalogResponse {
    openings: OpeningCmsItemDto[];
    total: number;
}

export interface OpeningCmsBackupPayload {
    version?: number;
    exportedAt?: number;
    section?: string;
    courseCount?: number;
    taskCount?: number;
    courses: Array<Record<string, unknown>>;
}

export interface OpeningCmsImportResponse {
    coursesRestored: number;
    unitsRestored: number;
    tasksAdded: number;
    tasksUpdated: number;
}

export const OPENING_TASK_TYPE_META: Record<
    OpeningTaskType,
    {
        label: string;
        shortLabel: string;
        description: string;
        accent: string;
    }
> = {
    THEORY: {
        label: 'Theory Lesson',
        shortLabel: 'Theory',
        description: 'Step-by-step guided walkthrough explaining the opening moves and plans.',
        accent: '#175195',
    },
    MOVE_RECOGNITION: {
        label: 'Move Recognition',
        shortLabel: 'Move Drill',
        description: 'Interactive board drill where the player recalls and plays the exact opening moves.',
        accent: '#0284c7',
    },
    PUZZLE: {
        label: 'Tactical Puzzle',
        shortLabel: 'Puzzle',
        description: 'Find the winning tactic or key punishing move from a specific board FEN position.',
        accent: '#10b981',
    },
    QUIZ: {
        label: 'Knowledge Quiz',
        shortLabel: 'Quiz',
        description: 'Multiple-choice conceptual quiz testing strategic understanding of the opening.',
        accent: '#f59e0b',
    },
    PRACTICE_GAME: {
        label: 'Practice Game (Boss)',
        shortLabel: 'Practice Game',
        description: 'Play a live sparring battle against the Mule Mentor bot in this opening line.',
        accent: '#7c3aed',
    },
    REVIEW: {
        label: 'Memory Review',
        shortLabel: 'Review',
        description: 'Rapid recall practice reinforcing previously learned opening variations.',
        accent: '#ec4899',
    },
};

export const ALL_OPENING_TASK_TYPES: OpeningTaskType[] = [
    'THEORY',
    'MOVE_RECOGNITION',
    'PUZZLE',
    'QUIZ',
    'PRACTICE_GAME',
    'REVIEW',
];

export const getPublishedOpeningCatalog = (
    section: CurriculumSection = 'OPENING'
): Promise<PlayerOpeningCatalogResponse> =>
    axios
        .getWithRetries<PlayerOpeningCatalogResponse>(
            `${ENDPOINTS.OPENING_CMS.PLAYER_CATALOG}?section=${encodeURIComponent(section)}`
        )
        .then(({ data }) => data);

export const getPlayerOpeningCmsPlan = (params: {
    slug?: string;
    openingName?: string;
    section?: CurriculumSection;
}): Promise<PlayerOpeningPlanResponse> => {
    const qs = new URLSearchParams();
    if (params.slug) qs.set('slug', params.slug);
    if (params.openingName) qs.set('openingName', params.openingName);
    if (params.section) qs.set('section', params.section);
    return axios
        .getWithRetries<PlayerOpeningPlanResponse>(
            `${ENDPOINTS.OPENING_CMS.PLAYER_PLAN}?${qs.toString()}`
        )
        .then(({ data }) => data);
};

export const getAdminOpenings = (params?: {
    section?: CurriculumSection;
    search?: string;
    source?: 'ALL' | 'CHESS_COM' | 'LICHESS';
    category?: string;
}): Promise<AdminOpeningListResponse> => {
    const qs = new URLSearchParams();
    if (params?.section) qs.set('section', params.section);
    if (params?.search?.trim()) qs.set('search', params.search.trim());
    if (params?.source && params.source !== 'ALL') qs.set('source', params.source);
    if (params?.category && params.category !== 'ALL') qs.set('category', params.category);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return axios
        .getWithRetries<AdminOpeningListResponse>(`${ENDPOINTS.OPENING_CMS.ADMIN_OPENINGS}${suffix}`)
        .then(({ data }) => data);
};

export const getAdminOpeningDetail = (slug: string): Promise<AdminOpeningDetailResponse> =>
    axios
        .getWithRetries<AdminOpeningDetailResponse>(ENDPOINTS.OPENING_CMS.ADMIN_OPENING_DETAIL(slug))
        .then(({ data }) => data);

export const createAdminOpening = (payload: {
    section?: CurriculumSection;
    name: string;
    slug?: string;
    ecoRange?: string;
    category?: string;
    signatureMoves?: string;
    previewFen?: string;
    sourcePlatform?: OpeningSourcePlatform;
    recommendedFor?: string;
    style?: string;
    summary?: string;
    published?: boolean;
}): Promise<AdminOpeningDetailResponse> =>
    axios
        .postWithRetries<AdminOpeningDetailResponse, typeof payload>(
            ENDPOINTS.OPENING_CMS.ADMIN_OPENINGS,
            payload,
            undefined
        )
        .then(({ data }) => data);

export const updateAdminOpening = (
    slug: string,
    payload: Partial<{
        name: string;
        ecoRange: string;
        category: string;
        signatureMoves: string;
        previewFen: string;
        sourcePlatform: OpeningSourcePlatform;
        recommendedFor: string;
        style: string;
        summary: string;
        published: boolean;
    }>
): Promise<{ opening: OpeningCmsItemDto }> =>
    axios
        .putWithRetries<{ opening: OpeningCmsItemDto }, typeof payload>(
            ENDPOINTS.OPENING_CMS.ADMIN_OPENING_DETAIL(slug),
            payload
        )
        .then(({ data }) => data);

export const deleteAdminOpening = (slug: string): Promise<{ deleted: boolean; slug: string }> =>
    axios
        .deleteWithRetries<{ deleted: boolean; slug: string }>(
            ENDPOINTS.OPENING_CMS.ADMIN_OPENING_DETAIL(slug)
        )
        .then(({ data }) => data);

export const saveAdminOpeningUnit = (
    slug: string,
    unitIndex: number,
    payload: {
        title: string;
        tagline: string;
        focusDescription: string;
        accentColor: string;
        isPro: boolean;
        enabled: boolean;
        allowedTaskTypes: OpeningTaskType[];
        tasksCustomized: boolean;
        tasks: OpeningCmsTaskDto[];
        allowClearAllTasks?: boolean;
    }
): Promise<{ unit: OpeningCmsUnitDto }> =>
    axios
        .putWithRetries<{ unit: OpeningCmsUnitDto }, typeof payload>(
            ENDPOINTS.OPENING_CMS.ADMIN_SAVE_UNIT(slug, unitIndex),
            payload
        )
        .then(({ data }) => data);

export const resetAdminOpeningUnit = (
    slug: string,
    unitIndex: number
): Promise<{ unit: OpeningCmsUnitDto }> =>
    axios
        .postWithRetries<{ unit: OpeningCmsUnitDto }, Record<string, never>>(
            ENDPOINTS.OPENING_CMS.ADMIN_RESET_UNIT(slug, unitIndex),
            {},
            undefined
        )
        .then(({ data }) => data);

export interface DiscoveredOpeningInput {
    name: string;
    ecoCode?: string;
    signatureMoves?: string;
    previewFen?: string;
    sourcePlatform?: OpeningSourcePlatform;
    recommendedFor?: 'w' | 'b' | 'both';
}

export const discoverPlayerOpenings = (
    openings: DiscoveredOpeningInput[]
): Promise<{ created: number; createdSlugs: string[] }> =>
    axios
        .postWithRetries<
            { created: number; createdSlugs: string[] },
            { openings: DiscoveredOpeningInput[] }
        >(ENDPOINTS.OPENING_CMS.DISCOVER, { openings }, undefined)
        .then(({ data }) => data);

export const exportAdminCmsTasks = (
    section: CurriculumSection | 'ALL' = 'ALL'
): Promise<OpeningCmsBackupPayload> =>
    axios
        .getWithRetries<OpeningCmsBackupPayload>(
            `${ENDPOINTS.OPENING_CMS.ADMIN_EXPORT}?section=${encodeURIComponent(section)}`
        )
        .then(({ data }) => data);

export const importAdminCmsTasks = (
    payload: OpeningCmsBackupPayload
): Promise<OpeningCmsImportResponse> =>
    axios
        .postWithRetries<OpeningCmsImportResponse, OpeningCmsBackupPayload>(
            ENDPOINTS.OPENING_CMS.ADMIN_IMPORT,
            payload,
            undefined
        )
        .then(({ data }) => data);
