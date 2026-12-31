import { PATH_CHEST_REWARD_GEMS } from 'src/components/gem';
import { translateTierMeta } from 'src/utils/chess-i18n';
import type { AppLanguage } from 'src/utils/i18n';
import type { OpeningTierMeta, OpeningLessonItem } from 'src/utils/opening-curriculum';

export type DuolingoNodeType = 'theory' | 'drill' | 'puzzle' | 'quiz' | 'chest' | 'boss' | 'review';

export type DuolingoNodeStatus = 'completed' | 'active' | 'available' | 'locked';

export interface DuolingoPathNode {
    id: string;
    type: DuolingoNodeType;
    status: DuolingoNodeStatus;
    title: string;
    subtitle: string;
    badgeLabel: string;
    ctaLabel: string;
    gemReward: number;
    moveCount?: number;
    previewFen?: string;
    eco?: string;
    bookRef?: string;
    keyIdea?: string;
    lesson?: OpeningLessonItem;
    bossDefeated?: boolean;
    /** Target mode when launching a lesson */
    launchMode?: 'explain' | 'training' | 'boss';
    /** Horizontal sine-curve offset in pixels */
    offsetX: number;
    /** 0..1 progress ring for the active node */
    ringProgress: number;
}

const DEFAULT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/**
 * Signature Duolingo S-curve horizontal offsets (in px) relative to the path center.
 * Alternates curve direction on even vs odd units for an organic winding journey.
 */
const S_CURVE_OFFSETS = [0, -68, -96, -24, 72, 92, 18];

export function getSCurveOffset(index: number, tierIdx: number): number {
    const raw = S_CURVE_OFFSETS[index % S_CURVE_OFFSETS.length];
    return tierIdx % 2 === 1 ? -raw : raw;
}

/**
 * Darkens a hex color to create Duolingo's tactile 3D bottom-bevel shadow.
 */
