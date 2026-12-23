import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';

import { toast } from 'react-toastify';
import { getCurrentUser, isUserProSubscribed } from 'src/api';
import {
    getFoundationsRoadmap,
    type FoundationRoadmapResponse,
} from 'src/api/foundations';
import { MiniChessBoard } from 'src/components/chess-board';
import {
    MuleGemIcon,
    TierLockBanner,
    getPlayerGemTotals,
    getTierUnlockState,
    unlockTierWithGems,
    loadGemUnlockedTiers,
    clearGemUnlockedTiers,
} from 'src/components/gem';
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
    const [searchParams] = useSearchParams();
    const user = getCurrentUser();
    const { analysis, loading, error } = useChessComData();

    const phaseLabel = phase === 'middlegame' ? 'Middlegame' : 'Endgame';
    const phaseBase = `/${phase}`;
    const phaseTiers = getPhaseTiers(phase);

    const tierParam = searchParams.get('tier');
    const [activeTab, setActiveTab] = useState<CourseTab>('course');
    const [tierIdx, setTierIdx] = useState(() => {
        if (!tierParam) return 0;
        const idx = phaseTiers.findIndex((t) => t.id === tierParam);
        return idx >= 0 ? idx : 0;
    });

    useEffect(() => {
        if (!tierParam) return;
        const idx = phaseTiers.findIndex((t) => t.id === tierParam);
        if (idx >= 0) setTierIdx(idx);
    }, [tierParam, phaseTiers]);

    const [isPro, setIsPro] = useState<boolean>(() => isUserProSubscribed());
    const [upgradeOpen, setUpgradeOpen] = useState(false);
    const [reviewGame, setReviewGame] = useState<AnalyzedGame | null>(null);
    const [roadmap, setRoadmap] = useState<FoundationRoadmapResponse | null>(null);

    const courseKey = `${phase}:${color}:${topicName}`;
    const [completedIds, setCompletedIds] = useState<Set<string>>(() =>
        loadCompletedPhaseLessons(user?.userId, phase, color, topicName)
    );
    const [gemUnlockedTiers, setGemUnlockedTiers] = useState<Set<string>>(() =>
        loadGemUnlockedTiers(user?.userId, courseKey)
    );
    const [gemTick, setGemTick] = useState(0);

    useEffect(() => {
        setCompletedIds(loadCompletedPhaseLessons(user?.userId, phase, color, topicName));
        setGemUnlockedTiers(loadGemUnlockedTiers(user?.userId, courseKey));
    }, [user?.userId, phase, color, topicName, courseKey]);

    useEffect(() => {
        const syncPro = () => setIsPro(isUserProSubscribed());
        const syncGems = () => {
            setCompletedIds(loadCompletedPhaseLessons(user?.userId, phase, color, topicName));
            setGemUnlockedTiers(loadGemUnlockedTiers(user?.userId, courseKey));
            setGemTick((t) => t + 1);
        };
        window.addEventListener('current-user-updated', syncPro);
        window.addEventListener('mule-gems-updated', syncGems);
        return () => {
            window.removeEventListener('current-user-updated', syncPro);
            window.removeEventListener('mule-gems-updated', syncGems);
        };
    }, [user?.userId, phase, color, topicName, courseKey]);

    useEffect(() => {
        let cancelled = false;
        const loadRoadmap = () => {
            getFoundationsRoadmap()
                .then((data) => {
                    if (!cancelled) setRoadmap(data);
                })
                .catch(() => {
                    // Optional streak card
                });
        };
        loadRoadmap();
        window.addEventListener('mule-streak-updated', loadRoadmap);
        return () => {
            cancelled = true;
            window.removeEventListener('mule-streak-updated', loadRoadmap);
        };
    }, []);

    const course = useMemo(
        () => buildPhaseCoursePlan(phase, topicName, color, analysis?.games ?? []),
        [phase, topicName, color, analysis]
    );

    const currentTierEntry = course.tiers[tierIdx] ?? course.tiers[0];
    const nextTierEntry = course.tiers[tierIdx + 1] ?? null;
    const currentUnlock = getTierUnlockState(
        course.tiers,
        tierIdx,
        completedIds,
        isPro,
        gemUnlockedTiers
    );
    const isTierLocked = currentUnlock.isLocked;
    const walletGems = useMemo(
        () => getPlayerGemTotals(user?.userId, roadmap?.totalXp ?? 0).totalGems,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [user?.userId, roadmap?.totalXp, gemTick, completedIds]
    );

    const totalPositionsInTier = currentTierEntry.lessons.reduce(
        (sum, l) => sum + l.steps.length,
        0
    );
    const discoveredPositions = currentTierEntry.lessons.reduce(
        (sum, l) => (completedIds.has(l.id) ? sum + l.steps.length : sum),
        0
    );
    const tierPct =
        totalPositionsInTier > 0
            ? Math.round((discoveredPositions / totalPositionsInTier) * 100)
            : 0;

    const nextPlayableLesson =
        currentTierEntry.lessons.find((l) => !completedIds.has(l.id)) ??
        currentTierEntry.lessons[0];

    const handleResetProgress = () => {
        const empty = new Set<string>();
        setCompletedIds(empty);
        saveCompletedPhaseLessons(user?.userId, phase, color, topicName, empty);
        setGemUnlockedTiers(clearGemUnlockedTiers(user?.userId, courseKey));
    };

    const handleUnlockWithGems = () => {
        if (currentUnlock.needsPro) {
            setUpgradeOpen(true);
            return;
        }
        if (walletGems < currentUnlock.missingGems) {
            router.push('/gems');
            return;
        }
        const updated = unlockTierWithGems(
            user?.userId,
            courseKey,
            currentUnlock.tierId,
            currentUnlock.missingGems
        );
        setGemUnlockedTiers(updated);
        toast.success(`Unlocked ${currentUnlock.tierName} with ${currentUnlock.missingGems} Mule Gems!`);
    };

    const handleLessonClick = (lesson: OpeningLessonItem) => {
        if (currentUnlock.needsPro) {
            setUpgradeOpen(true);
            return;
        }
        if (currentUnlock.needsGems) {
            toast.info(
                `Unlock ${currentUnlock.tierName} using ${currentUnlock.missingGems} Mule Gems from your balance.`
            );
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
                            Personalizing {course.topicName} lessons from your games…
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
                            const tierUnlock = getTierUnlockState(
                                course.tiers,
                                idx,
                                completedIds,
                                isPro,
                                gemUnlockedTiers
                            );
                            const locked = tierUnlock.isLocked;
                            const tierLessons = course.tiers[idx]?.lessons ?? [];
                            const doneCount = tierLessons.filter((l) => completedIds.has(l.id)).length;
                            const allDone = !locked && tierLessons.length > 0 && doneCount === tierLessons.length;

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
                                        color: active ? '#ffffff' : locked ? '#64748b' : '#334155',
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
                                    {tierUnlock.needsGems && (
                                        <Box
                                            component="span"
                                            sx={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: 0.35,
                                                px: 0.65,
                                                py: 0.1,
                                                borderRadius: 1,
                                                fontSize: '0.64rem',
                                                fontWeight: 800,
                                                bgcolor: active
                                                    ? alpha('#ffffff', 0.22)
                                                    : '#f0f9ff',
                                                color: active ? '#ffffff' : '#0369a1',
                                            }}
                                        >
                                            <MuleGemIcon size={15} />
                                            {tierUnlock.requiredGems}
                                        </Box>
                                    )}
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
                        {/* LEFT: Unified Tier Hero Banner + Vertical Lesson Path (matching Openings) */}
                        <Box sx={{ minWidth: 0 }}>
                            <Paper
                                elevation={0}
                                sx={{
                                    borderRadius: 3.5,
                                    overflow: 'hidden',
                                    bgcolor: '#ffffff',
                                    border: '1px solid #e5e9f0',
                                    boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.06)',
                                }}
                            >
                                {/* Tier Banner Header */}
                                <Box
                                    sx={{
                                        position: 'relative',
                                        overflow: 'hidden',
                                        px: { xs: 2.5, sm: 3.5 },
                                        py: 3,
                                        background: isTierLocked
                                            ? 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)'
                                            : `linear-gradient(135deg, ${currentTierEntry.meta.accent} 0%, ${alpha(currentTierEntry.meta.accent, 0.82)} 100%)`,
                                        color: '#ffffff',
                                    }}
                                >
                                    <Box
                                        aria-hidden="true"
                                        sx={{
                                            position: 'absolute',
                                            top: -12,
                                            right: -12,
                                            width: 140,
                                            height: 140,
                                            opacity: 0.1,
                                            backgroundImage:
                                                'linear-gradient(45deg, #ffffff 25%, transparent 25%), linear-gradient(-45deg, #ffffff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ffffff 75%), linear-gradient(-45deg, transparent 75%, #ffffff 75%)',
                                            backgroundSize: '26px 26px',
                                            backgroundPosition: '0 0, 0 13px, 13px -13px, -13px 0',
                                        }}
                                    />

                                    <Stack
                                        direction="row"
                                        alignItems="flex-start"
                                        justifyContent="space-between"
                                        spacing={2}
                                        sx={{ position: 'relative', zIndex: 1 }}
                                    >
                                        <Box>
                                            <Typography
                                                variant="caption"
                                                sx={{
                                                    fontWeight: 800,
                                                    letterSpacing: '0.08em',
                                                    textTransform: 'uppercase',
                                                    color: alpha('#ffffff', 0.85),
                                                    display: 'block',
                                                }}
                                            >
                                                {currentTierEntry.meta.name} · {currentTierEntry.meta.tagline}
                                            </Typography>
                                                <Typography
                                                    variant="h4"
                                                    sx={{
                                                        fontWeight: 800,
                                                        color: '#ffffff',
                                                        mt: 0.4,
                                                        letterSpacing: '-0.02em',
                                                    }}
                                                >
                                                    Learn the top {totalPositionsInTier} positions
                                                </Typography>
                                                <Typography
                                                    variant="body2"
                                                    sx={{
                                                        color: alpha('#ffffff', 0.88),
                                                        mt: 0.55,
                                                        maxWidth: 520,
                                                        fontWeight: 500,
                                                    }}
                                                >
                                                    {course.totalGames > 0
                                                        ? `Tailored from ${course.totalGames} of your games (${course.winRate}% win rate).`
                                                        : currentTierEntry.meta.focusDescription}
                                                </Typography>
                                        </Box>

                                        {currentUnlock.isLocked ? (
                                            <Chip
                                                size="small"
                                                icon={
                                                    <LockRoundedIcon
                                                        sx={{
                                                            fontSize: '14px !important',
                                                            color: '#ffffff !important',
                                                        }}
                                                    />
                                                }
                                                label={
                                                    currentUnlock.needsPro && currentUnlock.needsGems
                                                        ? `PRO · ${currentUnlock.requiredGems} GEMS`
                                                        : currentUnlock.needsPro
                                                          ? 'PRO REQUIRED'
                                                          : `${currentUnlock.requiredGems} GEMS`
                                                }
                                                sx={{
                                                    fontWeight: 800,
                                                    fontSize: '0.7rem',
                                                    letterSpacing: '0.05em',
                                                    bgcolor: alpha('#ffffff', 0.2),
                                                    color: '#ffffff',
                                                    border: `1px solid ${alpha('#ffffff', 0.35)}`,
                                                    flexShrink: 0,
                                                }}
                                            />
                                        ) : currentTierEntry.meta.isPro ? (
                                            <Chip
                                                size="small"
                                                label="PRO · UNLOCKED"
                                                sx={{
                                                    fontWeight: 800,
                                                    fontSize: '0.7rem',
                                                    letterSpacing: '0.06em',
                                                    bgcolor: alpha('#ffffff', 0.2),
                                                    color: '#ffffff',
                                                    border: `1px solid ${alpha('#ffffff', 0.3)}`,
                                                    flexShrink: 0,
                                                }}
                                            />
                                        ) : (
                                            <Chip
                                                size="small"
                                                label="FREE TIER"
                                                sx={{
                                                    fontWeight: 800,
                                                    fontSize: '0.72rem',
                                                    letterSpacing: '0.06em',
                                                    bgcolor: alpha('#ffffff', 0.2),
                                                    color: '#ffffff',
                                                    flexShrink: 0,
                                                }}
                                            />
                                        )}
                                    </Stack>
                                </Box>

                                {/* Individual Lessons Track */}
                                <Box sx={{ p: { xs: 2, sm: 3 } }}>
                                    <TierLockBanner
                                        unlock={currentUnlock}
                                        walletGems={walletGems}
                                        onUpgradePro={() => setUpgradeOpen(true)}
                                        onGoToPreviousTier={() =>
                                            setTierIdx(currentUnlock.previousTierIdx)
                                        }
                                        onUnlockWithGems={handleUnlockWithGems}
                                        onBuyMoreGems={() => router.push('/gems')}
                                    />

                                    {currentTierEntry.lessons.map((lesson, idx) => {
                                        const isLast = idx === currentTierEntry.lessons.length - 1;
                                        const isDone = !isTierLocked && completedIds.has(lesson.id);
                                        const isNext =
                                            !isTierLocked &&
                                            !isDone &&
                                            nextPlayableLesson?.id === lesson.id;

                                        const nodeBg = isTierLocked
                                            ? '#e2e8f0'
                                            : isDone
                                              ? SUCCESS_GREEN
                                              : isNext
                                                ? currentTierEntry.meta.accent
                                                : '#edf2f7';
                                        const nodeColor =
                                            isDone || isNext ? '#ffffff' : '#94a3b8';

                                        return (
                                            <Box
                                                key={lesson.id}
                                                sx={{
                                                    display: 'grid',
                                                    gridTemplateColumns: '56px minmax(0, 1fr)',
                                                    columnGap: { xs: 1.75, sm: 2.25 },
                                                    alignItems: 'stretch',
                                                }}
                                            >
                                                {/* Left Rail */}
                                                <Box
                                                    sx={{
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        alignItems: 'center',
                                                    }}
                                                >
                                                    <Box
                                                        sx={{
                                                            width: 2.5,
                                                            height: idx === 0 ? 10 : 14,
                                                            bgcolor:
                                                                idx === 0
                                                                    ? 'transparent'
                                                                    : isDone || isNext
                                                                      ? alpha(SUCCESS_GREEN, 0.55)
                                                                      : '#e2e8f0',
                                                        }}
                                                    />

                                                    <Box
                                                        sx={{
                                                            position: 'relative',
                                                            width: 50,
                                                            height: 50,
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
                                                                    inset: -7,
                                                                    borderRadius: '50%',
                                                                    border: `2.5px solid ${alpha(currentTierEntry.meta.accent, 0.45)}`,
                                                                    animation: `${pulseHalo} 2.2s ease-in-out infinite`,
                                                                    pointerEvents: 'none',
                                                                }}
                                                            />
                                                        )}

                                                        <Box
                                                            component="button"
                                                            type="button"
                                                            onClick={() => handleLessonClick(lesson)}
                                                            sx={{
                                                                position: 'relative',
                                                                width: 50,
                                                                height: 50,
                                                                p: 0,
                                                                borderRadius: '50%',
                                                                border: 'none',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                bgcolor: nodeBg,
                                                                color: nodeColor,
                                                                cursor: 'pointer',
                                                                boxShadow: isNext
                                                                    ? `0 6px 18px ${alpha(currentTierEntry.meta.accent, 0.34)}`
                                                                    : isDone
                                                                      ? '0 3px 0 #047857'
                                                                      : 'inset 0 0 0 1px #cbd5e1',
                                                            }}
                                                        >
                                                            {lesson.kind === 'boss' ? (
                                                                <EmojiEventsRoundedIcon sx={{ fontSize: 23 }} />
                                                            ) : (
                                                                <StarRoundedIcon sx={{ fontSize: 24 }} />
                                                            )}

                                                            {isDone && (
                                                                <Box
                                                                    sx={{
                                                                        position: 'absolute',
                                                                        bottom: -2,
                                                                        right: -2,
                                                                        width: 20,
                                                                        height: 20,
                                                                        borderRadius: '50%',
                                                                        bgcolor: SUCCESS_GREEN,
                                                                        color: '#ffffff',
                                                                        border: '2px solid #ffffff',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                    }}
                                                                >
                                                                    <CheckRoundedIcon sx={{ fontSize: 12 }} />
                                                                </Box>
                                                            )}

                                                            {isTierLocked && (
                                                                <Box
                                                                    sx={{
                                                                        position: 'absolute',
                                                                        bottom: -2,
                                                                        right: -2,
                                                                        width: 20,
                                                                        height: 20,
                                                                        borderRadius: '50%',
                                                                        bgcolor: '#64748b',
                                                                        color: '#ffffff',
                                                                        border: '2px solid #ffffff',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                    }}
                                                                >
                                                                    <LockRoundedIcon sx={{ fontSize: 11 }} />
                                                                </Box>
                                                            )}
                                                        </Box>
                                                    </Box>

                                                    {!isLast && (
                                                        <Box
                                                            sx={{
                                                                flex: 1,
                                                                minHeight: 16,
                                                                my: 0.5,
                                                                ...(isDone
                                                                    ? {
                                                                          width: 2.5,
                                                                          bgcolor: alpha(
                                                                              SUCCESS_GREEN,
                                                                              0.55
                                                                          ),
                                                                      }
                                                                    : {
                                                                          borderLeft:
                                                                              '2px dashed #cbd5e1',
                                                                      }),
                                                            }}
                                                        />
                                                    )}
                                                </Box>

                                                {/* Right Lesson Row Card */}
                                                {(() => {
                                                    const nonPlanSteps = (
                                                        lesson.walkthrough ?? []
                                                    ).filter((w) => !w.isPlanStep);
                                                    const previewFen =
                                                        nonPlanSteps[nonPlanSteps.length - 1]
                                                            ?.afterFen ??
                                                        lesson.steps[0]?.fen ??
                                                        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
                                                    const cleanSubtitle = lesson.subtitle
                                                        .replace(/\s*·\s*Moves?\s*[\d–-]+$/i, '')
                                                        .trim();
                                                    const isBossLesson = lesson.kind === 'boss';

                                                    return (
                                                <Box
                                                    onClick={() => handleLessonClick(lesson)}
                                                    sx={{
                                                        mb: isLast ? 0.5 : 1.75,
                                                        p: { xs: 1.5, sm: 2 },
                                                        borderRadius: 3,
                                                        border: isNext ? '1.5px solid' : '1px solid',
                                                        borderColor: isNext
                                                            ? alpha(currentTierEntry.meta.accent, 0.55)
                                                            : isDone
                                                              ? alpha(SUCCESS_GREEN, 0.25)
                                                              : '#e5e9f0',
                                                        background: isNext
                                                            ? `linear-gradient(135deg, ${alpha(currentTierEntry.meta.accent, 0.06)} 0%, #ffffff 70%)`
                                                            : isTierLocked
                                                              ? '#f8fafc'
                                                              : '#ffffff',
                                                        boxShadow: isNext
                                                            ? `0 10px 24px -12px ${alpha(currentTierEntry.meta.accent, 0.35)}`
                                                            : '0 2px 10px -4px rgba(15, 23, 42, 0.05)',
                                                        cursor: 'pointer',
                                                        opacity: isTierLocked ? 0.78 : 1,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        gap: { xs: 1.5, sm: 2 },
                                                        transition: 'all 160ms ease',
                                                        '&:hover': {
                                                            borderColor: isTierLocked
                                                                ? alpha(ACCENT_ORANGE, 0.45)
                                                                : currentTierEntry.meta.accent,
                                                            transform: 'translateY(-2px)',
                                                            boxShadow:
                                                                '0 12px 26px -12px rgba(15, 23, 42, 0.14)',
                                                        },
                                                    }}
                                                >
                                                    <Stack
                                                        direction="row"
                                                        alignItems="center"
                                                        spacing={{ xs: 1.5, sm: 2 }}
                                                        sx={{ minWidth: 0, flex: 1 }}
                                                    >
                                                        {/* Live Position Thumbnail */}
                                                        <Box
                                                            sx={{
                                                                display: { xs: 'none', sm: 'block' },
                                                                flexShrink: 0,
                                                                borderRadius: 2,
                                                                overflow: 'hidden',
                                                                boxShadow: '0 4px 12px -4px rgba(15, 23, 42, 0.18)',
                                                            }}
                                                        >
                                                            <MiniChessBoard
                                                                fen={previewFen}
                                                                orientation={color}
                                                                boardTheme="emerald"
                                                                size={66}
                                                                borderRadius={1.5}
                                                            />
                                                        </Box>

                                                        <Box sx={{ minWidth: 0, flex: 1 }}>
                                                            <Stack
                                                                direction="row"
                                                                alignItems="center"
                                                                spacing={0.85}
                                                                flexWrap="wrap"
                                                                useFlexGap
                                                            >
                                                                {isNext && (
                                                                    <Box
                                                                        component="span"
                                                                        sx={{
                                                                            px: 0.9,
                                                                            py: 0.2,
                                                                            borderRadius: 999,
                                                                            fontSize: '0.64rem',
                                                                            fontWeight: 800,
                                                                            letterSpacing: '0.06em',
                                                                            textTransform: 'uppercase',
                                                                            bgcolor: currentTierEntry.meta.accent,
                                                                            color: '#ffffff',
                                                                        }}
                                                                    >
                                                                        Up Next
                                                                    </Box>
                                                                )}
                                                                {isBossLesson && !isNext && (
                                                                    <Chip
                                                                        size="small"
                                                                        label="Boss Challenge"
                                                                        sx={{
                                                                            height: 19,
                                                                            fontSize: '0.64rem',
                                                                            fontWeight: 800,
                                                                            bgcolor: alpha('#7c3aed', 0.1),
                                                                            color: '#6d28d9',
                                                                        }}
                                                                    />
                                                                )}
                                                                <Typography
                                                                    variant="subtitle2"
                                                                    sx={{
                                                                        fontWeight: 800,
                                                                        fontSize: '0.96rem',
                                                                        color: isTierLocked
                                                                            ? '#475569'
                                                                            : '#0f172a',
                                                                    }}
                                                                >
                                                                    {lesson.title}
                                                                </Typography>
                                                            </Stack>

                                                            <Typography
                                                                variant="body2"
                                                                sx={{
                                                                    color: '#64748b',
                                                                    fontSize: '0.82rem',
                                                                    mt: 0.35,
                                                                    lineHeight: 1.4,
                                                                }}
                                                            >
                                                                {cleanSubtitle}
                                                            </Typography>

                                                            <Stack
                                                                direction="row"
                                                                alignItems="center"
                                                                spacing={1}
                                                                mt={0.85}
                                                            >
                                                                <Typography
                                                                    variant="caption"
                                                                    sx={{ fontWeight: 700, color: '#64748b' }}
                                                                >
                                                                    {lesson.steps.length} moves
                                                                </Typography>
                                                                {!isDone && (
                                                                    <Chip
                                                                        size="small"
                                                                        icon={<MuleGemIcon size={15} sx={{ ml: 0.5 }} />}
                                                                        label={`+${lesson.xpReward} Gems`}
                                                                        sx={{
                                                                            height: 21,
                                                                            fontSize: '0.68rem',
                                                                            fontWeight: 800,
                                                                            bgcolor: '#f0f9ff',
                                                                            color: '#0369a1',
                                                                            border: '1px solid #bae6fd',
                                                                        }}
                                                                    />
                                                                )}
                                                            </Stack>
                                                        </Box>
                                                    </Stack>

                                                    {isTierLocked ? (
                                                        <Chip
                                                            size="small"
                                                            icon={
                                                                <LockRoundedIcon
                                                                    sx={{
                                                                        fontSize: '13px !important',
                                                                        color: `${currentUnlock.needsPro ? ACCENT_ORANGE : '#0369a1'} !important`,
                                                                    }}
                                                                />
                                                            }
                                                            label={
                                                                currentUnlock.needsPro
                                                                    ? 'PRO'
                                                                    : `${currentUnlock.missingGems} Gems`
                                                            }
                                                            sx={{
                                                                fontWeight: 800,
                                                                fontSize: '0.7rem',
                                                                bgcolor: currentUnlock.needsPro
                                                                    ? '#fff7ed'
                                                                    : '#f0f9ff',
                                                                color: currentUnlock.needsPro
                                                                    ? ACCENT_ORANGE
                                                                    : '#0369a1',
                                                                border: '1px solid',
                                                                borderColor: currentUnlock.needsPro
                                                                    ? '#fed7aa'
                                                                    : '#bae6fd',
                                                                flexShrink: 0,
                                                            }}
                                                        />
                                                    ) : isDone ? (
                                                        <Chip
                                                            size="small"
                                                            icon={
                                                                <ReplayRoundedIcon
                                                                    sx={{
                                                                        fontSize: '14px !important',
                                                                        color: `${SUCCESS_GREEN} !important`,
                                                                    }}
                                                                />
                                                            }
                                                            label="Review"
                                                            sx={{
                                                                height: 30,
                                                                px: 0.5,
                                                                fontWeight: 800,
                                                                fontSize: '0.74rem',
                                                                bgcolor: '#ecfdf5',
                                                                color: '#047857',
                                                                border: '1px solid #a7f3d0',
                                                                flexShrink: 0,
                                                            }}
                                                        />
                                                    ) : (
                                                        <Button
                                                            size="small"
                                                            variant={isNext ? 'contained' : 'outlined'}
                                                            endIcon={
                                                                <PlayArrowRoundedIcon sx={{ fontSize: 16 }} />
                                                            }
                                                            sx={{
                                                                flexShrink: 0,
                                                                px: 2,
                                                                py: 0.75,
                                                                borderRadius: 999,
                                                                textTransform: 'none',
                                                                fontWeight: 800,
                                                                ...(isNext
                                                                    ? {
                                                                          bgcolor:
                                                                              currentTierEntry.meta
                                                                                  .accent,
                                                                          boxShadow: `0 6px 14px -4px ${alpha(currentTierEntry.meta.accent, 0.5)}`,
                                                                          '&:hover': {
                                                                              bgcolor:
                                                                                  currentTierEntry
                                                                                      .meta.accent,
                                                                              filter: 'brightness(0.92)',
                                                                          },
                                                                      }
                                                                    : {
                                                                          borderColor: '#cbd5e1',
                                                                          color: '#334155',
                                                                      }),
                                                            }}
                                                        >
                                                            {isNext ? 'Start' : 'Play'}
                                                        </Button>
                                                    )}
                                                </Box>
                                                    );
                                                })()}
                                            </Box>
                                        );
                                    })}
                                </Box>
                            </Paper>
                        </Box>

                        {/* RIGHT SIDEBAR: Tier Goal + Training CTA */}
                        <Stack spacing={2.5} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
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
                                    Goal: Discover {totalPositionsInTier} positions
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
                                        {discoveredPositions}/{totalPositionsInTier}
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

                            <Stack spacing={1} alignItems="center">
                                <Button
                                    fullWidth
                                    variant="contained"
                                    size="large"
                                    startIcon={
                                        currentUnlock.needsGems && !currentUnlock.needsPro ? (
                                            <MuleGemIcon size={18} />
                                        ) : undefined
                                    }
                                    endIcon={
                                        currentUnlock.needsPro ? (
                                            <LockOpenRoundedIcon />
                                        ) : currentUnlock.needsGems ? undefined : (
                                            <ArrowForwardRoundedIcon />
                                        )
                                    }
                                    onClick={() => {
                                        if (currentUnlock.needsPro) {
                                            setUpgradeOpen(true);
                                        } else if (currentUnlock.needsGems) {
                                            if (walletGems >= currentUnlock.missingGems) {
                                                handleUnlockWithGems();
                                            } else {
                                                setTierIdx(currentUnlock.previousTierIdx);
                                            }
                                        } else if (nextPlayableLesson) {
                                            handleLessonClick(nextPlayableLesson);
                                        }
                                    }}
                                    sx={{
                                        py: 1.2,
                                        borderRadius: 2.25,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        bgcolor:
                                            currentUnlock.needsGems && !currentUnlock.needsPro
                                                ? BRAND_BLUE
                                                : ACCENT_ORANGE,
                                        '&:hover': {
                                            bgcolor:
                                                currentUnlock.needsGems && !currentUnlock.needsPro
                                                    ? '#124578'
                                                    : '#c2410c',
                                        },
                                    }}
                                >
                                    {currentUnlock.needsPro
                                        ? 'Unlock All-Access Pro'
                                        : currentUnlock.needsGems
                                          ? walletGems >= currentUnlock.missingGems
                                              ? `Unlock (${currentUnlock.missingGems} Gems)`
                                              : `Earn Gems in ${currentUnlock.previousTierName}`
                                          : 'Start Training'}
                                </Button>

                                {completedIds.size > 0 && (
                                    <Button
                                        fullWidth
                                        size="small"
                                        startIcon={<ReplayRoundedIcon sx={{ fontSize: 15 }} />}
                                        onClick={handleResetProgress}
                                        sx={{
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            color: '#64748b',
                                        }}
                                    >
                                        Reset Progress
                                    </Button>
                                )}
                            </Stack>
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
                                        : `No games recorded in ${course.topicName} yet`}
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
