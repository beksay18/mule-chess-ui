import { useMemo, useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import ExtensionRoundedIcon from '@mui/icons-material/ExtensionRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';

import {
    getAdminMemberAchievements,
    type AdminMemberAchievementsResponse,
} from 'src/api/admin';
import { MuleGemIcon } from 'src/components/gem';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#10b981';
const PRO_ORANGE = '#ea580c';
const GOLD_AMBER = '#f59e0b';
const BOSS_PURPLE = '#7c3aed';
const CHESS_COM_GREEN = '#5d9948';

type CourseFilter = 'all' | 'opening' | 'middlegame' | 'endgame';

function initialsOf(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return (name || 'MC').slice(0, 2).toUpperCase();
}

function formatDate(ts: number | null | undefined): string {
    if (!ts) return '—';
    return dayjs(ts).format('MMM D, YYYY');
}

function formatTierName(tierId: string | null | undefined): string {
    if (!tierId) return 'Starter';
    return tierId.charAt(0).toUpperCase() + tierId.slice(1).toLowerCase();
}

export function PlayerAchievementsView() {
    const { userId } = useParams();
    const [searchParams] = useSearchParams();
    const router = useRouter();

    const parsedId = Number(userId);
    const isValidId = Number.isInteger(parsedId) && parsedId > 0;

    const [data, setData] = useState<AdminMemberAchievementsResponse | null>(null);
    const [loading, setLoading] = useState(isValidId);
    const [error, setError] = useState(isValidId ? '' : 'Invalid player ID.');
    const [courseFilter, setCourseFilter] = useState<CourseFilter>('all');

    const loadAchievements = useCallback(async () => {
        if (!isValidId) {
            setData(null);
            setLoading(false);
            setError('Invalid player ID.');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const res = await getAdminMemberAchievements(parsedId);
            setData(res);
        } catch {
            setError('Could not load player achievements. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [isValidId, parsedId]);

    useEffect(() => {
        void loadAchievements();
    }, [loadAchievements]);

    const player = data?.player;
    const overview = data?.overview;
    const isPro = player?.subscriptionPlan === 'PRO';

    const from = searchParams.get('from');
    const backTarget =
        from === 'dashboard'
            ? { label: 'Back to Dashboard', path: '/dashboard' }
            : from === 'premium' || from === 'pro'
              ? { label: 'Back to Premium Users', path: '/admin/users?plan=premium' }
              : from === 'free'
                ? { label: 'Back to Free Users', path: '/admin/users?plan=free' }
                : { label: 'Back to Users', path: '/admin/users' };

    const puzzlePoints = overview ? (overview.puzzlePoints ?? overview.puzzlesSolved) : 0;
    const totalAvailablePuzzles = overview?.totalAvailablePuzzles ?? 0;

    const filteredCourses = useMemo(() => {
        const list = data?.courses ?? [];
        const sorted = [...list].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
        if (courseFilter === 'all') return sorted;
        return sorted.filter((c) => c.courseType === courseFilter);
    }, [data?.courses, courseFilter]);

    const depthItems = useMemo(() => {
        if (!data) return [];
        const totals = data.puzzleDepthTotals ?? { m1: 0, m2: 0, m3: 0, m4: 0, m5: 0 };
        const items = [
            {
                key: 'm1',
                label: 'Mate in 1 (Easy–Beginner)',
                solved: data.puzzleDepthBreakdown.m1,
                total: totals.m1,
                color: '#58cc02',
            },
            {
                key: 'm2',
                label: 'Mate in 2 (Novice–Apprentice)',
                solved: data.puzzleDepthBreakdown.m2,
                total: totals.m2,
                color: '#0ea5e9',
            },
            {
                key: 'm3',
                label: 'Mate in 3 (Adept–Graduate)',
                solved: data.puzzleDepthBreakdown.m3,
                total: totals.m3,
                color: '#6366f1',
            },
            {
                key: 'm4',
                label: 'Mate in 4 (Expert–Master)',
                solved: data.puzzleDepthBreakdown.m4,
                total: totals.m4,
                color: '#f97316',
            },
            {
                key: 'm5',
                label: 'Mate in 5 (GM–Legend)',
                solved: data.puzzleDepthBreakdown.m5,
                total: totals.m5,
                color: '#eab308',
            },
        ];
        return items.filter((item) => item.total > 0 || item.solved > 0);
    }, [data]);

    const last14Days = useMemo(() => {
        const activeSet = new Set(data?.recentActivityDates ?? []);
        const days: Array<{ key: string; label: string; active: boolean }> = [];
        for (let i = 13; i >= 0; i -= 1) {
            const d = dayjs().subtract(i, 'day');
            const key = d.format('YYYY-MM-DD');
            days.push({
                key,
                label: d.format('ddd, MMM D'),
                active: activeSet.has(key),
            });
        }
        return days;
    }, [data?.recentActivityDates]);

    return (
        <DashboardContent maxWidth="xl" sx={{ pb: 6 }}>
            <Stack spacing={3}>
                {/* Top Navigation Bar */}
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={1.5}
                    flexWrap="wrap"
                    useFlexGap
                >
                    <Button
                        variant="outlined"
                        startIcon={<ArrowBackRoundedIcon fontSize="small" />}
                        onClick={() => router.push(backTarget.path)}
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 700,
                            borderColor: 'divider',
                            color: 'text.primary',
                            bgcolor: 'background.paper',
                            '&:hover': {
                                borderColor: alpha(BRAND_BLUE, 0.45),
                                bgcolor: 'background.paper',
                            },
                        }}
                    >
                        {backTarget.label}
                    </Button>

                    {isValidId && (
                        <Button
                            variant="outlined"
                            size="small"
                            startIcon={<RefreshRoundedIcon fontSize="small" />}
                            onClick={() => void loadAchievements()}
                            disabled={loading}
                            sx={{
                                borderRadius: 2,
                                textTransform: 'none',
                                fontWeight: 700,
                                borderColor: 'divider',
                                color: 'text.secondary',
                                bgcolor: 'background.paper',
                            }}
                        >
                            Refresh
                        </Button>
                    )}
                </Stack>

                {/* Player Profile Header Card */}
                <Card
                    sx={{
                        p: { xs: 2.25, sm: 3 },
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        border: '1px solid var(--palette-divider)',
                        boxShadow: 'none',
                    }}
                >
                    <Stack
                        direction={{ xs: 'column', md: 'row' }}
                        alignItems={{ xs: 'flex-start', md: 'center' }}
                        justifyContent="space-between"
                        spacing={2}
                    >
                        <Stack direction="row" alignItems="center" spacing={2} sx={{ minWidth: 0 }}>
                            <Avatar
                                sx={{
                                    width: { xs: 50, sm: 58 },
                                    height: { xs: 50, sm: 58 },
                                    fontWeight: 800,
                                    fontSize: '1.1rem',
                                    flexShrink: 0,
                                    bgcolor: isPro
                                        ? alpha(PRO_ORANGE, 0.14)
                                        : alpha(BRAND_BLUE, 0.14),
                                    color: isPro ? PRO_ORANGE : BRAND_BLUE,
                                }}
                            >
                                {initialsOf(player?.fullName || player?.email || 'MC')}
                            </Avatar>
                            <Box sx={{ minWidth: 0 }}>
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={0.85}
                                    flexWrap="wrap"
                                    useFlexGap
                                >
                                    <Typography
                                        variant="h5"
                                        sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}
                                    >
                                        {player?.fullName || 'Player Achievements'}
                                    </Typography>
                                    {player && (
                                        <Chip
                                            size="small"
                                            label={
                                                isPro
                                                    ? `PREMIUM · ${player.billingInterval === 'ANNUAL' ? 'Annual' : 'Monthly'}`
                                                    : 'FREE'
                                            }
                                            sx={{
                                                height: 23,
                                                fontWeight: 800,
                                                fontSize: '0.68rem',
                                                bgcolor: isPro
                                                    ? alpha(PRO_ORANGE, 0.14)
                                                    : 'background.neutral',
                                                color: isPro ? PRO_ORANGE : 'text.secondary',
                                            }}
                                        />
                                    )}
                                    {player?.chessComUsername && (
                                        <Chip
                                            size="small"
                                            label={`Chess.com: ${player.chessComUsername}`}
                                            sx={{
                                                height: 23,
                                                fontWeight: 700,
                                                fontSize: '0.7rem',
                                                bgcolor: alpha(CHESS_COM_GREEN, 0.12),
                                                color: CHESS_COM_GREEN,
                                            }}
                                        />
                                    )}
                                    {player?.lichessUsername && (
                                        <Chip
                                            size="small"
                                            label={`Lichess: ${player.lichessUsername}`}
                                            sx={{
                                                height: 23,
                                                fontWeight: 700,
                                                fontSize: '0.7rem',
                                                bgcolor: 'background.neutral',
                                                color: 'text.primary',
                                            }}
                                        />
                                    )}
                                </Stack>
                                <Typography
                                    variant="body2"
                                    sx={{ color: 'text.secondary', mt: 0.5, wordBreak: 'break-word' }}
                                >
                                    {player
                                        ? `${player.email} · Joined ${formatDate(player.dateCreated)}${
                                              player.lastActivity
                                                  ? ` · Last active ${formatDate(player.lastActivity)}`
                                                  : ''
                                          }`
                                        : 'Loading player training progress…'}
                                </Typography>
                            </Box>
                        </Stack>
                    </Stack>
                </Card>

                {loading ? (
                    <Box sx={{ py: 10, display: 'flex', justifyContent: 'center' }}>
                        <CircularProgress sx={{ color: BRAND_BLUE }} />
                    </Box>
                ) : error ? (
                    <Alert
                        severity="error"
                        sx={{ borderRadius: 2.5 }}
                        action={
                            isValidId ? (
                                <Button
                                    color="inherit"
                                    size="small"
                                    onClick={() => void loadAchievements()}
                                    sx={{ textTransform: 'none', fontWeight: 700 }}
                                >
                                    Retry
                                </Button>
                            ) : undefined
                        }
                    >
                        {error}
                    </Alert>
                ) : data && overview ? (
                    <Stack spacing={3}>
                        {/* 4 Clear, Non-Overlapping Headline KPI Cards */}
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: {
                                    xs: '1fr',
                                    sm: 'repeat(2, minmax(0, 1fr))',
                                    lg: 'repeat(4, minmax(0, 1fr))',
                                },
                                gap: 2,
                            }}
                        >
                            {[
                                {
                                    label: 'Course Tasks',
                                    value: overview.totalCourseLessons.toLocaleString(),
                                    sub: `${overview.totalCoursesStarted} ${
                                        overview.totalCoursesStarted === 1 ? 'course' : 'courses'
                                    } · ${overview.bossesDefeated} ${
                                        overview.bossesDefeated === 1 ? 'boss' : 'bosses'
                                    } · ${overview.gemUnlockedTiers} unlocked`,
                                    color: '#0ea5e9',
                                    icon: <MenuBookRoundedIcon sx={{ fontSize: 19 }} />,
                                },
                                {
                                    label: 'Puzzle Points',
                                    value: `${puzzlePoints.toLocaleString()} ${
                                        puzzlePoints === 1 ? 'pt' : 'pts'
                                    }`,
                                    sub:
                                        totalAvailablePuzzles > 0
                                            ? `${puzzlePoints}/${totalAvailablePuzzles} solved · Best streak ${overview.puzzleBestStreak}`
                                            : `Best streak ${overview.puzzleBestStreak} · 1 pt per solved puzzle`,
                                    color: SUCCESS_GREEN,
                                    icon: <ExtensionRoundedIcon sx={{ fontSize: 19 }} />,
                                },
                                {
                                    label: 'Training Streak',
                                    value: `${overview.currentStreak}d`,
                                    sub: `Best ${overview.longestStreak}d · ${overview.activeDaysCount} active ${
                                        overview.activeDaysCount === 1 ? 'day' : 'days'
                                    }`,
                                    color: '#f97316',
                                    icon: <LocalFireDepartmentRoundedIcon sx={{ fontSize: 19 }} />,
                                },
                                {
                                    label: 'Mule Gems',
                                    value: overview.totalGems.toLocaleString(),
                                    sub: `Earned ${(overview.earnedGems ?? 0).toLocaleString()} · Bought ${overview.purchasedGems.toLocaleString()} · Spent ${overview.spentGems.toLocaleString()}`,
                                    color: BRAND_BLUE,
                                    icon: <MuleGemIcon size={19} />,
                                },
                            ].map((stat) => (
                                <Card
                                    key={stat.label}
                                    sx={{
                                        p: 2.25,
                                        borderRadius: 3,
                                        bgcolor: 'background.paper',
                                        border: '1px solid var(--palette-divider)',
                                        boxShadow: 'none',
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        mb={1.25}
                                    >
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 800,
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.05em',
                                                color: 'text.secondary',
                                                fontSize: '0.68rem',
                                            }}
                                        >
                                            {stat.label}
                                        </Typography>
                                        <Box
                                            sx={{
                                                width: 34,
                                                height: 34,
                                                borderRadius: 2,
                                                bgcolor: alpha(stat.color, 0.12),
                                                color: stat.color,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            {stat.icon}
                                        </Box>
                                    </Stack>
                                    <Typography
                                        variant="h4"
                                        sx={{
                                            fontWeight: 900,
                                            color: 'text.primary',
                                            lineHeight: 1.15,
                                            fontVariantNumeric: 'tabular-nums',
                                        }}
                                    >
                                        {stat.value}
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            color: 'text.secondary',
                                            display: 'block',
                                            mt: 0.65,
                                            fontSize: '0.74rem',
                                        }}
                                    >
                                        {stat.sub}
                                    </Typography>
                                </Card>
                            ))}
                        </Box>

                        {/* Courses + Puzzle Points & Activity Breakdown */}
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: {
                                    xs: '1fr',
                                    lg: 'minmax(0, 1.15fr) minmax(0, 1fr)',
                                },
                                gap: 2.5,
                                alignItems: 'start',
                            }}
                        >
                            {/* Left: Course Progress */}
                            <Card
                                sx={{
                                    p: { xs: 2.25, sm: 3 },
                                    borderRadius: 3,
                                    bgcolor: 'background.paper',
                                    border: '1px solid var(--palette-divider)',
                                    boxShadow: 'none',
                                }}
                            >
                                <Stack
                                    direction={{ xs: 'column', sm: 'row' }}
                                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                                    justifyContent="space-between"
                                    spacing={1.25}
                                    mb={2}
                                >
                                    <Box>
                                        <Typography
                                            variant="subtitle1"
                                            sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}
                                        >
                                            Course Progress ({data.courses.length})
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                            {overview.totalCourseLessons}{' '}
                                            {overview.totalCourseLessons === 1 ? 'task' : 'tasks'}{' '}
                                            completed across all paths
                                        </Typography>
                                    </Box>

                                    <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap>
                                        {(
                                            [
                                                { id: 'all', label: `All (${overview.totalCourseLessons})` },
                                                { id: 'opening', label: `Openings (${overview.openingLessons})` },
                                                { id: 'middlegame', label: `Mid (${overview.middlegameLessons})` },
                                                { id: 'endgame', label: `End (${overview.endgameLessons})` },
                                            ] as const
                                        ).map((tab) => {
                                            const active = courseFilter === tab.id;
                                            return (
                                                <Chip
                                                    key={tab.id}
                                                    size="small"
                                                    clickable
                                                    label={tab.label}
                                                    onClick={() => setCourseFilter(tab.id)}
                                                    sx={{
                                                        height: 24,
                                                        fontSize: '0.68rem',
                                                        fontWeight: 700,
                                                        bgcolor: active
                                                            ? alpha(BRAND_BLUE, 0.14)
                                                            : 'background.neutral',
                                                        color: active ? BRAND_BLUE : 'text.secondary',
                                                        border: '1px solid',
                                                        borderColor: active
                                                            ? alpha(BRAND_BLUE, 0.35)
                                                            : 'divider',
                                                    }}
                                                />
                                            );
                                        })}
                                    </Stack>
                                </Stack>

                                {filteredCourses.length === 0 ? (
                                    <Box
                                        sx={{
                                            py: 5,
                                            px: 2,
                                            borderRadius: 2.5,
                                            bgcolor: 'background.neutral',
                                            textAlign: 'center',
                                        }}
                                    >
                                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                            {courseFilter === 'all'
                                                ? 'No courses started yet.'
                                                : `No ${courseFilter} courses started yet.`}
                                        </Typography>
                                    </Box>
                                ) : (
                                    <Stack spacing={1.25}>
                                        {filteredCourses.map((course, idx) => (
                                            <Stack
                                                key={`${course.courseType}-${course.color}-${course.topicName}-${idx}`}
                                                direction={{ xs: 'column', sm: 'row' }}
                                                alignItems={{ xs: 'flex-start', sm: 'center' }}
                                                justifyContent="space-between"
                                                spacing={1.25}
                                                sx={{
                                                    p: 1.6,
                                                    borderRadius: 2.25,
                                                    bgcolor: 'background.neutral',
                                                    border: '1px solid var(--palette-divider)',
                                                }}
                                            >
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Stack
                                                        direction="row"
                                                        alignItems="center"
                                                        spacing={0.75}
                                                        flexWrap="wrap"
                                                        useFlexGap
                                                    >
                                                        <Typography
                                                            variant="body2"
                                                            noWrap
                                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                                        >
                                                            {course.topicName}
                                                        </Typography>
                                                        <Chip
                                                            size="small"
                                                            label={course.color === 'w' ? 'White' : 'Black'}
                                                            sx={{
                                                                height: 20,
                                                                fontSize: '0.64rem',
                                                                fontWeight: 800,
                                                                bgcolor:
                                                                    course.color === 'w'
                                                                        ? 'background.paper'
                                                                        : '#0f172a',
                                                                color:
                                                                    course.color === 'w'
                                                                        ? 'text.primary'
                                                                        : '#ffffff',
                                                                border:
                                                                    course.color === 'w'
                                                                        ? '1px solid var(--palette-divider)'
                                                                        : 'none',
                                                            }}
                                                        />
                                                        <Chip
                                                            size="small"
                                                            label={formatTierName(course.startedTierId)}
                                                            sx={{
                                                                height: 20,
                                                                fontSize: '0.64rem',
                                                                fontWeight: 700,
                                                                bgcolor: alpha(BRAND_BLUE, 0.1),
                                                                color: BRAND_BLUE,
                                                            }}
                                                        />
                                                    </Stack>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            color: 'text.secondary',
                                                            textTransform: 'capitalize',
                                                            display: 'block',
                                                            mt: 0.35,
                                                        }}
                                                    >
                                                        {course.courseType} · Updated{' '}
                                                        {formatDate(course.updatedAt)}
                                                    </Typography>
                                                </Box>

                                                <Stack
                                                    direction="row"
                                                    spacing={0.75}
                                                    alignItems="center"
                                                    flexWrap="wrap"
                                                    useFlexGap
                                                    sx={{ flexShrink: 0 }}
                                                >
                                                    <Chip
                                                        size="small"
                                                        label={`${course.completedLessonsCount} ${
                                                            course.completedLessonsCount === 1
                                                                ? 'task'
                                                                : 'tasks'
                                                        }`}
                                                        sx={{
                                                            height: 24,
                                                            fontSize: '0.7rem',
                                                            fontWeight: 800,
                                                            bgcolor: alpha(SUCCESS_GREEN, 0.14),
                                                            color: SUCCESS_GREEN,
                                                        }}
                                                    />
                                                    {course.gemUnlockedTiersCount > 0 && (
                                                        <Chip
                                                            size="small"
                                                            label={`+${course.gemUnlockedTiersCount} ${
                                                                course.gemUnlockedTiersCount === 1
                                                                    ? 'unit'
                                                                    : 'units'
                                                            }`}
                                                            sx={{
                                                                height: 24,
                                                                fontSize: '0.7rem',
                                                                fontWeight: 800,
                                                                bgcolor: alpha(GOLD_AMBER, 0.14),
                                                                color: GOLD_AMBER,
                                                            }}
                                                        />
                                                    )}
                                                    {course.bossDefeatedCount > 0 && (
                                                        <Chip
                                                            size="small"
                                                            label={`${course.bossDefeatedCount} ${
                                                                course.bossDefeatedCount === 1
                                                                    ? 'boss'
                                                                    : 'bosses'
                                                            }`}
                                                            sx={{
                                                                height: 24,
                                                                fontSize: '0.7rem',
                                                                fontWeight: 800,
                                                                bgcolor: alpha(BOSS_PURPLE, 0.14),
                                                                color: BOSS_PURPLE,
                                                            }}
                                                        />
                                                    )}
                                                </Stack>
                                            </Stack>
                                        ))}
                                    </Stack>
                                )}
                            </Card>

                            {/* Right: Puzzle Progress + 14-Day Activity & Foundations */}
                            <Stack spacing={2.5}>
                                <Card
                                    sx={{
                                        p: { xs: 2.25, sm: 3 },
                                        borderRadius: 3,
                                        bgcolor: 'background.paper',
                                        border: '1px solid var(--palette-divider)',
                                        boxShadow: 'none',
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        mb={2}
                                    >
                                        <Stack direction="row" alignItems="center" spacing={0.85}>
                                            <ExtensionRoundedIcon
                                                sx={{ fontSize: 19, color: SUCCESS_GREEN }}
                                            />
                                            <Typography
                                                variant="subtitle1"
                                                sx={{ fontWeight: 800, color: 'text.primary' }}
                                            >
                                                Puzzle Progress
                                            </Typography>
                                        </Stack>
                                        <Chip
                                            size="small"
                                            label={
                                                totalAvailablePuzzles > 0
                                                    ? `${puzzlePoints} / ${totalAvailablePuzzles} pts`
                                                    : `${puzzlePoints} ${puzzlePoints === 1 ? 'pt' : 'pts'}`
                                            }
                                            sx={{
                                                height: 24,
                                                fontSize: '0.72rem',
                                                fontWeight: 800,
                                                bgcolor: alpha(SUCCESS_GREEN, 0.14),
                                                color: SUCCESS_GREEN,
                                            }}
                                        />
                                    </Stack>

                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                                            gap: 1.25,
                                            mb: depthItems.length > 0 ? 2 : 0,
                                        }}
                                    >
                                        {[
                                            {
                                                label: 'Points',
                                                value: puzzlePoints.toLocaleString(),
                                            },
                                            {
                                                label: 'Current Streak',
                                                value: String(overview.puzzleCurrentStreak),
                                            },
                                            {
                                                label: 'Best Streak',
                                                value: String(overview.puzzleBestStreak),
                                            },
                                        ].map((metric) => (
                                            <Box
                                                key={metric.label}
                                                sx={{
                                                    p: 1.25,
                                                    borderRadius: 2,
                                                    bgcolor: 'background.neutral',
                                                    textAlign: 'center',
                                                }}
                                            >
                                                <Typography
                                                    variant="subtitle1"
                                                    sx={{
                                                        fontWeight: 900,
                                                        color: 'text.primary',
                                                        lineHeight: 1.15,
                                                        fontVariantNumeric: 'tabular-nums',
                                                    }}
                                                >
                                                    {metric.value}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        color: 'text.secondary',
                                                        fontWeight: 700,
                                                        fontSize: '0.68rem',
                                                    }}
                                                >
                                                    {metric.label}
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Box>

                                    {depthItems.length > 0 ? (
                                        <Stack spacing={1.5}>
                                            {depthItems.map((item) => {
                                                const denom = Math.max(item.total, item.solved, 1);
                                                const pct = Math.min(
                                                    100,
                                                    Math.round((item.solved / denom) * 100)
                                                );
                                                return (
                                                    <Box key={item.key}>
                                                        <Stack
                                                            direction="row"
                                                            justifyContent="space-between"
                                                            mb={0.5}
                                                        >
                                                            <Typography
                                                                variant="caption"
                                                                sx={{
                                                                    fontWeight: 700,
                                                                    color: 'text.primary',
                                                                }}
                                                            >
                                                                {item.label}
                                                            </Typography>
                                                            <Typography
                                                                variant="caption"
                                                                sx={{
                                                                    fontWeight: 800,
                                                                    color: 'text.secondary',
                                                                    fontVariantNumeric: 'tabular-nums',
                                                                }}
                                                            >
                                                                {item.total > 0
                                                                    ? `${item.solved}/${item.total}`
                                                                    : `${item.solved} solved`}
                                                            </Typography>
                                                        </Stack>
                                                        <LinearProgress
                                                            variant="determinate"
                                                            value={pct}
                                                            sx={{
                                                                height: 6,
                                                                borderRadius: 999,
                                                                bgcolor: 'background.neutral',
                                                                '& .MuiLinearProgress-bar': {
                                                                    borderRadius: 999,
                                                                    bgcolor: item.color,
                                                                },
                                                            }}
                                                        />
                                                    </Box>
                                                );
                                            })}
                                        </Stack>
                                    ) : (
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                color: 'text.secondary',
                                                display: 'block',
                                                mt: 1.5,
                                                textAlign: 'center',
                                            }}
                                        >
                                            1 solved puzzle = 1 Puzzle Point. Per-tier breakdown appears once custom puzzles are added in Puzzles CMS.
                                        </Typography>
                                    )}
                                </Card>

                                <Card
                                    sx={{
                                        p: { xs: 2.25, sm: 3 },
                                        borderRadius: 3,
                                        bgcolor: 'background.paper',
                                        border: '1px solid var(--palette-divider)',
                                        boxShadow: 'none',
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" spacing={0.85} mb={2}>
                                        <AutoAwesomeRoundedIcon sx={{ fontSize: 18, color: '#0ea5e9' }} />
                                        <Typography
                                            variant="subtitle1"
                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                        >
                                            Activity &amp; Foundations
                                        </Typography>
                                    </Stack>

                                    {/* Last 14 Days Activity Strip */}
                                    <Box sx={{ mb: 2 }}>
                                        <Stack
                                            direction="row"
                                            alignItems="center"
                                            justifyContent="space-between"
                                            mb={0.85}
                                        >
                                            <Typography
                                                variant="caption"
                                                sx={{ fontWeight: 700, color: 'text.secondary' }}
                                            >
                                                Last 14 Days Activity
                                            </Typography>
                                            <Typography
                                                variant="caption"
                                                sx={{ fontWeight: 800, color: 'text.primary' }}
                                            >
                                                {last14Days.filter((d) => d.active).length} / 14 active
                                            </Typography>
                                        </Stack>
                                        <Box
                                            sx={{
                                                display: 'grid',
                                                gridTemplateColumns: 'repeat(14, minmax(0, 1fr))',
                                                gap: 0.6,
                                            }}
                                        >
                                            {last14Days.map((day) => (
                                                <Tooltip
                                                    key={day.key}
                                                    title={`${day.label}: ${day.active ? 'Active' : 'No activity'}`}
                                                >
                                                    <Box
                                                        sx={{
                                                            height: 18,
                                                            borderRadius: 1,
                                                            bgcolor: day.active
                                                                ? SUCCESS_GREEN
                                                                : 'background.neutral',
                                                            border: '1px solid',
                                                            borderColor: day.active
                                                                ? alpha(SUCCESS_GREEN, 0.4)
                                                                : 'divider',
                                                        }}
                                                    />
                                                </Tooltip>
                                            ))}
                                        </Box>
                                    </Box>

                                    <Stack spacing={1.1}>
                                        {[
                                            {
                                                label: 'Learn Chess Stages',
                                                value: `${overview.learnStagesCompleted} stages · ${overview.learnGemsEarned} gems`,
                                            },
                                            {
                                                label: 'Foundation Lessons',
                                                value: `${overview.foundationLessonsCompleted} lessons · ${overview.foundationXp} gems`,
                                            },
                                            {
                                                label: 'Memory Review (SRS)',
                                                value: `${overview.srsMasteredCards} mastered · ${overview.srsTotalCards} tracked (${overview.srsDueCards} due)`,
                                            },
                                        ].map((row) => (
                                            <Stack
                                                key={row.label}
                                                direction="row"
                                                alignItems="center"
                                                justifyContent="space-between"
                                                spacing={1.5}
                                                sx={{
                                                    px: 1.5,
                                                    py: 1.1,
                                                    borderRadius: 2,
                                                    bgcolor: 'background.neutral',
                                                }}
                                            >
                                                <Typography
                                                    variant="caption"
                                                    sx={{ color: 'text.secondary', fontWeight: 600 }}
                                                >
                                                    {row.label}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        fontWeight: 800,
                                                        color: 'text.primary',
                                                        textAlign: 'right',
                                                    }}
                                                >
                                                    {row.value}
                                                </Typography>
                                            </Stack>
                                        ))}
                                    </Stack>
                                </Card>
                            </Stack>
                        </Box>
                    </Stack>
                ) : null}
            </Stack>
        </DashboardContent>
    );
}
