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
    const t = (en: string, es: string, pt: string): string =>
        lang === 'pt' ? pt : lang === 'es' ? es : en;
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
                ? t('Practice Game', 'Partida práctica', 'Partida prática')
                : t('Unit Challenge', 'Desafío de unidad', 'Desafio da unidade')
            : isPuzzle
              ? t('Tactical Puzzle', 'Problema táctico', 'Problema tático')
              : isQuiz
                ? t('Knowledge Quiz', 'Cuestionario', 'Quiz de conhecimento')
                : isDrill
                  ? lesson.cmsTaskType === 'REVIEW'
                      ? t('Memory Review', 'Repaso de memoria', 'Revisão de memória')
                      : t('Move Recognition', 'Reconocimiento', 'Reconhecimento de lances')
                  : t('Guided Theory', 'Teoría guiada', 'Teoria guiada');

        const rewardAlreadyClaimed = Boolean(claimedLessonIds?.has(lesson.id));
        const gemSuffix = rewardAlreadyClaimed
            ? ''
            : ` · +${lesson.xpReward} ${t('Gems', 'Gemas', 'Gemas')}`;
        const ctaLabel = isTierLocked
            ? t('Unlock Unit to Play', 'Desbloquea la unidad para jugar', 'Desbloqueie a unidade para jogar')
            : status === 'locked'
              ? t('Complete Previous Task', 'Completa la tarea anterior', 'Conclua a tarefa anterior')
              : isDone
                ? isBoss && supportsBossBattle
                    ? t('Rematch Boss', 'Revancha con el jefe', 'Revanche com o chefe')
                    : t('Practice Again', 'Practicar de nuevo', 'Praticar novamente')
                : isBoss && supportsBossBattle
                  ? `${t('Play Practice Game', 'Jugar partida práctica', 'Jogar partida prática')}${gemSuffix}`
                  : isPuzzle
                    ? `${t('Solve Puzzle', 'Resolver problema', 'Resolver problema')}${gemSuffix}`
                    : isQuiz
                      ? `${t('Take Quiz', 'Hacer cuestionario', 'Fazer quiz')}${gemSuffix}`
                      : isDrill
                        ? `${t('Start Drill', 'Iniciar práctica', 'Iniciar treino')}${gemSuffix}`
                        : `${t('Start Lesson', 'Iniciar lección', 'Iniciar lição')}${gemSuffix}`;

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
                      `Revisão de memória · ${localizedTierName}`
                  )
                : isReviewCompleted
                  ? t(
                        `${tier.name} Memory Review`,
                        `Repaso de memoria · ${localizedTierName}`,
                        `Revisão de memória · ${localizedTierName}`
                    )
                  : srsDueCount > 0
                    ? t(
                          `Memory Review (${srsDueCount} Due)`,
                          `Repaso de memoria (${srsDueCount} pend.)`,
                          `Revisão de memória (${srsDueCount} pend.)`
                      )
                    : t(
                          `${tier.name} Mastery Review`,
                          `Repaso de dominio · ${localizedTierName}`,
                          `Revisão de domínio · ${localizedTierName}`
                      ),
        subtitle:
            reviewStatus === 'locked'
                ? t(
                      'Finish the previous tasks to unlock Memory Review.',
                      'Completa las tareas anteriores para desbloquear el repaso de memoria.',
                      'Conclua as tarefas anteriores para desbloquear a revisão de memória.'
                  )
                : isReviewCompleted
                  ? srsDueCount > 0
                      ? t(
                            `Completed! You have ${srsDueCount} new ${srsDueCount === 1 ? 'position' : 'positions'} ready to practice anytime.`,
                            `¡Completado! Tienes ${srsDueCount} ${srsDueCount === 1 ? 'posición nueva' : 'posiciones nuevas'} listas para practicar cuando quieras.`,
                            `Concluído! Você tem ${srsDueCount} ${srsDueCount === 1 ? 'nova posição pronta' : 'novas posições prontas'} para praticar quando quiser.`
                        )
                      : t(
                            'Completed! Your moves are locked into memory. Review again anytime.',
                            '¡Completado! Tus jugadas están fijadas en memoria. Repasa cuando quieras.',
                            'Concluído! Seus lances estão fixados na memória. Revise quando quiser.'
                        )
                  : srsDueCount > 0
                    ? t(
                          'Practice your missed and key moves to lock them into memory.',
                          'Practica tus jugadas falladas y clave para fijarlas en tu memoria.',
                          'Pratique seus lances errados e lances-chave para fixá-los na memória.'
                      )
                    : t(
                          'Unit mastered! Run a quick spaced-repetition drill to keep every move sharp.',
                          '¡Unidad dominada! Haz un repaso rápido para mantener tus jugadas afiladas.',
                          'Unidade dominada! Faça um treino rápido de repetição espaciada para manter cada lance afiado.'
                      ),
        badgeLabel: isReviewCompleted
            ? t('Review Complete', 'Repaso completado', 'Revisão concluída')
            : t('Spaced Repetition', 'Repetición espaciada', 'Repetição espaciada'),
        ctaLabel: isTierLocked
            ? t(
                  'Unlock Unit to Play',
                  'Desbloquea la unidad para jugar',
                  'Desbloqueie a unidade para jogar'
              )
            : reviewStatus === 'locked'
              ? t(
                    'Complete Previous Tasks',
                    'Completa las tareas anteriores',
                    'Conclua as tarefas anteriores'
                )
              : isReviewCompleted
                ? srsDueCount > 0
                    ? t(
                          `Practice Again (${srsDueCount} Due)`,
                          `Practicar de nuevo (${srsDueCount} pend.)`,
                          `Praticar novamente (${srsDueCount} pend.)`
                      )
                    : t('Practice Again', 'Practicar de nuevo', 'Praticar novamente')
                : srsDueCount > 0
                  ? t(
                        `Review ${srsDueCount} Positions`,
                        `Repasar ${srsDueCount} posiciones`,
                        `Revisar ${srsDueCount} posições`
                    )
                  : t('Open Memory Deck', 'Abrir mazo de memoria', 'Abrir baralho de memória'),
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
    const t = (en: string, es: string, pt: string): string =>
        lang === 'pt' ? pt : lang === 'es' ? es : en;

    const targetElo = getUnitTargetElo(tierIdx);

    if (tipCycle > 0) {
        const extraTips = [
            {
                headline: t('Grandmaster Habit', 'Hábito de Gran Maestro', 'Hábito de Grande Mestre'),
                body: t(
                    `Ask what your opponent's last move left undefended in the ${topicName}.`,
                    `Pregúntate qué dejó indefenso la última jugada de tu rival en ${topicName}.`,
                    `Pergunte o que o último lance do adversário deixou indefeso em ${topicName}.`
                ),
            },
            {
                headline: t('Beat the Boss!', '¡Vence al jefe!', 'Derrote o chefe!'),
                body: t(
                    'Hold 8 moves in a Boss Match to prove you own this unit under pressure.',
                    'Resiste 8 jugadas en un Duelo Jefe para demostrar que dominas esta unidad bajo presión.',
                    'Resista 8 lances em um Duelo Chefe para provar que você domina esta unidade sob pressão.'
                ),
            },
            {
                headline: t('Build Muscle Memory', 'Crea memoria muscular', 'Crie memória muscular'),
                body: t(
                    `Short daily drills lock every ${topicName} line into instant recall.`,
                    `Prácticas diarias cortas fijan cada línea de ${topicName} en tu memoria inmediata.`,
                    `Treinos diários curtos fixam cada linha de ${topicName} na memória imediata.`
                ),
            },
            {
                headline: t('Climb to 1900 Elo', 'Sube a 1900 Elo', 'Chegue aos 1900 Elo'),
                body: t(
                    `Every lesson, chest, and boss crown boosts your ${topicName} Mastery Rating!`,
                    `¡Cada lección, cofre y corona de jefe impulsa tu nivel de dominio en ${topicName}!`,
                    `Cada lição, baú e coroa de chefe aumenta seu rating de domínio em ${topicName}!`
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
                `Pronto para ${targetElo} Elo?`
            ),
            body: t(
                `Master the previous unit or unlock ${tierName} with your Mule Gems!`,
                `¡Domina la unidad anterior o desbloquea ${tierName} con tus Mule Gems!`,
                `Domine a unidade anterior ou desbloqueie ${tierName} com suas Mule Gems!`
            ),
        };
    }
    if (chestReady && !chestClaimed) {
        return {
            headline: t('Treasure unlocked!', '¡Tesoro desbloqueado!', 'Tesouro desbloqueado!'),
            body: t(
                `Tap the glowing chest on the trail to grab +${PATH_CHEST_REWARD_GEMS} Mule Gems!`,
                `¡Toca el cofre brillante del camino para reclamar +${PATH_CHEST_REWARD_GEMS} Mule Gems!`,
                `Toque no baú brilhante da trilha para coletar +${PATH_CHEST_REWARD_GEMS} Mule Gems!`
            ),
        };
    }
    if (completedInTier >= totalInTier && totalInTier > 0) {
        return {
            headline: t(`${tierName} mastered!`, `¡${tierName} dominado!`, `${tierName} dominado!`),
            body:
                srsDueCount > 0
                    ? t(
                          `Sharp play! Drill ${srsDueCount} memory cards or jump to the next unit.`,
                          `¡Juego preciso! Practica ${srsDueCount} tarjetas de memoria o pasa a la siguiente unidad.`,
                          `Jogo afiado! Treine ${srsDueCount} cartões de memória ou avance para a próxima unidade.`
                      )
                    : t(
                          `You owned ${targetElo}-level ${topicName}! Ready to climb higher?`,
                          `¡Dominaste ${topicName} a nivel ${targetElo}! ¿Listo para subir más?`,
                          `Você dominou ${topicName} no nível ${targetElo}! Pronto para subir mais?`
                      ),
        };
    }
    if (completedInTier === totalInTier - 1 && totalInTier > 1) {
        return {
            headline: t('Boss Match time!', '¡Hora del Duelo Jefe!', 'Hora do Duelo Chefe!'),
            body: t(
                `One last duel in ${tierName} — let's see if your ${topicName} holds up!`,
                `Un último duelo en ${tierName} — ¡veamos si tu ${topicName} resiste!`,
                `Um último duelo em ${tierName} — vamos ver se a sua ${topicName} segura a pressão!`
            ),
        };
    }
    if (completedInTier > 0) {
        return {
            headline: t(
                `${completedInTier}/${totalInTier} steps cleared!`,
                `¡${completedInTier}/${totalInTier} pasos completados!`,
                `${completedInTier}/${totalInTier} etapas concluídas!`
            ),
            body: t(
                `You're building real ${topicName} instinct — tap the glowing step!`,
                `Estás creando verdadero instinto en ${topicName} — ¡toca el paso brillante!`,
                `Você está desenvolvendo verdadeiro instinto em ${topicName} — toque na etapa brilhante!`
            ),
        };
    }
    return {
        headline: t(
            `Welcome to ${targetElo} Elo!`,
            `¡Bienvenido a ${targetElo} Elo!`,
            `Bem-vindo aos ${targetElo} Elo!`
        ),
        body: t(
            `Tap the glowing step to learn ${topicName} move by move.`,
            `Toca el paso brillante para aprender ${topicName} jugada a jugada.`,
            `Toque na etapa brilhante para aprender ${topicName} lance a lance.`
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
    const t = (en: string, es: string, pt: string): string =>
        lang === 'pt' ? pt : lang === 'es' ? es : en;

    if (status === 'won') {
        return shieldsLeft === 3
            ? t(
                  `Flawless! Not a single scratch in the ${openingName}. You actually outplayed me!`,
                  `¡Impecable! Ni un rasguño en ${openingName}. ¡De verdad me superaste!`,
                  `Impecável! Nenhum arranhão em ${openingName}. Você realmente me superou!`
              )
            : t(
                  `Well fought! You held the ${openingName} plan under pressure and earned my respect.`,
                  `¡Bien luchado! Mantuviste el plan de ${openingName} bajo presión y te ganaste mi respeto.`,
                  `Boa luta! Você manteve o plano de ${openingName} sob pressão e ganhou o meu respeito.`
              );
    }
    if (status === 'lost') {
        return t(
            `Aha! Got you this round. Don't worry — I saved your blunders into Memory Review. Rematch?`,
            `¡Ajá! Te atrapé esta ronda. No te preocupes — guardé tus errores en Repaso de memoria. ¿Revancha?`,
            `Aha! Peguei você desta vez. Não se preocupe — salvei seus erros na Revisão de Memória. Revanche?`
        );
    }
    if (!verdict) {
        return t(
            `Show me what you learned in the ${openingName}. I won't go easy on sidelines!`,
            `Muéstrame lo que aprendiste en ${openingName}. ¡No seré blando con las variantes secundarias!`,
            `Mostre-me o que você aprendeu em ${openingName}. Não vou facilitar nas variantes secundárias!`
        );
    }
    if (verdict === 'book') {
        return movesSurvived >= 5
            ? t(
                  `Pure Grandmaster theory! Only a few more moves to beat me...`,
                  `¡Pura teoría de Gran Maestro! Solo unas jugadas más para vencerme...`,
                  `Pura teoria de Grande Mestre! Faltam só mais alguns lances para me derrotar...`
              )
            : t(
                  `Right out of the book! Let's see how deep your prep goes.`,
                  `¡Directo del libro! Veamos qué tan profunda es tu preparación.`,
                  `Direto do livro! Vamos ver até onde vai a sua preparação.`
              );
    }
    if (verdict === 'good') {
        return t(
            `Clever practical move — you're keeping your pieces coordinated.`,
            `Jugada práctica inteligente — mantienes tus piezas bien coordinadas.`,
            `Lance prático inteligente — você está mantendo suas peças coordenadas.`
        );
    }
    if (verdict === 'inaccuracy') {
        return t(
            `Hmm, a tiny slip! You survived, but there was a sharper square.`,
            `Mmm, ¡un pequeño desliz! Sobreviviste, pero había una casilla más aguda.`,
            `Hum, um pequeno deslize! Você sobreviveu, mas havia uma casa mais afiada.`
        );
    }
    return t(
        `Ouch — that walks right into my trap! Check the green arrow and keep your guard up.`,
        `¡Ay — eso cae directo en mi trampa! Mira la flecha verde y mantén la guardia alta.`,
        `Ai — isso cai direto na minha armadilha! Veja a seta verde e mantenha a guarda alta.`
    );
}
