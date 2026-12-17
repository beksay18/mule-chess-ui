import { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import SwapVertRoundedIcon from '@mui/icons-material/SwapVertRounded';

import { getCurrentUser, isUserProSubscribed } from 'src/api';
import {
    ChessBoard,
    BOARD_THEMES,
    type BoardArrow,
    type BoardThemeKey,
    type SquareHighlight,
} from 'src/components/chess-board';
import {
    MuleGemIcon,
    getTierUnlockState,
    loadGemUnlockedTiers,
} from 'src/components/gem';
import { ProSubscriptionDialog } from 'src/components/subscription/pro-subscription-dialog';
import { useChessComData } from 'src/hooks/use-chess-com-data';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import {
    parseFen,
    applyUciMove,
    type PieceColor,
    type ChessPosition,
} from 'src/utils/chess-engine';
import type { OpeningLessonItem } from 'src/utils/opening-curriculum';
import {
    compareTrainingMove,
    analyzePositionTopLines,
    type TrainingMoveComparison,
    buildPositionExplanationMeta,
} from 'src/utils/opening-explanations';
import {
    type PhaseKind,
    buildPhaseCoursePlan,
    markPhaseTopicStarted,
    loadCompletedPhaseLessons,
    saveCompletedPhaseLessons,
} from 'src/utils/phase-curriculum';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const PLAN_GREEN = '#46c61c';
const BOARD_THEME_STORAGE_KEY = 'mule-chess:board-theme';
const BOARD_THEME_KEYS: BoardThemeKey[] = ['walnut', 'nordic', 'emerald'];

const popIn = keyframes`
    0% { opacity: 0; transform: translateY(5px) scale(0.985); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
`;

function loadBoardTheme(): BoardThemeKey {
    try {
        const saved = window.localStorage.getItem(BOARD_THEME_STORAGE_KEY);
        if (saved === 'nordic' || saved === 'walnut' || saved === 'emerald') return saved;
    } catch {
        // Ignore
    }
    return 'walnut';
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
    const user = getCurrentUser();
    const { analysis, loading } = useChessComData();

    const [isPro, setIsPro] = useState<boolean>(() => isUserProSubscribed());
    const [upgradeOpen, setUpgradeOpen] = useState(false);
    const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(loadBoardTheme);

    // Three seamless modes: Explanations -> Training <-> Analysis
    const [mode, setMode] = useState<LessonMode>('explain');
    const [explainIdx, setExplainIdx] = useState(0);

    const [stepIdx, setStepIdx] = useState(0);
    const [position, setPosition] = useState<ChessPosition | null>(null);
    const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
    const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
    const [pendingComparison, setPendingComparison] = useState<TrainingMoveComparison | null>(null);
    const [exploredAlternativeSan, setExploredAlternativeSan] = useState<string | null>(null);
    const [solved, setSolved] = useState(false);
    const [showHint, setShowHint] = useState(false);

    // Inline Analysis state
    const [analysisFlipped, setAnalysisFlipped] = useState(false);
    const [selectedEngineLineIdx, setSelectedEngineLineIdx] = useState<number | null>(null);

    const timerRef = useRef<number | null>(null);
    const courseBasePath = `/${phase}/${color}/${encodeURIComponent(topicName)}`;

    const clearTimer = useCallback(() => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    useEffect(() => () => clearTimer(), [clearTimer]);

    useEffect(() => {
        const sync = () => setIsPro(isUserProSubscribed());
        window.addEventListener('current-user-updated', sync);
        return () => window.removeEventListener('current-user-updated', sync);
    }, []);

    const course = useMemo(
        () => buildPhaseCoursePlan(phase, topicName, color, analysis?.games ?? []),
        [phase, topicName, color, analysis]
    );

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

    const courseKey = `${phase}:${color}:${topicName}`;
    const completedPhaseIds = useMemo(
        () => loadCompletedPhaseLessons(user?.userId, phase, color, topicName),
        [user?.userId, phase, color, topicName]
    );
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
    const currentStep = found?.lesson.steps[stepIdx] ?? null;

    // Precompute rich explanation slides + green "The plan" wrap-up cards for this lesson
    const explainSlides = useMemo(() => {
        if (!found?.lesson) return [];
        const baseSlides: Array<{
            id: string;
            step: OpeningLessonItem['steps'][number];
            afterPos: ChessPosition;
            lastMove: { from: string; to: string } | null;
            evaluation: string;
            arrows: BoardArrow[];
            squareHighlights: SquareHighlight[];
            explanation: string;
            isPlanStep?: boolean;
            planHeading?: boolean;
            chipLabel: string;
        }> = found.lesson.steps.map((st, idx) => {
            const beforePos = parseFen(st.fen);
            const afterPos = applyUciMove(beforePos, st.solutionUci) ?? beforePos;
            const meta = buildPositionExplanationMeta({
                beforePos,
                afterPos,
                solutionUci: st.solutionUci,
                san: st.expectedSan,
                playerColor: st.playerColor,
                topicName,
                fallbackExplanation: st.explanation,
            });
            const toSq = st.solutionUci.slice(2, 4);
            return {
                id: st.id,
                step: st,
                afterPos,
                lastMove: {
                    from: st.solutionUci.slice(0, 2),
                    to: toSq,
                },
                evaluation: meta.evaluation,
                arrows: meta.arrows,
                squareHighlights: [{ square: toSq, color: 'orange' }],
                explanation: meta.explanation,
                chipLabel: `#${idx + 1} · ${st.expectedSan}`,
            };
        });

        const lastSlide = baseSlides[baseSlides.length - 1];
        if (lastSlide) {
            const moveSummary = found.lesson.steps
                .map((s) => `${s.expectedSan} (${s.title})`)
                .join(', ');

            baseSlides.push({
                id: `${found.lesson.id}-plan-intro`,
                step: lastSlide.step,
                afterPos: lastSlide.afterPos,
                lastMove: null,
                evaluation: lastSlide.evaluation,
                arrows: [],
                squareHighlights: [],
                explanation: 'The plan',
                isPlanStep: true,
                planHeading: true,
                chipLabel: 'The plan',
            });

            baseSlides.push({
                id: `${found.lesson.id}-plan-1`,
                step: lastSlide.step,
                afterPos: lastSlide.afterPos,
                lastMove: null,
                evaluation: lastSlide.evaluation,
                arrows: lastSlide.arrows,
                squareHighlights: lastSlide.squareHighlights,
                explanation: `Remember the key ${topicName.toLowerCase()} motifs you just learned: ${moveSummary}. Look for active piece placement and forcing moves before your opponent can consolidate.`,
                isPlanStep: true,
                chipLabel: 'Plan 1',
            });

            baseSlides.push({
                id: `${found.lesson.id}-plan-2`,
                step: lastSlide.step,
                afterPos: lastSlide.afterPos,
                lastMove: null,
                evaluation: lastSlide.evaluation,
                arrows: [],
                squareHighlights: lastSlide.squareHighlights,
                explanation: `Now it is your turn! In Training, find each winning move from memory—if you try another candidate, Mule Engine will compare it against the master move.`,
                isPlanStep: true,
                chipLabel: 'Plan 2',
            });
        }

        return baseSlides;
    }, [found?.lesson, topicName]);

    useEffect(() => {
        if (found && !isLocked) {
            markPhaseTopicStarted(user?.userId, phase, color, topicName, found.tier.id);
        }
    }, [found, isLocked, user?.userId, phase, color, topicName]);

    const loadStep = useCallback(
        (lesson: OpeningLessonItem, idx: number) => {
            clearTimer();
            const st = lesson.steps[idx];
            if (!st) return;
            setStepIdx(idx);
            setPosition(parseFen(st.fen));
            setLastMove(null);
            setFeedback('idle');
            setPendingComparison(null);
            setExploredAlternativeSan(null);
            setSolved(false);
            setShowHint(false);
        },
        [clearTimer]
    );

    // Reset to Explanations whenever the lesson changes
    useEffect(() => {
        if (found?.lesson) {
            setMode('explain');
            setExplainIdx(0);
            setAnalysisFlipped(false);
            setSelectedEngineLineIdx(null);
            loadStep(found.lesson, 0);
        }
    }, [found?.lesson, loadStep]);

    const startTraining = useCallback(() => {
        if (!found?.lesson) return;
        setMode('training');
        loadStep(found.lesson, 0);
    }, [found?.lesson, loadStep]);

    const openExplanations = useCallback(
        (targetIdx = 0) => {
            clearTimer();
            setMode('explain');
            setExplainIdx(Math.max(0, Math.min(targetIdx, Math.max(0, explainSlides.length - 1))));
            setFeedback('idle');
            setPendingComparison(null);
            setExploredAlternativeSan(null);
            setShowHint(false);
        },
        [clearTimer, explainSlides.length]
    );

    const openAnalysis = useCallback(() => {
        setAnalysisFlipped(false);
        setSelectedEngineLineIdx(null);
        setMode('analysis');
    }, []);

    const closeAnalysis = useCallback(() => {
        setSelectedEngineLineIdx(null);
        setMode('training');
    }, []);

    const handleContinueExplain = useCallback(() => {
        if (explainIdx + 1 < explainSlides.length) {
            setExplainIdx((prev) => prev + 1);
        } else {
            startTraining();
        }
    }, [explainIdx, explainSlides.length, startTraining]);

    const handleBackExplain = useCallback(() => {
        setExplainIdx((prev) => Math.max(0, prev - 1));
    }, []);

    const commitCorrectMove = useCallback(() => {
        if (!currentStep) return;
        const basePos = parseFen(currentStep.fen);
        const nextPos = applyUciMove(basePos, currentStep.solutionUci);
        if (!nextPos) return;
        setPosition(nextPos);
        setLastMove({
            from: currentStep.solutionUci.slice(0, 2),
            to: currentStep.solutionUci.slice(2, 4),
        });
        setPendingComparison(null);
        setExploredAlternativeSan(null);
        setFeedback('correct');
        setSolved(true);
        setShowHint(false);
    }, [currentStep]);

    const handleMove = (uci: string) => {
        if (mode !== 'training' || !currentStep || !position || solved || isLocked) return;
        if (exploredAlternativeSan) return;

        const expected = currentStep.solutionUci.toLowerCase();
        const played = uci.toLowerCase();
        const isMatch =
            played === expected ||
            (expected.length === 4 && played.startsWith(expected)) ||
            (played.length === 4 && expected.startsWith(played));

        if (isMatch) {
            commitCorrectMove();
            return;
        }

        const comparison = compareTrainingMove({
            position,
            playedUci: played,
            recommendedUci: currentStep.solutionUci,
            recommendedSan: currentStep.expectedSan,
            recommendedEval: explainSlides[stepIdx]?.evaluation,
        });
        setPendingComparison(comparison);
        setShowHint(false);
        setFeedback('idle');
    };

    const handleKeepAlternativeMove = () => {
        if (!pendingComparison || !position) return;
        const afterAlt = applyUciMove(position, pendingComparison.playedUci);
        if (!afterAlt) return;
        setPosition(afterAlt);
        setLastMove({
            from: pendingComparison.playedFrom,
            to: pendingComparison.playedTo,
        });
        setExploredAlternativeSan(pendingComparison.playedSan);
        setPendingComparison(null);
    };

    const handleNext = useCallback(() => {
        if (!found) return;
        const { lesson, nextLesson } = found;
        if (stepIdx + 1 < lesson.steps.length) {
            loadStep(lesson, stepIdx + 1);
            return;
        }
        const existing = loadCompletedPhaseLessons(user?.userId, phase, color, topicName);
        existing.add(lesson.id);
        saveCompletedPhaseLessons(user?.userId, phase, color, topicName, existing);

        if (nextLesson) {
            router.push(`${courseBasePath}/lesson/${encodeURIComponent(nextLesson.id)}`);
        } else {
            router.push(`${courseBasePath}?tier=${encodeURIComponent(found.tier.id)}`);
        }
    }, [found, stepIdx, loadStep, user?.userId, phase, color, topicName, router, courseBasePath]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!found || isLocked) return;
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

            if (mode === 'explain') {
                if (e.key === 'ArrowRight' || e.key === 'Enter') {
                    e.preventDefault();
                    handleContinueExplain();
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    handleBackExplain();
                }
                return;
            }

            if (mode === 'analysis') {
                if (e.key === 'Escape') closeAnalysis();
                return;
            }

            const k = e.key.toLowerCase();
            if (k === 'h' && !solved && !exploredAlternativeSan) setShowHint((p) => !p);
            if (k === 'r') loadStep(found.lesson, stepIdx);
            if (k === 'enter' && solved) handleNext();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [
        found,
        isLocked,
        mode,
        solved,
        exploredAlternativeSan,
        stepIdx,
        loadStep,
        handleNext,
        handleContinueExplain,
        handleBackExplain,
        closeAnalysis,
    ]);

    const handleBoardThemeChange = (next: BoardThemeKey) => {
        setBoardTheme(next);
        try {
            window.localStorage.setItem(BOARD_THEME_STORAGE_KEY, next);
        } catch {
            // Ignore
        }
    };

    const currentExplainSlide = explainSlides[explainIdx] ?? null;

    const analysisResult = useMemo(() => {
        if (mode !== 'analysis' || !currentStep) return null;
        const pos = parseFen(currentStep.fen);
        return {
            pos,
            engine: analyzePositionTopLines({
                position: pos,
                recommendedUci: currentStep.solutionUci,
                recommendedSan: currentStep.expectedSan,
                recommendedEval: explainSlides[stepIdx]?.evaluation,
            }),
        };
    }, [mode, currentStep, explainSlides, stepIdx]);

    const boardPosition =
        mode === 'explain'
            ? (currentExplainSlide?.afterPos ?? null)
            : mode === 'analysis'
              ? (analysisResult?.pos ?? null)
              : position;

    const baseOrientation =
        mode === 'explain'
            ? (currentExplainSlide?.step.playerColor ?? color)
            : (currentStep?.playerColor ?? color);

    const boardOrientation: PieceColor =
        mode === 'analysis' && analysisFlipped
            ? baseOrientation === 'w'
                ? 'b'
                : 'w'
            : baseOrientation;

    const boardLastMove =
        mode === 'explain'
            ? (currentExplainSlide?.lastMove ?? null)
            : mode === 'analysis'
              ? null
              : lastMove;

    const boardArrows: BoardArrow[] = useMemo(() => {
        if (mode === 'explain' && currentExplainSlide) {
            return currentExplainSlide.arrows;
        }
        if (mode === 'training' && pendingComparison) {
            const altColor =
                pendingComparison.quality === 'good'
                    ? 'blue'
                    : pendingComparison.quality === 'mistake'
                      ? 'red'
                      : 'orange';
            return [
                {
                    from: pendingComparison.playedFrom,
                    to: pendingComparison.playedTo,
                    color: altColor,
                },
                {
                    from: pendingComparison.recommendedFrom,
                    to: pendingComparison.recommendedTo,
                    color: 'green',
                },
            ];
        }
        if (mode === 'analysis' && analysisResult) {
            const lines = analysisResult.engine.lines;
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
    }, [mode, currentExplainSlide, pendingComparison, analysisResult, selectedEngineLineIdx]);

    const boardSquareHighlights: SquareHighlight[] = useMemo(() => {
        if (mode === 'explain' && currentExplainSlide?.squareHighlights) {
            return currentExplainSlide.squareHighlights;
        }
        return [];
    }, [mode, currentExplainSlide]);

    const hintArrow = useMemo(() => {
        if (
            mode !== 'training' ||
            !showHint ||
            solved ||
            !currentStep ||
            pendingComparison ||
            exploredAlternativeSan
        ) {
            return null;
        }
        return {
            from: currentStep.solutionUci.slice(0, 2),
            to: currentStep.solutionUci.slice(2, 4),
        };
    }, [mode, showHint, solved, currentStep, pendingComparison, exploredAlternativeSan]);

    if (loading && !analysis) {
        return (
            <DashboardContent maxWidth="lg" sx={{ py: 12 }}>
                <Box sx={{ textAlign: 'center' }}>
                    <CircularProgress sx={{ color: BRAND_BLUE }} />
                </Box>
            </DashboardContent>
        );
    }

    if (!found || !currentStep || !boardPosition) {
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
                            Back to Course
                        </Button>
                    }
                >
                    Lesson not found.
                </Alert>
            </DashboardContent>
        );
    }

    const { tier, lesson, nextLesson } = found;
    const progressPct =
        mode === 'explain'
            ? Math.round(((explainIdx + 1) / Math.max(1, explainSlides.length)) * 100)
            : Math.round(((stepIdx + (solved ? 1 : 0)) / Math.max(1, lesson.steps.length)) * 100);

    return (
        <DashboardContent maxWidth="lg" sx={{ pt: { xs: 1.5, lg: 3 }, pb: 6 }}>
            <Box sx={{ maxWidth: 980, mx: 'auto', width: '100%' }}>
                {/* Unified Top Lesson Bar */}
                <Paper
                    elevation={0}
                    sx={{
                        mb: 3,
                        px: { xs: 2, sm: 2.5 },
                        py: 1.4,
                        borderRadius: 3,
                        bgcolor: '#ffffff',
                        border: '1px solid #e5e9f0',
                        boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)',
                    }}
                >
                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
                        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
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
                                    px: 1.5,
                                    py: 0.6,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    bgcolor: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                    color: '#334155',
                                    flexShrink: 0,
                                    '&:hover': {
                                        bgcolor: alpha(BRAND_BLUE, 0.06),
                                        color: BRAND_BLUE,
                                    },
                                }}
                            >
                                {mode === 'analysis' ? 'Training' : topicName}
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
                                    {tier.name} · {color === 'w' ? 'White' : 'Black'}
                                </Typography>
                                <Typography
                                    variant="subtitle2"
                                    noWrap
                                    sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.3 }}
                                >
                                    {mode === 'analysis' ? `${lesson.title} · Analysis` : lesson.title}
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
                                bgcolor: '#f1f5f9',
                                border: '1px solid #e2e8f0',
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
                                    bgcolor: mode === 'explain' ? '#ffffff' : 'transparent',
                                    color: mode === 'explain' ? ACCENT_ORANGE : '#64748b',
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
                                1. Explanations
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
                                2. Training
                            </Button>
                        </Stack>

                        {/* Right: Theme Swatches + Gems Pill */}
                        <Stack direction="row" alignItems="center" spacing={1.25} sx={{ flexShrink: 0 }}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={0.5}
                                sx={{
                                    display: { xs: 'none', sm: 'flex' },
                                    px: 0.75,
                                    py: 0.5,
                                    borderRadius: 999,
                                    bgcolor: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                }}
                            >
                                {BOARD_THEME_KEYS.map((key) => {
                                    const themeItem = BOARD_THEMES[key];
                                    const active = boardTheme === key;
                                    return (
                                        <Tooltip key={key} title={`${themeItem.label} board`} arrow>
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

                            {!completedPhaseIds.has(lesson.id) && (
                                <Chip
                                    size="small"
                                    icon={<MuleGemIcon size={16} sx={{ ml: 0.75 }} />}
                                    label={`+${lesson.xpReward} Gems`}
                                    sx={{
                                        height: 28,
                                        fontWeight: 800,
                                        fontSize: '0.75rem',
                                        bgcolor: '#e0f2fe',
                                        color: '#0369a1',
                                        border: '1px solid #bae6fd',
                                    }}
                                />
                            )}
                        </Stack>
                    </Stack>
                </Paper>

                {/* Locked Pro Gate */}
                {isLocked ? (
                    <Paper
                        elevation={0}
                        sx={{
                            maxWidth: 540,
                            mx: 'auto',
                            p: 4.5,
                            textAlign: 'center',
                            borderRadius: 3.5,
                            bgcolor: '#ffffff',
                            border: '1px solid #e5e9f0',
                            boxShadow: '0 8px 28px -8px rgba(15, 23, 42, 0.08)',
                        }}
                    >
                        <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', mb: 1 }}>
                            {tierUnlock?.needsPro
                                ? `${tier.name} Tier Requires Mule Chess Pro`
                                : `${tier.name} Tier Requires ${tierUnlock?.requiredGems ?? 85} Mule Gems`}
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#64748b', mb: 3, lineHeight: 1.6 }}>
                            {tierUnlock?.needsPro
                                ? `Starter lessons are always free. You need Mule Chess Pro plus ${tierUnlock.requiredGems} Mule Gems to unlock ${tier.name}.`
                                : `Unlock ${tier.name} by spending ${tierUnlock?.requiredGems ?? 85} Mule Gems on the course page.`}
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
                                    borderColor: '#cbd5e1',
                                    color: '#334155',
                                }}
                            >
                                Back to Course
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
                                    Unlock All-Access Pro
                                </Button>
                            )}
                        </Stack>
                    </Paper>
                ) : (
                    /* Clean 2-Column Independent Lesson Workspace */
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: '1fr',
                                md: 'minmax(0, 1.08fr) minmax(340px, 0.92fr)',
                            },
                            gap: { xs: 3, md: 3.5 },
                            alignItems: 'stretch',
                        }}
                    >
                        {/* LEFT: Square Chessboard */}
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                sx={{ width: '100%', maxWidth: 520, mb: 1.1, px: 0.25 }}
                            >
                                <Typography
                                    variant="subtitle1"
                                    sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}
                                >
                                    {mode === 'explain'
                                        ? 'Explanations'
                                        : mode === 'analysis'
                                          ? 'Analysis'
                                          : 'Training'}
                                </Typography>

                                {mode === 'training' && (
                                    <Tooltip title="Review Explanations" arrow>
                                        <IconButton
                                            size="small"
                                            onClick={() => openExplanations(stepIdx)}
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
                                        Back to Training
                                    </Button>
                                )}
                            </Stack>

                            <Box sx={{ width: '100%', maxWidth: 520 }}>
                                <ChessBoard
                                    position={boardPosition}
                                    orientation={boardOrientation}
                                    interactive={
                                        mode === 'training' && !solved && !exploredAlternativeSan
                                    }
                                    boardTheme={boardTheme}
                                    lastMove={boardLastMove}
                                    arrows={boardArrows}
                                    squareHighlights={boardSquareHighlights}
                                    hintArrow={hintArrow}
                                    feedback={mode === 'training' ? feedback : 'idle'}
                                    onMove={handleMove}
                                />
                            </Box>

                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                sx={{ width: '100%', maxWidth: 520, mt: 1.25, px: 0.5 }}
                            >
                                <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>
                                    {mode === 'explain'
                                        ? `Explanations · Idea ${explainIdx + 1} of ${explainSlides.length}`
                                        : mode === 'analysis'
                                          ? `Position ${stepIdx + 1} of ${lesson.steps.length}`
                                          : currentStep.playerColor === 'w'
                                            ? 'White to move'
                                            : 'Black to move'}
                                </Typography>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                        fontWeight: 600,
                                        color: mode === 'training' && solved ? SUCCESS_GREEN : '#64748b',
                                    }}
                                >
                                    {mode === 'explain'
                                        ? '← Back · → Continue'
                                        : mode === 'analysis'
                                          ? 'Esc close'
                                          : lastMove
                                            ? `${lastMove.from} → ${lastMove.to}${solved ? ' ✓' : ''}`
                                            : 'H hint · R reset'}
                                </Typography>
                            </Stack>
                        </Box>

                        {/* RIGHT: Explanations | Training | Analysis Panel */}
                        <Paper
                            elevation={0}
                            sx={{
                                borderRadius: 3.5,
                                bgcolor: '#ffffff',
                                border: '1px solid #e5e9f0',
                                boxShadow: '0 8px 28px -8px rgba(15, 23, 42, 0.08)',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                overflow: 'hidden',
                            }}
                        >
                            {/* Top Strip */}
                            {mode === 'analysis' ? (
                                <Box
                                    sx={{
                                        px: { xs: 2.5, sm: 3 },
                                        py: 1.75,
                                        borderBottom: '1px solid #f1f5f9',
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
                                                sx={{ fontWeight: 800, color: '#0f172a' }}
                                            >
                                                Mule Engine analysis
                                            </Typography>
                                        </Stack>
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 700,
                                                color: '#64748b',
                                                fontFamily:
                                                    'ui-monospace, SFMono-Regular, Menlo, monospace',
                                            }}
                                        >
                                            Top 3 lines
                                        </Typography>
                                    </Stack>
                                </Box>
                            ) : (
                                <Box
                                    sx={{
                                        px: { xs: 2.5, sm: 3.25 },
                                        pt: 2.25,
                                        pb: 1.75,
                                        borderBottom: '1px solid #f1f5f9',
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
                                                    ? `Explanations · ${explainIdx + 1} / ${explainSlides.length}`
                                                    : `Training · Position ${stepIdx + 1} / ${lesson.steps.length}`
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
                                                    color: '#64748b',
                                                    minWidth: 0,
                                                    px: 1,
                                                    '&:hover': { color: BRAND_BLUE },
                                                }}
                                            >
                                                Skip to Training
                                            </Button>
                                        ) : (
                                            <Button
                                                size="small"
                                                startIcon={<AutoStoriesOutlinedIcon sx={{ fontSize: 15 }} />}
                                                onClick={() => openExplanations(stepIdx)}
                                                sx={{
                                                    textTransform: 'none',
                                                    fontWeight: 700,
                                                    fontSize: '0.78rem',
                                                    color: '#64748b',
                                                    minWidth: 0,
                                                    px: 1,
                                                    '&:hover': { color: ACCENT_ORANGE },
                                                }}
                                            >
                                                Explanations
                                            </Button>
                                        )}
                                    </Stack>

                                    <LinearProgress
                                        variant="determinate"
                                        value={progressPct}
                                        sx={{
                                            height: 8,
                                            borderRadius: 999,
                                            bgcolor: '#e2e8f0',
                                            '& .MuiLinearProgress-bar': {
                                                borderRadius: 999,
                                                bgcolor:
                                                    mode === 'training' && solved
                                                        ? SUCCESS_GREEN
                                                        : ACCENT_ORANGE,
                                            },
                                        }}
                                    />
                                </Box>
                            )}

                            {mode === 'explain' && currentExplainSlide ? (
                                <>
                                    <Box
                                        key={currentExplainSlide.id}
                                        sx={{
                                            p: { xs: 2.5, sm: 3.25 },
                                            flex: 1,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            animation: `${popIn} 180ms ease`,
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
                                                    color: '#64748b',
                                                    fontWeight: 600,
                                                    fontSize: '0.84rem',
                                                }}
                                            >
                                                Evaluation:{' '}
                                                <Box
                                                    component="span"
                                                    sx={{
                                                        fontFamily:
                                                            'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                        fontWeight: 800,
                                                        color: '#0f172a',
                                                    }}
                                                >
                                                    {currentExplainSlide.evaluation}
                                                </Box>
                                            </Typography>

                                            <Chip
                                                size="small"
                                                label={
                                                    currentExplainSlide.isPlanStep
                                                        ? currentExplainSlide.chipLabel
                                                        : currentExplainSlide.step.isUpgrade
                                                          ? `Better: ${currentExplainSlide.step.expectedSan} (vs ${currentExplainSlide.step.playedInGameSan})`
                                                          : `Key Move: ${currentExplainSlide.step.expectedSan}`
                                                }
                                                sx={{
                                                    height: 26,
                                                    fontFamily: currentExplainSlide.isPlanStep
                                                        ? 'inherit'
                                                        : 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                    fontWeight: 800,
                                                    fontSize: '0.78rem',
                                                    bgcolor: currentExplainSlide.isPlanStep
                                                        ? alpha(PLAN_GREEN, 0.16)
                                                        : currentExplainSlide.step.isUpgrade
                                                          ? alpha(SUCCESS_GREEN, 0.14)
                                                          : alpha(ACCENT_ORANGE, 0.12),
                                                    color: currentExplainSlide.isPlanStep
                                                        ? '#15803d'
                                                        : currentExplainSlide.step.isUpgrade
                                                          ? SUCCESS_GREEN
                                                          : '#c2410c',
                                                }}
                                            />
                                        </Stack>

                                        {currentExplainSlide.isPlanStep ? (
                                            <Box
                                                sx={{
                                                    px: 2.5,
                                                    py: currentExplainSlide.planHeading ? 2 : 2.25,
                                                    borderRadius: 2.5,
                                                    bgcolor: PLAN_GREEN,
                                                    color: '#ffffff',
                                                    boxShadow: `0 8px 22px -6px ${alpha(PLAN_GREEN, 0.5)}`,
                                                    textAlign: currentExplainSlide.planHeading
                                                        ? 'center'
                                                        : 'left',
                                                    mb: 2.5,
                                                }}
                                            >
                                                <Typography
                                                    sx={{
                                                        color: '#ffffff',
                                                        fontSize: currentExplainSlide.planHeading
                                                            ? '1.2rem'
                                                            : '1.03rem',
                                                        fontWeight: currentExplainSlide.planHeading
                                                            ? 800
                                                            : 600,
                                                        lineHeight: 1.65,
                                                    }}
                                                >
                                                    {currentExplainSlide.explanation}
                                                </Typography>
                                            </Box>
                                        ) : (
                                            <>
                                                <Typography
                                                    variant="h6"
                                                    sx={{
                                                        fontWeight: 800,
                                                        color: '#0f172a',
                                                        letterSpacing: '-0.015em',
                                                        mb: 1.25,
                                                    }}
                                                >
                                                    {currentExplainSlide.step.title}
                                                </Typography>

                                                <Typography
                                                    sx={{
                                                        color: '#334155',
                                                        fontSize: '1.03rem',
                                                        fontWeight: 500,
                                                        lineHeight: 1.72,
                                                        mb: 2.5,
                                                    }}
                                                >
                                                    {currentExplainSlide.explanation}
                                                </Typography>
                                            </>
                                        )}

                                        <Box sx={{ mt: 'auto' }}>
                                            <Typography
                                                variant="caption"
                                                sx={{
                                                    display: 'block',
                                                    fontWeight: 700,
                                                    color: '#94a3b8',
                                                    letterSpacing: '0.06em',
                                                    textTransform: 'uppercase',
                                                    mb: 1,
                                                }}
                                            >
                                                Positions in this Lesson
                                            </Typography>
                                            <Stack direction="row" flexWrap="wrap" useFlexGap spacing={0.75}>
                                                {explainSlides.map((slide, idx) => {
                                                    const active = idx === explainIdx;
                                                    const isPlan = Boolean(slide.isPlanStep);
                                                    const accent = isPlan
                                                        ? PLAN_GREEN
                                                        : ACCENT_ORANGE;
                                                    return (
                                                        <Box
                                                            key={slide.id}
                                                            component="button"
                                                            type="button"
                                                            onClick={() => setExplainIdx(idx)}
                                                            sx={{
                                                                px: 1.15,
                                                                py: 0.45,
                                                                borderRadius: 1.5,
                                                                border: active
                                                                    ? `1.5px solid ${accent}`
                                                                    : isPlan
                                                                      ? `1px solid ${alpha(PLAN_GREEN, 0.4)}`
                                                                      : '1px solid #e2e8f0',
                                                                bgcolor: active
                                                                    ? isPlan
                                                                        ? PLAN_GREEN
                                                                        : alpha(ACCENT_ORANGE, 0.12)
                                                                    : isPlan
                                                                      ? alpha(PLAN_GREEN, 0.08)
                                                                      : '#f8fafc',
                                                                color: active
                                                                    ? isPlan
                                                                        ? '#ffffff'
                                                                        : '#c2410c'
                                                                    : isPlan
                                                                      ? '#15803d'
                                                                      : '#475569',
                                                                fontFamily: isPlan
                                                                    ? 'inherit'
                                                                    : 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                                fontWeight: active || isPlan ? 800 : 600,
                                                                fontSize: '0.75rem',
                                                                cursor: 'pointer',
                                                            }}
                                                        >
                                                            {slide.chipLabel}
                                                        </Box>
                                                    );
                                                })}
                                            </Stack>
                                        </Box>
                                    </Box>

                                    <Box
                                        sx={{
                                            px: { xs: 2.5, sm: 3.25 },
                                            py: 2.25,
                                            borderTop: '1px solid #f1f5f9',
                                            bgcolor: '#fafbfd',
                                        }}
                                    >
                                        <Stack direction="row" spacing={1.25} alignItems="center">
                                            <IconButton
                                                onClick={handleBackExplain}
                                                disabled={explainIdx === 0}
                                                aria-label="Previous explanation"
                                                sx={{
                                                    width: 48,
                                                    height: 48,
                                                    borderRadius: 2.25,
                                                    border: '1px solid #cbd5e1',
                                                    bgcolor: '#ffffff',
                                                    color: '#334155',
                                                    '&:hover': { bgcolor: '#f1f5f9' },
                                                    '&.Mui-disabled': {
                                                        bgcolor: '#f8fafc',
                                                        borderColor: '#e2e8f0',
                                                        color: '#cbd5e1',
                                                    },
                                                }}
                                            >
                                                <ArrowBackRoundedIcon />
                                            </IconButton>

                                            <Button
                                                fullWidth
                                                variant="contained"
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
                                                    '&:hover': {
                                                        bgcolor: '#c2410c',
                                                        boxShadow: `0 8px 20px -4px ${alpha(ACCENT_ORANGE, 0.55)}`,
                                                    },
                                                }}
                                            >
                                                {explainIdx + 1 < explainSlides.length
                                                    ? 'Continue'
                                                    : 'Start Training'}
                                            </Button>
                                        </Stack>
                                    </Box>
                                </>
                            ) : mode === 'analysis' && analysisResult ? (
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
                                                color: '#0f172a',
                                                fontFamily:
                                                    'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                letterSpacing: '-0.03em',
                                                lineHeight: 1.1,
                                            }}
                                        >
                                            {analysisResult.engine.evalText}
                                        </Typography>
                                        <Typography
                                            variant="body2"
                                            sx={{ color: '#64748b', fontWeight: 600, mt: 0.5, mb: 1.75 }}
                                        >
                                            {analysisResult.engine.verdict}
                                        </Typography>

                                        <Box sx={{ mb: 3 }}>
                                            <Box
                                                sx={{
                                                    position: 'relative',
                                                    height: 10,
                                                    borderRadius: 999,
                                                    bgcolor: '#1e293b',
                                                    overflow: 'hidden',
                                                    border: '1px solid #cbd5e1',
                                                }}
                                            >
                                                <Box
                                                    sx={{
                                                        width: `${analysisResult.engine.whiteBarPct}%`,
                                                        height: '100%',
                                                        bgcolor: '#f8fafc',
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
                                                    sx={{ color: '#64748b', fontWeight: 700 }}
                                                >
                                                    White
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    sx={{ color: '#64748b', fontWeight: 700 }}
                                                >
                                                    Black
                                                </Typography>
                                            </Stack>
                                        </Box>

                                        <Typography
                                            variant="subtitle2"
                                            sx={{ fontWeight: 800, color: '#0f172a', mb: 1.25 }}
                                        >
                                            Engine lines
                                        </Typography>

                                        <Stack spacing={1.1}>
                                            {analysisResult.engine.lines.map((line, idx) => {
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
                                                                  : '#e2e8f0',
                                                            bgcolor: isSelected
                                                                ? alpha('#22c55e', 0.08)
                                                                : idx === 0
                                                                  ? '#f8fafc'
                                                                  : '#ffffff',
                                                            cursor: 'pointer',
                                                            '&:hover': {
                                                                borderColor: '#22c55e',
                                                                bgcolor: alpha('#22c55e', 0.06),
                                                            },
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
                                                                            : '#e2e8f0',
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
                                                                            color: '#0f172a',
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
                                                                            color: '#64748b',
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
                                            px: { xs: 2.5, sm: 3 },
                                            py: 1.75,
                                            borderTop: '1px solid #f1f5f9',
                                            bgcolor: '#fafbfd',
                                        }}
                                    >
                                        <Stack direction="row" spacing={1.25} alignItems="center">
                                            <Tooltip title="Flip board" arrow>
                                                <IconButton
                                                    onClick={() => setAnalysisFlipped((p) => !p)}
                                                    aria-label="Flip board"
                                                    sx={{
                                                        border: '1px solid #cbd5e1',
                                                        bgcolor: '#ffffff',
                                                        color: '#475569',
                                                    }}
                                                >
                                                    <SwapVertRoundedIcon />
                                                </IconButton>
                                            </Tooltip>
                                            <Button
                                                fullWidth
                                                variant="contained"
                                                onClick={closeAnalysis}
                                                sx={{
                                                    height: 44,
                                                    borderRadius: 2.25,
                                                    textTransform: 'none',
                                                    fontWeight: 800,
                                                    bgcolor: ACCENT_ORANGE,
                                                    '&:hover': { bgcolor: '#c2410c' },
                                                }}
                                            >
                                                Back to Training
                                            </Button>
                                        </Stack>
                                    </Box>
                                </>
                            ) : (
                                /* ── PHASE 2: INTERACTIVE TRAINING ── */
                                <>
                                    <Box
                                        key={`${solved}-${pendingComparison?.playedUci ?? 'none'}-${exploredAlternativeSan ?? 'none'}-${stepIdx}`}
                                        sx={{
                                            p: { xs: 2.5, sm: 3.25 },
                                            flex: 1,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            animation: `${popIn} 180ms ease`,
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
                                                        color: '#64748b',
                                                        fontWeight: 600,
                                                        fontSize: '0.84rem',
                                                    }}
                                                >
                                                    Engine move:{' '}
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            fontFamily:
                                                                'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                            fontWeight: 800,
                                                            color: '#0f172a',
                                                        }}
                                                    >
                                                        {pendingComparison.engineEval}
                                                    </Box>
                                                </Typography>
                                                <Typography
                                                    variant="body2"
                                                    sx={{
                                                        color: '#64748b',
                                                        fontWeight: 600,
                                                        fontSize: '0.84rem',
                                                    }}
                                                >
                                                    Your move:{' '}
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            fontFamily:
                                                                'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                            fontWeight: 800,
                                                            color: '#0f172a',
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
                                                    color: '#64748b',
                                                    fontWeight: 600,
                                                    fontSize: '0.84rem',
                                                    mb: 2,
                                                }}
                                            >
                                                Evaluation:{' '}
                                                <Box
                                                    component="span"
                                                    sx={{
                                                        fontFamily:
                                                            'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                        fontWeight: 800,
                                                        color: '#0f172a',
                                                    }}
                                                >
                                                    {explainSlides[stepIdx]?.evaluation ?? '+0.20'}
                                                </Box>
                                            </Typography>
                                        )}

                                        {pendingComparison ? (
                                            <Typography
                                                sx={{
                                                    color: '#0f172a',
                                                    fontSize: '1.1rem',
                                                    fontWeight: 500,
                                                    lineHeight: 1.65,
                                                    mb: 2.5,
                                                }}
                                            >
                                                We recommend{' '}
                                                <Box
                                                    component="span"
                                                    sx={{ color: ACCENT_ORANGE, fontWeight: 800 }}
                                                >
                                                    {pendingComparison.recommendedSan}
                                                </Box>
                                                .{' '}
                                                <Box
                                                    component="span"
                                                    sx={{
                                                        fontWeight: 800,
                                                        color:
                                                            pendingComparison.quality === 'good'
                                                                ? '#16a34a'
                                                                : pendingComparison.quality ===
                                                                    'mistake'
                                                                  ? '#dc2626'
                                                                  : '#d97706',
                                                    }}
                                                >
                                                    {pendingComparison.playedSan}
                                                </Box>{' '}
                                                {pendingComparison.quality === 'good'
                                                    ? 'is a good move – do you want to switch?'
                                                    : pendingComparison.quality === 'mistake'
                                                      ? 'is a mistake. Do you still want to play it?'
                                                      : 'is a slight mistake. Do you still want to play it?'}
                                            </Typography>
                                        ) : exploredAlternativeSan ? (
                                            <Typography
                                                sx={{
                                                    color: '#0f172a',
                                                    fontSize: '1.05rem',
                                                    fontWeight: 500,
                                                    lineHeight: 1.65,
                                                    mb: 2.5,
                                                }}
                                            >
                                                You tried{' '}
                                                <Box component="span" sx={{ fontWeight: 800 }}>
                                                    {exploredAlternativeSan}
                                                </Box>
                                                . Undo or switch to{' '}
                                                <Box
                                                    component="span"
                                                    sx={{ color: ACCENT_ORANGE, fontWeight: 800 }}
                                                >
                                                    {currentStep.expectedSan}
                                                </Box>{' '}
                                                to complete this training position.
                                            </Typography>
                                        ) : solved ? (
                                            <Box
                                                sx={{
                                                    p: 2,
                                                    borderRadius: 2.5,
                                                    bgcolor: alpha(SUCCESS_GREEN, 0.08),
                                                    border: `1px solid ${alpha(SUCCESS_GREEN, 0.28)}`,
                                                }}
                                            >
                                                <Stack
                                                    direction="row"
                                                    spacing={0.8}
                                                    alignItems="center"
                                                    mb={0.5}
                                                >
                                                    <CheckCircleRoundedIcon
                                                        sx={{ fontSize: 18, color: SUCCESS_GREEN }}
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
                                                        Exact Move · {currentStep.expectedSan}
                                                    </Typography>
                                                </Stack>
                                                <Typography
                                                    variant="body2"
                                                    sx={{ color: '#334155', lineHeight: 1.6 }}
                                                >
                                                    {currentStep.explanation}
                                                </Typography>
                                            </Box>
                                        ) : (
                                            <>
                                                <Typography
                                                    sx={{
                                                        color: '#0f172a',
                                                        fontSize: '1.15rem',
                                                        fontWeight: 700,
                                                        lineHeight: 1.5,
                                                        mb: 0.75,
                                                    }}
                                                >
                                                    Play the move you learned
                                                </Typography>
                                                <Typography
                                                    variant="body2"
                                                    sx={{ color: '#64748b', lineHeight: 1.6 }}
                                                >
                                                    {currentStep.instruction}
                                                </Typography>

                                                {showHint && (
                                                    <Box
                                                        sx={{
                                                            p: 1.75,
                                                            borderRadius: 2.25,
                                                            bgcolor: alpha(AMBER_XP, 0.08),
                                                            border: `1px solid ${alpha(AMBER_XP, 0.3)}`,
                                                            mt: 2,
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
                                                                    color: '#334155',
                                                                    fontWeight: 500,
                                                                    lineHeight: 1.55,
                                                                }}
                                                            >
                                                                {currentStep.hint}
                                                            </Typography>
                                                        </Stack>
                                                    </Box>
                                                )}
                                            </>
                                        )}
                                    </Box>

                                    {/* Training Footer */}
                                    <Box
                                        sx={{
                                            px: { xs: 2.5, sm: 3.25 },
                                            py: 2.25,
                                            borderTop: '1px solid #f1f5f9',
                                            bgcolor: '#fafbfd',
                                        }}
                                    >
                                        {pendingComparison ? (
                                            <Stack direction="row" spacing={1.25} alignItems="center">
                                                <Tooltip title="Analyze position" arrow>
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

                                                <Button
                                                    fullWidth
                                                    variant="outlined"
                                                    onClick={handleKeepAlternativeMove}
                                                    sx={{
                                                        height: 46,
                                                        borderRadius: 2.25,
                                                        textTransform: 'none',
                                                        fontWeight: 800,
                                                        borderColor: '#cbd5e1',
                                                        color: '#334155',
                                                        bgcolor: '#ffffff',
                                                    }}
                                                >
                                                    {pendingComparison.playedSan}
                                                </Button>

                                                <Button
                                                    fullWidth
                                                    variant="contained"
                                                    onClick={commitCorrectMove}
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
                                        ) : exploredAlternativeSan ? (
                                            <Stack direction="row" spacing={1.25} alignItems="center">
                                                <Tooltip title="Analyze position" arrow>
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
                                                    onClick={() => loadStep(lesson, stepIdx)}
                                                    sx={{
                                                        height: 46,
                                                        px: 2,
                                                        borderRadius: 2.25,
                                                        textTransform: 'none',
                                                        fontWeight: 700,
                                                        borderColor: '#cbd5e1',
                                                        color: '#334155',
                                                        bgcolor: '#ffffff',
                                                    }}
                                                >
                                                    Undo
                                                </Button>

                                                <Button
                                                    fullWidth
                                                    variant="contained"
                                                    onClick={commitCorrectMove}
                                                    sx={{
                                                        height: 46,
                                                        borderRadius: 2.25,
                                                        textTransform: 'none',
                                                        fontWeight: 800,
                                                        bgcolor: ACCENT_ORANGE,
                                                        '&:hover': { bgcolor: '#c2410c' },
                                                    }}
                                                >
                                                    Play {currentStep.expectedSan}
                                                </Button>
                                            </Stack>
                                        ) : solved ? (
                                            <Stack direction="row" spacing={1.25} alignItems="center">
                                                <Tooltip title="Analyze position" arrow>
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
                                                    variant="contained"
                                                    endIcon={<ArrowForwardRoundedIcon />}
                                                    onClick={handleNext}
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
                                                    {stepIdx + 1 < lesson.steps.length
                                                        ? 'Next Position'
                                                        : nextLesson
                                                          ? 'Complete & Next Lesson'
                                                          : 'Complete Lesson'}
                                                </Button>
                                            </Stack>
                                        ) : (
                                            <Stack direction="row" spacing={1.25} alignItems="center">
                                                <Tooltip title="Analyze position" arrow>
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
                                                            '&:hover': {
                                                                bgcolor: alpha(ACCENT_ORANGE, 0.2),
                                                            },
                                                        }}
                                                    >
                                                        <SearchRoundedIcon />
                                                    </IconButton>
                                                </Tooltip>

                                                <Button
                                                    fullWidth
                                                    variant="outlined"
                                                    startIcon={<LightbulbOutlinedIcon />}
                                                    onClick={() => setShowHint((p) => !p)}
                                                    sx={{
                                                        height: 44,
                                                        borderRadius: 2.25,
                                                        textTransform: 'none',
                                                        fontWeight: 700,
                                                        borderColor: showHint
                                                            ? alpha(AMBER_XP, 0.5)
                                                            : '#cbd5e1',
                                                        color: showHint ? AMBER_XP : '#334155',
                                                        bgcolor: showHint
                                                            ? alpha(AMBER_XP, 0.08)
                                                            : '#ffffff',
                                                    }}
                                                >
                                                    {showHint ? 'Hide Hint' : 'Show Hint'}
                                                </Button>

                                                <Tooltip title="Reset position" arrow>
                                                    <IconButton
                                                        onClick={() => loadStep(lesson, stepIdx)}
                                                        aria-label="Reset position"
                                                        sx={{
                                                            width: 44,
                                                            height: 44,
                                                            borderRadius: 2.25,
                                                            border: '1px solid #cbd5e1',
                                                            bgcolor: '#ffffff',
                                                            color: '#334155',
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
