import { useMemo, useState, useEffect } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';

import { getCurrentUser, isUserProSubscribed } from 'src/api';
import {
    getFoundationsRoadmap,
    type FoundationRoadmapResponse,
} from 'src/api/foundations';
import { MiniChessBoard } from 'src/components/chess-board';
import { GameReviewDialog } from 'src/components/chess-com/game-review-dialog';
import { ProSubscriptionDialog } from 'src/components/subscription/pro-subscription-dialog';
import { useChessComData } from 'src/hooks/use-chess-com-data';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import type { AnalyzedGame } from 'src/utils/chess-analysis';
import type { PieceColor } from 'src/utils/chess-engine';
import type { OpeningLessonItem } from 'src/utils/opening-curriculum';
import {
    getPhaseTiers,
    type PhaseKind,
    buildPhaseCoursePlan,
    loadCompletedPhaseLessons,
    saveCompletedPhaseLessons,
} from 'src/utils/phase-curriculum';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';

const pulseHalo = keyframes`
    0%, 100% { transform: scale(0.95); opacity: 0.72; }
    50% { transform: scale(1.09); opacity: 0.25; }
`;

type CourseTab = 'course' | 'weak' | 'positions';

type PhaseCourseViewProps = {
    phase: PhaseKind;
    color: PieceColor;
    topicName: string;
};

