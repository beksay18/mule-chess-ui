import { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import FirstPageRoundedIcon from '@mui/icons-material/FirstPageRounded';
import LastPageRoundedIcon from '@mui/icons-material/LastPageRounded';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import SwapVertRoundedIcon from '@mui/icons-material/SwapVertRounded';

import { getCurrentUser, isUserProSubscribed } from 'src/api';
import {
    getPlayerOpeningCmsPlan,
    type PlayerOpeningPlanResponse,
} from 'src/api/opening-cms';
import {
    enrollSrsCards,
    buildSingleSrsCard,
    buildLessonCompletionSrsCards,
} from 'src/api/srs';
import {
    ChessBoard,
    BOARD_THEMES,
    type BoardArrow,
    ChessSoundToggle,
    type BoardThemeKey,
    type SquareHighlight,
} from 'src/components/chess-board';
import {
    MuleGemIcon,
    getTierUnlockState,
    loadGemUnlockedTiers,
    claimCourseLessonGems,
    hasClaimedCourseLessonGems,
    recordCourseLessonGemRewards,
} from 'src/components/gem';
import {
    ComboFlowPill,
    HumanVsEngineSection,
    InteractiveExplainModeSwitch,
    InteractiveExplainPromptCard,
} from 'src/components/lesson';
import { MuleMentorMascot } from 'src/components/mentor/mule-mentor-mascot';
import { ProSubscriptionDialog } from 'src/components/subscription/pro-subscription-dialog';
import { useInteractiveExplain } from 'src/hooks/use-interactive-explain';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import {
    parseFen,
    applyUciMove,
    type PieceColor,
    type ChessPosition,
} from 'src/utils/chess-engine';
import { playChessSound } from 'src/utils/chess-sounds';
import {
    translateSide,
    translateTierMeta,
    translateBoardThemeLabel,
} from 'src/utils/chess-i18n';
import { useAppLanguage, type AppLanguage } from 'src/utils/i18n';
import { useTranslatedMap } from 'src/utils/use-translated-text';
import type { WalkthroughStep } from 'src/utils/opening-curriculum';
import {
    compareTrainingMove,
    analyzePositionTopLines,
    type TrainingMoveComparison,
} from 'src/utils/opening-explanations';
import {
    type PhaseKind,
    buildPhaseCoursePlan,
    markPhaseTopicStarted,
    loadCompletedPhaseLessons,
    saveCompletedPhaseLessons,
    applyCmsConfigToPhaseCourse,
} from 'src/utils/phase-curriculum';
import { CmsTaskRunner } from '../openings/components/cms-task-runner';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const PLAN_GREEN = '#46c61c';
const BOARD_THEME_STORAGE_KEY = 'mule-chess:board-theme';
const BOARD_THEME_KEYS: BoardThemeKey[] = ['walnut', 'nordic', 'emerald'];

function loadBoardTheme(): BoardThemeKey {
    try {
        const saved = window.localStorage.getItem(BOARD_THEME_STORAGE_KEY);
        if (saved === 'nordic' || saved === 'walnut' || saved === 'emerald') return saved;
    } catch {
        // Ignore
    }
    return 'walnut';
}

function formatMoveLabel(step: WalkthroughStep, lang: AppLanguage = 'en'): string {
    if (step.isPlanStep) {
        if (!step.planHeading) return step.san;
        return lang === 'pt' ? 'O plano' : lang === 'es' ? 'El plan' : 'The plan';
    }
    return `${step.moveNumber}${step.moverColor === 'w' ? '.' : '...'} ${step.san}`;
}

type LessonMode = 'explain' | 'training' | 'analysis';

type PhaseLessonViewProps = {
    phase: PhaseKind;
    color: PieceColor;
    topicName: string;
    lessonId: string;
};

export function PhaseLessonView({
    phase,
    color,
    topicName,
    lessonId,
}: PhaseLessonViewProps) {
    const router = useRouter();
    const { lang, pick } = useAppLanguage();
    const localizedSide = translateSide(color, lang);
    const [searchParams] = useSearchParams();
    const requestedModeParam = searchParams.get('mode');
    const user = getCurrentUser();

    const [isPro, setIsPro] = useState<boolean>(() => isUserProSubscribed());
    const [upgradeOpen, setUpgradeOpen] = useState(false);
    const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(loadBoardTheme);
    const [cmsPlan, setCmsPlan] = useState<PlayerOpeningPlanResponse | null>(null);
    const [cmsLoading, setCmsLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        setCmsLoading(true);
        const cmsSection = phase === 'middlegame' ? 'MIDDLEGAME' : 'ENDGAME';
        getPlayerOpeningCmsPlan({ section: cmsSection, openingName: topicName })
            .then((res) => {
                if (!cancelled) setCmsPlan(res);
            })
            .catch(() => {
                if (!cancelled) setCmsPlan(null);
            })
            .finally(() => {
                if (!cancelled) setCmsLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [phase, topicName]);

    // Three seamless modes: 1. Explanations (+ The plan) -> 2. Training <-> Analysis
    const [mode, setMode] = useState<LessonMode>('explain');
    const [explainIdx, setExplainIdx] = useState(0);

    // Training state (continuous 5+ move sequence with auto opponent replies)
    const [practicePlyIdx, setPracticePlyIdx] = useState(0);
    const [practicePos, setPracticePos] = useState<ChessPosition | null>(null);
    const [practiceLastMove, setPracticeLastMove] = useState<{ from: string; to: string } | null>(null);
    const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
    const [lastCorrectStep, setLastCorrectStep] = useState<WalkthroughStep | null>(null);
    const [pendingComparison, setPendingComparison] = useState<TrainingMoveComparison | null>(null);
    const [exploredAlternativeSan, setExploredAlternativeSan] = useState<string | null>(null);
    const [showHint, setShowHint] = useState(false);
    const [missedPlies, setMissedPlies] = useState<Set<number>>(() => new Set());
    const [lineCompleted, setLineCompleted] = useState(false);
    const [completionSaved, setCompletionSaved] = useState(false);

    // Inline Analysis state
    const [analysisPlyIdx, setAnalysisPlyIdx] = useState(0);
    const [analysisFlipped, setAnalysisFlipped] = useState(false);
    const [selectedEngineLineIdx, setSelectedEngineLineIdx] = useState<number | null>(null);

    const timerRef = useRef<number | null>(null);
    const autoReplyRef = useRef<number | null>(null);
    const explainMissedRef = useRef<Set<number>>(new Set());
    const courseBasePath = `/${phase}/${color}/${encodeURIComponent(topicName)}`;

    const clearTimers = useCallback(() => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
        if (autoReplyRef.current !== null) {
            window.clearTimeout(autoReplyRef.current);
            autoReplyRef.current = null;
        }
    }, []);

    useEffect(() => () => clearTimers(), [clearTimers]);

    useEffect(() => {
        const sync = () => setIsPro(isUserProSubscribed());
        window.addEventListener('current-user-updated', sync);
        return () => window.removeEventListener('current-user-updated', sync);
    }, []);

    // Dynamically driven by Manager CMS configuration (falling back to curated curriculum)
    const course = useMemo(() => {
        const base = buildPhaseCoursePlan(phase, topicName, color, [], {
            hydrateLessonId: lessonId,
        });
        return applyCmsConfigToPhaseCourse(base, cmsPlan, color);
    }, [phase, topicName, color, lessonId, cmsPlan]);

    const found = useMemo(() => {
        for (let tIdx = 0; tIdx < course.tiers.length; tIdx += 1) {
            const tierEntry = course.tiers[tIdx];
            const idx = tierEntry.lessons.findIndex((l) => l.id === lessonId);
            if (idx !== -1) {
                return {
                    tier: tierEntry.meta,
                    tierIdx: tIdx,
                    lesson: tierEntry.lessons[idx],
                    nextLesson: tierEntry.lessons[idx + 1] ?? null,
                };
            }
        }
        return null;
    }, [course, lessonId]);

    const walkthrough: WalkthroughStep[] = useMemo(
        () => (found?.lesson.walkthrough ?? []).filter((w) => !w.isPlanStep),
        [found?.lesson.walkthrough]
    );

    const lessonTranslatableTexts = useMemo(() => {
        const list: string[] = [];
        if (found?.lesson.title) list.push(found.lesson.title);
        for (const w of walkthrough) {
            if (w.explanation) list.push(w.explanation);
            if (w.hint) list.push(w.hint);
        }
        return list;
    }, [found?.lesson.title, walkthrough]);

    const tLesson = useTranslatedMap(lessonTranslatableTexts);

    const practiceSteps: WalkthroughStep[] = useMemo(
        () => walkthrough.filter((w) => !w.isPlanStep),
        [walkthrough]
    );

    const totalPlayerMoves = useMemo(
        () => practiceSteps.filter((w) => w.isPlayerMove).length,
        [practiceSteps]
    );

    const completedPlayerMoves = useMemo(() => {
        if (lineCompleted) return totalPlayerMoves;
        let count = 0;
        for (let i = 0; i < Math.min(practicePlyIdx, practiceSteps.length); i += 1) {
            if (practiceSteps[i].isPlayerMove) count += 1;
        }
        return count;
    }, [lineCompleted, totalPlayerMoves, practicePlyIdx, practiceSteps]);

    const courseKey = `${phase}:${color}:${topicName}`;
    const completedPhaseIds = useMemo(
        () => loadCompletedPhaseLessons(user?.userId, phase, color, topicName),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [user?.userId, phase, color, topicName, lessonId]
    );
    useEffect(() => {
        if (completedPhaseIds.size === 0) return;
        const rewards: Record<string, number> = {};
        for (const tierEntry of course.tiers) {
            for (const item of tierEntry.lessons) {
                if (completedPhaseIds.has(item.id) && item.xpReward > 0) {
                    rewards[item.id] = item.xpReward;
                }
            }
        }
        recordCourseLessonGemRewards(user?.userId, rewards);
    }, [course.tiers, completedPhaseIds, user?.userId]);
    const gemUnlockedTiers = useMemo(
        () => loadGemUnlockedTiers(user?.userId, courseKey),
        [user?.userId, courseKey]
    );
    const tierUnlock = useMemo(
        () =>
            found
                ? getTierUnlockState(
                    course.tiers,
                    found.tierIdx,
                    completedPhaseIds,
                    isPro,
                    gemUnlockedTiers
                )
                : null,
        [course.tiers, found, completedPhaseIds, isPro, gemUnlockedTiers]
    );
    const isLocked = Boolean(tierUnlock?.isLocked);

    useEffect(() => {
        if (found && !isLocked) {
            markPhaseTopicStarted(user?.userId, phase, color, topicName, found.tier.id);
        }
    }, [found, isLocked, user?.userId, phase, color, topicName]);

    // Reset lesson state whenever the lesson or requested entry mode changes
    useEffect(() => {
        clearTimers();
        const initialMode: LessonMode =
            requestedModeParam === 'training' ? 'training' : 'explain';
        setMode(initialMode);
        setExplainIdx(0);
        setPracticePlyIdx(0);
        setPracticePos(practiceSteps[0] ? parseFen(practiceSteps[0].beforeFen) : null);
        setPracticeLastMove(null);
        setFeedback('idle');
        setLastCorrectStep(null);
        setPendingComparison(null);
        setExploredAlternativeSan(null);
        setShowHint(false);
        setMissedPlies(new Set());
        explainMissedRef.current = new Set();
        setLineCompleted(false);
        setCompletionSaved(false);
        setAnalysisFlipped(false);
        setSelectedEngineLineIdx(null);
    }, [found?.lesson.id, practiceSteps, requestedModeParam, clearTimers]);

    const startTraining = useCallback(() => {
        if (practiceSteps.length === 0) return;
        clearTimers();
        setMode('training');
        setPracticePlyIdx(0);
        setPracticePos(parseFen(practiceSteps[0].beforeFen));
        setPracticeLastMove(null);
        setFeedback('idle');
        setLastCorrectStep(null);
        setPendingComparison(null);
        setExploredAlternativeSan(null);
        setShowHint(false);
        setMissedPlies(new Set());
        explainMissedRef.current = new Set();
        setLineCompleted(false);
    }, [practiceSteps, clearTimers]);

    const openExplanations = useCallback(
        (targetIdx = 0) => {
            clearTimers();
            setMode('explain');
            setExplainIdx(Math.max(0, Math.min(targetIdx, Math.max(0, walkthrough.length - 1))));
            setFeedback('idle');
            setPendingComparison(null);
            setExploredAlternativeSan(null);
            setShowHint(false);
        },
        [walkthrough.length, clearTimers]
    );

    const openAnalysis = useCallback(() => {
        clearTimers();
        const clampedPly = Math.min(practicePlyIdx, practiceSteps.length);
        setAnalysisPlyIdx(clampedPly);
        setAnalysisFlipped(false);
        setSelectedEngineLineIdx(null);
        setMode('analysis');
    }, [clearTimers, practicePlyIdx, practiceSteps.length]);

    const closeAnalysis = useCallback(() => {
        setSelectedEngineLineIdx(null);
        setMode('training');
    }, []);

    const hasClaimedCurrentLessonGems = useMemo(
        () =>
            Boolean(
                found &&
                    (completedPhaseIds.has(found.lesson.id) ||
                        hasClaimedCourseLessonGems(user?.userId, courseKey, found.lesson.id))
            ),
        [found, completedPhaseIds, user?.userId, courseKey]
    );

    const persistCompletion = useCallback(() => {
        if (!found || completionSaved) return;
        const existing = loadCompletedPhaseLessons(user?.userId, phase, color, topicName);
        const alreadyClaimed =
            existing.has(found.lesson.id) ||
            hasClaimedCourseLessonGems(user?.userId, courseKey, found.lesson.id);
        if (!alreadyClaimed && found.lesson.xpReward > 0) {
            recordCourseLessonGemRewards(user?.userId, {
                [found.lesson.id]: found.lesson.xpReward,
            });
            claimCourseLessonGems(user?.userId, courseKey, {
                [found.lesson.id]: found.lesson.xpReward,
            });
        }
        existing.add(found.lesson.id);
        saveCompletedPhaseLessons(user?.userId, phase, color, topicName, existing);
        setCompletionSaved(true);

        if (user?.userId && practiceSteps.length > 0) {
            const combinedMissed = new Set<number>(missedPlies);
            explainMissedRef.current.forEach((p) => combinedMissed.add(p));
            const srsCards = buildLessonCompletionSrsCards({
                courseType: phase,
                color,
                topicName,
                lessonId: found.lesson.id,
                lessonTitle: found.lesson.title,
                practiceSteps,
                missedPlyIndices: combinedMissed,
            });
            void enrollSrsCards(srsCards).catch(() => null);
        }
    }, [found, completionSaved, user?.userId, phase, color, topicName, courseKey, practiceSteps, missedPlies]);

    // Auto-play opponent replies during continuous Training
    useEffect(() => {
        if (mode !== 'training' || isLocked || lineCompleted || practiceSteps.length === 0) {
            return undefined;
        }
        if (pendingComparison || exploredAlternativeSan) {
            return undefined;
        }

        if (practicePlyIdx >= practiceSteps.length) {
            setLineCompleted(true);
            persistCompletion();
            return undefined;
        }

        const step = practiceSteps[practicePlyIdx];
        if (!step.isPlayerMove) {
            const delay = practicePlyIdx === 0 ? 420 : 500;
            autoReplyRef.current = window.setTimeout(() => {
                setPracticePos(parseFen(step.afterFen));
                setPracticeLastMove({ from: step.from, to: step.to });
                setFeedback('idle');
                setPracticePlyIdx((prev) => prev + 1);
            }, delay);
            return () => {
                if (autoReplyRef.current !== null) {
                    window.clearTimeout(autoReplyRef.current);
                    autoReplyRef.current = null;
                }
            };
        }
        return undefined;
    }, [
        mode,
        isLocked,
        lineCompleted,
        practicePlyIdx,
        practiceSteps,
        pendingComparison,
        exploredAlternativeSan,
        persistCompletion,
    ]);

    const currentExplainStep = walkthrough[explainIdx] ?? null;

    const handleRecordSrsMiss = useCallback(
        (step: WalkthroughStep) => {
            if (!step.isPlanStep && step.isPlayerMove) {
                explainMissedRef.current.add(step.plyIndex);
            }
            if (!user?.userId || !found || step.isPlanStep || !step.isPlayerMove) return;
            const card = buildSingleSrsCard({
                courseType: phase,
                color,
                topicName,
                lessonId: found.lesson.id,
                lessonTitle: found.lesson.title,
                practiceSteps,
                step,
                missed: true,
            });
            void enrollSrsCards([card]).catch(() => null);
        },
        [user?.userId, found, phase, color, topicName, practiceSteps]
    );

    const interactiveExplain = useInteractiveExplain({
        lessonKey: found?.lesson.id ?? lessonId,
        walkthrough,
        explainIdx,
        isExplainMode: mode === 'explain',
        onAdvanceExplainIdx: setExplainIdx,
        onMissedStep: handleRecordSrsMiss,
    });

    const currentTrainingStep =
        mode === 'training' && !lineCompleted ? (practiceSteps[practicePlyIdx] ?? null) : null;
    const isPlayerTurnInTraining = Boolean(
        mode === 'training' &&
        !lineCompleted &&
        !exploredAlternativeSan &&
        currentTrainingStep?.isPlayerMove
    );

    const commitLearnedMove = useCallback(
        (step: WalkthroughStep) => {
            setPracticePos(parseFen(step.afterFen));
            setPracticeLastMove({ from: step.from, to: step.to });
            setPendingComparison(null);
            setExploredAlternativeSan(null);
            setShowHint(false);
            setFeedback('correct');
            setLastCorrectStep(step);

            const nextPly = practicePlyIdx + 1;
            const hasMorePlayerMoves = practiceSteps.slice(nextPly).some((w) => w.isPlayerMove);
            if (!hasMorePlayerMoves) {
                clearTimers();
                timerRef.current = window.setTimeout(() => {
                    setPracticePlyIdx(practiceSteps.length);
                    setLineCompleted(true);
                    playChessSound('complete');
                    persistCompletion();
                }, 420);
            } else {
                setPracticePlyIdx(nextPly);
            }
        },
        [practicePlyIdx, practiceSteps, clearTimers, persistCompletion]
    );

    const handleTrainingMove = (uci: string) => {
        if (!isPlayerTurnInTraining || !currentTrainingStep || !practicePos) return;
        const nextPos = applyUciMove(practicePos, uci);
        if (!nextPos) return;

        const played = uci.slice(0, 4).toLowerCase();
        const expected = currentTrainingStep.uci.slice(0, 4).toLowerCase();

        if (played === expected) {
            interactiveExplain.registerTrainingHit(!missedPlies.has(practicePlyIdx));
            commitLearnedMove(currentTrainingStep);
            return;
        }

        interactiveExplain.registerTrainingMiss();
        const comparison = compareTrainingMove({
            position: practicePos,
            playedUci: uci,
            recommendedUci: currentTrainingStep.uci,
            recommendedSan: currentTrainingStep.san,
            recommendedEval: currentTrainingStep.evaluation,
        });
        if (feedback === 'wrong') {
            playChessSound('illegal');
        }
        setMissedPlies((prev) => {
            const next = new Set(prev);
            next.add(practicePlyIdx);
            return next;
        });
        handleRecordSrsMiss(currentTrainingStep);
        setPendingComparison(comparison);
        setShowHint(false);
        setFeedback('wrong');
    };

    const handleKeepAlternativeMove = () => {
        if (!pendingComparison || !practicePos) return;
        const afterAlt = applyUciMove(practicePos, pendingComparison.playedUci);
        if (!afterAlt) return;
        setPracticePos(afterAlt);
        setPracticeLastMove({
            from: pendingComparison.playedFrom,
            to: pendingComparison.playedTo,
        });
        setExploredAlternativeSan(pendingComparison.playedSan);
        setPendingComparison(null);
    };

    const handleReturnToLearnedPosition = () => {
        if (!currentTrainingStep) return;
        setPracticePos(parseFen(currentTrainingStep.beforeFen));
        const prev = practicePlyIdx > 0 ? practiceSteps[practicePlyIdx - 1] : null;
        setPracticeLastMove(prev ? { from: prev.from, to: prev.to } : null);
        setExploredAlternativeSan(null);
        setPendingComparison(null);
        setFeedback('idle');
    };

    const handleContinueExplain = useCallback(() => {
        if (explainIdx + 1 < walkthrough.length) {
            setExplainIdx((prev) => prev + 1);
        } else {
            startTraining();
        }
    }, [explainIdx, walkthrough.length, startTraining]);

    const handleBackExplain = useCallback(() => {
        setExplainIdx((prev) => Math.max(0, prev - 1));
    }, []);

    const handleFinishOrNextLesson = useCallback(() => {
        if (!found) return;
        persistCompletion();
        if (found.nextLesson) {
            const nextIsDrill =
                found.nextLesson.cmsTaskType !== 'PUZZLE' &&
                found.nextLesson.cmsTaskType !== 'QUIZ' &&
                (found.nextLesson.kind === 'drill' ||
                    found.nextLesson.kind === 'boss' ||
                    found.nextLesson.cmsTaskType === 'PRACTICE_GAME');
            const modeQuery = nextIsDrill ? '?mode=training' : '';
            router.push(
                `${courseBasePath}/lesson/${encodeURIComponent(found.nextLesson.id)}${modeQuery}`
            );
        } else {
            const qs = new URLSearchParams({
                courseType: phase,
                color,
                topic: topicName,
                tier: found.tier.id,
            });
            router.push(`/openings/review?${qs.toString()}`);
        }
    }, [found, persistCompletion, router, courseBasePath, phase, color, topicName]);

    // Inline Analysis position & top 3 engine lines
    const analysisState = useMemo(() => {
        if (mode !== 'analysis' || practiceSteps.length === 0) return null;
        const clamped = Math.max(0, Math.min(analysisPlyIdx, practiceSteps.length));
        const isAtEnd = clamped >= practiceSteps.length;
        const fen = isAtEnd
            ? practiceSteps[practiceSteps.length - 1].afterFen
            : practiceSteps[clamped].beforeFen;
        const pos = parseFen(fen);
        const lastMoveObj =
            clamped > 0
                ? {
                    from: practiceSteps[clamped - 1].from,
                    to: practiceSteps[clamped - 1].to,
                }
                : null;
        const nextStep = !isAtEnd ? practiceSteps[clamped] : undefined;
        const upcomingSans = !isAtEnd
            ? practiceSteps.slice(clamped + 1, clamped + 9).map((s) => s.san)
            : [];

        const engine = analyzePositionTopLines({
            position: pos,
            recommendedUci: nextStep?.uci,
            recommendedSan: nextStep?.san,
            recommendedEval: nextStep?.evaluation,
            upcomingSans,
        });

        return { pos, lastMove: lastMoveObj, clamped, engine };
    }, [mode, practiceSteps, analysisPlyIdx]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!found || isLocked) return;
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

            if (mode === 'explain') {
                if (e.key === 'ArrowRight' || e.key === 'Enter') {
                    if (!interactiveExplain.isAwaitingExplainMove) {
                        e.preventDefault();
                        handleContinueExplain();
                    }
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    handleBackExplain();
                }
                return;
            }

            if (mode === 'analysis') {
                if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    setAnalysisPlyIdx((p) => Math.min(practiceSteps.length, p + 1));
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    setAnalysisPlyIdx((p) => Math.max(0, p - 1));
                } else if (e.key === 'Escape') {
                    closeAnalysis();
                }
                return;
            }

            const k = e.key.toLowerCase();
            if (k === 'h' && isPlayerTurnInTraining) setShowHint((p) => !p);
            if (k === 'r') startTraining();
            if (k === 'enter' && lineCompleted) handleFinishOrNextLesson();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [
        found,
        isLocked,
        mode,
        practiceSteps.length,
        isPlayerTurnInTraining,
        lineCompleted,
        interactiveExplain.isAwaitingExplainMove,
        handleContinueExplain,
        handleBackExplain,
        closeAnalysis,
        startTraining,
        handleFinishOrNextLesson,
    ]);

    const handleBoardThemeChange = (next: BoardThemeKey) => {
        setBoardTheme(next);
        try {
            window.localStorage.setItem(BOARD_THEME_STORAGE_KEY, next);
        } catch {
            // Ignore
        }
    };

    const boardPosition = useMemo(() => {
        if (mode === 'explain') {
            return interactiveExplain.explainBoardPosition;
        }
        if (mode === 'analysis') {
            return analysisState?.pos ?? null;
        }
        return practicePos;
    }, [mode, interactiveExplain.explainBoardPosition, analysisState, practicePos]);

    const boardOrientation: PieceColor = useMemo(() => {
        if (mode === 'analysis' && analysisFlipped) {
            return color === 'w' ? 'b' : 'w';
        }
        return color;
    }, [mode, analysisFlipped, color]);

    const boardLastMove = useMemo(() => {
        if (mode === 'explain') {
            return interactiveExplain.explainBoardLastMove;
        }
        if (mode === 'analysis') {
            return analysisState?.lastMove ?? null;
        }
        return practiceLastMove;
    }, [mode, interactiveExplain.explainBoardLastMove, analysisState, practiceLastMove]);

    const boardArrows: BoardArrow[] = useMemo(() => {
        if (mode === 'explain') {
            return interactiveExplain.explainBoardArrows;
        }
        if (mode === 'training' && pendingComparison) {
            return [
                {
                    from: pendingComparison.playedFrom,
                    to: pendingComparison.playedTo,
                    color: 'red',
                },
                {
                    from: pendingComparison.recommendedFrom,
                    to: pendingComparison.recommendedTo,
                    color: 'green',
                },
            ];
        }
        if (
            mode === 'training' &&
            showHint &&
            isPlayerTurnInTraining &&
            currentTrainingStep &&
            !pendingComparison
        ) {
            return [
                {
                    from: currentTrainingStep.from,
                    to: currentTrainingStep.to,
                    color: 'green',
                },
            ];
        }
        if (mode === 'analysis' && analysisState) {
            const lines = analysisState.engine.lines;
            if (selectedEngineLineIdx !== null && lines[selectedEngineLineIdx]) {
                const chosen = lines[selectedEngineLineIdx];
                return [{ from: chosen.from, to: chosen.to, color: 'green' }];
            }
            return lines.map((line) => ({
                from: line.from,
                to: line.to,
                color: 'green' as const,
            }));
        }
        return [];
    }, [
        mode,
        interactiveExplain.explainBoardArrows,
        pendingComparison,
        showHint,
        isPlayerTurnInTraining,
        currentTrainingStep,
        analysisState,
        selectedEngineLineIdx,
    ]);

    const boardSquareHighlights: SquareHighlight[] = useMemo(() => {
        if (
            mode === 'explain' &&
            !interactiveExplain.isAwaitingExplainMove &&
            currentExplainStep?.squareHighlights
        ) {
            return currentExplainStep.squareHighlights;
        }
        return [];
    }, [mode, interactiveExplain.isAwaitingExplainMove, currentExplainStep]);

    const hintArrow = useMemo(() => {
        if (mode === 'explain') {
            return interactiveExplain.explainHintArrow;
        }
        return null;
    }, [mode, interactiveExplain.explainHintArrow]);

    if (
        found &&
        !isLocked &&
        (found.lesson.cmsTaskType === 'PUZZLE' || found.lesson.cmsTaskType === 'QUIZ')
    ) {
        return (
            <CmsTaskRunner
                key={found.lesson.id}
                openingName={course.topicName}
                color={color}
                tier={found.tier}
                lesson={found.lesson}
                nextLesson={found.nextLesson}
                boardTheme={boardTheme}
                alreadyCompleted={hasClaimedCurrentLessonGems}
                onComplete={persistCompletion}
                onBackToCourse={() =>
                    router.push(`${courseBasePath}?tier=${encodeURIComponent(found.tier.id)}`)
                }
                onNextLesson={handleFinishOrNextLesson}
            />
        );
    }

    if (!found && cmsLoading) {
        return (
            <DashboardContent maxWidth="lg" sx={{ py: 10 }}>
                <Stack alignItems="center" spacing={1.5}>
                    <LinearProgress sx={{ width: 220, borderRadius: 999 }} />
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                        {pick('Loading task…', 'Cargando tarea…', 'Carregando tarefa…')}
                    </Typography>
                </Stack>
            </DashboardContent>
        );
    }

    if (!found || !boardPosition || walkthrough.length === 0) {
        return (
            <DashboardContent maxWidth="lg" sx={{ py: 6 }}>
                <Alert
                    severity="error"
                    action={
                        <Button
                            size="small"
                            color="inherit"
                            onClick={() => router.push(courseBasePath)}
                        >
                            {pick('Back to Course', 'Volver al curso', 'Voltar ao curso')}
                        </Button>
                    }
                >
                    {pick('Lesson not found.', 'Lección no encontrada.', 'Lição não encontrada.')}
                </Alert>
            </DashboardContent>
        );
    }

    const { tier, lesson, nextLesson } = found;
    const progressPct =
        mode === 'explain'
            ? Math.round(((explainIdx + 1) / walkthrough.length) * 100)
            : totalPlayerMoves > 0
                ? Math.round((completedPlayerMoves / totalPlayerMoves) * 100)
                : 100;

    return (
        <DashboardContent maxWidth="xl" sx={{ pt: { xs: 1.5, lg: 2.5 }, pb: 6 }}>
            <Box sx={{ maxWidth: 1220, mx: 'auto', width: '100%' }}>
                {/* Unified Top Lesson Bar */}
                <Paper
                    elevation={0}
                    sx={{
                        mb: { xs: 2, md: 3 },
                        px: { xs: 1.5, sm: 2.5 },
                        py: { xs: 1.15, sm: 1.4 },
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        border: '1px solid var(--palette-divider)',
                        boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)',
                    }}
                >
                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={{ xs: 1, sm: 2 }}
                    >
                        <Stack direction="row" alignItems="center" spacing={{ xs: 1, sm: 1.5 }} sx={{ minWidth: 0 }}>
                            <Button
                                size="small"
                                startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 17 }} />}
                                onClick={() =>
                                    mode === 'analysis'
                                        ? closeAnalysis()
                                        : router.push(
                                            `${courseBasePath}?tier=${encodeURIComponent(tier.id)}`
                                        )
                                }
                                sx={{
                                    minWidth: { xs: 36, sm: 'auto' },
                                    px: { xs: 1, sm: 1.5 },
                                    py: 0.6,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    bgcolor: 'background.neutral',
                                    border: '1px solid var(--palette-divider)',
                                    color: 'text.secondary',
                                    flexShrink: 0,
                                    '& .MuiButton-startIcon': {
                                        mr: { xs: 0, sm: 0.75 },
                                        ml: 0,
                                    },
                                    '&:hover': {
                                        bgcolor: alpha(BRAND_BLUE, 0.06),
                                        color: BRAND_BLUE,
                                    },
                                }}
                            >
                                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                                    {mode === 'analysis'
                                        ? pick('Training', 'Entrenamiento', 'Treino')
                                        : topicName}
                                </Box>
                            </Button>

                            <Box sx={{ minWidth: 0 }}>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 800,
                                        color: tier.accent,
                                        letterSpacing: '0.06em',
                                        textTransform: 'uppercase',
                                        display: 'block',
                                        lineHeight: 1.2,
                                    }}
                                >
                                    {translateTierMeta(tier, lang).name} · {localizedSide}
                                </Typography>
                                <Typography
                                    variant="subtitle2"
                                    noWrap
                                    sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.3 }}
                                >
                                    {mode === 'analysis'
                                        ? `${tLesson(lesson.title)} · ${pick('Analysis', 'Análisis', 'Análise')}`
                                        : tLesson(lesson.title)}
                                </Typography>
                            </Box>
                        </Stack>

                        {/* Center Phase Toggle Pills: 1. Explanations -> 2. Training */}
                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={0.5}
                            sx={{
                                display: { xs: 'none', md: 'flex' },
                                p: 0.4,
                                borderRadius: 999,
                                bgcolor: 'background.neutral',
                                border: '1px solid var(--palette-divider)',
                                flexShrink: 0,
                            }}
                        >
                            <Button
                                size="small"
                                startIcon={<AutoStoriesOutlinedIcon sx={{ fontSize: 15 }} />}
                                onClick={() => openExplanations(explainIdx)}
                                sx={{
                                    px: 1.5,
                                    py: 0.4,
                                    minHeight: 28,
                                    borderRadius: 999,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    fontSize: '0.76rem',
                                    bgcolor: mode === 'explain' ? 'background.paper' : 'transparent',
                                    color: mode === 'explain' ? ACCENT_ORANGE : 'text.secondary',
                                    boxShadow:
                                        mode === 'explain'
                                            ? '0 1px 4px rgba(15, 23, 42, 0.08)'
                                            : 'none',
                                    '&:hover': {
                                        bgcolor:
                                            mode === 'explain'
                                                ? '#ffffff'
                                                : alpha('#0f172a', 0.04),
                                    },
                                }}
                            >
                                {pick('1. Explanations', '1. Explicaciones', '1. Explicações')}
                            </Button>
                            <Button
                                size="small"
                                startIcon={<PlayArrowRoundedIcon sx={{ fontSize: 16 }} />}
                                onClick={startTraining}
                                sx={{
                                    px: 1.5,
                                    py: 0.4,
                                    minHeight: 28,
                                    borderRadius: 999,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    fontSize: '0.76rem',
                                    bgcolor:
                                        mode === 'training' || mode === 'analysis'
                                            ? '#ffffff'
                                            : 'transparent',
                                    color:
                                        mode === 'training' || mode === 'analysis'
                                            ? BRAND_BLUE
                                            : '#64748b',
                                    boxShadow:
                                        mode === 'training' || mode === 'analysis'
                                            ? '0 1px 4px rgba(15, 23, 42, 0.08)'
                                            : 'none',
                                    '&:hover': {
                                        bgcolor:
                                            mode === 'training' || mode === 'analysis'
                                                ? '#ffffff'
                                                : alpha('#0f172a', 0.04),
                                    },
                                }}
                            >
                                {pick('2. Training', '2. Entrenamiento', '2. Treino')}
                            </Button>
                        </Stack>

                        {/* Right: Sound Toggle + Theme Swatches + Gems Pill */}
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
                            <ChessSoundToggle />
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={0.5}
                                sx={{
                                    display: { xs: 'none', sm: 'flex' },
                                    px: 0.75,
                                    py: 0.5,
                                    borderRadius: 999,
                                    bgcolor: 'background.neutral',
                                    border: '1px solid var(--palette-divider)',
                                }}
                            >
                                {BOARD_THEME_KEYS.map((key) => {
                                    const themeItem = BOARD_THEMES[key];
                                    const active = boardTheme === key;
                                    return (
                                        <Tooltip
                                            key={key}
                                            title={pick(
                                                `${themeItem.label} board`,
                                                `Tablero ${translateBoardThemeLabel(themeItem.label, lang)}`,
                                                `Tabuleiro ${translateBoardThemeLabel(themeItem.label, lang)}`
                                            )}
                                            arrow
                                        >
                                            <Box
                                                component="button"
                                                type="button"
                                                onClick={() => handleBoardThemeChange(key)}
                                                aria-label={`${themeItem.label} board theme`}
                                                sx={{
                                                    width: 18,
                                                    height: 18,
                                                    borderRadius: '50%',
                                                    border: active
                                                        ? '2px solid #0f172a'
                                                        : '2px solid transparent',
                                                    p: '2px',
                                                    bgcolor: 'transparent',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                }}
                                            >
                                                <Box
                                                    sx={{
                                                        width: '100%',
                                                        height: '100%',
                                                        borderRadius: '50%',
                                                        bgcolor: themeItem.swatch,
                                                    }}
                                                />
                                            </Box>
                                        </Tooltip>
                                    );
                                })}
                            </Stack>

                            {!hasClaimedCurrentLessonGems && (
                                <Chip
                                    size="small"
                                    icon={<MuleGemIcon size={20} sx={{ ml: 0.75 }} />}
                                    label={`+${lesson.xpReward} ${pick('Gems', 'Gemas', 'Gemas')}`}
                                    sx={{
                                        height: 26,
                                        fontWeight: 800,
                                        fontSize: '0.72rem',
                                        bgcolor: '#e0f2fe',
                                        color: '#0369a1',
                                        border: '1px solid #bae6fd',
                                    }}
                                />
                            )}
                        </Stack>
                    </Stack>

                    {/* Mobile Phase Switcher Row */}
                    {!isLocked && (
                        <Box
                            sx={{
                                display: { xs: 'grid', md: 'none' },
                                gridTemplateColumns: 'repeat(2, 1fr)',
                                gap: 0.5,
                                mt: 1.25,
                                p: 0.4,
                                borderRadius: 2.25,
                                bgcolor: 'background.neutral',
                                border: '1px solid var(--palette-divider)',
                            }}
                        >
                            <Button
                                size="small"
                                onClick={() => openExplanations(explainIdx)}
                                sx={{
                                    minWidth: 0,
                                    px: 1,
                                    py: 0.6,
                                    borderRadius: 1.75,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    fontSize: '0.74rem',
                                    bgcolor: mode === 'explain' ? 'background.paper' : 'transparent',
                                    color: mode === 'explain' ? ACCENT_ORANGE : 'text.secondary',
                                    boxShadow:
                                        mode === 'explain'
                                            ? '0 1px 4px rgba(15, 23, 42, 0.1)'
                                            : 'none',
                                }}
                            >
                                {pick('1. Explanations', '1. Explicaciones', '1. Explicações')}
                            </Button>
                            <Button
                                size="small"
                                onClick={startTraining}
                                sx={{
                                    minWidth: 0,
                                    px: 1,
                                    py: 0.6,
                                    borderRadius: 1.75,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    fontSize: '0.74rem',
                                    bgcolor:
                                        mode === 'training' || mode === 'analysis'
                                            ? 'background.paper'
                                            : 'transparent',
                                    color:
                                        mode === 'training' || mode === 'analysis'
                                            ? BRAND_BLUE
                                            : 'text.secondary',
                                    boxShadow:
                                        mode === 'training' || mode === 'analysis'
                                            ? '0 1px 4px rgba(15, 23, 42, 0.1)'
                                            : 'none',
                                }}
                            >
                                {pick('2. Training', '2. Entrenamiento', '2. Treino')}
                            </Button>
                        </Box>
                    )}
                </Paper>

                {/* Locked Gate */}
                {isLocked ? (
                    <Paper
                        elevation={0}
                        sx={{
                            maxWidth: 540,
                            mx: 'auto',
                            p: 4.5,
                            textAlign: 'center',
                            borderRadius: 3.5,
                            bgcolor: 'background.paper',
                            border: '1px solid var(--palette-divider)',
                            boxShadow: '0 8px 28px -8px rgba(15, 23, 42, 0.08)',
                        }}
                    >
                        <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', mb: 1 }}>
                            {tierUnlock?.needsPro
                                ? pick(
                                      `${tier.name} Tier Requires Mule Chess Pro`,
                                      `El nivel ${translateTierMeta(tier, lang).name} requiere Mule Chess Pro`,
                                      `O nível ${translateTierMeta(tier, lang).name} requer o Mule Chess Pro`
                                  )
                                : pick(
                                      `${tier.name} Tier Requires ${tierUnlock?.requiredGems ?? 22} Mule Gems`,
                                      `El nivel ${translateTierMeta(tier, lang).name} requiere ${tierUnlock?.requiredGems ?? 22} Gemas Mule`,
                                      `O nível ${translateTierMeta(tier, lang).name} requer ${tierUnlock?.requiredGems ?? 22} Mule Gems`
                                  )}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3, lineHeight: 1.6 }}>
                            {tierUnlock?.needsPro
                                ? pick(
                                      `Starter lessons are always free. You need Mule Chess Pro plus ${tierUnlock.requiredGems} Mule Gems to unlock ${tier.name}.`,
                                      `Las lecciones iniciales son siempre gratis. Necesitas Mule Chess Pro más ${tierUnlock.requiredGems} Gemas Mule para desbloquear ${translateTierMeta(tier, lang).name}.`,
                                      `As lições iniciais são sempre gratuitas. Você precisa do Mule Chess Pro mais ${tierUnlock.requiredGems} Mule Gems para desbloquear ${translateTierMeta(tier, lang).name}.`
                                  )
                                : pick(
                                      `Unlock ${tier.name} by spending ${tierUnlock?.requiredGems ?? 22} Mule Gems on the course page.`,
                                      `Desbloquea ${translateTierMeta(tier, lang).name} usando ${tierUnlock?.requiredGems ?? 22} Gemas Mule en la página del curso.`,
                                      `Desbloqueie ${translateTierMeta(tier, lang).name} usando ${tierUnlock?.requiredGems ?? 22} Mule Gems na página do curso.`
                                  )}
                        </Typography>
                        <Stack direction="row" spacing={1.5} justifyContent="center">
                            <Button
                                variant="outlined"
                                onClick={() =>
                                    router.push(
                                        `${courseBasePath}?tier=${encodeURIComponent(tier.id)}`
                                    )
                                }
                                sx={{
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderColor: 'divider',
                                    color: 'text.secondary',
                                }}
                            >
                                {pick('Back to Course', 'Volver al curso', 'Voltar ao curso')}
                            </Button>
                            {tierUnlock?.needsPro && (
                                <Button
                                    variant="contained"
                                    startIcon={<LockOpenRoundedIcon />}
                                    onClick={() => setUpgradeOpen(true)}
                                    sx={{
                                        px: 2.5,
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        bgcolor: ACCENT_ORANGE,
                                        '&:hover': { bgcolor: '#c2410c' },
                                    }}
                                >
                                    {pick('Unlock All-Access Pro', 'Desbloquear Pro', 'Desbloquear Pro')}
                                </Button>
                            )}
                        </Stack>
                    </Paper>
                ) : (
                    /* Clean 2-Column Continuous Lesson Workspace (Chess.com board proportions) */
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: '1fr',
                                md: 'minmax(0, 1.25fr) minmax(300px, 380px)',
                                xl: 'minmax(0, 1.38fr) minmax(350px, 430px)',
                            },
                            gap: { xs: 2.5, md: 3 },
                            alignItems: 'start',
                        }}
                    >
                        {/* LEFT: Large Chess.com-style Board */}
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                sx={{
                                    width: '100%',
                                    maxWidth: 'min(660px, calc(100vh - 175px))',
                                    height: 36,
                                    mb: 1,
                                    px: 0.25,
                                }}
                            >
                                <Stack direction="row" alignItems="center" spacing={1.25}>
                                    <Typography
                                        variant="subtitle1"
                                        sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.01em' }}
                                    >
                                        {mode === 'explain'
                                            ? pick('Explanations', 'Explicaciones', 'Explicações')
                                            : mode === 'analysis'
                                                ? pick('Analysis', 'Análisis', 'Análise')
                                                : pick('Training', 'Entrenamiento', 'Treino')}
                                    </Typography>
                                    <ComboFlowPill
                                        comboStreak={interactiveExplain.comboStreak}
                                        inFlowState={interactiveExplain.inFlowState}
                                    />
                                </Stack>

                                {mode === 'explain' && (
                                    <InteractiveExplainModeSwitch
                                        value={interactiveExplain.explainInteractionMode}
                                        onChange={interactiveExplain.setExplainInteractionMode}
                                    />
                                )}

                                {mode === 'training' && (
                                    <Tooltip
                                        title={pick(
                                            'Review Explanations',
                                            'Repasar explicaciones',
                                            'Rever explicações'
                                        )}
                                        arrow
                                    >
                                        <IconButton
                                            size="small"
                                            onClick={() =>
                                                openExplanations(
                                                    Math.min(practicePlyIdx, walkthrough.length - 1)
                                                )
                                            }
                                            aria-label="Review Explanations"
                                            sx={{
                                                width: 34,
                                                height: 34,
                                                bgcolor: ACCENT_ORANGE,
                                                color: '#ffffff',
                                                boxShadow: `0 4px 12px -2px ${alpha(ACCENT_ORANGE, 0.45)}`,
                                                '&:hover': { bgcolor: '#c2410c' },
                                            }}
                                        >
                                            <MenuBookRoundedIcon sx={{ fontSize: 18 }} />
                                        </IconButton>
                                    </Tooltip>
                                )}

                                {mode === 'analysis' && (
                                    <Button
                                        size="small"
                                        startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 16 }} />}
                                        onClick={closeAnalysis}
                                        sx={{
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.8rem',
                                            color: BRAND_BLUE,
                                            py: 0.3,
                                        }}
                                    >
                                        {pick('Back to Training', 'Volver al entrenamiento', 'Voltar ao treino')}
                                    </Button>
                                )}
                            </Stack>

                            <Box sx={{ width: '100%', maxWidth: 'min(660px, calc(100vh - 175px))' }}>
                                <ChessBoard
                                    position={boardPosition}
                                    orientation={boardOrientation}
                                    interactive={
                                        mode === 'explain'
                                            ? interactiveExplain.isBoardInteractiveInExplain
                                            : isPlayerTurnInTraining
                                    }
                                    boardTheme={boardTheme}
                                    maxWidth="100%"
                                    lastMove={boardLastMove}
                                    arrows={boardArrows}
                                    squareHighlights={boardSquareHighlights}
                                    hintSquares={
                                        mode === 'explain'
                                            ? interactiveExplain.explainHintSquares
                                            : []
                                    }
                                    hintArrow={hintArrow}
                                    feedback={
                                        mode === 'training'
                                            ? feedback
                                            : mode === 'explain'
                                                ? interactiveExplain.explainFeedback
                                                : 'idle'
                                    }
                                    onMove={
                                        mode === 'explain'
                                            ? interactiveExplain.handleExplainMove
                                            : handleTrainingMove
                                    }
                                />
                            </Box>

                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                sx={{
                                    width: '100%',
                                    maxWidth: 'min(660px, calc(100vh - 175px))',
                                    mt: 1.25,
                                    px: 0.5,
                                }}
                            >
                                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                    {mode === 'explain'
                                        ? pick(
                                              `Explanations · ${explainIdx + 1} of ${walkthrough.length}`,
                                              `Explicaciones · ${explainIdx + 1} de ${walkthrough.length}`,
                                              `Explicações · ${explainIdx + 1} de ${walkthrough.length}`
                                          )
                                        : mode === 'analysis'
                                            ? pick(
                                                  `Ply ${analysisState?.clamped ?? 0} of ${practiceSteps.length}`,
                                                  `Media jugada ${analysisState?.clamped ?? 0} de ${practiceSteps.length}`,
                                                  `Meio-lance ${analysisState?.clamped ?? 0} de ${practiceSteps.length}`
                                              )
                                            : lineCompleted
                                                ? pick(
                                                      'Training complete!',
                                                      '¡Entrenamiento completado!',
                                                      'Treino concluído!'
                                                  )
                                                : isPlayerTurnInTraining
                                                    ? pick(
                                                          `Your turn (${localizedSide})`,
                                                          `Tu turno (${localizedSide})`,
                                                          `Sua vez (${localizedSide})`
                                                      )
                                                    : exploredAlternativeSan
                                                        ? pick(
                                                              `Exploring ${exploredAlternativeSan}`,
                                                              `Explorando ${exploredAlternativeSan}`,
                                                              `Explorando ${exploredAlternativeSan}`
                                                          )
                                                        : pick(
                                                              'Opponent replying...',
                                                              'El rival está respondiendo...',
                                                              'Adversário respondendo...'
                                                          )}
                                </Typography>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                        fontWeight: 600,
                                        color: lineCompleted ? SUCCESS_GREEN : 'text.secondary',
                                    }}
                                >
                                    {mode === 'explain'
                                        ? pick(
                                              '← Back · → Continue',
                                              '← Atrás · → Continuar',
                                              '← Voltar · → Continuar'
                                          )
                                        : mode === 'analysis'
                                            ? pick(
                                                  '← / → step · Esc close',
                                                  '← / → mover · Esc cerrar',
                                                  '← / → avançar · Esc fechar'
                                              )
                                            : pick(
                                                  'H hint · R restart',
                                                  'H pista · R reiniciar',
                                                  'H dica · R reiniciar'
                                              )}
                                </Typography>
                            </Stack>
                        </Box>

                        {/* RIGHT PANEL: Explanations | Training | Inline Analysis */}
                        <Paper
                            elevation={0}
                            sx={{
                                borderRadius: 3.5,
                                bgcolor: 'background.paper',
                                border: '1px solid var(--palette-divider)',
                                boxShadow: '0 8px 28px -8px rgba(15, 23, 42, 0.08)',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                overflow: 'hidden',
                                height: { md: 'min(724px, calc(100vh - 115px))' },
                                minHeight: { md: 560 },
                            }}
                        >
                            {mode === 'analysis' ? (
                                <Box
                                    sx={{
                                        px: { xs: 2.5, sm: 3 },
                                        py: 1.75,
                                        borderBottom: '1px solid var(--palette-divider)',
                                        bgcolor: '#fafbfd',
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                    >
                                        <Stack direction="row" alignItems="center" spacing={1}>
                                            <Box
                                                sx={{
                                                    width: 9,
                                                    height: 9,
                                                    borderRadius: '50%',
                                                    bgcolor: '#22c55e',
                                                    boxShadow: `0 0 0 3px ${alpha('#22c55e', 0.22)}`,
                                                }}
                                            />
                                            <Typography
                                                variant="subtitle2"
                                                sx={{ fontWeight: 800, color: 'text.primary' }}
                                            >
                                                {pick(
                                                    'Mule Engine analysis',
                                                    'Análisis del Motor Mule',
                                                    'Análise do Motor Mule'
                                                )}
                                            </Typography>
                                        </Stack>
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 700,
                                                color: 'text.secondary',
                                                fontFamily:
                                                    'ui-monospace, SFMono-Regular, Menlo, monospace',
                                            }}
                                        >
                                            {pick('Top 3 lines', 'Top 3 líneas', 'Top 3 linhas')}
                                        </Typography>
                                    </Stack>
                                </Box>
                            ) : (
                                <Box
                                    sx={{
                                        px: { xs: 2.5, sm: 3.25 },
                                        pt: 2.25,
                                        pb: 1.75,
                                        borderBottom: '1px solid var(--palette-divider)',
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        sx={{ mb: 1.25 }}
                                    >
                                        <Chip
                                            size="small"
                                            icon={
                                                mode === 'explain' ? (
                                                    <AutoStoriesOutlinedIcon sx={{ fontSize: 15 }} />
                                                ) : (
                                                    <PlayArrowRoundedIcon sx={{ fontSize: 16 }} />
                                                )
                                            }
                                            label={
                                                mode === 'explain'
                                                    ? pick(
                                                          `Explanations · ${explainIdx + 1} / ${walkthrough.length}`,
                                                          `Explicaciones · ${explainIdx + 1} / ${walkthrough.length}`,
                                                          `Explicações · ${explainIdx + 1} / ${walkthrough.length}`
                                                      )
                                                    : pick(
                                                          `Training · ${completedPlayerMoves} / ${totalPlayerMoves} moves`,
                                                          `Entrenamiento · ${completedPlayerMoves} / ${totalPlayerMoves} jugadas`,
                                                          `Treino · ${completedPlayerMoves} / ${totalPlayerMoves} lances`
                                                      )
                                            }
                                            sx={{
                                                fontWeight: 800,
                                                fontSize: '0.74rem',
                                                bgcolor:
                                                    mode === 'explain'
                                                        ? alpha(ACCENT_ORANGE, 0.1)
                                                        : alpha(BRAND_BLUE, 0.1),
                                                color:
                                                    mode === 'explain' ? ACCENT_ORANGE : BRAND_BLUE,
                                                '& .MuiChip-icon': {
                                                    color:
                                                        mode === 'explain'
                                                            ? ACCENT_ORANGE
                                                            : BRAND_BLUE,
                                                },
                                            }}
                                        />

                                        {mode === 'explain' ? (
                                            <Button
                                                size="small"
                                                onClick={startTraining}
                                                sx={{
                                                    textTransform: 'none',
                                                    fontWeight: 700,
                                                    fontSize: '0.78rem',
                                                    color: 'text.secondary',
                                                    minWidth: 0,
                                                    px: 1,
                                                    '&:hover': { color: BRAND_BLUE },
                                                }}
                                            >
                                                {pick(
                                                    'Skip to Training',
                                                    'Ir a Entrenamiento',
                                                    'Ir para o Treino'
                                                )}
                                            </Button>
                                        ) : (
                                            <Button
                                                size="small"
                                                startIcon={<AutoStoriesOutlinedIcon sx={{ fontSize: 15 }} />}
                                                onClick={() => openExplanations(0)}
                                                sx={{
                                                    textTransform: 'none',
                                                    fontWeight: 700,
                                                    fontSize: '0.78rem',
                                                    color: 'text.secondary',
                                                    minWidth: 0,
                                                    px: 1,
                                                    '&:hover': { color: ACCENT_ORANGE },
                                                }}
                                            >
                                                {pick('Explanations', 'Explicaciones', 'Explicações')}
                                            </Button>
                                        )}
                                    </Stack>

                                    <LinearProgress
                                        variant="determinate"
                                        value={progressPct}
                                        sx={{
                                            height: 8,
                                            borderRadius: 999,
                                            bgcolor: 'background.neutral',
                                            '& .MuiLinearProgress-bar': {
                                                borderRadius: 999,
                                                bgcolor:
                                                    mode === 'training' && lineCompleted
                                                        ? SUCCESS_GREEN
                                                        : ACCENT_ORANGE,
                                            },
                                        }}
                                    />
                                </Box>
                            )}

                            {mode === 'explain' && currentExplainStep ? (
                                <>
                                    <Box
                                        sx={{
                                            p: { xs: 2.5, sm: 3 },
                                            flex: 1,
                                            minHeight: 0,
                                            overflowY: 'auto',
                                            display: 'flex',
                                            flexDirection: 'column',
                                        }}
                                    >
                                        <Stack
                                            direction="row"
                                            alignItems="center"
                                            justifyContent="space-between"
                                            spacing={1.5}
                                            sx={{ mb: 2 }}
                                        >
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    color: 'text.secondary',
                                                    fontWeight: 600,
                                                    fontSize: '0.84rem',
                                                }}
                                            >
                                                {pick('Evaluation:', 'Evaluación:', 'Avaliação:')}{' '}
                                                <Box
                                                    component="span"
                                                    sx={{
                                                        fontFamily:
                                                            'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                        fontWeight: 800,
                                                        color: 'text.primary',
                                                    }}
                                                >
                                                    {currentExplainStep.evaluation}
                                                </Box>
                                            </Typography>

                                            <Stack direction="row" spacing={0.75} alignItems="center">
                                                <Chip
                                                    size="small"
                                                    label={formatMoveLabel(currentExplainStep, lang)}
                                                    sx={{
                                                        height: 26,
                                                        fontFamily: currentExplainStep.isPlanStep
                                                            ? 'inherit'
                                                            : 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                        fontWeight: 800,
                                                        fontSize: '0.8rem',
                                                        bgcolor: currentExplainStep.isPlanStep
                                                            ? alpha(PLAN_GREEN, 0.16)
                                                            : currentExplainStep.isBetterMoveUpgrade
                                                                ? alpha(SUCCESS_GREEN, 0.14)
                                                                : currentExplainStep.isPlayerMove
                                                                    ? alpha(ACCENT_ORANGE, 0.12)
                                                                    : 'background.neutral',
                                                        color: currentExplainStep.isPlanStep
                                                            ? '#15803d'
                                                            : currentExplainStep.isBetterMoveUpgrade
                                                                ? SUCCESS_GREEN
                                                                : currentExplainStep.isPlayerMove
                                                                    ? '#c2410c'
                                                                    : '#334155',
                                                    }}
                                                />
                                                {!currentExplainStep.isPlanStep && (
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 700,
                                                            color: currentExplainStep.isBetterMoveUpgrade
                                                                ? SUCCESS_GREEN
                                                                : currentExplainStep.isPlayerMove
                                                                    ? ACCENT_ORANGE
                                                                    : '#64748b',
                                                        }}
                                                    >
                                                        {interactiveExplain.isAwaitingExplainMove
                                                            ? pick(
                                                                  'Play on board',
                                                                  'Jugar en tablero',
                                                                  'Jogar no tabuleiro'
                                                              )
                                                            : currentExplainStep.isBetterMoveUpgrade
                                                                ? pick(
                                                                      `Better (vs ${currentExplainStep.playedInGameSan})`,
                                                                      `Mejor (vs ${currentExplainStep.playedInGameSan})`,
                                                                      `Melhor (vs ${currentExplainStep.playedInGameSan})`
                                                                  )
                                                                : currentExplainStep.isPlayerMove
                                                                    ? pick('Your move', 'Tu jugada', 'Seu lance')
                                                                    : pick('Reply', 'Respuesta', 'Resposta')}
                                                    </Typography>
                                                )}
                                            </Stack>
                                        </Stack>

                                        {interactiveExplain.isAwaitingExplainMove ? (
                                            <InteractiveExplainPromptCard
                                                color={color}
                                                step={currentExplainStep}
                                                wrongAttempts={interactiveExplain.wrongAttempts}
                                                lastWrongComparison={
                                                    interactiveExplain.lastWrongComparison
                                                }
                                                onRevealMove={interactiveExplain.revealExplainMove}
                                            />
                                        ) : (
                                            <HumanVsEngineSection
                                                step={currentExplainStep}
                                                showEngineTruth={interactiveExplain.showEngineTruth}
                                                onToggle={interactiveExplain.setShowEngineTruth}
                                                engineAnalysis={
                                                    interactiveExplain.explainEngineAnalysis
                                                }
                                                justSolved={
                                                    interactiveExplain.explainFeedback === 'correct'
                                                }
                                                inFlowState={interactiveExplain.inFlowState}
                                                isOpponentAutoReplying={
                                                    interactiveExplain.isOpponentAutoReplying
                                                }
                                                nextPlayableStep={
                                                    interactiveExplain.nextPlayableStep
                                                }
                                                lastSolvedRecap={
                                                    interactiveExplain.lastSolvedRecap
                                                }
                                            />
                                        )}
                                    </Box>

                                    <Box
                                        sx={{
                                            px: { xs: 2.5, sm: 3.25 },
                                            py: 2.25,
                                            borderTop: '1px solid var(--palette-divider)',
                                            bgcolor: '#fafbfd',
                                        }}
                                    >
                                        <Stack direction="row" spacing={1.25} alignItems="center">
                                            <IconButton
                                                onClick={handleBackExplain}
                                                disabled={explainIdx === 0}
                                                aria-label="Previous explanation step"
                                                sx={{
                                                    width: 48,
                                                    height: 48,
                                                    borderRadius: 2.25,
                                                    border: '1px solid var(--palette-divider)',
                                                    bgcolor: 'background.paper',
                                                    color: 'text.secondary',
                                                    '&:hover': { bgcolor: 'background.neutral' },
                                                    '&.Mui-disabled': {
                                                        bgcolor: 'background.neutral',
                                                        borderColor: 'divider',
                                                        color: '#cbd5e1',
                                                    },
                                                }}
                                            >
                                                <ArrowBackRoundedIcon />
                                            </IconButton>

                                            <Button
                                                fullWidth
                                                variant="contained"
                                                disabled={interactiveExplain.isAwaitingExplainMove}
                                                endIcon={<ArrowForwardRoundedIcon />}
                                                onClick={handleContinueExplain}
                                                sx={{
                                                    height: 48,
                                                    borderRadius: 2.25,
                                                    textTransform: 'none',
                                                    fontWeight: 800,
                                                    fontSize: '1rem',
                                                    bgcolor: ACCENT_ORANGE,
                                                    boxShadow: `0 6px 16px -4px ${alpha(ACCENT_ORANGE, 0.45)}`,
                                                    '&:hover': { bgcolor: '#c2410c' },
                                                }}
                                            >
                                                {interactiveExplain.isAwaitingExplainMove
                                                    ? pick(
                                                          'Play the Move on the Board',
                                                          'Haz la jugada en el tablero',
                                                          'Faça o lance no tabuleiro'
                                                      )
                                                    : explainIdx + 1 < walkthrough.length
                                                        ? pick('Continue', 'Continuar', 'Continuar')
                                                        : pick(
                                                              'Start Training',
                                                              'Iniciar entrenamiento',
                                                              'Iniciar treino'
                                                          )}
                                            </Button>
                                        </Stack>
                                    </Box>
                                </>
                            ) : mode === 'analysis' && analysisState ? (
                                <>
                                    <Box
                                        sx={{
                                            p: { xs: 2.5, sm: 3 },
                                            flex: 1,
                                            display: 'flex',
                                            flexDirection: 'column',
                                        }}
                                    >
                                        <Typography
                                            variant="h3"
                                            sx={{
                                                fontWeight: 800,
                                                color: 'text.primary',
                                                fontFamily:
                                                    'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                letterSpacing: '-0.03em',
                                                lineHeight: 1.1,
                                            }}
                                        >
                                            {analysisState.engine.evalText}
                                        </Typography>
                                        <Typography
                                            variant="body2"
                                            sx={{ color: 'text.secondary', fontWeight: 600, mt: 0.5, mb: 1.75 }}
                                        >
                                            {analysisState.engine.verdict}
                                        </Typography>

                                        <Box sx={{ mb: 3 }}>
                                            <Box
                                                sx={{
                                                    position: 'relative',
                                                    height: 10,
                                                    borderRadius: 999,
                                                    bgcolor: '#1e293b',
                                                    overflow: 'hidden',
                                                    border: '1px solid var(--palette-divider)',
                                                }}
                                            >
                                                <Box
                                                    sx={{
                                                        width: `${analysisState.engine.whiteBarPct}%`,
                                                        height: '100%',
                                                        bgcolor: 'background.neutral',
                                                        transition: 'width 0.25s ease',
                                                    }}
                                                />
                                                <Box
                                                    sx={{
                                                        position: 'absolute',
                                                        top: 0,
                                                        bottom: 0,
                                                        left: '50%',
                                                        width: 2,
                                                        bgcolor: '#94a3b8',
                                                    }}
                                                />
                                            </Box>
                                            <Stack
                                                direction="row"
                                                justifyContent="space-between"
                                                sx={{ mt: 0.6 }}
                                            >
                                                <Typography
                                                    variant="caption"
                                                    sx={{ color: 'text.secondary', fontWeight: 700 }}
                                                >
                                                    {pick('White', 'Blancas', 'Brancas')}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    sx={{ color: 'text.secondary', fontWeight: 700 }}
                                                >
                                                    {pick('Black', 'Negras', 'Pretas')}
                                                </Typography>
                                            </Stack>
                                        </Box>

                                        <Typography
                                            variant="subtitle2"
                                            sx={{ fontWeight: 800, color: 'text.primary', mb: 1.25 }}
                                        >
                                            {pick('Engine lines', 'Líneas del motor', 'Linhas do motor')}
                                        </Typography>

                                        <Stack spacing={1.1}>
                                            {analysisState.engine.lines.map((line, idx) => {
                                                const isSelected = selectedEngineLineIdx === idx;
                                                return (
                                                    <Box
                                                        key={`${line.rank}-${line.uci}`}
                                                        component="button"
                                                        type="button"
                                                        onClick={() =>
                                                            setSelectedEngineLineIdx((prev) =>
                                                                prev === idx ? null : idx
                                                            )
                                                        }
                                                        sx={{
                                                            width: '100%',
                                                            textAlign: 'left',
                                                            p: 1.5,
                                                            borderRadius: 2.25,
                                                            border: '1px solid',
                                                            borderColor: isSelected
                                                                ? '#22c55e'
                                                                : idx === 0
                                                                    ? alpha('#22c55e', 0.35)
                                                                    : 'divider',
                                                            bgcolor: isSelected
                                                                ? alpha('#22c55e', 0.08)
                                                                : idx === 0
                                                                    ? '#f8fafc'
                                                                    : 'background.paper',
                                                            cursor: 'pointer',
                                                        }}
                                                    >
                                                        <Stack
                                                            direction="row"
                                                            spacing={1.5}
                                                            alignItems="center"
                                                        >
                                                            <Box
                                                                sx={{
                                                                    width: 26,
                                                                    height: 26,
                                                                    borderRadius: '50%',
                                                                    bgcolor:
                                                                        idx === 0
                                                                            ? '#22c55e'
                                                                            : 'background.neutral',
                                                                    color:
                                                                        idx === 0
                                                                            ? '#ffffff'
                                                                            : '#334155',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    fontWeight: 800,
                                                                    fontSize: '0.78rem',
                                                                    flexShrink: 0,
                                                                }}
                                                            >
                                                                {line.rank}
                                                            </Box>

                                                            <Box sx={{ minWidth: 0, flex: 1 }}>
                                                                <Stack
                                                                    direction="row"
                                                                    justifyContent="space-between"
                                                                    alignItems="center"
                                                                    spacing={1}
                                                                >
                                                                    <Typography
                                                                        variant="subtitle2"
                                                                        sx={{
                                                                            fontWeight: 800,
                                                                            color: 'text.primary',
                                                                            fontFamily:
                                                                                'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                                        }}
                                                                    >
                                                                        {line.san}
                                                                    </Typography>
                                                                    <Typography
                                                                        variant="caption"
                                                                        sx={{
                                                                            fontWeight: 800,
                                                                            color:
                                                                                idx === 0
                                                                                    ? '#16a34a'
                                                                                    : '#475569',
                                                                            fontFamily:
                                                                                'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                                        }}
                                                                    >
                                                                        {line.evalText}
                                                                    </Typography>
                                                                </Stack>
                                                                {line.pv && (
                                                                    <Typography
                                                                        variant="caption"
                                                                        noWrap
                                                                        sx={{
                                                                            display: 'block',
                                                                            color: 'text.secondary',
                                                                            fontFamily:
                                                                                'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                                            mt: 0.25,
                                                                        }}
                                                                    >
                                                                        {line.pv}
                                                                    </Typography>
                                                                )}
                                                            </Box>
                                                        </Stack>
                                                    </Box>
                                                );
                                            })}
                                        </Stack>
                                    </Box>

                                    <Box
                                        sx={{
                                            px: { xs: 2, sm: 2.5 },
                                            py: 1.5,
                                            borderTop: '1px solid var(--palette-divider)',
                                            bgcolor: '#fafbfd',
                                        }}
                                    >
                                        <Stack
                                            direction="row"
                                            alignItems="center"
                                            justifyContent="space-between"
                                        >
                                            <Tooltip title={pick('Flip board', 'Girar tablero', 'Girar tabuleiro')} arrow>
                                                <IconButton
                                                    onClick={() => setAnalysisFlipped((p) => !p)}
                                                    aria-label="Flip board"
                                                    sx={{ color: 'text.secondary' }}
                                                >
                                                    <SwapVertRoundedIcon />
                                                </IconButton>
                                            </Tooltip>
                                            <IconButton
                                                onClick={() => setAnalysisPlyIdx(0)}
                                                disabled={analysisPlyIdx <= 0}
                                                aria-label="First move"
                                                sx={{ color: 'text.secondary' }}
                                            >
                                                <FirstPageRoundedIcon />
                                            </IconButton>
                                            <IconButton
                                                onClick={() =>
                                                    setAnalysisPlyIdx((p) => Math.max(0, p - 1))
                                                }
                                                disabled={analysisPlyIdx <= 0}
                                                aria-label="Previous move"
                                                sx={{ color: 'text.secondary' }}
                                            >
                                                <ChevronLeftRoundedIcon />
                                            </IconButton>
                                            <IconButton
                                                onClick={() =>
                                                    setAnalysisPlyIdx((p) =>
                                                        Math.min(practiceSteps.length, p + 1)
                                                    )
                                                }
                                                disabled={analysisPlyIdx >= practiceSteps.length}
                                                aria-label="Next move"
                                                sx={{ color: 'text.secondary' }}
                                            >
                                                <ChevronRightRoundedIcon />
                                            </IconButton>
                                            <IconButton
                                                onClick={() =>
                                                    setAnalysisPlyIdx(practiceSteps.length)
                                                }
                                                disabled={analysisPlyIdx >= practiceSteps.length}
                                                aria-label="Last move"
                                                sx={{ color: 'text.secondary' }}
                                            >
                                                <LastPageRoundedIcon />
                                            </IconButton>
                                        </Stack>
                                    </Box>
                                </>
                            ) : (
                                /* ── PHASE 2: CONTINUOUS INTERACTIVE TRAINING ── */
                                <>
                                    <Box
                                        sx={{
                                            p: { xs: 2.5, sm: 3 },
                                            flex: 1,
                                            minHeight: 0,
                                            overflowY: 'auto',
                                            display: 'flex',
                                            flexDirection: 'column',
                                        }}
                                    >
                                        {pendingComparison ? (
                                            <Stack
                                                direction="row"
                                                alignItems="center"
                                                justifyContent="space-between"
                                                sx={{ mb: 2 }}
                                            >
                                                <Typography
                                                    variant="body2"
                                                    sx={{
                                                        color: 'text.secondary',
                                                        fontWeight: 600,
                                                        fontSize: '0.84rem',
                                                    }}
                                                >
                                                    {pick('Engine move:', 'Jugada del motor:', 'Lance do motor:')}{' '}
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            fontFamily:
                                                                'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                            fontWeight: 800,
                                                            color: 'text.primary',
                                                        }}
                                                    >
                                                        {pendingComparison.engineEval}
                                                    </Box>
                                                </Typography>
                                                <Typography
                                                    variant="body2"
                                                    sx={{
                                                        color: 'text.secondary',
                                                        fontWeight: 600,
                                                        fontSize: '0.84rem',
                                                    }}
                                                >
                                                    {pick('Your move:', 'Tu jugada:', 'Seu lance:')}{' '}
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            fontFamily:
                                                                'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                            fontWeight: 800,
                                                            color: 'text.primary',
                                                        }}
                                                    >
                                                        {pendingComparison.yourEval}
                                                    </Box>
                                                </Typography>
                                            </Stack>
                                        ) : (
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    color: 'text.secondary',
                                                    fontWeight: 600,
                                                    fontSize: '0.84rem',
                                                    mb: 2,
                                                }}
                                            >
                                                {pick('Evaluation:', 'Evaluación:', 'Avaliação:')}{' '}
                                                <Box
                                                    component="span"
                                                    sx={{
                                                        fontFamily:
                                                            'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                        fontWeight: 800,
                                                        color: 'text.primary',
                                                    }}
                                                >
                                                    {currentTrainingStep?.evaluation ??
                                                        lastCorrectStep?.evaluation ??
                                                        practiceSteps[practiceSteps.length - 1]
                                                            ?.evaluation ??
                                                        '+0.20'}
                                                </Box>
                                            </Typography>
                                        )}

                                        {pendingComparison ? (
                                            <Box sx={{ mb: 2.5 }}>
                                                <Typography
                                                    sx={{
                                                        color: '#dc2626',
                                                        fontSize: '1.12rem',
                                                        fontWeight: 700,
                                                        lineHeight: 1.5,
                                                        mb: 1.25,
                                                    }}
                                                >
                                                    {pick(
                                                        'The move shown by the green arrow is the one you learned',
                                                        'La jugada que señala la flecha verde es la que aprendiste',
                                                        'O lance indicado pela seta verde é o que você aprendeu'
                                                    )}
                                                </Typography>
                                                <Typography
                                                    variant="body2"
                                                    sx={{
                                                        color: 'text.secondary',
                                                        fontWeight: 500,
                                                        lineHeight: 1.6,
                                                    }}
                                                >
                                                    {pick('You played ', 'Jugaste ', 'Você jogou ')}
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            fontWeight: 800,
                                                            color: '#dc2626',
                                                            fontFamily:
                                                                'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                        }}
                                                    >
                                                        {pendingComparison.playedSan}
                                                    </Box>{' '}
                                                    ({pendingComparison.yourEval}).{' '}
                                                    {pick('Play ', 'Juega ', 'Jogue ')}
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            fontWeight: 800,
                                                            color: SUCCESS_GREEN,
                                                            fontFamily:
                                                                'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                        }}
                                                    >
                                                        {pendingComparison.recommendedSan}
                                                    </Box>{' '}
                                                    ({pendingComparison.engineEval}){' '}
                                                    {pick(
                                                        'on the board or choose below.',
                                                        'en el tablero o elige abajo.',
                                                        'no tabuleiro ou escolha abaixo.'
                                                    )}
                                                </Typography>
                                            </Box>
                                        ) : exploredAlternativeSan && currentTrainingStep ? (
                                            <Typography
                                                sx={{
                                                    color: 'text.primary',
                                                    fontSize: '1.05rem',
                                                    fontWeight: 500,
                                                    lineHeight: 1.65,
                                                    mb: 2.5,
                                                }}
                                            >
                                                {pick('You tried ', 'Probaste ', 'Você tentou ')}
                                                <Box component="span" sx={{ fontWeight: 800 }}>
                                                    {exploredAlternativeSan}
                                                </Box>
                                                {pick(
                                                    '. Step back or switch to ',
                                                    '. Retrocede o cambia a ',
                                                    '. Volte ou mude para '
                                                )}
                                                <Box
                                                    component="span"
                                                    sx={{ color: ACCENT_ORANGE, fontWeight: 800 }}
                                                >
                                                    {currentTrainingStep.san}
                                                </Box>{' '}
                                                {pick(
                                                    'to continue training the sequence we learned.',
                                                    'para continuar entrenando la secuencia que aprendimos.',
                                                    'para continuar treinando a sequência que aprendemos.'
                                                )}
                                            </Typography>
                                        ) : lineCompleted ? (
                                            <Box
                                                sx={{
                                                    p: 2.25,
                                                    borderRadius: 2.5,
                                                    bgcolor: alpha(SUCCESS_GREEN, 0.08),
                                                    border: `1px solid ${alpha(SUCCESS_GREEN, 0.3)}`,
                                                    mb: 2,
                                                }}
                                            >
                                                <Stack direction="row" spacing={1.5} alignItems="center">
                                                    <MuleMentorMascot
                                                        variant="full"
                                                        width={54}
                                                        greetKey="completed"
                                                    />
                                                    <Box sx={{ minWidth: 0, flex: 1 }}>
                                                        <Stack
                                                            direction="row"
                                                            alignItems="center"
                                                            spacing={0.6}
                                                            mb={0.4}
                                                        >
                                                            <CheckCircleRoundedIcon
                                                                sx={{
                                                                    fontSize: 17,
                                                                    color: SUCCESS_GREEN,
                                                                }}
                                                            />
                                                            <Typography
                                                                variant="caption"
                                                                sx={{
                                                                    fontWeight: 800,
                                                                    letterSpacing: '0.05em',
                                                                    textTransform: 'uppercase',
                                                                    color: SUCCESS_GREEN,
                                                                }}
                                                            >
                                                                {pick(
                                                                    'Training Complete!',
                                                                    '¡Entrenamiento completado!',
                                                                    'Treino concluído!'
                                                                )}
                                                            </Typography>
                                                        </Stack>
                                                        <Typography
                                                            variant="body2"
                                                            sx={{
                                                                color: 'text.secondary',
                                                                lineHeight: 1.55,
                                                                fontWeight: 500,
                                                            }}
                                                        >
                                                            {hasClaimedCurrentLessonGems
                                                                ? pick(
                                                                      `Great recall! You played all ${totalPlayerMoves} moves of this ${topicName} sequence.`,
                                                                      `¡Gran memoria! Jugaste las ${totalPlayerMoves} jugadas de esta secuencia de ${topicName}.`,
                                                                      `Ótima memória! Você jogou todos os ${totalPlayerMoves} lances desta sequência de ${topicName}.`
                                                                  )
                                                                : pick(
                                                                      `Great recall! You played all ${totalPlayerMoves} moves and earned +${lesson.xpReward} Mule Gems.`,
                                                                      `¡Gran memoria! Jugaste las ${totalPlayerMoves} jugadas y ganaste +${lesson.xpReward} Gemas Mule.`,
                                                                      `Ótima memória! Você jogou todos os ${totalPlayerMoves} lances e ganhou +${lesson.xpReward} Mule Gems.`
                                                                  )}
                                                        </Typography>
                                                    </Box>
                                                </Stack>
                                            </Box>
                                        ) : (
                                            <>
                                                <Typography
                                                    sx={{
                                                        color: 'text.primary',
                                                        fontSize: '1.15rem',
                                                        fontWeight: 700,
                                                        lineHeight: 1.5,
                                                        mb: 1.5,
                                                    }}
                                                >
                                                    {isPlayerTurnInTraining
                                                        ? showHint
                                                            ? pick(
                                                                  'Play the move indicated by the green arrow',
                                                                  'Haz la jugada indicada por la flecha verde',
                                                                  'Faça o lance indicado pela seta verde'
                                                              )
                                                            : pick(
                                                                  'Play the move you learned',
                                                                  'Haz la jugada que aprendiste',
                                                                  'Faça o lance que você aprendeu'
                                                              )
                                                        : pick(
                                                              'Opponent is playing their reply...',
                                                              'El rival está jugando su respuesta...',
                                                              'O adversário está jogando a resposta...'
                                                          )}
                                                </Typography>

                                                {showHint && currentTrainingStep && (
                                                    <Box
                                                        sx={{
                                                            p: 1.75,
                                                            borderRadius: 2.25,
                                                            bgcolor: alpha(AMBER_XP, 0.08),
                                                            border: `1px solid ${alpha(AMBER_XP, 0.3)}`,
                                                            mt: 1,
                                                        }}
                                                    >
                                                        <Stack
                                                            direction="row"
                                                            spacing={1}
                                                            alignItems="flex-start"
                                                        >
                                                            <LightbulbOutlinedIcon
                                                                sx={{
                                                                    fontSize: 18,
                                                                    color: AMBER_XP,
                                                                    mt: 0.15,
                                                                }}
                                                            />
                                                            <Typography
                                                                variant="body2"
                                                                sx={{
                                                                    color: 'text.secondary',
                                                                    fontWeight: 500,
                                                                    lineHeight: 1.55,
                                                                }}
                                                            >
                                                                {tLesson(currentTrainingStep.hint)}
                                                            </Typography>
                                                        </Stack>
                                                    </Box>
                                                )}

                                                {feedback === 'correct' && lastCorrectStep && (
                                                    <Box
                                                        sx={{
                                                            p: 1.75,
                                                            borderRadius: 2.25,
                                                            bgcolor: alpha(SUCCESS_GREEN, 0.08),
                                                            border: `1px solid ${alpha(SUCCESS_GREEN, 0.28)}`,
                                                            mt: 1.5,
                                                        }}
                                                    >
                                                        <Stack
                                                            direction="row"
                                                            spacing={1}
                                                            alignItems="center"
                                                            mb={0.4}
                                                        >
                                                            <CheckCircleRoundedIcon
                                                                sx={{
                                                                    fontSize: 16,
                                                                    color: SUCCESS_GREEN,
                                                                }}
                                                            />
                                                            <Typography
                                                                variant="caption"
                                                                sx={{
                                                                    fontWeight: 800,
                                                                    color: SUCCESS_GREEN,
                                                                    textTransform: 'uppercase',
                                                                    letterSpacing: '0.05em',
                                                                }}
                                                            >
                                                                {pick('Exact Move', 'Jugada exacta', 'Lance exato')}{' '}
                                                                · {formatMoveLabel(lastCorrectStep, lang)}
                                                            </Typography>
                                                        </Stack>
                                                        <Typography
                                                            variant="body2"
                                                            sx={{
                                                                color: 'text.secondary',
                                                                lineHeight: 1.55,
                                                            }}
                                                        >
                                                            {tLesson(lastCorrectStep.explanation)}
                                                        </Typography>
                                                    </Box>
                                                )}
                                            </>
                                        )}
                                    </Box>

                                    <Box
                                        sx={{
                                            px: { xs: 2.5, sm: 3.25 },
                                            py: 2.25,
                                            borderTop: '1px solid var(--palette-divider)',
                                            bgcolor: '#fafbfd',
                                        }}
                                    >
                                        {lineCompleted ? (
                                            <Stack direction="row" spacing={1.25}>
                                                <Tooltip title={pick('Analyze sequence', 'Analizar secuencia', 'Analisar sequência')} arrow>
                                                    <IconButton
                                                        onClick={openAnalysis}
                                                        aria-label="Open analysis"
                                                        sx={{
                                                            width: 46,
                                                            height: 46,
                                                            borderRadius: 2.25,
                                                            bgcolor: alpha(ACCENT_ORANGE, 0.12),
                                                            color: ACCENT_ORANGE,
                                                            flexShrink: 0,
                                                            '&:hover': {
                                                                bgcolor: alpha(ACCENT_ORANGE, 0.2),
                                                            },
                                                        }}
                                                    >
                                                        <SearchRoundedIcon />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title={pick('Replay training', 'Repetir entrenamiento', 'Repetir treino')} arrow>
                                                    <IconButton
                                                        onClick={startTraining}
                                                        aria-label="Replay training"
                                                        sx={{
                                                            width: 46,
                                                            height: 46,
                                                            borderRadius: 2.25,
                                                            border: '1px solid var(--palette-divider)',
                                                            color: 'text.secondary',
                                                            bgcolor: 'background.paper',
                                                            flexShrink: 0,
                                                            '&:hover': { bgcolor: 'background.neutral' },
                                                        }}
                                                    >
                                                        <RestartAltRoundedIcon />
                                                    </IconButton>
                                                </Tooltip>
                                                <Button
                                                    fullWidth
                                                    variant="contained"
                                                    endIcon={<ArrowForwardRoundedIcon />}
                                                    onClick={handleFinishOrNextLesson}
                                                    sx={{
                                                        height: 46,
                                                        borderRadius: 2.25,
                                                        textTransform: 'none',
                                                        fontWeight: 800,
                                                        fontSize: '0.96rem',
                                                        bgcolor: ACCENT_ORANGE,
                                                        boxShadow: `0 6px 16px -4px ${alpha(ACCENT_ORANGE, 0.45)}`,
                                                        '&:hover': { bgcolor: '#c2410c' },
                                                    }}
                                                >
                                                    {nextLesson
                                                        ? pick('Next Lesson', 'Siguiente lección', 'Próxima lição')
                                                        : pick(
                                                              'Next: Memory Review',
                                                              'Siguiente: Repaso de memoria',
                                                              'Próximo: Revisão de memória'
                                                          )}
                                                </Button>
                                            </Stack>
                                        ) : pendingComparison && currentTrainingStep ? (
                                            <Stack direction="row" spacing={1.25} alignItems="center">
                                                <Tooltip title={pick('Analyze position', 'Analizar posición', 'Analisar posição')} arrow>
                                                    <IconButton
                                                        onClick={openAnalysis}
                                                        aria-label="Open analysis"
                                                        sx={{
                                                            width: 46,
                                                            height: 46,
                                                            borderRadius: 2.25,
                                                            bgcolor: alpha(ACCENT_ORANGE, 0.12),
                                                            color: ACCENT_ORANGE,
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        <SearchRoundedIcon />
                                                    </IconButton>
                                                </Tooltip>

                                                <Button
                                                    fullWidth
                                                    variant="outlined"
                                                    onClick={handleKeepAlternativeMove}
                                                    sx={{
                                                        height: 46,
                                                        borderRadius: 2.25,
                                                        textTransform: 'none',
                                                        fontWeight: 800,
                                                        borderColor: 'divider',
                                                        color: 'text.secondary',
                                                        bgcolor: 'background.paper',
                                                    }}
                                                >
                                                    {pendingComparison.playedSan}
                                                </Button>

                                                <Button
                                                    fullWidth
                                                    variant="contained"
                                                    onClick={() =>
                                                        commitLearnedMove(currentTrainingStep)
                                                    }
                                                    sx={{
                                                        height: 46,
                                                        borderRadius: 2.25,
                                                        textTransform: 'none',
                                                        fontWeight: 800,
                                                        bgcolor: ACCENT_ORANGE,
                                                        boxShadow: `0 6px 16px -4px ${alpha(ACCENT_ORANGE, 0.45)}`,
                                                        '&:hover': { bgcolor: '#c2410c' },
                                                    }}
                                                >
                                                    {pendingComparison.recommendedSan}
                                                </Button>
                                            </Stack>
                                        ) : exploredAlternativeSan && currentTrainingStep ? (
                                            <Stack direction="row" spacing={1.25} alignItems="center">
                                                <Tooltip title={pick('Analyze position', 'Analizar posición', 'Analisar posição')} arrow>
                                                    <IconButton
                                                        onClick={openAnalysis}
                                                        aria-label="Open analysis"
                                                        sx={{
                                                            width: 46,
                                                            height: 46,
                                                            borderRadius: 2.25,
                                                            bgcolor: alpha(ACCENT_ORANGE, 0.12),
                                                            color: ACCENT_ORANGE,
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        <SearchRoundedIcon />
                                                    </IconButton>
                                                </Tooltip>

                                                <Button
                                                    variant="outlined"
                                                    onClick={handleReturnToLearnedPosition}
                                                    sx={{
                                                        height: 46,
                                                        px: 2,
                                                        borderRadius: 2.25,
                                                        textTransform: 'none',
                                                        fontWeight: 700,
                                                        borderColor: 'divider',
                                                        color: 'text.secondary',
                                                        bgcolor: 'background.paper',
                                                    }}
                                                >
                                                    {pick('Undo', 'Deshacer', 'Desfazer')}
                                                </Button>

                                                <Button
                                                    fullWidth
                                                    variant="contained"
                                                    onClick={() =>
                                                        commitLearnedMove(currentTrainingStep)
                                                    }
                                                    sx={{
                                                        height: 46,
                                                        borderRadius: 2.25,
                                                        textTransform: 'none',
                                                        fontWeight: 800,
                                                        bgcolor: ACCENT_ORANGE,
                                                        '&:hover': { bgcolor: '#c2410c' },
                                                    }}
                                                >
                                                    {pick('Play', 'Jugar', 'Jogar')}{' '}
                                                    {currentTrainingStep.san}
                                                </Button>
                                            </Stack>
                                        ) : (
                                            <Stack direction="row" spacing={1.25} alignItems="center">
                                                <Tooltip title={pick('Analyze position', 'Analizar posición', 'Analisar posição')} arrow>
                                                    <IconButton
                                                        onClick={openAnalysis}
                                                        aria-label="Open analysis"
                                                        sx={{
                                                            width: 44,
                                                            height: 44,
                                                            borderRadius: 2.25,
                                                            bgcolor: alpha(ACCENT_ORANGE, 0.12),
                                                            color: ACCENT_ORANGE,
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        <SearchRoundedIcon />
                                                    </IconButton>
                                                </Tooltip>

                                                <Button
                                                    fullWidth
                                                    variant="outlined"
                                                    startIcon={<LightbulbOutlinedIcon />}
                                                    disabled={!isPlayerTurnInTraining}
                                                    onClick={() => setShowHint((p) => !p)}
                                                    sx={{
                                                        height: 44,
                                                        borderRadius: 2.25,
                                                        textTransform: 'none',
                                                        fontWeight: 700,
                                                        borderColor: showHint
                                                            ? alpha(AMBER_XP, 0.5)
                                                            : 'divider',
                                                        color: showHint ? AMBER_XP : 'text.secondary',
                                                        bgcolor: showHint
                                                            ? alpha(AMBER_XP, 0.08)
                                                            : 'background.paper',
                                                    }}
                                                >
                                                    {showHint
                                                        ? pick('Hide Hint', 'Ocultar pista', 'Ocultar dica')
                                                        : pick('Show Hint', 'Ver pista', 'Ver dica')}
                                                </Button>

                                                <Tooltip
                                                    title={pick(
                                                        'Restart training',
                                                        'Reiniciar entrenamiento',
                                                        'Reiniciar treino'
                                                    )}
                                                    arrow
                                                >
                                                    <IconButton
                                                        onClick={startTraining}
                                                        aria-label="Restart training"
                                                        sx={{
                                                            width: 44,
                                                            height: 44,
                                                            borderRadius: 2.25,
                                                            border: '1px solid var(--palette-divider)',
                                                            bgcolor: 'background.paper',
                                                            color: 'text.secondary',
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        <RestartAltRoundedIcon />
                                                    </IconButton>
                                                </Tooltip>
                                            </Stack>
                                        )}
                                    </Box>
                                </>
                            )}
                        </Paper>
                    </Box>
                )}
            </Box>

            <ProSubscriptionDialog open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
        </DashboardContent>
    );
}
