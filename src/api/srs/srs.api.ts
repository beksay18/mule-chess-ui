import type { CourseType } from '../course-progress';
import { axios } from '../http';
import { ENDPOINTS } from '../constant';
import type { WalkthroughStep } from 'src/utils/opening-explanations';

export interface SrsCardDto {
    id: number;
    cardKey: string;
    courseType: CourseType;
    color: 'w' | 'b';
    topicKey: string;
    topicName: string;
    lessonId: string;
    lessonTitle?: string | null;
    plyIndex: number;
    beforeFen: string;
    prevMoveFrom?: string | null;
    prevMoveTo?: string | null;
    prevMoveSan?: string | null;
    expectedUci: string;
    expectedSan: string;
    hint?: string | null;
    explanation?: string | null;
    easeFactor: number;
    intervalDays: number;
    repetitions: number;
    lapses: number;
    lastQuality?: number | null;
    dueAt: number;
    lastReviewedAt?: number | null;
}

export interface SrsTopicSummary {
    courseType: CourseType;
    color: 'w' | 'b';
    topicKey: string;
    topicName: string;
    dueCount: number;
    totalCount: number;
}

export interface SrsSummaryResponse {
    dueCount: number;
    totalCards: number;
    masteredCount: number;
    byOpening: SrsTopicSummary[];
}

export interface SrsEnrollCardPayload {
    courseType: CourseType;
    color: 'w' | 'b';
    topicName: string;
    lessonId: string;
    lessonTitle?: string;
    plyIndex: number;
    beforeFen: string;
    prevMoveFrom?: string;
    prevMoveTo?: string;
    prevMoveSan?: string;
    expectedUci: string;
    expectedSan: string;
    hint?: string;
    explanation?: string;
    missed?: boolean;
}

export interface SrsReviewResponse {
    card: SrsCardDto;
    xpEarned: number;
    dueCount: number;
}

export const SRS_UPDATED_EVENT = 'mule-srs-updated';

function emitSrsUpdated() {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(SRS_UPDATED_EVENT));
    }
}

export const fetchSrsSummary = (): Promise<SrsSummaryResponse> =>
    axios
        .getWithRetries<SrsSummaryResponse>(ENDPOINTS.SRS.SUMMARY)
        .then(({ data }) => data);

export const fetchDueSrsCards = (params?: {
    limit?: number;
    courseType?: CourseType;
    color?: 'w' | 'b';
    topicKey?: string;
}): Promise<{ cards: SrsCardDto[]; dueCount: number }> => {
    const qs = new URLSearchParams();
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.courseType) qs.set('courseType', params.courseType);
    if (params?.color) qs.set('color', params.color);
    if (params?.topicKey) qs.set('topicKey', params.topicKey);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return axios
        .getWithRetries<{ cards: SrsCardDto[]; dueCount: number }>(`${ENDPOINTS.SRS.DUE}${suffix}`)
        .then(({ data }) => data);
};

export const enrollSrsCards = (
    cards: SrsEnrollCardPayload[]
): Promise<{ enrolled: number; dueCount: number }> => {
    if (cards.length === 0) {
        return Promise.resolve({ enrolled: 0, dueCount: 0 });
    }
    return axios
        .postWithRetries<{ enrolled: number; dueCount: number }, { cards: SrsEnrollCardPayload[] }>(
            ENDPOINTS.SRS.ENROLL,
            { cards },
            undefined
        )
        .then(({ data }) => {
            emitSrsUpdated();
            return data;
        });
};

export const submitSrsReview = (payload: {
    cardId: number;
    quality: number;
    responseTimeMs?: number;
}): Promise<SrsReviewResponse> =>
    axios
        .postWithRetries<
            SrsReviewResponse,
            { cardId: number; quality: number; responseTimeMs?: number }
        >(ENDPOINTS.SRS.REVIEW, payload, undefined)
        .then(({ data }) => {
            emitSrsUpdated();
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new Event('mule-streak-updated'));
            }
            return data;
        });

export const deleteSrsCard = (cardId: number): Promise<{ deleted: boolean }> =>
    axios
        .deleteWithRetries<{ deleted: boolean }>(ENDPOINTS.SRS.DELETE(cardId))
        .then(({ data }) => {
            emitSrsUpdated();
            return data;
        });

/**
 * Converts a single walkthrough step (plus its preceding opponent move) into an SRS enrollment card.
 */
export function buildSingleSrsCard(params: {
    courseType: CourseType;
    color: 'w' | 'b';
    topicName: string;
    lessonId: string;
    lessonTitle?: string;
    practiceSteps: WalkthroughStep[];
    step: WalkthroughStep;
    missed: boolean;
}): SrsEnrollCardPayload {
    const {
        courseType,
        color,
        topicName,
        lessonId,
        lessonTitle,
        practiceSteps,
        step,
        missed,
    } = params;
    const stepIdx = practiceSteps.findIndex((s) => s.plyIndex === step.plyIndex);
    const prev = stepIdx > 0 ? practiceSteps[stepIdx - 1] : null;
    return {
        courseType,
        color,
        topicName,
        lessonId,
        lessonTitle,
        plyIndex: step.plyIndex,
        beforeFen: step.beforeFen,
        prevMoveFrom: prev?.from,
        prevMoveTo: prev?.to,
        prevMoveSan: prev?.san,
        expectedUci: step.uci,
        expectedSan: step.san,
        hint: step.hint,
        explanation: step.explanation,
        missed,
    };
}

/**
 * Builds an SRS enrollment batch when a lesson completes:
 * - Every missed ply is enrolled with missed=true (due immediately).
 * - Up to 5 key non-trivial player moves (ply >= 2) are enrolled with missed=false (due in 3 days).
 */
export function buildLessonCompletionSrsCards(params: {
    courseType: CourseType;
    color: 'w' | 'b';
    topicName: string;
    lessonId: string;
    lessonTitle?: string;
    practiceSteps: WalkthroughStep[];
    missedPlyIndices: Set<number>;
}): SrsEnrollCardPayload[] {
    const { practiceSteps, missedPlyIndices } = params;
    const cards: SrsEnrollCardPayload[] = [];
    const seenPlies = new Set<number>();

    // 1. Always enroll all missed player moves as high-priority due cards
    for (let i = 0; i < practiceSteps.length; i += 1) {
        const step = practiceSteps[i];
        if (!step.isPlayerMove || step.isPlanStep) continue;
        if (missedPlyIndices.has(i) || missedPlyIndices.has(step.plyIndex)) {
            seenPlies.add(step.plyIndex);
            cards.push(
                buildSingleSrsCard({
                    ...params,
                    step,
                    missed: true,
                })
            );
        }
    }

    // 2. Enroll up to 5 key later player moves cleanly so the opening stays fresh
    let cleanAdded = 0;
    for (let i = 0; i < practiceSteps.length; i += 1) {
        const step = practiceSteps[i];
        if (!step.isPlayerMove || step.isPlanStep) continue;
        if (seenPlies.has(step.plyIndex)) continue;
        if (step.plyIndex < 2 && practiceSteps.length > 4) continue;
        seenPlies.add(step.plyIndex);
        cards.push(
            buildSingleSrsCard({
                ...params,
                step,
                missed: false,
            })
        );
        cleanAdded += 1;
        if (cleanAdded >= 5) break;
    }

    return cards;
}