export function darkenHex(hex: string, amount = 0.24): string {
    const cleaned = hex.replace('#', '');
    if (cleaned.length !== 6) return '#0f172a';
    const r = Math.max(0, Math.round(parseInt(cleaned.slice(0, 2), 16) * (1 - amount)));
    const g = Math.max(0, Math.round(parseInt(cleaned.slice(2, 4), 16) * (1 - amount)));
    const b = Math.max(0, Math.round(parseInt(cleaned.slice(4, 6), 16) * (1 - amount)));
    return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Lightens a hex color slightly for glossy top specular highlights on 3D buttons.
 */
export function lightenHex(hex: string, amount = 0.16): string {
    const cleaned = hex.replace('#', '');
    if (cleaned.length !== 6) return hex;
    const baseR = parseInt(cleaned.slice(0, 2), 16);
    const baseG = parseInt(cleaned.slice(2, 4), 16);
    const baseB = parseInt(cleaned.slice(4, 6), 16);
    const r = Math.min(255, Math.round(baseR + (255 - baseR) * amount));
    const g = Math.min(255, Math.round(baseG + (255 - baseG) * amount));
    const b = Math.min(255, Math.round(baseB + (255 - baseB) * amount));
    return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const UNIT_TARGET_ELOS = [400, 600, 800, 1000, 1150, 1300, 1450, 1600, 1750, 1900];

export function getUnitTargetElo(tierIdx: number): number {
    return UNIT_TARGET_ELOS[Math.max(0, Math.min(tierIdx, UNIT_TARGET_ELOS.length - 1))] ?? 400;
}

/**
 * Computes a universal Duolingo Chess Mastery Rating (400 -> 1950 Elo)
 * earned purely from in-app lessons, boss crowns, and chests — identical for every player!
 */
export function computeCourseElo(params: {
    completedCount: number;
    totalLessons: number;
    bossDefeatedCount: number;
    claimedChestsCount?: number;
}): number {
    const { completedCount, totalLessons, bossDefeatedCount, claimedChestsCount = 0 } = params;
    const safeTotal = Math.max(1, totalLessons);
    const masteryRatio = Math.min(1, completedCount / safeTotal);
    return Math.min(
        2000,
        400 + Math.round(masteryRatio * 1400) + bossDefeatedCount * 25 + claimedChestsCount * 10
    );
}

/**
 * Builds the 6-node Duolingo Chess winding path for a tier/unit:
 *   1. ⭐ Theory Lesson (Learn by Doing)
 *   2. 🏋️ Tactical Drill (Best-Move Training)
 *   3. 🎁 Unit Treasure Chest (+25 Bonus Gems — unlocks after first 2 lessons!)
 *   4. ⭐ Sideline & Nuance Lesson
 *   5. 🏰 Boss Match vs Mule Mentor (Live Bot Match / Final Challenge)
 *   6. 🔄 Spaced Repetition Checkpoint (Memory Review)
 */
export function buildDuolingoUnitNodes(params: {
    courseKey: string;
    tier: OpeningTierMeta;
    tierIdx: number;
    lessons: OpeningLessonItem[];
    completedIds: Set<string>;
    bossDefeatedIds: Set<string>;
    claimedChests: Set<string>;
    isTierLocked: boolean;
    supportsBossBattle: boolean;
    srsDueCount: number;
    srsTotalCount?: number;
    completedMemoryReviews?: Set<string>;
    claimedLessonIds?: Set<string>;
    lang?: AppLanguage;
}): DuolingoPathNode[] {
    const {
        courseKey,
        tier,
        tierIdx,
        lessons,
        completedIds,
        bossDefeatedIds,
        isTierLocked,
        supportsBossBattle,
        srsDueCount,
        srsTotalCount = 0,
        completedMemoryReviews,
        claimedLessonIds,
        lang = 'en',
    } = params;
    const t = (
        en: string,
        es: string,
        pt: string,
        fr: string,
        ko: string,
        ja: string,
        ru: string
    ): string => {
        switch (lang) {
            case 'es':
                return es;
            case 'pt':
                return pt;
            case 'fr':
                return fr;
            case 'ko':
                return ko;
            case 'ja':
                return ja;
            case 'ru':
                return ru;
            default:
                return en;
        }
    };
    const localizedTierName = translateTierMeta(tier, lang).name;

    const getPreviewFen = (lesson: OpeningLessonItem): string => {
        const nonPlan = (lesson.walkthrough ?? []).filter((w) => !w.isPlanStep);
        return (
            nonPlan[nonPlan.length - 1]?.afterFen ??
            lesson.steps[lesson.steps.length - 1]?.fen ??
            DEFAULT_FEN
        );
    };

    const cleanSub = (sub: string) => sub.replace(/\s*·\s*Moves?\s*[\d–-]+$/i, '').trim();

    const nodes: DuolingoPathNode[] = [];
    let foundActive = false;

    const lessonCountDone = lessons.filter((l) => completedIds.has(l.id)).length;

    lessons.forEach((lesson) => {
        const isDone = !isTierLocked && completedIds.has(lesson.id);
        const isPuzzle = lesson.cmsTaskType === 'PUZZLE';
        const isQuiz = lesson.cmsTaskType === 'QUIZ';
        const isBoss = lesson.kind === 'boss' || lesson.cmsTaskType === 'PRACTICE_GAME';
        const isDrill = !isPuzzle && !isQuiz && !isBoss && lesson.kind === 'drill';
        const nodeType: DuolingoNodeType = isBoss
            ? 'boss'
            : isPuzzle
              ? 'puzzle'
              : isQuiz
                ? 'quiz'
                : isDrill
                  ? 'drill'
                  : 'theory';
        const launchMode: 'explain' | 'training' | 'boss' = isBoss
            ? supportsBossBattle
                ? 'boss'
                : 'training'
            : isDrill
              ? 'training'
              : 'explain';

        let status: DuolingoNodeStatus;
        if (isTierLocked) {
            status = 'locked';
        } else if (isDone) {
            status = 'completed';
        } else if (!foundActive) {
            status = 'active';
            foundActive = true;
        } else {
            status = 'locked';
        }

        const bossDefeated = bossDefeatedIds.has(lesson.id);
        const badgeLabel = isBoss
            ? supportsBossBattle
                ? t('Practice Game', 'Partida práctica', 'Partida prática', 'Partie d’entraînement', '실전 연습 대국', '実践練習対局', 'Тренировочная партия')
                : t('Unit Challenge', 'Desafío de unidad', 'Desafio da unidade', 'Défi d’unité', '유닛 챌린지', 'ユニットチャレンジ', 'Испытание раздела')
            : isPuzzle
              ? t('Tactical Puzzle', 'Problema táctico', 'Problema tático', 'Problème tactique', '전술 퍼즐', 'タクティクスパズル', 'Тактическая задача')
              : isQuiz
                ? t('Knowledge Quiz', 'Cuestionario', 'Quiz de conhecimento', 'Quiz', '지식 퀴즈', '知識クイズ', 'Викторина')
                : isDrill
                  ? lesson.cmsTaskType === 'REVIEW'
                      ? t('Memory Review', 'Repaso de memoria', 'Revisão de memória', 'Révision mémoire', '기억 복습', '記憶復習', 'Повторение памяти')
                      : t('Move Recognition', 'Reconocimiento', 'Reconhecimento de lances', 'Reconnaissance des coups', '수순 인식', '手順認識', 'Распознавание ходов')
                  : t('Guided Theory', 'Teoría guiada', 'Teoria guiada', 'Théorie guidée', '가이드 이론', 'ガイド理論', 'Теория с разбором');

        const rewardAlreadyClaimed = Boolean(claimedLessonIds?.has(lesson.id));
        const gemSuffix = rewardAlreadyClaimed
            ? ''
            : ` · +${lesson.xpReward} ${t('Gems', 'Gemas', 'Gemas', 'Gemmes', '젬', 'ジェム', 'крист.')}`;
        const ctaLabel = isTierLocked
            ? t(
                  'Unlock Unit to Play',
                  'Desbloquea la unidad para jugar',
                  'Desbloqueie a unidade para jogar',
                  'Débloquez l’unité pour jouer',
                  '유닛을 잠금 해제하고 플레이',
                  'ユニットを解放してプレイ',
                  'Откройте раздел, чтобы играть'
              )
            : status === 'locked'
              ? t(
                    'Complete Previous Task',
                    'Completa la tarea anterior',
                    'Conclua a tarefa anterior',
                    'Terminez la tâche précédente',
                    '이전 과제를 완료하세요',
                    '前のタスクを完了してください',
                    'Завершите предыдущее задание'
                )
              : isDone
                ? isBoss && supportsBossBattle
                    ? t('Rematch Boss', 'Revancha con el jefe', 'Revanche com o chefe', 'Revanche contre le boss', '보스 재도전', 'ボスに再挑戦', 'Реванш с боссом')
                    : t('Practice Again', 'Practicar de nuevo', 'Praticar novamente', 'S’entraîner à nouveau', '다시 연습하기', 'もう一度練習', 'Повторить тренировку')
                : isBoss && supportsBossBattle
                  ? `${t('Play Practice Game', 'Jugar partida práctica', 'Jogar partida prática', 'Jouer la partie d’entraînement', '실전 대국 플레이', '実践練習をプレイ', 'Сыграть тренировочную партию')}${gemSuffix}`
                  : isPuzzle
                    ? `${t('Solve Puzzle', 'Resolver problema', 'Resolver problema', 'Résoudre le problème', '퍼즐 풀기', 'パズルを解く', 'Решить задачу')}${gemSuffix}`
                    : isQuiz
                      ? `${t('Take Quiz', 'Hacer cuestionario', 'Fazer quiz', 'Faire le quiz', '퀴즈 풀기', 'クイズに挑戦', 'Пройти викторину')}${gemSuffix}`
                      : isDrill
                        ? `${t('Start Drill', 'Iniciar práctica', 'Iniciar treino', 'Lancer l’exercice', '훈련 시작', 'ドリル開始', 'Начать тренировку')}${gemSuffix}`
                        : `${t('Start Lesson', 'Iniciar lección', 'Iniciar lição', 'Commencer la leçon', '레슨 시작', 'レッスン開始', 'Начать урок')}${gemSuffix}`;

        nodes.push({
            id: lesson.id,
            type: nodeType,
            status,
            title: lesson.title,
            subtitle: cleanSub(lesson.subtitle),
            badgeLabel,
            ctaLabel,
            gemReward: lesson.xpReward,
            moveCount: lesson.steps.length,
            previewFen: getPreviewFen(lesson),
            eco: lesson.eco,
            bookRef: lesson.bookRef,
            keyIdea: lesson.keyIdea,
            lesson,
            bossDefeated,
            launchMode,
            offsetX: getSCurveOffset(nodes.length, tierIdx),
            ringProgress: isDone ? 1 : status === 'active' ? 0.35 : 0,
        });
    });

    // Final node on the unit S-curve: Spaced Repetition / Unit Review Checkpoint
    const allLessonsDone = !isTierLocked && lessons.length > 0 && lessonCountDone >= lessons.length;
    const reviewNodeId = `${courseKey}:${tier.id}:srs-review`;
    const courseReviewKey = `${courseKey}:srs-review`.toLowerCase();
    const hasCompletedReviewRecord = Boolean(
        completedMemoryReviews &&
            (completedMemoryReviews.has(reviewNodeId.toLowerCase()) ||
                completedMemoryReviews.has(courseReviewKey))
    );
    const isReviewCompleted =
        !isTierLocked &&
        allLessonsDone &&
        (hasCompletedReviewRecord || (srsDueCount === 0 && srsTotalCount > 0));

    const reviewStatus: DuolingoNodeStatus = isTierLocked
        ? 'locked'
        : !allLessonsDone
          ? 'locked'
          : isReviewCompleted
            ? 'completed'
            : 'active';

    nodes.push({
        id: reviewNodeId,
        type: 'review',
        status: reviewStatus,
        title:
            reviewStatus === 'locked'
                ? t(
                      `${tier.name} Memory Review`,
                      `Repaso de memoria · ${localizedTierName}`,
                      `Revisão de memória · ${localizedTierName}`,
                      `Révision mémoire · ${localizedTierName}`,
                      `기억 복습 · ${localizedTierName}`,
                      `記憶復習 · ${localizedTierName}`,
                      `Повторение памяти · ${localizedTierName}`
                  )
                : isReviewCompleted
                  ? t(
                        `${tier.name} Memory Review`,
                        `Repaso de memoria · ${localizedTierName}`,
                        `Revisão de memória · ${localizedTierName}`,
                        `Révision mémoire · ${localizedTierName}`,
                        `기억 복습 · ${localizedTierName}`,
                        `記憶復習 · ${localizedTierName}`,
                        `Повторение памяти · ${localizedTierName}`
                    )
                  : srsDueCount > 0
                    ? t(
                          `Memory Review (${srsDueCount} Due)`,
                          `Repaso de memoria (${srsDueCount} pend.)`,
                          `Revisão de memória (${srsDueCount} pend.)`,
                          `Révision mémoire (${srsDueCount} à revoir)`,
                          `기억 복습 (${srsDueCount}개 예정)`,
                          `記憶復習（残り${srsDueCount}件）`,
                          `Повторение памяти (${srsDueCount})`
                      )
                    : t(
                          `${tier.name} Mastery Review`,
                          `Repaso de dominio · ${localizedTierName}`,
                          `Revisão de domínio · ${localizedTierName}`,
                          `Révision de maîtrise · ${localizedTierName}`,
                          `마스터리 복습 · ${localizedTierName}`,
                          `マスタリー復習 · ${localizedTierName}`,
                          `Проверка мастерства · ${localizedTierName}`
                      ),
        subtitle:
            reviewStatus === 'locked'
                ? t(
                      'Finish the previous tasks to unlock Memory Review.',
                      'Completa las tareas anteriores para desbloquear el repaso de memoria.',
                      'Conclua as tarefas anteriores para desbloquear a revisão de memória.',
                      'Terminez les tâches précédentes pour débloquer la révision mémoire.',
                      '기억 복습을 열려면 이전 과제를 완료하세요.',
                      '記憶復習を解放するには前のタスクを完了してください。',
                      'Завершите предыдущие задания, чтобы открыть повторение памяти.'
                  )
                : isReviewCompleted
                  ? srsDueCount > 0
                      ? t(
                            `Completed! You have ${srsDueCount} new ${srsDueCount === 1 ? 'position' : 'positions'} ready to practice anytime.`,
                            `¡Completado! Tienes ${srsDueCount} ${srsDueCount === 1 ? 'posición nueva' : 'posiciones nuevas'} listas para practicar cuando quieras.`,
                            `Concluído! Você tem ${srsDueCount} ${srsDueCount === 1 ? 'nova posição pronta' : 'novas posições prontas'} para praticar quando quiser.`,
                            `Terminé ! Vous avez ${srsDueCount} ${srsDueCount === 1 ? 'nouvelle position prête' : 'nouvelles positions prêtes'} à pratiquer à tout moment.`,
                            `완료! 언제든 연습할 수 있는 새 포지션이 ${srsDueCount}개 준비되어 있습니다.`,
                            `完了！いつでも練習できる新しい局面が${srsDueCount}問あります。`,
                            `Завершено! У вас есть ${srsDueCount} новых позиций для тренировки в любое время.`
                        )
                      : t(
                            'Completed! Your moves are locked into memory. Review again anytime.',
                            '¡Completado! Tus jugadas están fijadas en memoria. Repasa cuando quieras.',
                            'Concluído! Seus lances estão fixados na memória. Revise quando quiser.',
                            'Terminé ! Vos coups sont gravés en mémoire. Révisez à tout moment.',
                            '완료! 수순이 기억에 각인되었습니다. 언제든 다시 복습하세요.',
                            '完了！手順が記憶に定着しました。いつでも再復習できます。',
                            'Завершено! Ходы закреплены в памяти. Повторяйте в любое время.'
                        )
                  : srsDueCount > 0
                    ? t(
                          'Practice your missed and key moves to lock them into memory.',
                          'Practica tus jugadas falladas y clave para fijarlas en tu memoria.',
                          'Pratique seus lances errados e lances-chave para fixá-los na memória.',
                          'Travaillez vos coups manqués et coups clés pour les mémoriser durablement.',
                          '틀린 수와 핵심 수를 반복 연습해 완전히 기억하세요.',
                          '間違えた手と重要な手を練習して記憶に定着させましょう。',
                          'Повторите пропущенные и ключевые ходы, чтобы закрепить их в памяти.'
                      )
                    : t(
                          'Unit mastered! Run a quick spaced-repetition drill to keep every move sharp.',
                          '¡Unidad dominada! Haz un repaso rápido para mantener tus jugadas afiladas.',
                          'Unidade dominada! Faça um treino rápido de repetição espaciada para manter cada lance afiado.',
                          'Unité maîtrisée ! Faites une courte révision espacée pour garder chaque coup précis.',
                          '유닛 마스터! 짧은 간격 반복 훈련으로 모든 수의 감각을 유지하세요.',
                          'ユニット制覇！短い間隔反復ドリルで手の精度を保ちましょう。',
                          'Раздел освоен! Пройдите быструю интервальную тренировку, чтобы держать форму.'
                      ),
        badgeLabel: isReviewCompleted
            ? t('Review Complete', 'Repaso completado', 'Revisão concluída', 'Révision terminée', '복습 완료', '復習完了', 'Повторение завершено')
            : t('Spaced Repetition', 'Repetición espaciada', 'Repetição espaciada', 'Répétition espacée', '간격 반복', '間隔反復', 'Интервальное повторение'),
        ctaLabel: isTierLocked
            ? t(
                  'Unlock Unit to Play',
                  'Desbloquea la unidad para jugar',
                  'Desbloqueie a unidade para jogar',
                  'Débloquez l’unité pour jouer',
                  '유닛을 잠금 해제하고 플레이',
                  'ユニットを解放してプレイ',
                  'Откройте раздел, чтобы играть'
              )
            : reviewStatus === 'locked'
              ? t(
                    'Complete Previous Tasks',
                    'Completa las tareas anteriores',
                    'Conclua as tarefas anteriores',
                    'Terminez les tâches précédentes',
                    '이전 과제 완료',
                    '前のタスクを完了',
                    'Завершите предыдущие задания'
                )
              : isReviewCompleted
                ? srsDueCount > 0
                    ? t(
                          `Practice Again (${srsDueCount} Due)`,
                          `Practicar de nuevo (${srsDueCount} pend.)`,
                          `Praticar novamente (${srsDueCount} pend.)`,
                          `S’entraîner (${srsDueCount} à revoir)`,
                          `다시 연습 (${srsDueCount}개 예정)`,
                          `もう一度練習（残り${srsDueCount}件）`,
                          `Повторить (${srsDueCount})`
                      )
                    : t('Practice Again', 'Practicar de nuevo', 'Praticar novamente', 'S’entraîner à nouveau', '다시 연습하기', 'もう一度練習', 'Повторить тренировку')
                : srsDueCount > 0
                  ? t(
                        `Review ${srsDueCount} Positions`,
                        `Repasar ${srsDueCount} posiciones`,
                        `Revisar ${srsDueCount} posições`,
                        `Réviser ${srsDueCount} positions`,
                        `${srsDueCount}개 포지션 복습`,
                        `${srsDueCount}局面を復習`,
                        `Повторить ${srsDueCount} поз.`
                    )
                  : t('Open Memory Deck', 'Abrir mazo de memoria', 'Abrir baralho de memória', 'Ouvrir le paquet mémoire', '기억 덱 열기', '記憶デッキを開く', 'Открыть колоду памяти'),
        gemReward: 15,
        offsetX: getSCurveOffset(nodes.length, tierIdx),
        ringProgress:
            isReviewCompleted || allLessonsDone
                ? 1
                : lessonCountDone / Math.max(1, lessons.length),
    });

    return nodes;
}

/**
 * Generates short, witty, universal Oscar-inspired Mule Mentor speech-bubble quips along the path.
 * Never depends on Chess.com accounts — same engaging chess academy experience for everyone!
 */
export function getMentorPathQuip(params: {
    topicName: string;
    tierName: string;
    tierIdx: number;
    completedInTier: number;
    totalInTier: number;
    isTierLocked: boolean;
    chestReady: boolean;
    chestClaimed: boolean;
    srsDueCount: number;
    tipCycle?: number;
    lang?: AppLanguage;
}): { headline: string; body: string } {
    const {
        topicName,
        tierName,
        tierIdx,
        completedInTier,
        totalInTier,
        isTierLocked,
        chestReady,
        chestClaimed,
        srsDueCount,
        tipCycle = 0,
        lang = 'en',
    } = params;
    const t = (
        en: string,
        es: string,
        pt: string,
        fr: string,
        ko: string,
        ja: string,
        ru: string
    ): string => {
        switch (lang) {
            case 'es':
                return es;
            case 'pt':
                return pt;
            case 'fr':
                return fr;
            case 'ko':
                return ko;
            case 'ja':
                return ja;
            case 'ru':
                return ru;
            default:
                return en;
        }
    };

    const targetElo = getUnitTargetElo(tierIdx);

    if (tipCycle > 0) {
        const extraTips = [
            {
                headline: t('Grandmaster Habit', 'Hábito de Gran Maestro', 'Hábito de Grande Mestre', 'Réflexe de Grand Maître', '그랜드마스터 습관', 'グランドマスターの習慣', 'Привычка гроссмейстера'),
                body: t(
                    `Ask what your opponent's last move left undefended in the ${topicName}.`,
                    `Pregúntate qué dejó indefenso la última jugada de tu rival en ${topicName}.`,
                    `Pergunte o que o último lance do adversário deixou indefeso em ${topicName}.`,
                    `Demandez-vous ce que le dernier coup adverse a laissé sans défense dans ${topicName}.`,
                    `${topicName}에서 상대의 직전 수가 무엇을 무방비로 두었는지 확인하세요.`,
                    `${topicName}で相手の直前の手が何を守れなくなったか確認しましょう。`,
                    `Спросите себя, что оставил без защиты последний ход соперника в «${topicName}».`
                ),
            },
            {
                headline: t('Beat the Boss!', '¡Vence al jefe!', 'Derrote o chefe!', 'Battez le Boss !', '보스를 이겨라!', 'ボスを倒せ！', 'Победите босса!'),
                body: t(
                    'Hold 8 moves in a Boss Match to prove you own this unit under pressure.',
                    'Resiste 8 jugadas en un Duelo Jefe para demostrar que dominas esta unidad bajo presión.',
                    'Resista 8 lances em um Duelo Chefe para provar que você domina esta unidade sob pressão.',
                    'Tenez 8 coups dans un Duel Boss pour prouver que vous maîtrisez cette unité sous pression.',
                    '보스 매치에서 8수를 버텨 압박 속에서도 이 유닛을 완벽히 익혔음을 증명하세요.',
                    'ボス戦で8手耐え抜き、プレッシャー下でもこのユニットを自在に扱えることを証明しましょう。',
                    'Выдержите 8 ходов в битве с боссом, чтобы доказать владение разделом под давлением.'
                ),
            },
            {
                headline: t('Build Muscle Memory', 'Crea memoria muscular', 'Crie memória muscular', 'Créez des automatismes', '근육 기억 만들기', '体で覚える反復', 'Мышечная память'),
                body: t(
                    `Short daily drills lock every ${topicName} line into instant recall.`,
                    `Prácticas diarias cortas fijan cada línea de ${topicName} en tu memoria inmediata.`,
                    `Treinos diários curtos fixam cada linha de ${topicName} na memória imediata.`,
                    `De courts exercices quotidiens gravent chaque ligne de ${topicName} en mémoire immédiate.`,
                    `매일 짧은 훈련으로 ${topicName}의 모든 라인을 즉각 떠올리게 만드세요.`,
                    `毎日の短いドリルで${topicName}のあらゆる変化を瞬時に思い出せるようになります。`,
                    `Короткие ежедневные тренировки закрепляют каждый вариант «${topicName}» в памяти.`
                ),
            },
            {
                headline: t('Climb to 1900 Elo', 'Sube a 1900 Elo', 'Chegue aos 1900 Elo', 'Visez les 1900 Elo', '1900 Elo 도전', '1900 Eloを目指そう', 'К 1900 Эло'),
                body: t(
                    `Every lesson, chest, and boss crown boosts your ${topicName} Mastery Rating!`,
                    `¡Cada lección, cofre y corona de jefe impulsa tu nivel de dominio en ${topicName}!`,
                    `Cada lição, baú e coroa de chefe aumenta seu rating de domínio em ${topicName}!`,
                    `Chaque leçon, coffre et couronne de boss augmente votre niveau de maîtrise en ${topicName} !`,
                    `모든 레슨, 상자, 보스 왕관이 ${topicName} 마스터리 레이팅을 높여 줍니다!`,
                    `すべてのレッスン、宝箱、ボス王冠が${topicName}のマスタリーレートを押し上げます！`,
                    `Каждый урок, сундук и корона босса повышают ваш рейтинг мастерства в «${topicName}»!`
                ),
            },
        ];
        return extraTips[(tipCycle - 1) % extraTips.length];
    }

    if (isTierLocked) {
        return {
            headline: t(
                `Ready for ${targetElo} Elo?`,
                `¿Listo para ${targetElo} Elo?`,
                `Pronto para ${targetElo} Elo?`,
                `Prêt pour ${targetElo} Elo ?`,
                `${targetElo} Elo에 도전할 준비가 되셨나요?`,
                `${targetElo} Eloへの準備はできましたか？`,
                `Готовы к ${targetElo} Эло?`
            ),
            body: t(
                `Master the previous unit or unlock ${tierName} with your Mule Gems!`,
                `¡Domina la unidad anterior o desbloquea ${tierName} con tus Mule Gems!`,
                `Domine a unidade anterior ou desbloqueie ${tierName} com suas Mule Gems!`,
                `Maîtrisez l’unité précédente ou débloquez ${tierName} avec vos Gemmes Mule !`,
                `이전 유닛을 마스터하거나 Mule Gems로 ${tierName} 티어를 잠금 해제하세요!`,
                `前のユニットを制覇するか、Mule Gemsで${tierName}を解放しましょう！`,
                `Освойте предыдущий раздел или откройте «${tierName}» за Mule Gems!`
            ),
        };
    }
    if (chestReady && !chestClaimed) {
        return {
            headline: t('Treasure unlocked!', '¡Tesoro desbloqueado!', 'Tesouro desbloqueado!', 'Trésor débloqué !', '보물 잠금 해제!', '宝箱アンロック！', 'Сокровище открыто!'),
            body: t(
                `Tap the glowing chest on the trail to grab +${PATH_CHEST_REWARD_GEMS} Mule Gems!`,
                `¡Toca el cofre brillante del camino para reclamar +${PATH_CHEST_REWARD_GEMS} Mule Gems!`,
                `Toque no baú brilhante da trilha para coletar +${PATH_CHEST_REWARD_GEMS} Mule Gems!`,
                `Touchez le coffre lumineux sur le parcours pour récupérer +${PATH_CHEST_REWARD_GEMS} Gemmes Mule !`,
                `경로 위 빛나는 상자를 눌러 +${PATH_CHEST_REWARD_GEMS} Mule Gems를 받으세요!`,
                `光る宝箱をタップして +${PATH_CHEST_REWARD_GEMS} Mule Gems を獲得しましょう！`,
                `Нажмите на сияющий сундук на пути, чтобы забрать +${PATH_CHEST_REWARD_GEMS} Mule Gems!`
            ),
        };
    }
    if (completedInTier >= totalInTier && totalInTier > 0) {
        return {
            headline: t(`${tierName} mastered!`, `¡${tierName} dominado!`, `${tierName} dominado!`, `${tierName} maîtrisé !`, `${tierName} 마스터 완료!`, `${tierName}制覇！`, `«${tierName}» освоен!`),
            body:
                srsDueCount > 0
                    ? t(
                          `Sharp play! Drill ${srsDueCount} memory cards or jump to the next unit.`,
                          `¡Juego preciso! Practica ${srsDueCount} tarjetas de memoria o pasa a la siguiente unidad.`,
                          `Jogo afiado! Treine ${srsDueCount} cartões de memória ou avance para a próxima unidade.`,
                          `Jeu précis ! Révisez ${srsDueCount} cartes mémoire ou passez à l’unité suivante.`,
                          `날카로운 플레이입니다! 기억 카드 ${srsDueCount}개를 복습하거나 다음 유닛으로 넘어가세요.`,
                          `見事な指し回し！記憶カード${srsDueCount}枚を復習するか次のユニットへ進みましょう。`,
                          `Отличная игра! Повторите ${srsDueCount} карточек памяти или переходите к следующему разделу.`
                      )
                    : t(
                          `You owned ${targetElo}-level ${topicName}! Ready to climb higher?`,
                          `¡Dominaste ${topicName} a nivel ${targetElo}! ¿Listo para subir más?`,
                          `Você dominou ${topicName} no nível ${targetElo}! Pronto para subir mais?`,
                          `Vous maîtrisez ${topicName} au niveau ${targetElo} ! Prêt à monter encore ?`,
                          `${targetElo} 수준의 ${topicName}을 정복했습니다! 더 높이 올라갈까요?`,
                          `${targetElo}レベルの${topicName}を制覇しました！さらに上を目指しますか？`,
                          `Вы освоили «${topicName}» на уровне ${targetElo}! Готовы подняться выше?`
                      ),
        };
    }
    if (completedInTier === totalInTier - 1 && totalInTier > 1) {
        return {
            headline: t('Boss Match time!', '¡Hora del Duelo Jefe!', 'Hora do Duelo Chefe!', 'Place au Duel Boss !', '보스 매치 시간!', 'ボス戦の時間だ！', 'Время битвы с боссом!'),
            body: t(
                `One last duel in ${tierName} — let's see if your ${topicName} holds up!`,
                `Un último duelo en ${tierName} — ¡veamos si tu ${topicName} resiste!`,
                `Um último duelo em ${tierName} — vamos ver se a sua ${topicName} segura a pressão!`,
                `Un dernier duel en ${tierName} — voyons si votre ${topicName} tient le choc !`,
                `${tierName}의 마지막 승부입니다 — ${topicName} 실력을 시험해 볼까요!`,
                `${tierName}最後の決戦です。あなたの${topicName}が通用するか試しましょう！`,
                `Последняя дуэль в «${tierName}» — проверим ваш «${topicName}» в деле!`
            ),
        };
    }
    if (completedInTier > 0) {
        return {
            headline: t(
                `${completedInTier}/${totalInTier} steps cleared!`,
                `¡${completedInTier}/${totalInTier} pasos completados!`,
                `${completedInTier}/${totalInTier} etapas concluídas!`,
                `${completedInTier}/${totalInTier} étapes terminées !`,
                `${completedInTier}/${totalInTier}단계 완료!`,
                `${completedInTier}/${totalInTier}ステップ達成！`,
                `Пройдено ${completedInTier}/${totalInTier} шагов!`
            ),
            body: t(
                `You're building real ${topicName} instinct — tap the glowing step!`,
                `Estás creando verdadero instinto en ${topicName} — ¡toca el paso brillante!`,
                `Você está desenvolvendo verdadeiro instinto em ${topicName} — toque na etapa brilhante!`,
                `Vous développez un vrai instinct en ${topicName} — cliquez sur l’étape lumineuse !`,
                `진짜 ${topicName} 감각이 쌓이고 있습니다 — 빛나는 단계를 눌러 계속하세요!`,
                `本物の${topicName}の直感が身についてきました。光るステップをタップしましょう！`,
                `У вас формируется настоящее чутьё в «${topicName}» — нажмите на следующий шаг!`
            ),
        };
    }
    return {
        headline: t(
            `Welcome to ${targetElo} Elo!`,
            `¡Bienvenido a ${targetElo} Elo!`,
            `Bem-vindo aos ${targetElo} Elo!`,
            `Bienvenue à ${targetElo} Elo !`,
            `${targetElo} Elo에 오신 것을 환영합니다!`,
            `${targetElo} Eloへようこそ！`,
            `Добро пожаловать на уровень ${targetElo} Эло!`
        ),
        body: t(
            `Tap the glowing step to learn ${topicName} move by move.`,
            `Toca el paso brillante para aprender ${topicName} jugada a jugada.`,
            `Toque na etapa brilhante para aprender ${topicName} lance a lance.`,
            `Cliquez sur l’étape lumineuse pour apprendre ${topicName} coup par coup.`,
            `빛나는 단계를 눌러 ${topicName}을 한 수씩 배워 보세요.`,
            `光るステップをタップして${topicName}を1手ずつ学びましょう。`,
            `Нажмите на сияющий шаг, чтобы изучать «${topicName}» ход за ходом.`
        ),
    };
}

/**
 * Generates Oscar-style playful rivalry commentary during Boss Battles.
 */
export function getMentorBossQuip(params: {
    status: 'playing' | 'won' | 'lost';
    verdict?: 'book' | 'good' | 'inaccuracy' | 'blunder';
    movesSurvived: number;
    shieldsLeft: number;
    openingName: string;
    lang?: AppLanguage;
}): string {
    const { status, verdict, movesSurvived, shieldsLeft, openingName, lang = 'en' } = params;
    const t = (
        en: string,
        es: string,
        pt: string,
        fr: string,
        ko: string,
        ja: string,
        ru: string
    ): string => {
        switch (lang) {
            case 'es':
                return es;
            case 'pt':
                return pt;
            case 'fr':
                return fr;
            case 'ko':
                return ko;
            case 'ja':
                return ja;
            case 'ru':
                return ru;
            default:
                return en;
        }
    };

    if (status === 'won') {
        return shieldsLeft === 3
            ? t(
                  `Flawless! Not a single scratch in the ${openingName}. You actually outplayed me!`,
                  `¡Impecable! Ni un rasguño en ${openingName}. ¡De verdad me superaste!`,
                  `Impecável! Nenhum arranhão em ${openingName}. Você realmente me superou!`,
                  `Impeccable ! Pas la moindre erreur dans ${openingName}. Vous m’avez vraiment surclassé !`,
                  `완벽합니다! ${openingName}에서 단 하나의 실수도 없었네요. 정말 저를 압도했습니다!`,
                  `完璧です！${openingName}で一度のミスもなし。本当に一本取られました！`,
                  `Безупречно! Ни одной ошибки в «${openingName}». Вы действительно меня переиграли!`
              )
            : t(
                  `Well fought! You held the ${openingName} plan under pressure and earned my respect.`,
                  `¡Bien luchado! Mantuviste el plan de ${openingName} bajo presión y te ganaste mi respeto.`,
                  `Boa luta! Você manteve o plano de ${openingName} sob pressão e ganhou o meu respeito.`,
                  `Bien joué ! Vous avez tenu le plan de ${openingName} sous pression et gagné mon respect.`,
                  `훌륭한 승부였습니다! 압박 속에서도 ${openingName} 플랜을 지켜냈네요.`,
                  `見事な戦いぶり！プレッシャーの中でも${openingName}の計画を守り抜きました。`,
                  `Отличная борьба! Вы выдержали план в «${openingName}» под давлением и заслужили уважение.`
              );
    }
    if (status === 'lost') {
        return t(
            `Aha! Got you this round. Don't worry — I saved your blunders into Memory Review. Rematch?`,
            `¡Ajá! Te atrapé esta ronda. No te preocupes — guardé tus errores en Repaso de memoria. ¿Revancha?`,
            `Aha! Peguei você desta vez. Não se preocupe — salvei seus erros na Revisão de Memória. Revanche?`,
            `Aha ! Je vous ai eu sur cette manche. Pas d’inquiétude — j’ai ajouté vos gaffes dans Révision mémoire. Revanche ?`,
            `아하! 이번 판은 제가 이겼네요. 걱정 마세요 — 실수한 수들은 기억 복습에 저장해 두었습니다. 재도전할까요?`,
            `おっと、今回は私の勝ちです！ご安心ください、ミスした手は記憶復習に保存しておきました。再戦しますか？`,
            `Ага! В этот раз победа за мной. Не переживайте — ваши ошибки сохранены в «Повторении памяти». Реванш?`
        );
    }
    if (!verdict) {
        return t(
            `Show me what you learned in the ${openingName}. I won't go easy on sidelines!`,
            `Muéstrame lo que aprendiste en ${openingName}. ¡No seré blando con las variantes secundarias!`,
            `Mostre-me o que você aprendeu em ${openingName}. Não vou facilitar nas variantes secundárias!`,
            `Montrez-moi ce que vous avez appris dans ${openingName}. Je ne vous ferai aucun cadeau sur les variantes secondaires !`,
            `${openingName}에서 배운 실력을 보여 주세요. 사이드라인도 봐주지 않겠습니다!`,
            `${openingName}で学んだ成果を見せてください。サイドラインも容赦しませんよ！`,
            `Покажите, чему вы научились в «${openingName}». С побочными вариантами поблажек не будет!`
        );
    }
    if (verdict === 'book') {
        return movesSurvived >= 5
            ? t(
                  `Pure Grandmaster theory! Only a few more moves to beat me...`,
                  `¡Pura teoría de Gran Maestro! Solo unas jugadas más para vencerme...`,
                  `Pura teoria de Grande Mestre! Faltam só mais alguns lances para me derrotar...`,
                  `De la pure théorie de Grand Maître ! Plus que quelques coups pour me battre...`,
                  `완벽한 그랜드마스터 이론입니다! 몇 수만 더 버티면 승리입니다...`,
                  `まさにグランドマスター級の定跡です！あと数手であなたの勝ちです…`,
                  `Чистая гроссмейстерская теория! Осталось всего несколько ходов до победы...`
              )
            : t(
                  `Right out of the book! Let's see how deep your prep goes.`,
                  `¡Directo del libro! Veamos qué tan profunda es tu preparación.`,
                  `Direto do livro! Vamos ver até onde vai a sua preparação.`,
                  `Tout droit sorti de la théorie ! Voyons jusqu’où va votre préparation.`,
                  `정석 그대로네요! 준비가 얼마나 깊은지 지켜보겠습니다.`,
                  `定跡どおりの好手！どこまで研究しているか見せてもらいましょう。`,
                  `Прямо по теории! Посмотрим, насколько глубока ваша подготовка.`
              );
    }
    if (verdict === 'good') {
        return t(
            `Clever practical move — you're keeping your pieces coordinated.`,
            `Jugada práctica inteligente — mantienes tus piezas bien coordinadas.`,
            `Lance prático inteligente — você está mantendo suas peças coordenadas.`,
            `Bon coup pratique — vos pièces restent bien coordonnées.`,
            `영리한 실전 수입니다 — 기물들의 조화가 훌륭합니다.`,
            `巧みな実戦的手です。駒の連携がしっかり保たれています。`,
            `Умный практичный ход — ваши фигуры отлично взаимодействуют.`
        );
    }
    if (verdict === 'inaccuracy') {
        return t(
            `Hmm, a tiny slip! You survived, but there was a sharper square.`,
            `Mmm, ¡un pequeño desliz! Sobreviviste, pero había una casilla más aguda.`,
            `Hum, um pequeno deslize! Você sobreviveu, mas havia uma casa mais afiada.`,
            `Hmm, petite imprécision ! Vous tenez bon, mais il y avait une case plus tranchante.`,
            `음, 작은 실수네요! 버텨냈지만 더 날카로운 칸이 있었습니다.`,
            `おっと、わずかな緩手！耐えましたが、もっと鋭いマスがありました。`,
            `Хм, небольшая неточность! Вы держитесь, но было более острое поле.`
        );
    }
    return t(
        `Ouch — that walks right into my trap! Check the green arrow and keep your guard up.`,
        `¡Ay — eso cae directo en mi trampa! Mira la flecha verde y mantén la guardia alta.`,
        `Ai — isso cai direto na minha armadilha! Veja a seta verde e mantenha a guarda alta.`,
        `Aïe — vous tombez droit dans mon piège ! Regardez la flèche verte et restez sur vos gardes.`,
        `앗 — 제 함정에 딱 걸렸네요! 초록색 화살표를 확인하고 방어를 단단히 하세요.`,
        `あ痛っ、罠にハマりましたね！緑の矢印を確認して警戒を緩めないでください。`,
        `Ой — прямо в мою ловушку! Посмотрите на зелёную стрелку и будьте начеку.`
    );
}
