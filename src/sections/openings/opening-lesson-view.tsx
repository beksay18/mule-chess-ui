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
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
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
    INITIAL_FEN,
    isCheckmate,
    applyUciMove,
    positionToFen,
    type PieceColor,
    type ChessPosition,
} from 'src/utils/chess-engine';
import {
    buildBossBookTrie,
    type BossMoveSource,
    pickBossOpponentMove,
    evaluateBossPlayerMove,
    type BossPlayerMoveEval,
} from 'src/utils/boss-bot';
import { playChessSound } from 'src/utils/chess-sounds';
import {
    translateSide,
    translateTierMeta,
    translateOpeningName,
    translateBoardThemeLabel,
} from 'src/utils/chess-i18n';
import { useAppLanguage, type AppLanguage } from 'src/utils/i18n';
import { useTranslatedMap } from 'src/utils/use-translated-text';
import {
    markOpeningStarted,
    type WalkthroughStep,
    buildOpeningCoursePlan,
    loadCompletedOpeningLessons,
    saveCompletedOpeningLessons,
    applyCmsConfigToOpeningCourse,
    loadBossDefeatedOpeningLessons,
    saveBossDefeatedOpeningLessons,
} from 'src/utils/opening-curriculum';
import {
    compareTrainingMove,
    analyzePositionTopLines,
    type TrainingMoveComparison,
} from 'src/utils/opening-explanations';
import {
    getMcoEvalLabel,
    getBookLinesForOpening,
} from 'src/utils/opening-repertoire-book';
import {
    BossBattlePanel,
    type BossMoveTrailItem,
} from './components/boss-battle-panel';
import { CmsTaskRunner } from './components/cms-task-runner';
import { getEvalBadgeColors } from './opening-book-explorer';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const PLAN_GREEN = '#46c61c';
const BOSS_PURPLE = '#7c3aed';
const BOSS_TARGET_MOVES = 8;
const BOSS_MAX_SHIELDS = 3;
const BOARD_THEME_STORAGE_KEY = 'mule-chess:board-theme';
const BOARD_THEME_KEYS: BoardThemeKey[] = ['emerald', 'walnut', 'nordic'];

function loadBoardTheme(): BoardThemeKey {
    try {
        const saved = window.localStorage.getItem(BOARD_THEME_STORAGE_KEY);
        if (saved === 'nordic' || saved === 'walnut' || saved === 'emerald') return saved;
    } catch {
        // Ignore
    }
    return 'emerald';
}

function formatMoveLabel(step: WalkthroughStep, lang: AppLanguage = 'en'): string {
    if (step.isPlanStep) {
        if (!step.planHeading) return step.san;
        return lang === 'pt' ? 'O plano' : lang === 'es' ? 'El plan' : 'The plan';
    }
    return `${step.moveNumber}${step.moverColor === 'w' ? '.' : '...'} ${step.san}`;
}

type LessonMode = 'explain' | 'training' | 'boss' | 'analysis';

type OpeningLessonViewProps = {
    color: PieceColor;
    openingName: string;
    lessonId: string;
};