export function PhaseCourseView({ phase, color, topicName }: PhaseCourseViewProps) {
    const router = useRouter();
    const user = getCurrentUser();
    const { analysis, loading, error } = useChessComData();

    const [activeTab, setActiveTab] = useState<CourseTab>('course');
    const [tierIdx, setTierIdx] = useState(0);
    const [isPro, setIsPro] = useState<boolean>(() => isUserProSubscribed());
    const [upgradeOpen, setUpgradeOpen] = useState(false);
    const [reviewGame, setReviewGame] = useState<AnalyzedGame | null>(null);
    const [roadmap, setRoadmap] = useState<FoundationRoadmapResponse | null>(null);

    const [completedIds, setCompletedIds] = useState<Set<string>>(() =>
        loadCompletedPhaseLessons(user?.userId, phase, color, topicName)
    );

    const phaseLabel = phase === 'middlegame' ? 'Middlegame' : 'Endgame';
    const phaseBase = `/${phase}`;
    const phaseTiers = getPhaseTiers(phase);

    useEffect(() => {
        setCompletedIds(loadCompletedPhaseLessons(user?.userId, phase, color, topicName));
    }, [user?.userId, phase, color, topicName]);

    useEffect(() => {
        const sync = () => setIsPro(isUserProSubscribed());
        window.addEventListener('current-user-updated', sync);
        return () => window.removeEventListener('current-user-updated', sync);
    }, []);

    useEffect(() => {
        let cancelled = false;
        getFoundationsRoadmap()
            .then((data) => {
                if (!cancelled) setRoadmap(data);
            })
            .catch(() => {
                // Optional streak card
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const course = useMemo(
        () => buildPhaseCoursePlan(phase, topicName, color, analysis?.games ?? []),
        [phase, topicName, color, analysis]
    );

    const currentTierEntry = course.tiers[tierIdx] ?? course.tiers[0];
    const nextTierEntry = course.tiers[tierIdx + 1] ?? null;
    const isTierLocked = currentTierEntry.meta.isPro && !isPro;

    const completedInTier = currentTierEntry.lessons.filter((l) => completedIds.has(l.id)).length;
    const totalInTier = currentTierEntry.lessons.length;
    const tierPct = totalInTier > 0 ? Math.round((completedInTier / totalInTier) * 100) : 0;

    const discoveredPositions = Math.round(
        (completedInTier / Math.max(totalInTier, 1)) * currentTierEntry.meta.goalPositions
    );

    const nextPlayableLesson =
        currentTierEntry.lessons.find((l) => !completedIds.has(l.id)) ??
        currentTierEntry.lessons[0];

    const handleResetProgress = () => {
        const empty = new Set<string>();
        setCompletedIds(empty);
        saveCompletedPhaseLessons(user?.userId, phase, color, topicName, empty);
    };

    const handleLessonClick = (lesson: OpeningLessonItem) => {
        if (isTierLocked) {
            setUpgradeOpen(true);
            return;
        }
        router.push(
            `${phaseBase}/${color}/${encodeURIComponent(course.topicName)}/lesson/${encodeURIComponent(lesson.id)}`
        );
    };

    return (
        <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
            <Box sx={{ maxWidth: 1120, mx: 'auto', width: '100%' }}>
                {/* Top Course Header & Tabs */}
                <Paper
                    elevation={0}
                    sx={{
                        mb: 2.5,
                        px: { xs: 2, sm: 2.5 },
                        py: 1.75,
                        borderRadius: 3.5,
                        bgcolor: '#ffffff',
                        border: '1px solid #e5e9f0',
                        boxShadow: '0 4px 18px -8px rgba(15, 23, 42, 0.05)',
                    }}
                >
                    <Stack
                        direction={{ xs: 'column', md: 'row' }}
                        alignItems={{ xs: 'flex-start', md: 'center' }}
                        justifyContent="space-between"
                        spacing={2}
                    >
                        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
                            <Button
                                size="small"
                                startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 17 }} />}
                                onClick={() => router.push(`${phaseBase}?color=${color}`)}
                                sx={{
                                    px: 1.5,
                                    py: 0.65,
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
                                {phaseLabel}
                            </Button>

                            <Box sx={{ minWidth: 0 }}>
                                <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap>
                                    <Typography
                                        variant="h5"
                                        sx={{
                                            fontWeight: 800,
                                            color: '#0f172a',
                                            letterSpacing: '-0.02em',
                                        }}
                                    >
                                        {course.topicName}
                                    </Typography>
                                    <Chip
                                        size="small"
                                        label={color === 'w' ? 'As White' : 'As Black'}
                                        sx={{
                                            height: 22,
                                            fontSize: '0.7rem',
                                            fontWeight: 800,
                                            bgcolor: color === 'w' ? '#f1f5f9' : '#0f172a',
                                            color: color === 'w' ? '#0f172a' : '#ffffff',
                                            border: color === 'w' ? '1px solid #cbd5e1' : 'none',
                                        }}
                                    />
                                    {course.totalGames > 0 && (
                                        <Chip
                                            size="small"
                                            label={`${course.winRate}% win · ${course.totalGames} games`}
                                            sx={{
                                                height: 22,
                                                fontSize: '0.7rem',
                                                fontWeight: 800,
                                                bgcolor:
                                                    course.winRate >= 50 ? '#ecfdf5' : '#fef2f2',
                                                color:
                                                    course.winRate >= 50 ? SUCCESS_GREEN : LOSS_RED,
                                            }}
                                        />
                                    )}
                                </Stack>
                            </Box>
                        </Stack>

                        {/* Segmented Tabs: Course / Weak Games / Positions */}
                        <Stack
                            direction="row"
                            spacing={0.5}
                            sx={{
                                p: 0.5,
                                borderRadius: 2.5,
                                bgcolor: '#f1f5f9',
                                border: '1px solid #e2e8f0',
                            }}
                        >
                            {(
                                [
                                    { id: 'course', label: 'Course' },
                                    { id: 'weak', label: `Weak Games (${course.weakGames.length})` },
                                    { id: 'positions', label: `Games (${course.snapshots.length})` },
                                ] as Array<{ id: CourseTab; label: string }>
                            ).map((tab) => {
                                const active = activeTab === tab.id;
                                return (
                                    <Box
                                        key={tab.id}
                                        component="button"
                                        type="button"
                                        onClick={() => setActiveTab(tab.id)}
                                        sx={{
                                            px: 1.75,
                                            py: 0.75,
                                            borderRadius: 2,
                                            border: 'none',
                                            cursor: 'pointer',
                                            bgcolor: active ? '#ffffff' : 'transparent',
                                            color: active ? '#0f172a' : '#64748b',
                                            fontWeight: active ? 800 : 600,
                                            fontSize: '0.8rem',
                                            boxShadow: active
                                                ? '0 2px 6px rgba(15, 23, 42, 0.08)'
                                                : 'none',
                                            transition: 'all 140ms ease',
                                        }}
                                    >
                                        {tab.label}
                                    </Box>
                                );
                            })}
                        </Stack>
                    </Stack>
                </Paper>

                {loading && !analysis && (
                    <Box sx={{ py: 12, textAlign: 'center' }}>
                        <CircularProgress sx={{ color: BRAND_BLUE, mb: 2 }} />
                        <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
                            Personalizing {course.topicName} lessons from your Chess.com games…
                        </Typography>
                    </Box>
                )}

                {error && (
                    <Alert severity="warning" sx={{ mb: 2.5, borderRadius: 2.5 }}>
                        Showing curated {course.topicName} lessons ({error})
                    </Alert>
                )}

                {/* 10-Tier Horizontal Pill Selector (Starter FREE -> Legend PRO) */}
                {activeTab === 'course' && (
                    <Box
                        sx={{
                            mb: 2.5,
                            display: 'flex',
                            gap: 1,
                            overflowX: 'auto',
                            pb: 0.75,
                            '&::-webkit-scrollbar': { height: 5 },
                            '&::-webkit-scrollbar-thumb': {
                                bgcolor: '#cbd5e1',
                                borderRadius: 999,
                            },
                        }}
                    >
                        {phaseTiers.map((tier, idx) => {
                            const active = idx === tierIdx;
                            const locked = tier.isPro && !isPro;
                            const tierLessons = course.tiers[idx]?.lessons ?? [];
                            const doneCount = tierLessons.filter((l) => completedIds.has(l.id)).length;
                            const allDone = tierLessons.length > 0 && doneCount === tierLessons.length;

                            return (
                                <Box
                                    key={tier.id}
                                    component="button"
                                    type="button"
                                    onClick={() => setTierIdx(idx)}
                                    sx={{
                                        flexShrink: 0,
                                        px: 1.6,
                                        py: 0.85,
                                        borderRadius: 2.25,
                                        border: '1.5px solid',
                                        borderColor: active ? tier.accent : '#e2e8f0',
                                        bgcolor: active ? tier.accent : '#ffffff',
                                        color: active ? '#ffffff' : '#334155',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 0.75,
                                        fontWeight: 800,
                                        fontSize: '0.78rem',
                                        boxShadow: active
                                            ? `0 6px 16px -4px ${alpha(tier.accent, 0.45)}`
                                            : '0 2px 6px rgba(15, 23, 42, 0.03)',
                                        transition: 'all 140ms ease',
                                        '&:hover': {
                                            borderColor: tier.accent,
                                        },
                                    }}
                                >
                                    {allDone ? (
                                        <CheckRoundedIcon sx={{ fontSize: 15 }} />
                                    ) : locked ? (
                                        <LockRoundedIcon sx={{ fontSize: 14, opacity: 0.8 }} />
                                    ) : (
                                        <ShieldRoundedIcon sx={{ fontSize: 15 }} />
                                    )}
                                    <span>{tier.name}</span>
                                    {!tier.isPro ? (
                                        <Box
                                            component="span"
                                            sx={{
                                                px: 0.65,
                                                py: 0.1,
                                                borderRadius: 1,
                                                fontSize: '0.62rem',
                                                fontWeight: 900,
                                                bgcolor: active
                                                    ? alpha('#ffffff', 0.22)
                                                    : '#ecfdf5',
                                                color: active ? '#ffffff' : SUCCESS_GREEN,
                                            }}
                                        >
                                            FREE
                                        </Box>
                                    ) : (
                                        !isPro && (
                                            <Box
                                                component="span"
                                                sx={{
                                                    px: 0.65,
                                                    py: 0.1,
                                                    borderRadius: 1,
                                                    fontSize: '0.62rem',
                                                    fontWeight: 900,
                                                    bgcolor: active
                                                        ? alpha('#ffffff', 0.22)
                                                        : '#fff7ed',
                                                    color: active ? '#ffffff' : ACCENT_ORANGE,
                                                }}
                                            >
                                                PRO
                                            </Box>
                                        )
                                    )}
                                </Box>
                            );
                        })}
                    </Box>
                )}

                {/* MAIN 2-COLUMN COURSE LAYOUT */}
                {activeTab === 'course' && (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 310px' },
                            gap: { xs: 3, lg: 3.5 },
                            alignItems: 'start',
                        }}
                    >
                        {/* LEFT: Tier Hero Banner + Lesson Path */}
                        <Stack spacing={2.5} sx={{ minWidth: 0 }}>
                            {/* Tier Hero Banner */}
                            <Paper
                                elevation={0}
                                sx={{
                                    p: { xs: 2.5, sm: 3 },
                                    borderRadius: 3.5,
                                    background: `linear-gradient(135deg, #0f2847 0%, ${currentTierEntry.meta.accent} 100%)`,
                                    color: '#ffffff',
                                    boxShadow: '0 10px 30px -10px rgba(15, 23, 42, 0.25)',
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    spacing={1}
                                    mb={1}
                                >
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 800,
                                            letterSpacing: '0.08em',
                                            textTransform: 'uppercase',
                                            color: alpha('#ffffff', 0.85),
                                        }}
                                    >
                                        {currentTierEntry.meta.name} · {currentTierEntry.meta.tagline}
                                    </Typography>
                                    <Chip
                                        size="small"
                                        label={
                                            isTierLocked
                                                ? 'PRO TIER'
                                                : currentTierEntry.meta.isPro
                                                  ? 'PRO UNLOCKED'
                                                  : 'FREE TIER'
                                        }
                                        sx={{
                                            height: 22,
                                            fontSize: '0.66rem',
                                            fontWeight: 900,
                                            bgcolor: alpha('#ffffff', 0.2),
                                            color: '#ffffff',
                                        }}
                                    />
                                </Stack>

                                <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.75 }}>
                                    Master {course.topicName} ({currentTierEntry.meta.name})
                                </Typography>
                                <Typography
                                    variant="body2"
                                    sx={{ color: alpha('#ffffff', 0.88), lineHeight: 1.55, mb: 2 }}
                                >
                                    {course.personalizedNote} {currentTierEntry.meta.focusDescription}
                                </Typography>

                                <Stack direction="row" alignItems="center" spacing={1.5}>
                                    <Box sx={{ flex: 1 }}>
                                        <LinearProgress
                                            variant="determinate"
                                            value={tierPct}
                                            sx={{
                                                height: 8,
                                                borderRadius: 999,
                                                bgcolor: alpha('#ffffff', 0.22),
                                                '& .MuiLinearProgress-bar': {
                                                    borderRadius: 999,
                                                    bgcolor: '#ffffff',
                                                },
                                            }}
                                        />
                                    </Box>
                                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#ffffff' }}>
                                        {completedInTier}/{totalInTier} completed
                                    </Typography>
                                </Stack>
                            </Paper>

                            {/* Pro Unlock Callout Banner when viewing locked tier */}
                            {isTierLocked && (
                                <Paper
                                    elevation={0}
                                    sx={{
                                        p: 2.25,
                                        borderRadius: 3,
                                        bgcolor: '#fff7ed',
                                        border: '1.5px solid #fed7aa',
                                    }}
                                >
                                    <Stack
                                        direction={{ xs: 'column', sm: 'row' }}
                                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                                        justifyContent="space-between"
                                        spacing={1.5}
                                    >
                                        <Stack direction="row" spacing={1.25} alignItems="center">
                                            <AutoAwesomeRoundedIcon
                                                sx={{ fontSize: 22, color: ACCENT_ORANGE }}
                                            />
                                            <Box>
                                                <Typography
                                                    variant="subtitle2"
                                                    sx={{ fontWeight: 800, color: '#9a3412' }}
                                                >
                                                    Unlock {currentTierEntry.meta.name} → Legend with Pro
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: '#c2410c' }}>
                                                    $7.99/mo (or $5.99/mo billed annually — save 25%) unlocks
                                                    everything across the entire app.
                                                </Typography>
                                            </Box>
                                        </Stack>
                                        <Button
                                            size="small"
                                            variant="contained"
                                            startIcon={<LockOpenRoundedIcon sx={{ fontSize: 16 }} />}
                                            onClick={() => setUpgradeOpen(true)}
                                            sx={{
                                                px: 2,
                                                borderRadius: 2,
                                                textTransform: 'none',
                                                fontWeight: 800,
                                                bgcolor: ACCENT_ORANGE,
                                                flexShrink: 0,
                                                '&:hover': { bgcolor: '#c2410c' },
                                            }}
                                        >
                                            Upgrade to Pro
                                        </Button>
                                    </Stack>
                                </Paper>
                            )}

                            {/* Lesson Path List */}
                            <Stack spacing={1.75}>
                                {currentTierEntry.lessons.map((lesson, idx) => {
                                    const isDone = completedIds.has(lesson.id);
                                    const isNext =
                                        !isTierLocked && nextPlayableLesson?.id === lesson.id;

                                    return (
                                        <Paper
                                            key={lesson.id}
                                            elevation={0}
                                            onClick={() => handleLessonClick(lesson)}
                                            sx={{
                                                p: 2.25,
                                                borderRadius: 3,
                                                bgcolor: '#ffffff',
                                                border: '1.5px solid',
                                                borderColor: isNext
                                                    ? currentTierEntry.meta.accent
                                                    : isDone
                                                      ? '#a7f3d0'
                                                      : '#e5e9f0',
                                                opacity: isTierLocked ? 0.82 : 1,
                                                cursor: 'pointer',
                                                transition: 'all 150ms ease',
                                                '&:hover': {
                                                    transform: 'translateY(-2px)',
                                                    borderColor: currentTierEntry.meta.accent,
                                                    boxShadow:
                                                        '0 10px 24px -12px rgba(15, 23, 42, 0.14)',
                                                },
                                            }}
                                        >
                                            <Stack
                                                direction="row"
                                                alignItems="center"
                                                justifyContent="space-between"
                                                spacing={2}
                                            >
                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    spacing={2}
                                                    sx={{ minWidth: 0 }}
                                                >
                                                    {/* Node Circle */}
                                                    <Box
                                                        sx={{
                                                            position: 'relative',
                                                            width: 44,
                                                            height: 44,
                                                            flexShrink: 0,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                        }}
                                                    >
                                                        {isNext && (
                                                            <Box
                                                                sx={{
                                                                    position: 'absolute',
                                                                    inset: -4,
                                                                    borderRadius: '50%',
                                                                    border: `2px solid ${currentTierEntry.meta.accent}`,
                                                                    animation: `${pulseHalo} 2s ease-in-out infinite`,
                                                                }}
                                                            />
                                                        )}
                                                        <Box
                                                            sx={{
                                                                width: 42,
                                                                height: 42,
                                                                borderRadius: '50%',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                bgcolor: isDone
                                                                    ? SUCCESS_GREEN
                                                                    : isTierLocked
                                                                      ? '#f1f5f9'
                                                                      : isNext
                                                                        ? currentTierEntry.meta.accent
                                                                        : alpha(
                                                                              currentTierEntry.meta.accent,
                                                                              0.12
                                                                          ),
                                                                color: isDone || isNext
                                                                    ? '#ffffff'
                                                                    : isTierLocked
                                                                      ? '#94a3b8'
                                                                      : currentTierEntry.meta.accent,
                                                            }}
                                                        >
                                                            {isDone ? (
                                                                <CheckRoundedIcon sx={{ fontSize: 22 }} />
                                                            ) : isTierLocked ? (
                                                                <LockRoundedIcon sx={{ fontSize: 18 }} />
                                                            ) : lesson.kind === 'boss' ? (
                                                                <EmojiEventsRoundedIcon sx={{ fontSize: 20 }} />
                                                            ) : (
                                                                <StarRoundedIcon sx={{ fontSize: 21 }} />
                                                            )}
                                                        </Box>
                                                    </Box>

                                                    <Box sx={{ minWidth: 0 }}>
                                                        <Stack
                                                            direction="row"
                                                            alignItems="center"
                                                            spacing={0.85}
                                                            flexWrap="wrap"
                                                            useFlexGap
                                                        >
                                                            <Typography
                                                                variant="subtitle2"
                                                                sx={{
                                                                    fontWeight: 800,
                                                                    color: '#0f172a',
                                                                    fontSize: '0.94rem',
                                                                }}
                                                            >
                                                                {idx + 1}. {lesson.title}
                                                            </Typography>
                                                            {lesson.isPersonalized && (
                                                                <Chip
                                                                    size="small"
                                                                    label="Your Games"
                                                                    sx={{
                                                                        height: 19,
                                                                        fontSize: '0.64rem',
                                                                        fontWeight: 800,
                                                                        bgcolor: alpha(BRAND_BLUE, 0.1),
                                                                        color: BRAND_BLUE,
                                                                    }}
                                                                />
                                                            )}
                                                        </Stack>
                                                        <Typography
                                                            variant="caption"
                                                            sx={{ color: '#64748b', display: 'block', mt: 0.25 }}
                                                        >
                                                            {lesson.subtitle}
                                                        </Typography>
                                                    </Box>
                                                </Stack>

                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    spacing={1}
                                                    sx={{ flexShrink: 0 }}
                                                >
                                                    <Chip
                                                        size="small"
                                                        icon={
                                                            <BoltRoundedIcon
                                                                sx={{
                                                                    fontSize: '14px !important',
                                                                    color: `${AMBER_XP} !important`,
                                                                }}
                                                            />
                                                        }
                                                        label={`+${lesson.xpReward} XP`}
                                                        sx={{
                                                            height: 24,
                                                            fontWeight: 800,
                                                            fontSize: '0.72rem',
                                                            bgcolor: '#fef3c7',
                                                            color: '#b45309',
                                                        }}
                                                    />
                                                    {isTierLocked ? (
                                                        <Chip
                                                            size="small"
                                                            label="PRO"
                                                            sx={{
                                                                height: 24,
                                                                fontWeight: 900,
                                                                fontSize: '0.68rem',
                                                                bgcolor: '#fff7ed',
                                                                color: ACCENT_ORANGE,
                                                                border: '1px solid #fed7aa',
                                                            }}
                                                        />
                                                    ) : (
                                                        <PlayArrowRoundedIcon
                                                            sx={{
                                                                fontSize: 22,
                                                                color: isNext
                                                                    ? currentTierEntry.meta.accent
                                                                    : '#94a3b8',
                                                            }}
                                                        />
                                                    )}
                                                </Stack>
                                            </Stack>
                                        </Paper>
                                    );
                                })}
                            </Stack>
                        </Stack>

                        {/* RIGHT SIDEBAR: Tier Goal, Streak & Start Training CTA */}
                        <Stack spacing={2.5}>
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2.5,
                                    borderRadius: 3.5,
                                    bgcolor: '#ffffff',
                                    border: '1px solid #e5e9f0',
                                    boxShadow: '0 4px 18px -8px rgba(15, 23, 42, 0.05)',
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    mb={1.5}
                                >
                                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                        {currentTierEntry.meta.name}
                                    </Typography>
                                    <Stack direction="row" spacing={0.5}>
                                        <IconButton
                                            size="small"
                                            disabled={tierIdx === 0}
                                            onClick={() => setTierIdx((i) => Math.max(0, i - 1))}
                                            aria-label="Previous tier"
                                        >
                                            <ChevronLeftRoundedIcon fontSize="small" />
                                        </IconButton>
                                        <IconButton
                                            size="small"
                                            disabled={!nextTierEntry}
                                            onClick={() =>
                                                setTierIdx((i) => Math.min(phaseTiers.length - 1, i + 1))
                                            }
                                            aria-label="Next tier"
                                        >
                                            <ChevronRightRoundedIcon fontSize="small" />
                                        </IconButton>
                                    </Stack>
                                </Stack>

                                <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 1 }}>
                                    Goal: Discover {currentTierEntry.meta.goalPositions} positions
                                </Typography>

                                <Stack
                                    direction="row"
                                    justifyContent="space-between"
                                    alignItems="baseline"
                                    mb={0.75}
                                >
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#334155' }}>
                                        Tier Progress
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        sx={{ fontWeight: 800, color: currentTierEntry.meta.accent }}
                                    >
                                        {discoveredPositions}/{currentTierEntry.meta.goalPositions}
                                    </Typography>
                                </Stack>
                                <LinearProgress
                                    variant="determinate"
                                    value={tierPct}
                                    sx={{
                                        height: 7,
                                        borderRadius: 999,
                                        bgcolor: '#eef2f7',
                                        '& .MuiLinearProgress-bar': {
                                            borderRadius: 999,
                                            bgcolor: currentTierEntry.meta.accent,
                                        },
                                    }}
                                />
                            </Paper>

                            {/* Streak Card */}
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2.5,
                                    borderRadius: 3.5,
                                    bgcolor: '#ffffff',
                                    border: '1px solid #e5e9f0',
                                    boxShadow: '0 4px 18px -8px rgba(15, 23, 42, 0.05)',
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    mb={1.5}
                                >
                                    <Box>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                            {roadmap?.currentStreak ?? 1} Day Streak
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: '#64748b' }}>
                                            Train daily to lock in patterns
                                        </Typography>
                                    </Box>
                                    <LocalFireDepartmentRoundedIcon
                                        sx={{ fontSize: 28, color: ACCENT_ORANGE }}
                                    />
                                </Stack>

                                <Button
                                    fullWidth
                                    variant="contained"
                                    size="large"
                                    endIcon={
                                        isTierLocked ? (
                                            <LockOpenRoundedIcon />
                                        ) : (
                                            <ArrowForwardRoundedIcon />
                                        )
                                    }
                                    onClick={() =>
                                        isTierLocked
                                            ? setUpgradeOpen(true)
                                            : nextPlayableLesson &&
                                              handleLessonClick(nextPlayableLesson)
                                    }
                                    sx={{
                                        py: 1.2,
                                        borderRadius: 2.25,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        bgcolor: ACCENT_ORANGE,
                                        '&:hover': { bgcolor: '#c2410c' },
                                    }}
                                >
                                    {isTierLocked ? 'Unlock All-Access Pro' : 'Start Training'}
                                </Button>

                                {completedIds.size > 0 && (
                                    <Button
                                        fullWidth
                                        size="small"
                                        startIcon={<ReplayRoundedIcon sx={{ fontSize: 15 }} />}
                                        onClick={handleResetProgress}
                                        sx={{
                                            mt: 1,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            color: '#64748b',
                                        }}
                                    >
                                        Reset Progress
                                    </Button>
                                )}
                            </Paper>
                        </Stack>
                    </Box>
                )}

                {/* WEAK GAMES / GAMES SNAPSHOTS TABS */}
                {(activeTab === 'weak' || activeTab === 'positions') && (
                    <Box>
                        {(activeTab === 'weak' ? course.weakGames : course.snapshots).length === 0 ? (
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 5,
                                    textAlign: 'center',
                                    borderRadius: 3.5,
                                    bgcolor: '#ffffff',
                                    border: '1px solid #e5e9f0',
                                }}
                            >
                                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a', mb: 0.5 }}>
                                    {activeTab === 'weak'
                                        ? `No losses in ${course.topicName}`
                                        : `No Chess.com games recorded in ${course.topicName} yet`}
                                </Typography>
                                <Typography variant="body2" sx={{ color: '#64748b' }}>
                                    You can still practice all curated Starter and Pro lessons in the
                                    Course tab!
                                </Typography>
                            </Paper>
                        ) : (
                            <Box
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: {
                                        xs: '1fr',
                                        sm: 'repeat(2, minmax(0, 1fr))',
                                        md: 'repeat(3, minmax(0, 1fr))',
                                    },
                                    gap: 2.25,
                                }}
                            >
                                {(activeTab === 'weak' ? course.weakGames : course.snapshots).map(
                                    (snap) => (
                                        <Paper
                                            key={snap.id}
                                            elevation={0}
                                            onClick={() => setReviewGame(snap.sampleGame)}
                                            sx={{
                                                p: 2,
                                                borderRadius: 3.25,
                                                bgcolor: '#ffffff',
                                                border: '1px solid #e5e9f0',
                                                cursor: 'pointer',
                                                transition: 'all 150ms ease',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 1.25,
                                                '&:hover': {
                                                    transform: 'translateY(-3px)',
                                                    borderColor: alpha(BRAND_BLUE, 0.4),
                                                },
                                            }}
                                        >
                                            <Stack
                                                direction="row"
                                                alignItems="center"
                                                justifyContent="space-between"
                                                spacing={1}
                                            >
                                                <Typography
                                                    variant="subtitle2"
                                                    noWrap
                                                    sx={{ fontWeight: 800, color: '#0f172a' }}
                                                >
                                                    {snap.label}
                                                </Typography>
                                                <Chip
                                                    size="small"
                                                    label={snap.outcome.toUpperCase()}
                                                    sx={{
                                                        height: 20,
                                                        fontSize: '0.64rem',
                                                        fontWeight: 900,
                                                        bgcolor:
                                                            snap.outcome === 'win'
                                                                ? '#ecfdf5'
                                                                : snap.outcome === 'loss'
                                                                  ? '#fef2f2'
                                                                  : '#f1f5f9',
                                                        color:
                                                            snap.outcome === 'win'
                                                                ? SUCCESS_GREEN
                                                                : snap.outcome === 'loss'
                                                                  ? LOSS_RED
                                                                  : '#475569',
                                                    }}
                                                />
                                            </Stack>
                                            <MiniChessBoard
                                                fen={snap.previewFen}
                                                orientation={color}
                                                boardTheme="walnut"
                                                size="100%"
                                                borderRadius={0}
                                            />
                                            <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                                                {snap.moveCount} moves · Click to review full game
                                            </Typography>
                                        </Paper>
                                    )
                                )}
                            </Box>
                        )}
                    </Box>
                )}
            </Box>

            <ProSubscriptionDialog
                open={upgradeOpen}
                onClose={() => setUpgradeOpen(false)}
                highlightTierName={currentTierEntry.meta.name}
                openingName={course.topicName}
                onUpgraded={() => setIsPro(true)}
            />

            <GameReviewDialog game={reviewGame} onClose={() => setReviewGame(null)} />
        </DashboardContent>
    );
}
