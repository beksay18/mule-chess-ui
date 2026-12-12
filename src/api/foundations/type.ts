export type FoundationLessonType = 'LESSON' | 'DRILL' | 'MASTERY';
export type LessonStatus = 'COMPLETED' | 'CURRENT' | 'LOCKED';

export interface StreakDay {
    label: string;
    date: string;
    completed: boolean;
    today: boolean;
}

export interface FoundationLessonNode {
    id: number;
    title: string;
    lessonType: FoundationLessonType;
    xpReward: number;
    orderIndex: number;
    stepCount: number;
    status: LessonStatus;
}

export interface FoundationSection {
    id: number;
    sectionNumber: number;
    title: string;
    description: string;
    accentColor: string;
    completedLessons: number;
    totalLessons: number;
    lessons: FoundationLessonNode[];
}

export interface FoundationChapter {
    id: number;
    chapterNumber: number;
    title: string;
    subtitle: string;
    completedLessons: number;
    totalLessons: number;
    sections: FoundationSection[];
}

export interface FoundationRoadmapResponse {
    currentStreak: number;
    totalXp: number;
    completedToday: boolean;
    activeLessonId: number | null;
    weekDays: StreakDay[];
    chapters: FoundationChapter[];
}

export interface FoundationStep {
    id: number;
    stepOrder: number;
    title: string;
    instruction: string;
    hint: string;
    explanation: string;
    fen: string;
    playerColor: 'w' | 'b';
    solutionMoves: string[];
    highlightSquares: string[];
}

export interface FoundationLessonDetailResponse {
    id: number;
    sectionId: number;
    sectionNumber: number;
    sectionTitle: string;
    accentColor: string;
    title: string;
    lessonType: FoundationLessonType;
    xpReward: number;
    completed: boolean;
    steps: FoundationStep[];
}