export function OpeningLessonView({ color, openingName, lessonId }: OpeningLessonViewProps) {
    const router = useRouter();
    const { lang, pick } = useAppLanguage();
    const localizedOpeningName = translateOpeningName(openingName, lang);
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
        getPlayerOpeningCmsPlan({ openingName })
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
    }, [openingName]);

    // Three seamless modes: Explanations -> Training (play what you learned) <-> Analysis
    const [mode, setMode] = useState<LessonMode>('explain');
    const [explainIdx, setExplainIdx] = useState(0);

    // Training state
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

    // Boss Battle state
    const [bossPos, setBossPos] = useState<ChessPosition | null>(null);
    const [bossLastMove, setBossLastMove] = useState<{ from: string; to: string } | null>(null);
    const [bossMovesSurvived, setBossMovesSurvived] = useState(0);
    const [bossShields, setBossShields] = useState(BOSS_MAX_SHIELDS);
    const [bossStatus, setBossStatus] = useState<'playing' | 'won' | 'lost'>('playing');
    const [bossBotSource, setBossBotSource] = useState<BossMoveSource | null>(null);
    const [bossEval, setBossEval] = useState<BossPlayerMoveEval | null>(null);
    const [bossTrail, setBossTrail] = useState<BossMoveTrailItem[]>([]);
    const [bossBlunderArrows, setBossBlunderArrows] = useState<BoardArrow[]>([]);
    const [bossFeedback, setBossFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
    const [bossDefeatedSaved, setBossDefeatedSaved] = useState(false);

    const timerRef = useRef<number | null>(null);
    const autoReplyRef = useRef<number | null>(null);
    const explainMissedRef = useRef<Set<number>>(new Set());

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

    // Dynamically driven by Manager CMS configuration (falling back to curated book curriculum)
    const course = useMemo(() => {
        const base = buildOpeningCoursePlan(openingName, color, []);
        return applyCmsConfigToOpeningCourse(base, cmsPlan, color);
    }, [openingName, color, cmsPlan]);

    const found = useMemo(() => {
        for (let tIdx = 0; tIdx < course.tiers.length; tIdx += 1) {
            const tierEntry = course.tiers[tIdx];
            const idx = tierEntry.lessons.findIndex((l) => l.id === lessonId);
            if (idx >= 0) {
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

    const courseKey = `opening:${color}:${openingName}`;
    const completedOpeningIds = useMemo(
        () => loadCompletedOpeningLessons(user?.userId, color, openingName),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [user?.userId, color, openingName, lessonId]
    );
    const bossDefeatedIds = useMemo(
        () => loadBossDefeatedOpeningLessons(user?.userId, color, openingName),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [user?.userId, color, openingName, bossDefeatedSaved]
    );
    const bossBookTrie = useMemo(
        () =>
            buildBossBookTrie({
                playerColor: color,
                practiceSteps,
                siblingVariations: getBookLinesForOpening(openingName),
                matchingGames: [],
            }),
        [color, practiceSteps, openingName]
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
                    completedOpeningIds,
                    isPro,
                    gemUnlockedTiers
                )
                : null,
        [course.tiers, found, completedOpeningIds, isPro, gemUnlockedTiers]
    );
    const isLocked = Boolean(tierUnlock?.isLocked);

    useEffect(() => {
        if (completedOpeningIds.size === 0) return;
        const rewards: Record<string, number> = {};
        for (const tierEntry of course.tiers) {
            for (const item of tierEntry.lessons) {
                if (completedOpeningIds.has(item.id) && item.xpReward > 0) {
                    rewards[item.id] = item.xpReward;
                }
            }
        }
        recordCourseLessonGemRewards(user?.userId, rewards);
    }, [course.tiers, completedOpeningIds, user?.userId]);

    useEffect(() => {
        if (found && !isLocked) {
            markOpeningStarted(user?.userId, color, openingName, found.tier.id);
        }
    }, [found, isLocked, user?.userId, color, openingName]);

    // Reset lesson state whenever the lesson or requested entry mode changes
    useEffect(() => {
        clearTimers();
        const initialMode: LessonMode =
            requestedModeParam === 'boss'
                ? 'boss'
                : requestedModeParam === 'training'
                    ? 'training'
                    : 'explain';
        const startFen = practiceSteps[0]?.beforeFen ?? INITIAL_FEN;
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
        setBossPos(initialMode === 'boss' ? parseFen(startFen) : null);
        setBossLastMove(null);
        setBossMovesSurvived(0);
        setBossShields(BOSS_MAX_SHIELDS);
        setBossStatus('playing');
        setBossBotSource(null);
        setBossEval(null);
        setBossTrail([]);
        setBossBlunderArrows([]);
        setBossFeedback('idle');
        setBossDefeatedSaved(false);
    }, [found?.lesson.id, practiceSteps, requestedModeParam, clearTimers]);

    const startTrainingAtPly = useCallback(
        (targetPly = 0) => {
            if (practiceSteps.length === 0) return;
            clearTimers();
            const clampedPly = Math.max(0, Math.min(targetPly, practiceSteps.length - 1));
            setMode('training');
            setPracticePlyIdx(clampedPly);
            setPracticePos(parseFen(practiceSteps[clampedPly].beforeFen));
            const prevStep = clampedPly > 0 ? practiceSteps[clampedPly - 1] : null;
            setPracticeLastMove(prevStep ? { from: prevStep.from, to: prevStep.to } : null);
            setFeedback('idle');
            setLastCorrectStep(null);
            setPendingComparison(null);
            setExploredAlternativeSan(null);
            setShowHint(false);
            setMissedPlies(new Set());
            setLineCompleted(false);
        },
        [practiceSteps, clearTimers]
    );

    const startTraining = useCallback(() => {
        startTrainingAtPly(0);
    }, [startTrainingAtPly]);

    const startBossBattle = useCallback(() => {
        clearTimers();
        const startFen = practiceSteps[0]?.beforeFen ?? INITIAL_FEN;
        setMode('boss');
        setBossPos(parseFen(startFen));
        setBossLastMove(null);
        setBossMovesSurvived(0);
        setBossShields(BOSS_MAX_SHIELDS);
        setBossStatus('playing');
        setBossBotSource(null);
        setBossEval(null);
        setBossTrail([]);
        setBossBlunderArrows([]);
        setBossFeedback('idle');
        setBossDefeatedSaved(false);
    }, [clearTimers, practiceSteps]);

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

    // Save lesson completion to localStorage + PostgreSQL as soon as the full line is mastered
    const hasClaimedCurrentLessonGems = useMemo(
        () =>
            Boolean(
                found &&
                    (completedOpeningIds.has(found.lesson.id) ||
                        hasClaimedCourseLessonGems(user?.userId, courseKey, found.lesson.id))
            ),
        [found, completedOpeningIds, user?.userId, courseKey]
    );

    const persistCompletion = useCallback(() => {
        if (!found || completionSaved) return;
        const existing = loadCompletedOpeningLessons(user?.userId, color, openingName);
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
        saveCompletedOpeningLessons(user?.userId, color, openingName, existing);
        setCompletionSaved(true);

        if (user?.userId && practiceSteps.length > 0) {
            const combinedMissed = new Set<number>(missedPlies);
            explainMissedRef.current.forEach((p) => combinedMissed.add(p));
            const srsCards = buildLessonCompletionSrsCards({
                courseType: 'opening',
                color,
                topicName: openingName,
                lessonId: found.lesson.id,
                lessonTitle: found.lesson.title,
                practiceSteps,
                missedPlyIndices: combinedMissed,
            });
            void enrollSrsCards(srsCards).catch(() => null);
        }
    }, [found, completionSaved, user?.userId, color, openingName, courseKey, practiceSteps, missedPlies]);

    const persistBossVictory = useCallback(() => {
        if (!found) return;
        const existingBoss = loadBossDefeatedOpeningLessons(user?.userId, color, openingName);
        existingBoss.add(found.lesson.id);
        saveBossDefeatedOpeningLessons(user?.userId, color, openingName, existingBoss);
        setBossDefeatedSaved(true);
        persistCompletion();
    }, [found, user?.userId, color, openingName, persistCompletion]);

    // Auto-play Boss opponent replies when it is the bot's turn
    useEffect(() => {
        if (mode !== 'boss' || isLocked || bossStatus !== 'playing' || !bossPos) {
            return undefined;
        }
        if (bossPos.turn === color) {
            return undefined;
        }
        autoReplyRef.current = window.setTimeout(() => {
            const reply = pickBossOpponentMove(bossPos, bossBookTrie);
            if (!reply) {
                setBossStatus('won');
                playChessSound('boss_victory');
                persistBossVictory();
                return;
            }
            setBossPos(reply.afterPos);
            setBossLastMove({ from: reply.from, to: reply.to });
            setBossBotSource(reply.source);
            setBossFeedback('idle');
            setBossTrail((prev) => [
                ...prev,
                { san: reply.san, isPlayer: false, source: reply.source },
            ]);
        }, 460);

        return () => {
            if (autoReplyRef.current !== null) {
                window.clearTimeout(autoReplyRef.current);
                autoReplyRef.current = null;
            }
        };
    }, [mode, isLocked, bossStatus, bossPos, color, bossBookTrie, persistBossVictory]);

    // Auto-play opponent moves during Training mode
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
                courseType: 'opening',
                color,
                topicName: openingName,
                lessonId: found.lesson.id,
                lessonTitle: found.lesson.title,
                practiceSteps,
                step,
                missed: true,
            });
            void enrollSrsCards([card]).catch(() => null);
        },
        [user?.userId, found, color, openingName, practiceSteps]
    );

    const interactiveExplain = useInteractiveExplain({
        lessonKey: found?.lesson.id ?? lessonId,
        walkthrough,
        explainIdx,
        isExplainMode: mode === 'explain',
        onAdvanceExplainIdx: setExplainIdx,
        onMissedStep: handleRecordSrsMiss,
    });

    const handleBossMove = useCallback(
        (uci: string) => {
            if (mode !== 'boss' || bossStatus !== 'playing' || !bossPos || bossPos.turn !== color) {
                return;
            }
            const evaluation = evaluateBossPlayerMove(bossPos, uci, bossBookTrie);
            if (!evaluation) return;

            setBossEval(evaluation);

            if (evaluation.verdict === 'blunder') {
                playChessSound('illegal');
                interactiveExplain.registerTrainingMiss();
                setBossFeedback('wrong');

                const arrows: BoardArrow[] = [
                    { from: evaluation.playedFrom, to: evaluation.playedTo, color: 'red' },
                ];
                if (evaluation.recommendedUci) {
                    arrows.push({
                        from: evaluation.recommendedUci.slice(0, 2),
                        to: evaluation.recommendedUci.slice(2, 4),
                        color: 'green',
                    });
                }
                setBossBlunderArrows(arrows);

                // Auto-enroll blundered position into Spaced Repetition
                if (user?.userId && found && evaluation.recommendedUci && evaluation.recommendedSan) {
                    void enrollSrsCards([
                        {
                            courseType: 'opening',
                            color,
                            topicName: openingName,
                            lessonId: found.lesson.id,
                            lessonTitle: `${found.lesson.title} (Boss)`,
                            plyIndex: bossTrail.length,
                            beforeFen: positionToFen(bossPos),
                            prevMoveFrom: bossLastMove?.from,
                            prevMoveTo: bossLastMove?.to,
                            expectedUci: evaluation.recommendedUci,
                            expectedSan: evaluation.recommendedSan,
                            hint: evaluation.message,
                            explanation: evaluation.message,
                            missed: true,
                        },
                    ]).catch(() => null);
                }

                setBossShields((prev) => {
                    const next = Math.max(0, prev - 1);
                    if (next === 0) {
                        setBossStatus('lost');
                    }
                    return next;
                });
                return;
            }

            const afterPos = applyUciMove(bossPos, uci);
            if (!afterPos) return;

            setBossPos(afterPos);
            setBossLastMove({ from: evaluation.playedFrom, to: evaluation.playedTo });
            setBossBlunderArrows([]);
            setBossFeedback('correct');
            setBossTrail((prev) => [
                ...prev,
                { san: evaluation.playedSan, isPlayer: true, verdict: evaluation.verdict },
            ]);
            interactiveExplain.registerTrainingHit(
                evaluation.verdict === 'book' || evaluation.verdict === 'good'
            );

            const nextSurvived = bossMovesSurvived + 1;
            setBossMovesSurvived(nextSurvived);
            if (nextSurvived >= BOSS_TARGET_MOVES || isCheckmate(afterPos)) {
                setBossStatus('won');
                playChessSound('boss_victory');
                persistBossVictory();
            }
        },
        [
            mode,
            bossStatus,
            bossPos,
            color,
            bossBookTrie,
            interactiveExplain,
            user?.userId,
            found,
            openingName,
            bossTrail.length,
            bossLastMove,
            bossMovesSurvived,
            persistBossVictory,
        ]
    );

    const currentTrainingStep =
        mode === 'training' && !lineCompleted ? (practiceSteps[practicePlyIdx] ?? null) : null;
    const isPlayerTurnInTraining = Boolean(
        mode === 'training' &&
        !lineCompleted &&
        !exploredAlternativeSan &&
        currentTrainingStep?.isPlayerMove
    );

    // Execute the exact learned move (used both when the user plays it on the board or clicks the orange recommended button)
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

        // User played a different legal move -> compare against the learned move just like Lotus Training!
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
            const nextIsBoss =
                found.nextLesson.kind === 'boss' ||
                found.nextLesson.cmsTaskType === 'PRACTICE_GAME';
            const nextIsDrill =
                !nextIsBoss &&
                found.nextLesson.cmsTaskType !== 'PUZZLE' &&
                found.nextLesson.cmsTaskType !== 'QUIZ' &&
                found.nextLesson.kind === 'drill';
            const modeQuery = nextIsBoss ? '?mode=boss' : nextIsDrill ? '?mode=training' : '';
            router.push(
                `/openings/${color}/${encodeURIComponent(openingName)}/lesson/${encodeURIComponent(found.nextLesson.id)}${modeQuery}`
            );
        } else {
            const qs = new URLSearchParams({
                courseType: 'opening',
                color,
                topic: openingName,
                tier: found.tier.id,
            });
            router.push(`/openings/review?${qs.toString()}`);
        }
    }, [found, persistCompletion, router, color, openingName]);

    // Inline Analysis board position & top 3 engine lines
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

        return {
            pos,
            lastMove: lastMoveObj,
            clamped,
            engine,
        };
    }, [mode, practiceSteps, analysisPlyIdx]);

    // Keyboard shortcuts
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

            if (mode === 'boss') {
                const k = e.key.toLowerCase();
                if (k === 'r') startBossBattle();
                if (k === 'enter' && bossStatus === 'won') handleFinishOrNextLesson();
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
        bossStatus,
        practiceSteps.length,
        isPlayerTurnInTraining,
        lineCompleted,
        interactiveExplain.isAwaitingExplainMove,
        handleContinueExplain,
        handleBackExplain,
        closeAnalysis,
        startTraining,
        startBossBattle,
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

    // Active board display values for all 4 modes
    const boardPosition = useMemo(() => {
        if (mode === 'explain') {
            return interactiveExplain.explainBoardPosition;
        }
        if (mode === 'boss') {
            return bossPos;
        }
        if (mode === 'analysis') {
            return analysisState?.pos ?? null;
        }
        return practicePos;
    }, [mode, interactiveExplain.explainBoardPosition, bossPos, analysisState, practicePos]);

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
        if (mode === 'boss') {
            return bossLastMove;
        }
        if (mode === 'analysis') {
            return analysisState?.lastMove ?? null;
        }
        return practiceLastMove;
    }, [mode, interactiveExplain.explainBoardLastMove, bossLastMove, analysisState, practiceLastMove]);

    const boardArrows: BoardArrow[] = useMemo(() => {
        if (mode === 'explain') {
            return interactiveExplain.explainBoardArrows;
        }
        if (mode === 'boss') {
            return bossBlunderArrows;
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
        bossBlunderArrows,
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
                openingName={course.openingName}
                color={color}
                tier={found.tier}
                lesson={found.lesson}
                nextLesson={found.nextLesson}
                boardTheme={boardTheme}
                alreadyCompleted={hasClaimedCurrentLessonGems}
                onComplete={persistCompletion}
                onBackToCourse={() =>
                    router.push(
                        `/openings/${color}/${encodeURIComponent(openingName)}?tier=${encodeURIComponent(found.tier.id)}`
                    )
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
                        {pick(
                            'Loading opening task…',
                            'Cargando tarea de apertura…',
                            'Carregando tarefa de abertura…'
                        )}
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
                            onClick={() =>
                                router.push(`/openings/${color}/${encodeURIComponent(openingName)}`)
                            }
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
                        bgcolor: '#ffffff',
                        border: '1px solid #e5e9f0',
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
                                            `/openings/${color}/${encodeURIComponent(openingName)}?tier=${encodeURIComponent(tier.id)}`
                                        )
                                }
                                sx={{
                                    minWidth: { xs: 36, sm: 'auto' },
                                    px: { xs: 1, sm: 1.5 },
                                    py: 0.6,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    bgcolor: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                    color: '#334155',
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
                                        : localizedOpeningName}
                                </Box>
                            </Button>

                            <Box sx={{ minWidth: 0 }}>
                                <Stack direction="row" alignItems="center" spacing={0.75} flexWrap="wrap">
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 800,
                                            color: tier.accent,
                                            letterSpacing: '0.06em',
                                            textTransform: 'uppercase',
                                            lineHeight: 1.2,
                                        }}
                                    >
                                        {translateTierMeta(tier, lang).name} · {localizedSide}
                                    </Typography>
                                    {lesson.bookRef && (
                                        <Chip
                                            size="small"
                                            icon={
                                                <AutoStoriesOutlinedIcon
                                                    sx={{
                                                        fontSize: '12px !important',
                                                        color: `${lesson.bookSource === 'BCO' ? '#6d28d9' : BRAND_BLUE} !important`,
                                                    }}
                                                />
                                            }
                                            label={lesson.bookRef}
                                            sx={{
                                                height: 18,
                                                fontSize: '0.63rem',
                                                fontWeight: 800,
                                                bgcolor:
                                                    lesson.bookSource === 'BCO'
                                                        ? '#f5f3ff'
                                                        : alpha(BRAND_BLUE, 0.08),
                                                color:
                                                    lesson.bookSource === 'BCO'
                                                        ? '#6d28d9'
                                                        : BRAND_BLUE,
                                            }}
                                        />
                                    )}
                                    {lesson.eco && (
                                        <Chip
                                            size="small"
                                            label={lesson.eco}
                                            sx={{
                                                height: 18,
                                                fontSize: '0.64rem',
                                                fontWeight: 800,
                                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                bgcolor: '#f1f5f9',
                                                color: '#475569',
                                            }}
                                        />
                                    )}
                                    {lesson.mcoEval && (() => {
                                        const es = getEvalBadgeColors(lesson.mcoEval);
                                        return (
                                            <Tooltip title={getMcoEvalLabel(lesson.mcoEval)} arrow>
                                                <Chip
                                                    size="small"
                                                    label={lesson.mcoEval}
                                                    sx={{
                                                        height: 18,
                                                        fontSize: '0.66rem',
                                                        fontWeight: 800,
                                                        bgcolor: es.bg,
                                                        color: es.color,
                                                        border: `1px solid ${es.border}`,
                                                    }}
                                                />
                                            </Tooltip>
                                        );
                                    })()}
                                </Stack>
                                <Typography
                                    variant="subtitle2"
                                    noWrap
                                    sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.3 }}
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
                            <Button
                                size="small"
                                startIcon={<ShieldRoundedIcon sx={{ fontSize: 15 }} />}
                                onClick={startBossBattle}
                                sx={{
                                    px: 1.5,
                                    py: 0.4,
                                    minHeight: 28,
                                    borderRadius: 999,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    fontSize: '0.76rem',
                                    bgcolor: mode === 'boss' ? '#ffffff' : 'transparent',
                                    color: mode === 'boss' ? BOSS_PURPLE : '#64748b',
                                    boxShadow:
                                        mode === 'boss'
                                            ? '0 1px 4px rgba(15, 23, 42, 0.08)'
                                            : 'none',
                                    '&:hover': {
                                        bgcolor:
                                            mode === 'boss'
                                                ? '#ffffff'
                                                : alpha('#0f172a', 0.04),
                                    },
                                }}
                            >
                                {bossDefeatedIds.has(lesson.id)
                                    ? pick('3. Boss ✓', '3. Jefe ✓', '3. Chefe ✓')
                                    : pick('3. Boss Battle', '3. Duelo jefe', '3. Duelo Chefe')}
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
                                    bgcolor: '#f8fafc',
                                    border: '1px solid #e2e8f0',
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
                                    icon={<MuleGemIcon size={18} sx={{ ml: 0.6 }} />}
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
                                gridTemplateColumns: 'repeat(3, 1fr)',
                                gap: 0.5,
                                mt: 1.25,
                                p: 0.4,
                                borderRadius: 2.25,
                                bgcolor: '#f1f5f9',
                                border: '1px solid #e2e8f0',
                            }}
                        >
                            <Button
                                size="small"
                                onClick={() => openExplanations(explainIdx)}
                                sx={{
                                    minWidth: 0,
                                    px: 0.75,
                                    py: 0.6,
                                    borderRadius: 1.75,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    fontSize: '0.72rem',
                                    bgcolor: mode === 'explain' ? '#ffffff' : 'transparent',
                                    color: mode === 'explain' ? ACCENT_ORANGE : '#64748b',
                                    boxShadow:
                                        mode === 'explain'
                                            ? '0 1px 4px rgba(15, 23, 42, 0.1)'
                                            : 'none',
                                }}
                            >
                                {pick('1. Explain', '1. Explicar', '1. Explicar')}
                            </Button>
                            <Button
                                size="small"
                                onClick={startTraining}
                                sx={{
                                    minWidth: 0,
                                    px: 0.75,
                                    py: 0.6,
                                    borderRadius: 1.75,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    fontSize: '0.72rem',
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
                                            ? '0 1px 4px rgba(15, 23, 42, 0.1)'
                                            : 'none',
                                }}
                            >
                                {pick('2. Train', '2. Entrenar', '2. Treinar')}
                            </Button>
                            <Button
                                size="small"
                                onClick={startBossBattle}
                                sx={{
                                    minWidth: 0,
                                    px: 0.75,
                                    py: 0.6,
                                    borderRadius: 1.75,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    fontSize: '0.72rem',
                                    bgcolor: mode === 'boss' ? '#ffffff' : 'transparent',
                                    color: mode === 'boss' ? BOSS_PURPLE : '#64748b',
                                    boxShadow:
                                        mode === 'boss'
                                            ? '0 1px 4px rgba(15, 23, 42, 0.1)'
                                            : 'none',
                                }}
                            >
                                {bossDefeatedIds.has(lesson.id)
                                    ? pick('3. Boss ✓', '3. Jefe ✓', '3. Chefe ✓')
                                    : pick('3. Boss', '3. Jefe', '3. Chefe')}
                            </Button>
                        </Box>
                    )}
                </Paper>

                {/* Locked Pro / Gems Gate */}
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
                        <Typography variant="body2" sx={{ color: '#64748b', mb: 3, lineHeight: 1.6 }}>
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
                                        `/openings/${color}/${encodeURIComponent(openingName)}?tier=${encodeURIComponent(tier.id)}`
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
                    /* Clean 2-Column Interactive Lesson Workspace (Chess.com board proportions) */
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
                        {/* LEFT: Large Chess.com-style Board + Quick Mode Header */}
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
                            {/* Compact Mode Strip above board (fixed height prevents vertical board jitter) */}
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
                                        sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}
                                    >
                                        {mode === 'explain'
                                            ? pick('Explanations', 'Explicaciones', 'Explicações')
                                            : mode === 'boss'
                                                ? pick('Boss Battle', 'Duelo jefe', 'Duelo Chefe')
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
                                            'Ver explicaciones',
                                            'Ver explicações'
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
                                            : mode === 'boss'
                                                ? bossStatus === 'playing' &&
                                                Boolean(bossPos && bossPos.turn === color)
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
                                            : mode === 'boss'
                                                ? bossFeedback
                                                : mode === 'explain'
                                                    ? interactiveExplain.explainFeedback
                                                    : 'idle'
                                    }
                                    onMove={
                                        mode === 'explain'
                                            ? interactiveExplain.handleExplainMove
                                            : mode === 'boss'
                                                ? handleBossMove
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
                                <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>
                                    {mode === 'explain'
                                        ? pick(
                                              `Explanations · ${explainIdx + 1} of ${walkthrough.length}`,
                                              `Explicaciones · ${explainIdx + 1} de ${walkthrough.length}`,
                                              `Explicações · ${explainIdx + 1} de ${walkthrough.length}`
                                          )
                                        : mode === 'boss'
                                            ? bossStatus === 'won'
                                                ? pick(
                                                      'Boss defeated!',
                                                      '¡Jefe derrotado!',
                                                      'Chefe derrotado!'
                                                  )
                                                : bossStatus === 'lost'
                                                    ? pick(
                                                          'Shields broken',
                                                          'Escudos rotos',
                                                          'Escudos quebrados'
                                                      )
                                                    : pick(
                                                          `Boss Battle · ${bossMovesSurvived} of ${BOSS_TARGET_MOVES} moves`,
                                                          `Duelo jefe · ${bossMovesSurvived} de ${BOSS_TARGET_MOVES} jugadas`,
                                                          `Duelo Chefe · ${bossMovesSurvived} de ${BOSS_TARGET_MOVES} lances`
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
                                        color: lineCompleted ? SUCCESS_GREEN : '#64748b',
                                    }}
                                >
                                    {mode === 'explain'
                                        ? pick(
                                              '← Back · → Continue',
                                              '← Atrás · → Continuar',
                                              '← Voltar · → Continuar'
                                          )
                                        : mode === 'boss'
                                            ? pick(
                                                  'R restart battle',
                                                  'R reiniciar duelo',
                                                  'R reiniciar duelo'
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
                                bgcolor: '#ffffff',
                                border: '1px solid #e5e9f0',
                                boxShadow: '0 8px 28px -8px rgba(15, 23, 42, 0.08)',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                overflow: 'hidden',
                                height: { md: 'min(724px, calc(100vh - 115px))' },
                                minHeight: { md: 560 },
                            }}
                        >
                            {/* TOP BAR INSIDE RIGHT PANEL */}
                            {mode === 'boss' ? (
                                <BossBattlePanel
                                    openingName={openingName}
                                    lessonTitle={lesson.title}
                                    targetMoves={BOSS_TARGET_MOVES}
                                    playerMovesSurvived={bossMovesSurvived}
                                    shieldsLeft={bossShields}
                                    maxShields={BOSS_MAX_SHIELDS}
                                    status={bossStatus}
                                    isBotThinking={Boolean(
                                        bossStatus === 'playing' && bossPos && bossPos.turn !== color
                                    )}
                                    lastBotSource={bossBotSource}
                                    lastEvaluation={bossEval}
                                    trail={bossTrail}
                                    alreadyDefeated={bossDefeatedIds.has(lesson.id)}
                                    hasNextLesson={Boolean(nextLesson)}
                                    onRestart={startBossBattle}
                                    onNextOrCourse={handleFinishOrNextLesson}
                                    onBackToTraining={startTraining}
                                />
                            ) : mode === 'analysis' ? (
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
                                                color: '#64748b',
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
                                                    color: '#64748b',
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
                                                    color: '#64748b',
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
                                            bgcolor: '#e2e8f0',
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

                            {/* BODY + FOOTER BY MODE */}
                            {mode === 'boss' ? null : mode === 'explain' && currentExplainStep ? (
                                /* ── PHASE 1: EXPLANATIONS + "THE PLAN" ── */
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
                                                    color: '#64748b',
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
                                                        color: '#0f172a',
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
                                                            : currentExplainStep.isPlayerMove
                                                                ? alpha(ACCENT_ORANGE, 0.12)
                                                                : '#f1f5f9',
                                                        color: currentExplainStep.isPlanStep
                                                            ? '#15803d'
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
                                                                      `Better play (vs ${currentExplainStep.playedInGameSan})`,
                                                                      `Mejor jugada (vs ${currentExplainStep.playedInGameSan})`,
                                                                      `Melhor lance (vs ${currentExplainStep.playedInGameSan})`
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

                                    {/* Explanations Footer */}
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
                                                aria-label="Previous explanation step"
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
                                                    '&:hover': {
                                                        bgcolor: '#c2410c',
                                                        boxShadow: `0 8px 20px -4px ${alpha(ACCENT_ORANGE, 0.55)}`,
                                                    },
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
                                /* ── INLINE ANALYSIS VIEW (Screenshot 2) ── */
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
                                            {analysisState.engine.evalText}
                                        </Typography>
                                        <Typography
                                            variant="body2"
                                            sx={{ color: '#64748b', fontWeight: 600, mt: 0.5, mb: 1.75 }}
                                        >
                                            {analysisState.engine.verdict}
                                        </Typography>

                                        {/* White vs Black Advantage Bar */}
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
                                                        width: `${analysisState.engine.whiteBarPct}%`,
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
                                                    {pick('White', 'Blancas', 'Brancas')}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    sx={{ color: '#64748b', fontWeight: 700 }}
                                                >
                                                    {pick('Black', 'Negras', 'Pretas')}
                                                </Typography>
                                            </Stack>
                                        </Box>

                                        {/* Top 3 Engine Lines */}
                                        <Typography
                                            variant="subtitle2"
                                            sx={{ fontWeight: 800, color: '#0f172a', mb: 1.25 }}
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
                                                                    : '#e2e8f0',
                                                            bgcolor: isSelected
                                                                ? alpha('#22c55e', 0.08)
                                                                : idx === 0
                                                                    ? '#f8fafc'
                                                                    : '#ffffff',
                                                            cursor: 'pointer',
                                                            transition: 'all 0.14s ease',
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

                                    {/* Analysis Navigation Controls Footer */}
                                    <Box
                                        sx={{
                                            px: { xs: 2, sm: 2.5 },
                                            py: 1.5,
                                            borderTop: '1px solid #f1f5f9',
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
                                                    sx={{ color: '#475569' }}
                                                >
                                                    <SwapVertRoundedIcon />
                                                </IconButton>
                                            </Tooltip>
                                            <IconButton
                                                onClick={() => setAnalysisPlyIdx(0)}
                                                disabled={analysisPlyIdx <= 0}
                                                aria-label="First move"
                                                sx={{ color: '#475569' }}
                                            >
                                                <FirstPageRoundedIcon />
                                            </IconButton>
                                            <IconButton
                                                onClick={() =>
                                                    setAnalysisPlyIdx((p) => Math.max(0, p - 1))
                                                }
                                                disabled={analysisPlyIdx <= 0}
                                                aria-label="Previous move"
                                                sx={{ color: '#475569' }}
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
                                                sx={{ color: '#475569' }}
                                            >
                                                <ChevronRightRoundedIcon />
                                            </IconButton>
                                            <IconButton
                                                onClick={() =>
                                                    setAnalysisPlyIdx(practiceSteps.length)
                                                }
                                                disabled={analysisPlyIdx >= practiceSteps.length}
                                                aria-label="Last move"
                                                sx={{ color: '#475569' }}
                                            >
                                                <LastPageRoundedIcon />
                                            </IconButton>
                                        </Stack>
                                    </Box>
                                </>
                            ) : (
                                /* ── PHASE 2: INTERACTIVE TRAINING ("Play the move you learned") ── */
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
                                        {/* Top Evaluation Row */}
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
                                                    {pick('Engine move:', 'Jugada del motor:', 'Lance do motor:')}{' '}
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
                                                    {pick('Your move:', 'Tu jugada:', 'Seu lance:')}{' '}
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
                                                {pick('Evaluation:', 'Evaluación:', 'Avaliação:')}{' '}
                                                <Box
                                                    component="span"
                                                    sx={{
                                                        fontFamily:
                                                            'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                        fontWeight: 800,
                                                        color: '#0f172a',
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

                                        {/* Main Training Prompt / Move Comparison Text */}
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
                                                        color: '#475569',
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
                                                    color: '#0f172a',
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
                                                    'to continue training the learned line.',
                                                    'para continuar entrenando la línea aprendida.',
                                                    'para continuar treinando a linha aprendida.'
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
                                                                color: '#334155',
                                                                lineHeight: 1.55,
                                                                fontWeight: 500,
                                                            }}
                                                        >
                                                            {hasClaimedCurrentLessonGems
                                                                ? pick(
                                                                      `Great recall! You played all ${totalPlayerMoves} moves of this ${openingName} line.`,
                                                                      `¡Gran memoria! Jugaste las ${totalPlayerMoves} jugadas de esta línea de ${localizedOpeningName}.`,
                                                                      `Ótima memória! Você jogou todos os ${totalPlayerMoves} lances desta linha de ${localizedOpeningName}.`
                                                                  )
                                                                : pick(
                                                                      `Great recall! You played all ${totalPlayerMoves} moves and earned +${lesson.xpReward} Mule Gems.`,
                                                                      `¡Gran memoria! Jugaste las ${totalPlayerMoves} jugadas y ganaste +${lesson.xpReward} Gemas Mule.`,
                                                                      `Ótima memória! Você jogou todos os ${totalPlayerMoves} lances e ganhou +${lesson.xpReward} Mule Gems.`
                                                                  )}
                                                        </Typography>
                                                        <Stack direction="row" spacing={0.75} mt={1} flexWrap="wrap" useFlexGap>
                                                            <Chip
                                                                size="small"
                                                                label={
                                                                    missedPlies.size === 0
                                                                        ? pick(
                                                                              '100% Clean Recall',
                                                                              '100% Memoria perfecta',
                                                                              '100% Memória perfeita'
                                                                          )
                                                                        : pick(
                                                                              `${Math.max(0, Math.round(((totalPlayerMoves - missedPlies.size) / Math.max(1, totalPlayerMoves)) * 100))}% Clean Recall`,
                                                                              `${Math.max(0, Math.round(((totalPlayerMoves - missedPlies.size) / Math.max(1, totalPlayerMoves)) * 100))}% Precisión`,
                                                                              `${Math.max(0, Math.round(((totalPlayerMoves - missedPlies.size) / Math.max(1, totalPlayerMoves)) * 100))}% Precisão`
                                                                          )
                                                                }
                                                                sx={{
                                                                    height: 22,
                                                                    fontSize: '0.7rem',
                                                                    fontWeight: 800,
                                                                    bgcolor: missedPlies.size === 0 ? '#dcfce7' : '#fef3c7',
                                                                    color: missedPlies.size === 0 ? '#15803d' : '#b45309',
                                                                }}
                                                            />
                                                            {missedPlies.size > 0 && (
                                                                <Button
                                                                    size="small"
                                                                    variant="outlined"
                                                                    onClick={() => {
                                                                        const firstMissed = Math.min(...Array.from(missedPlies));
                                                                        startTrainingAtPly(firstMissed);
                                                                    }}
                                                                    sx={{
                                                                        height: 22,
                                                                        px: 1.1,
                                                                        borderRadius: 999,
                                                                        textTransform: 'none',
                                                                        fontWeight: 800,
                                                                        fontSize: '0.7rem',
                                                                        borderColor: ACCENT_ORANGE,
                                                                        color: ACCENT_ORANGE,
                                                                    }}
                                                                >
                                                                    {pick(
                                                                        `Drill ${missedPlies.size} Missed ${missedPlies.size === 1 ? 'Move' : 'Moves'}`,
                                                                        `Repasar ${missedPlies.size} ${missedPlies.size === 1 ? 'jugada fallada' : 'jugadas falladas'}`,
                                                                        `Praticar ${missedPlies.size} ${missedPlies.size === 1 ? 'lance errado' : 'lances errados'}`
                                                                    )}
                                                                </Button>
                                                            )}
                                                            <Button
                                                                size="small"
                                                                variant="contained"
                                                                startIcon={<ShieldRoundedIcon sx={{ fontSize: '13px !important' }} />}
                                                                onClick={startBossBattle}
                                                                sx={{
                                                                    height: 24,
                                                                    px: 1.25,
                                                                    borderRadius: 999,
                                                                    textTransform: 'none',
                                                                    fontWeight: 800,
                                                                    fontSize: '0.7rem',
                                                                    bgcolor: BOSS_PURPLE,
                                                                    '&:hover': { bgcolor: '#6d28d9' },
                                                                }}
                                                            >
                                                                {bossDefeatedIds.has(lesson.id)
                                                                    ? pick(
                                                                          'Rematch Boss',
                                                                          'Revancha con el jefe',
                                                                          'Revanche com o Chefe'
                                                                      )
                                                                    : pick(
                                                                          'Challenge Boss Battle',
                                                                          'Desafiar duelo jefe',
                                                                          'Desafiar Duelo Chefe'
                                                                      )}
                                                            </Button>
                                                        </Stack>
                                                    </Box>
                                                </Stack>
                                            </Box>
                                        ) : (
                                            <>
                                                <Typography
                                                    sx={{
                                                        color: '#0f172a',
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
                                                                    color: '#334155',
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
                                                                color: '#334155',
                                                                lineHeight: 1.55,
                                                            }}
                                                        >
                                                            {tLesson(lastCorrectStep.explanation)}
                                                        </Typography>
                                                    </Box>
                                                )}

                                                {/* Live Book Move Trail during Training */}
                                                {practicePlyIdx > 0 && (
                                                    <Box
                                                        sx={{
                                                            mt: 'auto',
                                                            pt: 2,
                                                        }}
                                                    >
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                display: 'block',
                                                                fontWeight: 700,
                                                                color: '#94a3b8',
                                                                letterSpacing: '0.06em',
                                                                textTransform: 'uppercase',
                                                                mb: 0.75,
                                                            }}
                                                        >
                                                            {pick(
                                                                `Moves Played (${Math.max(0, completedPlayerMoves - Array.from(missedPlies).filter((p) => p < practicePlyIdx).length)} clean · ${Array.from(missedPlies).filter((p) => p < practicePlyIdx).length} missed)`,
                                                                `Jugadas realizadas (${Math.max(0, completedPlayerMoves - Array.from(missedPlies).filter((p) => p < practicePlyIdx).length)} limpias · ${Array.from(missedPlies).filter((p) => p < practicePlyIdx).length} falladas)`,
                                                                `Lances jogados (${Math.max(0, completedPlayerMoves - Array.from(missedPlies).filter((p) => p < practicePlyIdx).length)} certos · ${Array.from(missedPlies).filter((p) => p < practicePlyIdx).length} errados)`
                                                            )}
                                                        </Typography>
                                                        <Stack direction="row" flexWrap="wrap" useFlexGap spacing={0.5}>
                                                            {practiceSteps.slice(0, practicePlyIdx).map((st, idx) => {
                                                                const wasMissed = missedPlies.has(idx);
                                                                return (
                                                                    <Box
                                                                        key={st.id}
                                                                        component="span"
                                                                        sx={{
                                                                            px: 0.85,
                                                                            py: 0.25,
                                                                            borderRadius: 1.25,
                                                                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                                            fontSize: '0.72rem',
                                                                            fontWeight: st.isPlayerMove ? 800 : 600,
                                                                            bgcolor: wasMissed
                                                                                ? '#fef3c7'
                                                                                : st.isPlayerMove
                                                                                    ? '#ecfdf5'
                                                                                    : '#f1f5f9',
                                                                            color: wasMissed
                                                                                ? '#b45309'
                                                                                : st.isPlayerMove
                                                                                    ? '#047857'
                                                                                    : '#475569',
                                                                            border: '1px solid',
                                                                            borderColor: wasMissed
                                                                                ? '#fde68a'
                                                                                : st.isPlayerMove
                                                                                    ? '#a7f3d0'
                                                                                    : '#e2e8f0',
                                                                        }}
                                                                    >
                                                                        {formatMoveLabel(st, lang)}
                                                                    </Box>
                                                                );
                                                            })}
                                                        </Stack>
                                                    </Box>
                                                )}
                                            </>
                                        )}
                                    </Box>

                                    {/* Training Footer Controls (matching Screenshots 1, 3, 4) */}
                                    <Box
                                        sx={{
                                            px: { xs: 2.5, sm: 3.25 },
                                            py: 2.25,
                                            borderTop: '1px solid #f1f5f9',
                                            bgcolor: '#fafbfd',
                                        }}
                                    >
                                        {lineCompleted ? (
                                            <Stack direction="row" spacing={1.25}>
                                                <Tooltip title={pick('Analyze line', 'Analizar línea', 'Analisar linha')} arrow>
                                                    <IconButton
                                                        onClick={openAnalysis}
                                                        aria-label="Open analysis"
                                                        sx={{
                                                            width: 46,
                                                            height: 46,
                                                            borderRadius: 2.25,
                                                            bgcolor: alpha(ACCENT_ORANGE, 0.12),
                                                            color: ACCENT_ORANGE,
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
                                                            border: '1px solid #cbd5e1',
                                                            color: '#334155',
                                                            bgcolor: '#ffffff',
                                                            flexShrink: 0,
                                                            '&:hover': { bgcolor: '#f8fafc' },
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
                                            /* Comparison Footer: [🔍] [Bc4] [Nf3 (orange)] */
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
                                                        fontSize: '0.96rem',
                                                        borderColor: '#cbd5e1',
                                                        color: '#334155',
                                                        bgcolor: '#ffffff',
                                                        '&:hover': {
                                                            borderColor: '#94a3b8',
                                                            bgcolor: '#f8fafc',
                                                        },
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
                                                        fontSize: '0.96rem',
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
                                                            '&:hover': {
                                                                bgcolor: alpha(ACCENT_ORANGE, 0.2),
                                                            },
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
                                                        borderColor: '#cbd5e1',
                                                        color: '#334155',
                                                        bgcolor: '#ffffff',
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
                                                        fontSize: '0.96rem',
                                                        bgcolor: ACCENT_ORANGE,
                                                        '&:hover': { bgcolor: '#c2410c' },
                                                    }}
                                                >
                                                    {pick('Play', 'Jugar', 'Jogar')}{' '}
                                                    {currentTrainingStep.san}
                                                </Button>
                                            </Stack>
                                        ) : (
                                            /* Default Training Footer: [🔍] + Show Hint + Restart */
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
                                                    disabled={!isPlayerTurnInTraining}
                                                    onClick={() => {
                                                        setShowHint((p) => {
                                                            if (!p) {
                                                                setMissedPlies((prev) => {
                                                                    const next = new Set(prev);
                                                                    next.add(practicePlyIdx);
                                                                    return next;
                                                                });
                                                            }
                                                            return !p;
                                                        });
                                                    }}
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
                                                        '&:hover': {
                                                            borderColor: AMBER_XP,
                                                            bgcolor: alpha(AMBER_XP, 0.08),
                                                        },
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
                                                            border: '1px solid #cbd5e1',
                                                            bgcolor: '#ffffff',
                                                            color: '#334155',
                                                            flexShrink: 0,
                                                            '&:hover': { bgcolor: '#f8fafc' },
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
