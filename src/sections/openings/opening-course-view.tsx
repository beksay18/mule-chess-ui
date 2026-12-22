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
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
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
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';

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
import {
    OPENING_TIERS,
    type OpeningLessonItem,
    buildOpeningCoursePlan,
    loadCompletedOpeningLessons,
    saveCompletedOpeningLessons,
    loadBossDefeatedOpeningLessons,
} from 'src/utils/opening-curriculum';
import { getMcoEvalLabel } from 'src/utils/opening-repertoire-book';
import { getEvalBadgeColors, OpeningBookExplorer } from './opening-book-explorer';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';

const pulseHalo = keyframes`
    0%, 100% { transform: scale(0.95); opacity: 0.72; }
    50% { transform: scale(1.09); opacity: 0.25; }
`;

type CourseTab = 'course' | 'weak' | 'variations';

type OpeningCourseViewProps = {
    color: PieceColor;
    openingName: string;
};

export function OpeningCourseView({ color, openingName }: OpeningCourseViewProps) {
    const router = useRouter();
    const [searchParams] = useSearchParams();
    const user = getCurrentUser();
    const { analysis, loading, error } = useChessComData();

    const tierParam = searchParams.get('tier');
    const [activeTab, setActiveTab] = useState<CourseTab>('course');
    const [tierIdx, setTierIdx] = useState(() => {
        if (!tierParam) return 0;
        const idx = OPENING_TIERS.findIndex((t) => t.id === tierParam);
        return idx >= 0 ? idx : 0;
    });

    useEffect(() => {
        if (!tierParam) return;
        const idx = OPENING_TIERS.findIndex((t) => t.id === tierParam);
        if (idx >= 0) setTierIdx(idx);
    }, [tierParam]);
    const [isPro, setIsPro] = useState<boolean>(() => isUserProSubscribed());
    const [upgradeOpen, setUpgradeOpen] = useState(false);
    const [reviewGame, setReviewGame] = useState<AnalyzedGame | null>(null);
    const [roadmap, setRoadmap] = useState<FoundationRoadmapResponse | null>(null);

    const courseKey = `opening:${color}:${openingName}`;
    const [completedIds, setCompletedIds] = useState<Set<string>>(() =>
        loadCompletedOpeningLessons(user?.userId, color, openingName)
    );
    const [bossDefeatedIds, setBossDefeatedIds] = useState<Set<string>>(() =>
        loadBossDefeatedOpeningLessons(user?.userId, color, openingName)
    );
    const [gemUnlockedTiers, setGemUnlockedTiers] = useState<Set<string>>(() =>
        loadGemUnlockedTiers(user?.userId, courseKey)
    );
    const [gemTick, setGemTick] = useState(0);

    useEffect(() => {
        setCompletedIds(loadCompletedOpeningLessons(user?.userId, color, openingName));
        setBossDefeatedIds(loadBossDefeatedOpeningLessons(user?.userId, color, openingName));
        setGemUnlockedTiers(loadGemUnlockedTiers(user?.userId, courseKey));
    }, [user?.userId, color, openingName, courseKey]);

    useEffect(() => {
        const syncPro = () => setIsPro(isUserProSubscribed());
        const syncGems = () => {
            setCompletedIds(loadCompletedOpeningLessons(user?.userId, color, openingName));
            setGemUnlockedTiers(loadGemUnlockedTiers(user?.userId, courseKey));
            setGemTick((t) => t + 1);
        };
        window.addEventListener('current-user-updated', syncPro);
        window.addEventListener('mule-gems-updated', syncGems);
        return () => {
            window.removeEventListener('current-user-updated', syncPro);
            window.removeEventListener('mule-gems-updated', syncGems);
        };
    }, [user?.userId, color, openingName, courseKey]);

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
        saveCompletedOpeningLessons(user?.userId, color, openingName, empty);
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
            `/openings/${color}/${encodeURIComponent(openingName)}/lesson/${encodeURIComponent(lesson.id)}`
        );
    };

    const handleTrainVariationFromBook = (variationName: string, lineIndex: number) => {
        const targetTierIdx = Math.min(OPENING_TIERS.length - 1, Math.floor(lineIndex / 4));
        const tierEntry = course.tiers[targetTierIdx] ?? course.tiers[0];
        const targetLesson =
            tierEntry.lessons.find((l) => l.title.startsWith(variationName)) ??
            tierEntry.lessons[lineIndex % tierEntry.lessons.length] ??
            tierEntry.lessons[0];

        const unlockState = getTierUnlockState(
            course.tiers,
            targetTierIdx,
            completedIds,
            isPro,
            gemUnlockedTiers
        );
        if (unlockState.needsPro) {
            setTierIdx(targetTierIdx);
            setActiveTab('course');
            setUpgradeOpen(true);
            return;
        }
        if (unlockState.needsGems) {
            setTierIdx(targetTierIdx);
            setActiveTab('course');
            toast.info(
                `Unlock ${unlockState.tierName} with ${unlockState.missingGems} Mule Gems to train "${variationName}".`
            );
            return;
        }
        if (targetLesson) {
            router.push(
                `/openings/${color}/${encodeURIComponent(openingName)}/lesson/${encodeURIComponent(targetLesson.id)}`
            );
        }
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
                                onClick={() => router.push(`/openings?color=${color}`)}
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
                                Openings
                            </Button>

                            <Box sx={{ minWidth: 0 }}>
                                <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
                                    <Typography
                                        variant="h5"
                                        noWrap
                                        sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}
                                    >
                                        {openingName}
                                    </Typography>
                                    <Chip
                                        size="small"
                                        label={color === 'w' ? 'As White' : 'As Black'}
                                        sx={{
                                            height: 22,
                                            fontWeight: 700,
                                            fontSize: '0.7rem',
                                            bgcolor: color === 'w' ? '#f1f5f9' : '#1e293b',
                                            color: color === 'w' ? '#334155' : '#ffffff',
                                        }}
                                    />
                                    {course.bookFamily && (
                                        <Chip
                                            size="small"
                                            label={`${course.bookFamily.ecoRange} · ${course.bookFamily.signatureMoves}`}
                                            sx={{
                                                height: 22,
                                                fontWeight: 700,
                                                fontSize: '0.7rem',
                                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                bgcolor: alpha(BRAND_BLUE, 0.08),
                                                color: BRAND_BLUE,
                                            }}
                                        />
                                    )}
                                    {course.totalGames > 0 && (
                                        <Chip
                                            size="small"
                                            label={`${course.winRate}% win · ${course.totalGames} games`}
                                            sx={{
                                                height: 22,
                                                fontWeight: 800,
                                                fontSize: '0.7rem',
                                                bgcolor:
                                                    course.winRate >= 52
                                                        ? '#ecfdf5'
                                                        : course.winRate < 45
                                                          ? '#fef2f2'
                                                          : '#fefce8',
                                                color:
                                                    course.winRate >= 52
                                                        ? SUCCESS_GREEN
                                                        : course.winRate < 45
                                                          ? LOSS_RED
                                                          : AMBER_XP,
                                            }}
                                        />
                                    )}
                                </Stack>
                            </Box>
                        </Stack>

                        {/* Course | Weak Lines | Variations Switcher */}
                        <Stack
                            direction="row"
                            spacing={0.5}
                            sx={{
                                p: 0.5,
                                borderRadius: 2.5,
                                bgcolor: '#f1f5f9',
                                border: '1px solid #e2e8f0',
                                flexShrink: 0,
                            }}
                        >
                            {(
                                [
                                    { key: 'course', label: 'Course' },
                                    {
                                        key: 'weak',
                                        label: `Weak Lines (${course.weakLines.length})`,
                                    },
                                    {
                                        key: 'variations',
                                        label: `Book Explorer (${course.bookLines.length})`,
                                    },
                                ] as Array<{ key: CourseTab; label: string }>
                            ).map((tab) => {
                                const active = activeTab === tab.key;
                                return (
                                    <Box
                                        key={tab.key}
                                        component="button"
                                        type="button"
                                        onClick={() => setActiveTab(tab.key)}
                                        sx={{
                                            px: 1.75,
                                            py: 0.7,
                                            borderRadius: 2,
                                            border: 'none',
                                            cursor: 'pointer',
                                            fontWeight: 700,
                                            fontSize: '0.8rem',
                                            bgcolor: active ? '#ffffff' : 'transparent',
                                            color: active ? '#0f172a' : '#64748b',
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

                {/* 10-Tier Mastery Ribbon (Starter Free -> Legend Pro) */}
                {activeTab === 'course' && (
                    <Box
                        sx={{
                            mb: 3,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            overflowX: 'auto',
                            pb: 0.75,
                            '&::-webkit-scrollbar': { height: 5 },
                        }}
                    >
                        {OPENING_TIERS.map((tier, idx) => {
                            const selected = idx === tierIdx;
                            const tierUnlock = getTierUnlockState(
                                course.tiers,
                                idx,
                                completedIds,
                                isPro,
                                gemUnlockedTiers
                            );
                            const locked = tierUnlock.isLocked;
                            const tierLessons = course.tiers[idx]?.lessons ?? [];
                            const tierDone =
                                !locked &&
                                tierLessons.length > 0 &&
                                tierLessons.every((l) => completedIds.has(l.id));

                            return (
                                <Box
                                    key={tier.id}
                                    component="button"
                                    type="button"
                                    onClick={() => setTierIdx(idx)}
                                    sx={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 0.85,
                                        px: 1.6,
                                        py: 0.9,
                                        borderRadius: 2.25,
                                        border: '1px solid',
                                        borderColor: selected ? tier.accent : '#e2e8f0',
                                        bgcolor: selected ? tier.accent : '#ffffff',
                                        color: selected ? '#ffffff' : locked ? '#64748b' : '#0f172a',
                                        fontWeight: 800,
                                        fontSize: '0.78rem',
                                        whiteSpace: 'nowrap',
                                        cursor: 'pointer',
                                        boxShadow: selected
                                            ? `0 6px 16px ${alpha(tier.accent, 0.28)}`
                                            : '0 1px 3px rgba(15, 23, 42, 0.04)',
                                        transition: 'all 150ms ease',
                                        '&:hover': {
                                            borderColor: tier.accent,
                                        },
                                    }}
                                >
                                    {tierDone ? (
                                        <CheckRoundedIcon sx={{ fontSize: 15 }} />
                                    ) : locked ? (
                                        <LockRoundedIcon sx={{ fontSize: 13, opacity: 0.8 }} />
                                    ) : (
                                        <StarRoundedIcon sx={{ fontSize: 15 }} />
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
                                                py: 0.15,
                                                borderRadius: 1,
                                                fontSize: '0.64rem',
                                                fontWeight: 800,
                                                bgcolor: selected
                                                    ? alpha('#ffffff', 0.22)
                                                    : '#f0f9ff',
                                                color: selected ? '#ffffff' : '#0369a1',
                                            }}
                                        >
                                            <MuleGemIcon size={15} />
                                            {tierUnlock.requiredGems}
                                        </Box>
                                    )}
                                    {!isPro && (
                                        <Box
                                            component="span"
                                            sx={{
                                                px: 0.7,
                                                py: 0.15,
                                                borderRadius: 1,
                                                fontSize: '0.62rem',
                                                fontWeight: 800,
                                                letterSpacing: '0.04em',
                                                bgcolor: selected
                                                    ? alpha('#ffffff', 0.22)
                                                    : tier.isPro
                                                      ? alpha(ACCENT_ORANGE, 0.12)
                                                      : '#ecfdf5',
                                                color: selected
                                                    ? '#ffffff'
                                                    : tier.isPro
                                                      ? ACCENT_ORANGE
                                                      : SUCCESS_GREEN,
                                            }}
                                        >
                                            {tier.isPro ? 'PRO' : 'FREE'}
                                        </Box>
                                    )}
                                </Box>
                            );
                        })}
                    </Box>
                )}

                {loading && !analysis && (
                    <Box sx={{ py: 12, textAlign: 'center' }}>
                        <CircularProgress sx={{ color: BRAND_BLUE }} />
                    </Box>
                )}

                {!loading && error && (
                    <Alert severity="error" sx={{ mb: 3, borderRadius: 2.5 }}>
                        {error}
                    </Alert>
                )}

                {/* Main Two-Column Course Layout */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 320px' },
                        gap: { xs: 3, lg: 3.5 },
                        alignItems: 'start',
                    }}
                >
                    {/* LEFT / MAIN COLUMN */}
                    <Box sx={{ minWidth: 0 }}>
                        {activeTab === 'course' && (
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
                                {/* Tier Banner Header (Unlocked Orange/Accent vs Locked Dark Slate + PRO badge) */}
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
                                                    letterSpacing: '0.09em',
                                                    textTransform: 'uppercase',
                                                    color: alpha('#ffffff', 0.8),
                                                }}
                                            >
                                                {currentTierEntry.meta.name} ·{' '}
                                                {currentTierEntry.meta.tagline}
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
                                                    color: alpha('#ffffff', 0.86),
                                                    mt: 0.65,
                                                    maxWidth: 560,
                                                }}
                                            >
                                                {course.personalizedNote}
                                            </Typography>
                                            {(course.bookFamily?.mcoRef || course.bookFamily?.bcoRef) && (
                                                <Stack
                                                    direction="row"
                                                    spacing={0.75}
                                                    flexWrap="wrap"
                                                    useFlexGap
                                                    sx={{ mt: 1.15 }}
                                                >
                                                    {course.bookFamily.mcoRef && (
                                                        <Chip
                                                            size="small"
                                                            icon={
                                                                <AutoStoriesOutlinedIcon
                                                                    sx={{
                                                                        fontSize: '13px !important',
                                                                        color: '#ffffff !important',
                                                                    }}
                                                                />
                                                            }
                                                            label={course.bookFamily.mcoRef}
                                                            sx={{
                                                                height: 22,
                                                                fontSize: '0.67rem',
                                                                fontWeight: 700,
                                                                bgcolor: alpha('#ffffff', 0.16),
                                                                color: '#ffffff',
                                                                border: `1px solid ${alpha('#ffffff', 0.28)}`,
                                                            }}
                                                        />
                                                    )}
                                                    {course.bookFamily.bcoRef && (
                                                        <Chip
                                                            size="small"
                                                            icon={
                                                                <AutoStoriesOutlinedIcon
                                                                    sx={{
                                                                        fontSize: '13px !important',
                                                                        color: '#ffffff !important',
                                                                    }}
                                                                />
                                                            }
                                                            label={course.bookFamily.bcoRef}
                                                            sx={{
                                                                height: 22,
                                                                fontSize: '0.67rem',
                                                                fontWeight: 700,
                                                                bgcolor: alpha('#ffffff', 0.16),
                                                                color: '#ffffff',
                                                                border: `1px solid ${alpha('#ffffff', 0.28)}`,
                                                            }}
                                                        />
                                                    )}
                                                </Stack>
                                            )}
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

                                    <LinearProgress
                                        variant="determinate"
                                        value={isTierLocked ? 0 : tierPct}
                                        sx={{
                                            mt: 2.25,
                                            height: 6,
                                            borderRadius: 999,
                                            bgcolor: alpha('#ffffff', 0.2),
                                            '& .MuiLinearProgress-bar': {
                                                borderRadius: 999,
                                                bgcolor: '#ffffff',
                                            },
                                        }}
                                    />
                                </Box>

                                {/* Individual Lessons Track for This Category */}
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
                                                                      ? `0 3px 0 #047857`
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
                                                <Box
                                                    onClick={() => handleLessonClick(lesson)}
                                                    sx={{
                                                        mb: isLast ? 0.5 : 1.75,
                                                        px: { xs: 1.75, sm: 2.25 },
                                                        py: isNext ? 2 : 1.5,
                                                        borderRadius: 2.5,
                                                        border: '1px solid',
                                                        borderColor: isNext
                                                            ? alpha(currentTierEntry.meta.accent, 0.45)
                                                            : '#e5e9f0',
                                                        bgcolor: isNext
                                                            ? alpha(currentTierEntry.meta.accent, 0.04)
                                                            : isTierLocked
                                                              ? '#f8fafc'
                                                              : '#ffffff',
                                                        cursor: 'pointer',
                                                        opacity: isTierLocked ? 0.8 : 1,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        gap: 2,
                                                        transition: 'all 150ms ease',
                                                        '&:hover': {
                                                            borderColor: isTierLocked
                                                                ? alpha(ACCENT_ORANGE, 0.45)
                                                                : currentTierEntry.meta.accent,
                                                            transform: 'translateX(2px)',
                                                        },
                                                    }}
                                                >
                                                    <Box sx={{ minWidth: 0 }}>
                                                        <Stack
                                                            direction="row"
                                                            alignItems="center"
                                                            spacing={1}
                                                            flexWrap="wrap"
                                                            useFlexGap
                                                        >
                                                            {isNext && (
                                                                <Box
                                                                    component="span"
                                                                    sx={{
                                                                        px: 0.9,
                                                                        py: 0.15,
                                                                        borderRadius: 1,
                                                                        fontSize: '0.66rem',
                                                                        fontWeight: 800,
                                                                        letterSpacing: '0.06em',
                                                                        textTransform: 'uppercase',
                                                                        bgcolor: alpha(
                                                                            currentTierEntry.meta
                                                                                .accent,
                                                                            0.15
                                                                        ),
                                                                        color: currentTierEntry.meta
                                                                            .accent,
                                                                    }}
                                                                >
                                                                    Up Next
                                                                </Box>
                                                            )}
                                                            {!isTierLocked && bossDefeatedIds.has(lesson.id) && (
                                                                <Chip
                                                                    size="small"
                                                                    icon={
                                                                        <ShieldRoundedIcon
                                                                            sx={{
                                                                                fontSize: '12px !important',
                                                                                color: '#7c3aed !important',
                                                                            }}
                                                                        />
                                                                    }
                                                                    label="Boss Defeated"
                                                                    sx={{
                                                                        height: 20,
                                                                        fontSize: '0.65rem',
                                                                        fontWeight: 800,
                                                                        bgcolor: alpha('#7c3aed', 0.12),
                                                                        color: '#6d28d9',
                                                                    }}
                                                                />
                                                            )}
                                                            <Typography
                                                                variant="subtitle2"
                                                                sx={{
                                                                    fontWeight: 800,
                                                                    color: isTierLocked
                                                                        ? '#475569'
                                                                        : '#0f172a',
                                                                }}
                                                            >
                                                                {lesson.title}
                                                            </Typography>
                                                        </Stack>

                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                color: '#64748b',
                                                                display: 'block',
                                                                mt: 0.35,
                                                            }}
                                                        >
                                                            {lesson.subtitle}
                                                        </Typography>

                                                        <Stack
                                                            direction="row"
                                                            alignItems="center"
                                                            spacing={0.85}
                                                            flexWrap="wrap"
                                                            useFlexGap
                                                            mt={0.6}
                                                        >
                                                            <Typography
                                                                variant="caption"
                                                                sx={{ fontWeight: 700, color: '#64748b' }}
                                                            >
                                                                {lesson.steps.length} positions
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
                                                                        height: 19,
                                                                        fontSize: '0.64rem',
                                                                        fontWeight: 800,
                                                                        bgcolor:
                                                                            lesson.bookSource === 'BCO'
                                                                                ? '#f5f3ff'
                                                                                : alpha(BRAND_BLUE, 0.08),
                                                                        color:
                                                                            lesson.bookSource === 'BCO'
                                                                                ? '#6d28d9'
                                                                                : BRAND_BLUE,
                                                                        border: '1px solid',
                                                                        borderColor:
                                                                            lesson.bookSource === 'BCO'
                                                                                ? '#ddd6fe'
                                                                                : alpha(BRAND_BLUE, 0.2),
                                                                    }}
                                                                />
                                                            )}
                                                            {lesson.eco && (
                                                                <Chip
                                                                    size="small"
                                                                    label={lesson.eco}
                                                                    sx={{
                                                                        height: 19,
                                                                        fontSize: '0.65rem',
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
                                                                    <Chip
                                                                        size="small"
                                                                        label={`${lesson.mcoEval} ${getMcoEvalLabel(lesson.mcoEval)}`}
                                                                        sx={{
                                                                            height: 19,
                                                                            fontSize: '0.65rem',
                                                                            fontWeight: 700,
                                                                            bgcolor: es.bg,
                                                                            color: es.color,
                                                                            border: `1px solid ${es.border}`,
                                                                        }}
                                                                    />
                                                                );
                                                            })()}
                                                            {!isDone && (
                                                                <>
                                                                    <Box
                                                                        component="span"
                                                                        sx={{
                                                                            width: 3,
                                                                            height: 3,
                                                                            borderRadius: '50%',
                                                                            bgcolor: '#cbd5e1',
                                                                        }}
                                                                    />
                                                                    <Stack
                                                                        direction="row"
                                                                        alignItems="center"
                                                                        spacing={0.25}
                                                                    >
                                                                        <MuleGemIcon size={18} />
                                                                        <Typography
                                                                            variant="caption"
                                                                            sx={{ fontWeight: 700, color: '#0369a1' }}
                                                                        >
                                                                            +{lesson.xpReward} Gems
                                                                        </Typography>
                                                                    </Stack>
                                                                </>
                                                            )}
                                                        </Stack>
                                                    </Box>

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
                                                                fontWeight: 700,
                                                                fontSize: '0.72rem',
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
                                                                px: 1.75,
                                                                borderRadius: 2,
                                                                textTransform: 'none',
                                                                fontWeight: 800,
                                                                ...(isNext
                                                                    ? {
                                                                          bgcolor:
                                                                              currentTierEntry.meta
                                                                                  .accent,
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
                                                            Start
                                                        </Button>
                                                    )}
                                                </Box>
                                            </Box>
                                        );
                                    })}
                                </Box>
                            </Paper>
                        )}

                        {activeTab === 'course' && course.bookFamily && (
                            <Paper
                                elevation={0}
                                sx={{
                                    mt: 2.5,
                                    p: { xs: 2, sm: 2.5 },
                                    borderRadius: 3.5,
                                    bgcolor: '#ffffff',
                                    border: '1px solid #e5e9f0',
                                    boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.05)',
                                }}
                            >
                                <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.75} flexWrap="wrap" gap={1}>
                                    <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap>
                                        <AutoStoriesOutlinedIcon sx={{ fontSize: 19, color: BRAND_BLUE }} />
                                        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                            Book Strategic Blueprint · {course.bookFamily.name}
                                        </Typography>
                                        {course.bookFamily.mcoRef && (
                                            <Chip
                                                size="small"
                                                label={course.bookFamily.mcoRef}
                                                sx={{
                                                    height: 20,
                                                    fontSize: '0.64rem',
                                                    fontWeight: 800,
                                                    bgcolor: alpha(BRAND_BLUE, 0.08),
                                                    color: BRAND_BLUE,
                                                }}
                                            />
                                        )}
                                        {course.bookFamily.bcoRef && (
                                            <Chip
                                                size="small"
                                                label={course.bookFamily.bcoRef}
                                                sx={{
                                                    height: 20,
                                                    fontSize: '0.64rem',
                                                    fontWeight: 800,
                                                    bgcolor: '#f5f3ff',
                                                    color: '#6d28d9',
                                                }}
                                            />
                                        )}
                                    </Stack>
                                    <Button
                                        size="small"
                                        onClick={() => setActiveTab('variations')}
                                        sx={{
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.76rem',
                                            color: BRAND_BLUE,
                                        }}
                                    >
                                        Open Interactive Tree →
                                    </Button>
                                </Stack>

                                <Box
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                                        gap: 1.5,
                                        mb: 1.5,
                                    }}
                                >
                                    <Box
                                        sx={{
                                            p: 1.5,
                                            borderRadius: 2.25,
                                            bgcolor: '#f8fafc',
                                            border: '1px solid #e2e8f0',
                                        }}
                                    >
                                        <Typography variant="caption" sx={{ fontWeight: 800, color: '#0f172a', display: 'block', mb: 0.4 }}>
                                            ⬜ White’s Core Plan
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: '#475569', lineHeight: 1.5 }}>
                                            {course.bookFamily.whitePlan}
                                        </Typography>
                                    </Box>
                                    <Box
                                        sx={{
                                            p: 1.5,
                                            borderRadius: 2.25,
                                            bgcolor: '#f8fafc',
                                            border: '1px solid #e2e8f0',
                                        }}
                                    >
                                        <Typography variant="caption" sx={{ fontWeight: 800, color: '#0f172a', display: 'block', mb: 0.4 }}>
                                            ⬛ Black’s Core Plan
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: '#475569', lineHeight: 1.5 }}>
                                            {course.bookFamily.blackPlan}
                                        </Typography>
                                    </Box>
                                </Box>

                                <Box
                                    sx={{
                                        p: 1.4,
                                        borderRadius: 2.25,
                                        bgcolor: '#fffbeb',
                                        border: '1px solid #fde68a',
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: 1,
                                    }}
                                >
                                    <WarningAmberRoundedIcon sx={{ fontSize: 18, color: AMBER_XP, mt: 0.15, flexShrink: 0 }} />
                                    <Box>
                                        <Typography variant="caption" sx={{ fontWeight: 800, color: '#92400e', display: 'block' }}>
                                            Typical Opening Trap to Watch
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: '#78350f', lineHeight: 1.45 }}>
                                            {course.bookFamily.typicalTrap}
                                        </Typography>
                                    </Box>
                                </Box>
                            </Paper>
                        )}

                        {activeTab === 'weak' && (
                            <Stack spacing={2}>
                                {course.weakLines.length === 0 ? (
                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p: 4,
                                            textAlign: 'center',
                                            borderRadius: 3.5,
                                            bgcolor: '#ffffff',
                                            border: '1px solid #e5e9f0',
                                        }}
                                    >
                                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                            No major weak sub-variations detected!
                                        </Typography>
                                        <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>
                                            Your score across all variations in the {openingName} is
                                            50% or higher.
                                        </Typography>
                                    </Paper>
                                ) : (
                                    course.weakLines.map((v) => (
                                        <Paper
                                            key={v.name}
                                            elevation={0}
                                            onClick={() => setReviewGame(v.sampleGame)}
                                            sx={{
                                                p: 2,
                                                borderRadius: 3,
                                                bgcolor: '#ffffff',
                                                border: '1px solid #fecaca',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 2,
                                                '&:hover': { bgcolor: '#fffafa' },
                                            }}
                                        >
                                            <MiniChessBoard
                                                fen={v.previewFen}
                                                orientation={color}
                                                boardTheme="walnut"
                                                size={80}
                                                borderRadius={1.75}
                                            />
                                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                                <Typography
                                                    variant="subtitle2"
                                                    sx={{ fontWeight: 800, color: '#0f172a' }}
                                                >
                                                    {v.name}
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: '#64748b' }}>
                                                    {v.games} games · {v.wins}W · {v.draws}D ·{' '}
                                                    {v.losses}L
                                                </Typography>
                                            </Box>
                                            <Chip
                                                size="small"
                                                label={`${v.winRate}% win`}
                                                sx={{
                                                    fontWeight: 800,
                                                    bgcolor: '#fef2f2',
                                                    color: LOSS_RED,
                                                }}
                                            />
                                        </Paper>
                                    ))
                                )}
                            </Stack>
                        )}

                        {activeTab === 'variations' && (
                            <Stack spacing={3}>
                                <OpeningBookExplorer
                                    openingName={openingName}
                                    color={color}
                                    bookLines={course.bookLines}
                                    onTrainVariation={handleTrainVariationFromBook}
                                />

                                {course.variations.length > 0 && (
                                    <Box>
                                        <Typography
                                            variant="subtitle2"
                                            sx={{ fontWeight: 800, color: '#0f172a', mb: 1.25 }}
                                        >
                                            Your Chess.com Sub-Variations ({course.variations.length})
                                        </Typography>
                                        <Box
                                            sx={{
                                                display: 'grid',
                                                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                                                gap: 2,
                                            }}
                                        >
                                            {course.variations.map((v) => (
                                                <Paper
                                                    key={v.name}
                                                    elevation={0}
                                                    onClick={() => setReviewGame(v.sampleGame)}
                                                    sx={{
                                                        p: 2,
                                                        borderRadius: 3,
                                                        bgcolor: '#ffffff',
                                                        border: '1px solid #e5e9f0',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 2,
                                                        '&:hover': { borderColor: alpha(BRAND_BLUE, 0.4) },
                                                    }}
                                                >
                                                    <MiniChessBoard
                                                        fen={v.previewFen}
                                                        orientation={color}
                                                        boardTheme="walnut"
                                                        size={76}
                                                        borderRadius={1.75}
                                                    />
                                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                                        <Typography
                                                            variant="subtitle2"
                                                            noWrap
                                                            title={v.name}
                                                            sx={{ fontWeight: 800, color: '#0f172a' }}
                                                        >
                                                            {v.name}
                                                        </Typography>
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                fontWeight: 800,
                                                                color:
                                                                    v.winRate >= 52
                                                                        ? SUCCESS_GREEN
                                                                        : v.winRate < 45
                                                                          ? LOSS_RED
                                                                          : AMBER_XP,
                                                                display: 'block',
                                                            }}
                                                        >
                                                            {v.winRate}% win · {v.games}{' '}
                                                            {v.games === 1 ? 'game' : 'games'}
                                                        </Typography>
                                                        <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                                                            {v.wins}W · {v.draws}D · {v.losses}L
                                                        </Typography>
                                                    </Box>
                                                </Paper>
                                            ))}
                                        </Box>
                                    </Box>
                                )}
                            </Stack>
                        )}
                    </Box>

                    {/* RIGHT STICKY SIDEBAR (Matching LotusChess Screenshots 2 & 3) */}
                    <Stack spacing={2.5} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
                        {/* Tier Progression & Goal Card */}
                        <Paper
                            elevation={0}
                            sx={{
                                p: 2.5,
                                borderRadius: 3.5,
                                bgcolor: '#ffffff',
                                border: '1px solid #e5e9f0',
                                boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.06)',
                            }}
                        >
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                mb={1.75}
                            >
                                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                    {currentTierEntry.meta.name}
                                </Typography>
                                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#94a3b8' }}>
                                    {nextTierEntry ? nextTierEntry.meta.name : 'Max Tier'}
                                </Typography>
                            </Stack>

                            {/* Shield Stepper Row */}
                            <Stack direction="row" alignItems="center" spacing={1} mb={2.25}>
                                <IconButton
                                    size="small"
                                    disabled={tierIdx === 0}
                                    onClick={() => setTierIdx((i) => Math.max(0, i - 1))}
                                    aria-label="Previous tier"
                                >
                                    <ChevronLeftRoundedIcon fontSize="small" />
                                </IconButton>

                                <Box
                                    sx={{
                                        width: 40,
                                        height: 40,
                                        borderRadius: 2.25,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        bgcolor: alpha(currentTierEntry.meta.accent, 0.14),
                                        color: currentTierEntry.meta.accent,
                                        border: `1.5px solid ${alpha(currentTierEntry.meta.accent, 0.4)}`,
                                    }}
                                >
                                    <ShieldRoundedIcon sx={{ fontSize: 22 }} />
                                </Box>

                                <Box sx={{ flex: 1 }}>
                                    <LinearProgress
                                        variant="determinate"
                                        value={isTierLocked ? 0 : tierPct}
                                        sx={{
                                            height: 6,
                                            borderRadius: 999,
                                            bgcolor: '#e2e8f0',
                                            '& .MuiLinearProgress-bar': {
                                                borderRadius: 999,
                                                bgcolor: currentTierEntry.meta.accent,
                                            },
                                        }}
                                    />
                                </Box>

                                <Box
                                    sx={{
                                        width: 40,
                                        height: 40,
                                        borderRadius: 2.25,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        bgcolor: '#f1f5f9',
                                        color: '#94a3b8',
                                        border: '1px solid #e2e8f0',
                                    }}
                                >
                                    <ShieldRoundedIcon sx={{ fontSize: 22 }} />
                                </Box>

                                <IconButton
                                    size="small"
                                    disabled={tierIdx >= OPENING_TIERS.length - 1}
                                    onClick={() =>
                                        setTierIdx((i) => Math.min(OPENING_TIERS.length - 1, i + 1))
                                    }
                                    aria-label="Next tier"
                                >
                                    <ChevronRightRoundedIcon fontSize="small" />
                                </IconButton>
                            </Stack>

                            {/* Goal Progress */}
                            <Box sx={{ pt: 1.75, borderTop: '1px solid #f1f5f9' }}>
                                <Typography
                                    variant="caption"
                                    sx={{ fontWeight: 700, color: '#94a3b8', display: 'block', mb: 1 }}
                                >
                                    Goal
                                </Typography>
                                <Stack direction="row" alignItems="center" spacing={1.5}>
                                    <Box
                                        sx={{
                                            width: 36,
                                            height: 36,
                                            borderRadius: 2,
                                            bgcolor: '#f8fafc',
                                            border: '1px solid #e2e8f0',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: currentTierEntry.meta.accent,
                                        }}
                                    >
                                        <EmojiEventsRoundedIcon sx={{ fontSize: 20 }} />
                                    </Box>
                                    <Box sx={{ flex: 1 }}>
                                        <Stack direction="row" justifyContent="space-between" mb={0.5}>
                                            <Typography
                                                variant="caption"
                                                sx={{ fontWeight: 700, color: '#334155' }}
                                            >
                                                Discover {totalPositionsInTier} positions
                                            </Typography>
                                            <Typography
                                                variant="caption"
                                                sx={{ fontWeight: 800, color: '#64748b' }}
                                            >
                                                {discoveredPositions}/{totalPositionsInTier}
                                            </Typography>
                                        </Stack>
                                        <LinearProgress
                                            variant="determinate"
                                            value={isTierLocked ? 0 : tierPct}
                                            sx={{
                                                height: 6,
                                                borderRadius: 999,
                                                bgcolor: '#eef2f7',
                                                '& .MuiLinearProgress-bar': {
                                                    borderRadius: 999,
                                                    bgcolor: SUCCESS_GREEN,
                                                },
                                            }}
                                        />
                                    </Box>
                                </Stack>
                            </Box>
                        </Paper>

                        {/* Primary Training / Unlock CTA */}
                        <Stack spacing={1} alignItems="center">
                            {currentUnlock.needsPro ? (
                                <Button
                                    fullWidth
                                    size="large"
                                    variant="contained"
                                    startIcon={<LockOpenRoundedIcon />}
                                    onClick={() => setUpgradeOpen(true)}
                                    sx={{
                                        py: 1.35,
                                        borderRadius: 2.5,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        fontSize: '0.95rem',
                                        bgcolor: ACCENT_ORANGE,
                                        boxShadow: `0 10px 22px -8px ${alpha(ACCENT_ORANGE, 0.5)}`,
                                        '&:hover': { bgcolor: '#c2410c' },
                                    }}
                                >
                                    Unlock Pro · $5.99/mo
                                </Button>
                            ) : currentUnlock.needsGems ? (
                                <Button
                                    fullWidth
                                    size="large"
                                    variant="contained"
                                    startIcon={<MuleGemIcon size={18} />}
                                    onClick={
                                        walletGems >= currentUnlock.missingGems
                                            ? handleUnlockWithGems
                                            : () => setTierIdx(currentUnlock.previousTierIdx)
                                    }
                                    sx={{
                                        py: 1.35,
                                        borderRadius: 2.5,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        fontSize: '0.92rem',
                                        bgcolor: BRAND_BLUE,
                                        boxShadow: `0 10px 22px -8px ${alpha(BRAND_BLUE, 0.45)}`,
                                        '&:hover': { bgcolor: '#124578' },
                                    }}
                                >
                                    {walletGems >= currentUnlock.missingGems
                                        ? `Unlock (${currentUnlock.missingGems} Gems)`
                                        : `Earn Gems in ${currentUnlock.previousTierName}`}
                                </Button>
                            ) : (
                                <Button
                                    fullWidth
                                    size="large"
                                    variant="contained"
                                    endIcon={<ArrowForwardRoundedIcon />}
                                    onClick={() =>
                                        nextPlayableLesson && handleLessonClick(nextPlayableLesson)
                                    }
                                    sx={{
                                        py: 1.35,
                                        borderRadius: 2.5,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        fontSize: '0.95rem',
                                        bgcolor: ACCENT_ORANGE,
                                        boxShadow: `0 10px 22px -8px ${alpha(ACCENT_ORANGE, 0.5)}`,
                                        '&:hover': { bgcolor: '#c2410c' },
                                    }}
                                >
                                    Start Training
                                </Button>
                            )}

                            {completedIds.size > 0 && (
                                <Button
                                    size="small"
                                    onClick={handleResetProgress}
                                    sx={{
                                        textTransform: 'none',
                                        fontWeight: 600,
                                        color: '#94a3b8',
                                        fontSize: '0.78rem',
                                        '&:hover': { color: '#475569' },
                                    }}
                                >
                                    Reset Progress
                                </Button>
                            )}
                        </Stack>
                    </Stack>
                </Box>
            </Box>

            <ProSubscriptionDialog
                open={upgradeOpen}
                onClose={() => setUpgradeOpen(false)}
                highlightTierName={currentTierEntry.meta.name}
                openingName={openingName}
                onUpgraded={() => setIsPro(true)}
            />

            <GameReviewDialog game={reviewGame} onClose={() => setReviewGame(null)} />
        </DashboardContent>
    );
}
