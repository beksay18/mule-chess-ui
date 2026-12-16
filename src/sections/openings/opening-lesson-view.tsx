import { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';

import { getCurrentUser, isUserProSubscribed } from 'src/api';
import {
    ChessBoard,
    BOARD_THEMES,
    type BoardThemeKey,
} from 'src/components/chess-board';
import {
    MuleGemIcon,
    getTierUnlockState,
    loadGemUnlockedTiers,
} from 'src/components/gem';
import { MuleMentorMascot } from 'src/components/mentor/mule-mentor-mascot';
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
import {
    markOpeningStarted,
    type OpeningLessonItem,
    buildOpeningCoursePlan,
    loadCompletedOpeningLessons,
    saveCompletedOpeningLessons,
} from 'src/utils/opening-curriculum';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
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

type OpeningLessonViewProps = {
    color: PieceColor;
    openingName: string;
    lessonId: string;
};

export function OpeningLessonView({ color, openingName, lessonId }: OpeningLessonViewProps) {
    const router = useRouter();
    const user = getCurrentUser();
    const { analysis, loading } = useChessComData();

    const [isPro, setIsPro] = useState<boolean>(() => isUserProSubscribed());
    const [upgradeOpen, setUpgradeOpen] = useState(false);
    const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(loadBoardTheme);

    const [stepIdx, setStepIdx] = useState(0);
    const [position, setPosition] = useState<ChessPosition | null>(null);
    const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
    const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
    const [solved, setSolved] = useState(false);
    const [showHint, setShowHint] = useState(false);

    const timerRef = useRef<number | null>(null);

    const clearTimer = () => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    };

    useEffect(() => () => clearTimer(), []);

    useEffect(() => {
        const sync = () => setIsPro(isUserProSubscribed());
        window.addEventListener('current-user-updated', sync);
        return () => window.removeEventListener('current-user-updated', sync);
    }, []);

    const matchingGames = useMemo(() => {
        if (!analysis) return [];
        return analysis.games.filter(
            (g) =>
                g.playerColor === color &&
                g.openingName.toLowerCase() === openingName.toLowerCase()
        );
    }, [analysis, color, openingName]);

    const course = useMemo(
        () => buildOpeningCoursePlan(openingName, color, matchingGames),
        [openingName, color, matchingGames]
    );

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

    const loadStep = useCallback((item: OpeningLessonItem, idx: number) => {
        clearTimer();
        const step = item.steps[idx];
        if (!step) return;
        setStepIdx(idx);
        setPosition(parseFen(step.fen));
        setLastMove(null);
        setFeedback('idle');
        setSolved(false);
        setShowHint(false);
    }, []);

    useEffect(() => {
        if (found?.lesson && found.lesson.steps.length > 0) {
            loadStep(found.lesson, 0);
        }
    }, [found?.lesson, loadStep]);

    const currentStep = found?.lesson.steps[stepIdx] ?? null;
    const courseKey = `opening:${color}:${openingName}`;
    const completedOpeningIds = useMemo(
        () => loadCompletedOpeningLessons(user?.userId, color, openingName),
        [user?.userId, color, openingName]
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
        if (found && !isLocked) {
            markOpeningStarted(user?.userId, color, openingName, found.tier.id);
        }
    }, [found, isLocked, user?.userId, color, openingName]);

    const hintArrow = useMemo(() => {
        if (!showHint || solved || !currentStep) return null;
        const uci = currentStep.solutionUci;
        if (!uci || uci.length < 4) return null;
        return { from: uci.slice(0, 2), to: uci.slice(2, 4) };
    }, [showHint, solved, currentStep]);

    const handleMove = (uci: string) => {
        if (!currentStep || !position || solved) return;
        const nextPos = applyUciMove(position, uci);
        if (!nextPos) return;

        const played = uci.slice(0, 4).toLowerCase();
        const expected = currentStep.solutionUci.slice(0, 4).toLowerCase();

        if (played !== expected) {
            setPosition(nextPos);
            setLastMove({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
            setFeedback('wrong');

            const snap = position;
            clearTimer();
            timerRef.current = window.setTimeout(() => {
                setPosition(snap);
                setLastMove(null);
                setFeedback('idle');
            }, 650);
            return;
        }

        setPosition(nextPos);
        setLastMove({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
        setShowHint(false);
        setFeedback('correct');
        setSolved(true);
    };

    const handleNext = useCallback(() => {
        if (!found) return;
        if (stepIdx + 1 < found.lesson.steps.length) {
            loadStep(found.lesson, stepIdx + 1);
            return;
        }

        // Save lesson completion
        const existing = loadCompletedOpeningLessons(user?.userId, color, openingName);
        existing.add(found.lesson.id);
        saveCompletedOpeningLessons(user?.userId, color, openingName, existing);

        if (found.nextLesson) {
            router.push(
                `/openings/${color}/${encodeURIComponent(openingName)}/lesson/${encodeURIComponent(found.nextLesson.id)}`
            );
        } else {
            router.push(`/openings/${color}/${encodeURIComponent(openingName)}`);
        }
    }, [found, stepIdx, loadStep, user?.userId, color, openingName, router]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!found || isLocked) return;
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
            const k = e.key.toLowerCase();
            if (k === 'h' && !solved) setShowHint((p) => !p);
            if (k === 'r') loadStep(found.lesson, stepIdx);
            if (k === 'enter' && solved) handleNext();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [found, isLocked, solved, stepIdx, loadStep, handleNext]);

    const handleBoardThemeChange = (next: BoardThemeKey) => {
        setBoardTheme(next);
        try {
            window.localStorage.setItem(BOARD_THEME_STORAGE_KEY, next);
        } catch {
            // Ignore
        }
    };

    if (loading && !analysis) {
        return (
            <DashboardContent maxWidth="lg" sx={{ py: 12 }}>
                <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                    <CircularProgress sx={{ color: BRAND_BLUE }} />
                </Box>
            </DashboardContent>
        );
    }

    if (!found || !currentStep || !position) {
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
                            Back to Course
                        </Button>
                    }
                >
                    Opening lesson not found.
                </Alert>
            </DashboardContent>
        );
    }

    const { tier, lesson, nextLesson } = found;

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
                                    router.push(
                                        `/openings/${color}/${encodeURIComponent(openingName)}`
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
                                {openingName}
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
                                    {lesson.title}
                                </Typography>
                            </Box>
                        </Stack>

                        {/* Center Segmented Step Progress */}
                        <Stack
                            direction="row"
                            spacing={0.75}
                            sx={{
                                display: { xs: 'none', md: 'flex' },
                                width: 180,
                                flexShrink: 0,
                            }}
                        >
                            {lesson.steps.map((s, i) => (
                                <Box
                                    key={s.id}
                                    sx={{
                                        flex: 1,
                                        height: 7,
                                        borderRadius: 999,
                                        bgcolor:
                                            i < stepIdx || (i === stepIdx && solved)
                                                ? SUCCESS_GREEN
                                                : i === stepIdx
                                                  ? BRAND_BLUE
                                                  : '#e2e8f0',
                                        transition: 'background-color 0.25s ease',
                                    }}
                                />
                            ))}
                        </Stack>

                        {/* Right: Theme Swatches + XP Pill */}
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

                            {!completedOpeningIds.has(lesson.id) && (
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
                                ? `${tier.name} requires Mule Chess Pro`
                                : `${tier.name} requires ${tierUnlock?.requiredGems ?? 85} Mule Gems`}
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#64748b', mb: 3 }}>
                            {tierUnlock?.needsPro
                                ? `Starter lessons are free. You need Mule Chess Pro plus ${tierUnlock.requiredGems} Mule Gems (${tierUnlock.earnedCourseGems}/${tierUnlock.requiredGems} collected) to unlock ${tier.name}.`
                                : `You have ${tierUnlock?.earnedCourseGems ?? 0} / ${tierUnlock?.requiredGems ?? 85} Gems from previous tiers. Complete ${tierUnlock?.previousTierName || 'Starter'} lessons or unlock this tier with Mule Gems on the course page.`}
                        </Typography>
                        {tierUnlock?.needsPro ? (
                            <Button
                                variant="contained"
                                size="large"
                                startIcon={<LockOpenRoundedIcon />}
                                onClick={() => setUpgradeOpen(true)}
                                sx={{
                                    px: 3.5,
                                    py: 1.25,
                                    borderRadius: 2.25,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    bgcolor: ACCENT_ORANGE,
                                    '&:hover': { bgcolor: '#c2410c' },
                                }}
                            >
                                Unlock Pro — $5.99/mo
                            </Button>
                        ) : (
                            <Button
                                variant="contained"
                                size="large"
                                startIcon={<ArrowBackRoundedIcon />}
                                onClick={() =>
                                    router.push(`/openings/${color}/${encodeURIComponent(openingName)}`)
                                }
                                sx={{
                                    px: 3.5,
                                    py: 1.25,
                                    borderRadius: 2.25,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    bgcolor: BRAND_BLUE,
                                    '&:hover': { bgcolor: '#124578' },
                                }}
                            >
                                Back to {openingName} Course
                            </Button>
                        )}
                    </Paper>
                ) : (
                    /* Main Full-Page Two-Column Board + Coach Panel */
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: '1fr',
                                md: 'minmax(0, 516px) minmax(0, 1fr)',
                            },
                            gap: { xs: 3, md: 3.5 },
                            alignItems: 'stretch',
                        }}
                    >
                        {/* LEFT: Full-Size Square-Cornered ChessBoard */}
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <ChessBoard
                                position={position}
                                orientation={currentStep.playerColor}
                                interactive={!solved}
                                lastMove={lastMove}
                                hintSquares={showHint && !solved ? currentStep.highlightSquares : []}
                                hintArrow={hintArrow}
                                feedback={feedback}
                                boardTheme={boardTheme}
                                onMove={handleMove}
                            />

                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                sx={{ width: '100%', maxWidth: 516, mt: 1.5, px: 0.75 }}
                            >
                                <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>
                                    {currentStep.playerColor === 'w'
                                        ? 'White to move'
                                        : 'Black to move'}
                                </Typography>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                        fontWeight: 600,
                                        color: solved ? SUCCESS_GREEN : '#64748b',
                                    }}
                                >
                                    {lastMove
                                        ? `${lastMove.from} → ${lastMove.to}${solved ? ' ✓' : ''}`
                                        : 'H hint · R reset'}
                                </Typography>
                            </Stack>
                        </Box>

                        {/* RIGHT: Full-Height Balanced Coach Panel */}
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
                            {/* Prompt */}
                            <Box sx={{ p: { xs: 2.5, sm: 3.25 }, pb: 2 }}>
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    mb={2}
                                >
                                    <Chip
                                        size="small"
                                        label={`Position ${stepIdx + 1} of ${lesson.steps.length}`}
                                        sx={{
                                            fontWeight: 800,
                                            fontSize: '0.74rem',
                                            bgcolor: alpha(BRAND_BLUE, 0.09),
                                            color: BRAND_BLUE,
                                        }}
                                    />
                                    <Typography
                                        variant="caption"
                                        sx={{ fontWeight: 700, color: '#64748b' }}
                                    >
                                        {currentStep.playerColor === 'w'
                                            ? 'White to move'
                                            : 'Black to move'}
                                    </Typography>
                                </Stack>

                                <Typography
                                    variant="h5"
                                    sx={{
                                        fontWeight: 800,
                                        color: '#0f172a',
                                        letterSpacing: '-0.02em',
                                        mb: 1,
                                    }}
                                >
                                    {currentStep.title}
                                </Typography>

                                <Typography
                                    sx={{ color: '#475569', fontSize: '0.95rem', lineHeight: 1.65 }}
                                >
                                    {currentStep.instruction}
                                </Typography>
                            </Box>

                            {/* Dynamic Feedback / Source Callout */}
                            <Box
                                sx={{
                                    px: { xs: 2.5, sm: 3.25 },
                                    py: 1.5,
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                }}
                            >
                                <Box
                                    key={`${solved}-${feedback}-${showHint}`}
                                    sx={{
                                        p: 2,
                                        borderRadius: 2.5,
                                        animation: `${popIn} 200ms ease`,
                                        bgcolor: solved
                                            ? '#ecfdf5'
                                            : feedback === 'wrong'
                                              ? '#fff7ed'
                                              : showHint
                                                ? '#fefce8'
                                                : '#f8fafc',
                                        border: '1px solid',
                                        borderColor: solved
                                            ? '#a7f3d0'
                                            : feedback === 'wrong'
                                              ? '#fed7aa'
                                              : showHint
                                                ? '#fde68a'
                                                : '#e5e9f0',
                                    }}
                                >
                                    <Stack direction="row" spacing={1.5} alignItems="flex-start">
                                        <MuleMentorMascot variant="avatar" width={54} height={72} />
                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Stack direction="row" alignItems="center" spacing={0.75} mb={0.5}>
                                                {solved ? (
                                                    <CheckCircleRoundedIcon
                                                        sx={{ fontSize: 16, color: SUCCESS_GREEN }}
                                                    />
                                                ) : feedback === 'wrong' ? (
                                                    <ErrorOutlineRoundedIcon
                                                        sx={{ fontSize: 16, color: ACCENT_ORANGE }}
                                                    />
                                                ) : showHint ? (
                                                    <LightbulbOutlinedIcon
                                                        sx={{ fontSize: 16, color: AMBER_XP }}
                                                    />
                                                ) : (
                                                    <InfoOutlinedIcon sx={{ fontSize: 16, color: BRAND_BLUE }} />
                                                )}
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        fontWeight: 800,
                                                        textTransform: 'uppercase',
                                                        letterSpacing: '0.06em',
                                                        color: solved
                                                            ? '#047857'
                                                            : feedback === 'wrong'
                                                              ? '#c2410c'
                                                              : showHint
                                                                ? '#b45309'
                                                                : BRAND_BLUE,
                                                    }}
                                                >
                                                    {solved
                                                        ? `Mule Mentor · Played ${currentStep.expectedSan}`
                                                        : feedback === 'wrong'
                                                          ? 'Mule Mentor · Try Another Move'
                                                          : showHint
                                                            ? 'Mule Mentor · Hint'
                                                            : 'Mule Mentor · Game Source'}
                                                </Typography>
                                            </Stack>
                                            <Typography
                                                variant="body2"
                                                sx={{ color: '#334155', lineHeight: 1.6, fontSize: '0.86rem' }}
                                            >
                                                {solved
                                                    ? currentStep.explanation
                                                    : feedback === 'wrong'
                                                      ? 'That move misses the key idea here. Try another square or click Show Hint.'
                                                      : showHint
                                                        ? currentStep.hint
                                                        : `${currentStep.sourceLabel} — play the strongest continuation on the board.`}
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </Box>
                            </Box>

                            {/* Docked Action Footer */}
                            <Box
                                sx={{
                                    p: { xs: 2.5, sm: 3 },
                                    pt: 2.25,
                                    mt: 1,
                                    bgcolor: '#f8fafc',
                                    borderTop: '1px solid #e5e9f0',
                                }}
                            >
                                <Stack spacing={1.25}>
                                    <Stack direction="row" spacing={1.25}>
                                        <Button
                                            fullWidth
                                            variant="outlined"
                                            disabled={solved}
                                            startIcon={<LightbulbOutlinedIcon />}
                                            onClick={() => setShowHint((p) => !p)}
                                            sx={{
                                                py: 1,
                                                borderRadius: 2,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                bgcolor: '#ffffff',
                                                borderColor: '#cbd5e1',
                                                color: '#0f172a',
                                            }}
                                        >
                                            {showHint ? 'Hide Hint' : 'Show Hint'}
                                        </Button>
                                        <Button
                                            variant="outlined"
                                            startIcon={<RestartAltRoundedIcon />}
                                            onClick={() => loadStep(lesson, stepIdx)}
                                            sx={{
                                                px: 2.25,
                                                py: 1,
                                                borderRadius: 2,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                bgcolor: '#ffffff',
                                                borderColor: '#cbd5e1',
                                                color: '#475569',
                                                flexShrink: 0,
                                            }}
                                        >
                                            Reset
                                        </Button>
                                    </Stack>

                                    <Button
                                        fullWidth
                                        size="large"
                                        variant="contained"
                                        disabled={!solved}
                                        endIcon={solved ? <ArrowForwardRoundedIcon /> : undefined}
                                        onClick={handleNext}
                                        sx={{
                                            py: 1.2,
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 800,
                                            bgcolor: solved ? SUCCESS_GREEN : BRAND_BLUE,
                                            '&:hover': {
                                                bgcolor: solved ? '#047857' : '#124578',
                                            },
                                        }}
                                    >
                                        {!solved
                                            ? 'Play the move to continue'
                                            : stepIdx + 1 < lesson.steps.length
                                              ? `Next Position (${stepIdx + 2}/${lesson.steps.length})`
                                              : nextLesson
                                                ? `Complete & Next: ${nextLesson.title}`
                                                : completedOpeningIds.has(lesson.id)
                                                  ? 'Finish Review'
                                                  : `Complete Lesson (+${lesson.xpReward} Gems)`}
                                    </Button>
                                </Stack>
                            </Box>
                        </Paper>
                    </Box>
                )}
            </Box>

            <ProSubscriptionDialog
                open={upgradeOpen}
                onClose={() => setUpgradeOpen(false)}
                highlightTierName={tier.name}
                openingName={openingName}
                onUpgraded={() => setIsPro(true)}
            />
        </DashboardContent>
    );
}
