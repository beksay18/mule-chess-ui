import { axios } from '../http';
import { ENDPOINTS } from '../constant';
import type { FoundationRoadmapResponse, FoundationLessonDetailResponse } from './type';

export const getFoundationsRoadmap = (): Promise<FoundationRoadmapResponse> =>
    axios.getWithRetries<FoundationRoadmapResponse>(ENDPOINTS.FOUNDATIONS.ROADMAP).then(({ data }) => data);

export const getFoundationLesson = (lessonId: number): Promise<FoundationLessonDetailResponse> =>
    axios
        .getWithRetries<FoundationLessonDetailResponse>(ENDPOINTS.FOUNDATIONS.LESSON_DETAIL(lessonId))
        .then(({ data }) => data);

export const completeFoundationLesson = (lessonId: number): Promise<FoundationRoadmapResponse> =>
    axios
        .postWithRetries<FoundationRoadmapResponse, Record<string, never>>(
            ENDPOINTS.FOUNDATIONS.COMPLETE_LESSON(lessonId),
            {}
        )
        .then(({ data }) => data);

export const skipFoundationChapter = (chapterId: number): Promise<FoundationRoadmapResponse> =>
    axios
        .postWithRetries<FoundationRoadmapResponse, Record<string, never>>(
            ENDPOINTS.FOUNDATIONS.SKIP_CHAPTER(chapterId),
            {}
        )
        .then(({ data }) => data);
