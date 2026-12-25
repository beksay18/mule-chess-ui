import { useState, useEffect, useCallback } from 'react';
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
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import ExtensionRoundedIcon from '@mui/icons-material/ExtensionRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import PsychologyRoundedIcon from '@mui/icons-material/PsychologyRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';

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

function getBadgeStyle(category: string): { color: string; icon: React.ReactNode } {
    switch (category) {
        case 'boss':
            return { color: BOSS_PURPLE, icon: <ShieldRoundedIcon sx={{ fontSize: 18 }} /> };
        case 'puzzles':
            return { color: '#0ea5e9', icon: <ExtensionRoundedIcon sx={{ fontSize: 18 }} /> };
        case 'learn':
            return { color: SUCCESS_GREEN, icon: <SchoolRoundedIcon sx={{ fontSize: 18 }} /> };
        case 'streak':
            return {
                color: '#f97316',
                icon: <LocalFireDepartmentRoundedIcon sx={{ fontSize: 18 }} />,
            };
        case 'memory':
            return { color: '#ec4899', icon: <PsychologyRoundedIcon sx={{ fontSize: 18 }} /> };
        default:
            return { color: GOLD_AMBER, icon: <EmojiEventsRoundedIcon sx={{ fontSize: 18 }} /> };
    }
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

    const depthItems = data
        ? [
              {
                  key: 'm1',
                  label: 'Mate in 1 (Easy–Beginner)',
                  count: data.puzzleDepthBreakdown.m1,
                  color: '#58cc02',
              },
              {
                  key: 'm2',
                  label: 'Mate in 2 (Novice–Apprentice)',
                  count: data.puzzleDepthBreakdown.m2,
                  color: '#0ea5e9',
              },
              {
                  key: 'm3',
                  label: 'Mate in 3 (Adept–Graduate)',
                  count: data.puzzleDepthBreakdown.m3,
                  color: '#6366f1',
              },
              {
                  key: 'm4',
                  label: 'Mate in 4 (Expert–Master)',
                  count: data.puzzleDepthBreakdown.m4,
                  color: '#f97316',
              },
              {
                  key: 'm5',
                  label: 'Mate in 5 (GM–Legend)',
                  count: data.puzzleDepthBreakdown.m5,
                  color: '#eab308',
              },
          ]
        : [];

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
                        direction={{ xs: 'column', sm: 'row' }}
                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                        justifyContent="space-between"
                        spacing={2}
                    >
                        <Stack direction="row" alignItems="center" spacing={2} sx={{ minWidth: 0 }}>
                            <Avatar
                                sx={{
                                    width: { xs: 48, sm: 56 },
                                    height: { xs: 48, sm: 56 },
                                    fontWeight: 800,
                                    fontSize: '1.05rem',
                                    flexShrink: 0,
                                    bgcolor: isPro ? alpha(PRO_ORANGE, 0.14) : alpha(BRAND_BLUE, 0.14),
                                    color: isPro ? PRO_ORANGE : BRAND_BLUE,
                                }}
                            >
                                {initialsOf(player?.fullName || player?.email || 'MC')}
                            </Avatar>
                            <Box sx={{ minWidth: 0 }}>
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={1}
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
                                                height: 24,
                                                fontWeight: 800,
                                                fontSize: '0.7rem',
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
                                            label={player.chessComUsername}
                                            sx={{
                                                height: 24,
                                                fontWeight: 700,
                                                fontSize: '0.72rem',
                                                bgcolor: 'background.neutral',
                                                color: 'text.primary',
                                            }}
                                        />
                                    )}
                                </Stack>
                                <Typography
                                    variant="body2"
                                    sx={{ color: 'text.secondary', mt: 0.4, wordBreak: 'break-word' }}
                                >
                                    {player
                                        ? `${player.email} · Joined ${formatDate(player.dateCreated)}`
                                        : 'Loading player milestones and training progress…'}
                                </Typography>
                            </Box>
                        </Stack>

                        {overview && (
                            <Chip
                                icon={
                                    <EmojiEventsRoundedIcon
                                        sx={{ fontSize: '16px !important', color: `${GOLD_AMBER} !important` }}
                                    />
                                }
                                label={`${overview.badgesUnlocked} / ${overview.badgesTotal} Badges Unlocked`}
                                sx={{
                                    height: 32,
                                    px: 0.5,
                                    fontWeight: 800,
                                    fontSize: '0.78rem',
                                    bgcolor: alpha(GOLD_AMBER, 0.14),
                                    color: GOLD_AMBER,
                                    flexShrink: 0,
                                }}
                            />
                        )}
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
                        {/* 4 Headline Achievement Stat Cards */}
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
                                    label: 'Course Lessons',
                                    value: String(overview.totalCourseLessons),
                                    sub: `${overview.bossesDefeated} bosses · ${overview.totalCoursesStarted} courses`,
                                    color: '#0ea5e9',
                                    icon: <MenuBookRoundedIcon sx={{ fontSize: 19 }} />,
                                },
                                {
                                    label: 'Checkmate Puzzles',
                                    value: overview.puzzlesSolved.toLocaleString(),
                                    sub: `Elo ${overview.puzzleRating} · Best streak ${overview.puzzleBestStreak}`,
                                    color: SUCCESS_GREEN,
                                    icon: <ExtensionRoundedIcon sx={{ fontSize: 19 }} />,
                                },
                                {
                                    label: 'Training Streak',
                                    value: `${overview.currentStreak}d`,
                                    sub: `Best ${overview.longestStreak}d · ${overview.activeDaysCount} active days`,
                                    color: '#f97316',
                                    icon: <LocalFireDepartmentRoundedIcon sx={{ fontSize: 19 }} />,
                                },
                                {
                                    label: 'Mule Gems & Badges',
                                    value: overview.totalGems.toLocaleString(),
                                    sub: `${overview.badgesUnlocked}/${overview.badgesTotal} badges unlocked`,
                                    color: GOLD_AMBER,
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
                                        sx={{ fontWeight: 900, color: 'text.primary', lineHeight: 1.15 }}
                                    >
                                        {stat.value}
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            color: 'text.secondary',
                                            display: 'block',
                                            mt: 0.6,
                                            fontSize: '0.75rem',
                                        }}
                                    >
                                        {stat.sub}
                                    </Typography>
                                </Card>
                            ))}
                        </Box>

                        {/* Milestone Achievements Card */}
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
                                spacing={1.5}
                                mb={2.25}
                                flexWrap="wrap"
                                useFlexGap
                            >
                                <Stack direction="row" alignItems="center" spacing={1}>
                                    <EmojiEventsRoundedIcon sx={{ fontSize: 20, color: GOLD_AMBER }} />
                                    <Typography
                                        variant="subtitle1"
                                        sx={{ fontWeight: 800, color: 'text.primary' }}
                                    >
                                        Milestone Achievements
                                    </Typography>
                                </Stack>
                                <Chip
                                    size="small"
                                    label={`${overview.badgesUnlocked} / ${overview.badgesTotal} Unlocked`}
                                    sx={{
                                        height: 24,
                                        fontWeight: 800,
                                        fontSize: '0.72rem',
                                        bgcolor: alpha(GOLD_AMBER, 0.14),
                                        color: GOLD_AMBER,
                                    }}
                                />
                            </Stack>

                            <Box
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: {
                                        xs: '1fr',
                                        sm: 'repeat(auto-fill, minmax(300px, 1fr))',
                                    },
                                    gap: 1.5,
                                }}
                            >
                                {data.badges.map((badge) => {
                                    const style = getBadgeStyle(badge.category);
                                    return (
                                        <Box
                                            key={badge.id}
                                            sx={{
                                                p: 1.75,
                                                borderRadius: 2.5,
                                                bgcolor: badge.unlocked
                                                    ? alpha(style.color, 0.07)
                                                    : 'background.neutral',
                                                border: '1px solid',
                                                borderColor: badge.unlocked
                                                    ? alpha(style.color, 0.35)
                                                    : 'divider',
                                                opacity: badge.unlocked ? 1 : 0.82,
                                            }}
                                        >
                                            <Stack direction="row" spacing={1.5} alignItems="flex-start">
                                                <Box
                                                    sx={{
                                                        width: 38,
                                                        height: 38,
                                                        borderRadius: 2,
                                                        flexShrink: 0,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        bgcolor: badge.unlocked
                                                            ? style.color
                                                            : alpha('#64748b', 0.16),
                                                        color: badge.unlocked
                                                            ? '#ffffff'
                                                            : 'text.secondary',
                                                    }}
                                                >
                                                    {badge.unlocked ? (
                                                        style.icon
                                                    ) : (
                                                        <LockRoundedIcon sx={{ fontSize: 16 }} />
                                                    )}
                                                </Box>
                                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                                    <Stack
                                                        direction="row"
                                                        alignItems="center"
                                                        justifyContent="space-between"
                                                        spacing={1}
                                                    >
                                                        <Typography
                                                            variant="subtitle2"
                                                            noWrap
                                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                                        >
                                                            {badge.title}
                                                        </Typography>
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                fontWeight: 800,
                                                                fontSize: '0.7rem',
                                                                color: badge.unlocked
                                                                    ? style.color
                                                                    : 'text.secondary',
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            {badge.unlocked
                                                                ? 'Unlocked'
                                                                : badge.progressLabel}
                                                        </Typography>
                                                    </Stack>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            color: 'text.secondary',
                                                            display: 'block',
                                                            lineHeight: 1.4,
                                                            mt: 0.3,
                                                        }}
                                                    >
                                                        {badge.description}
                                                    </Typography>
                                                    <LinearProgress
                                                        variant="determinate"
                                                        value={badge.progressPct}
                                                        sx={{
                                                            mt: 1,
                                                            height: 6,
                                                            borderRadius: 999,
                                                            bgcolor: 'background.paper',
                                                            '& .MuiLinearProgress-bar': {
                                                                borderRadius: 999,
                                                                bgcolor: badge.unlocked
                                                                    ? style.color
                                                                    : alpha(style.color, 0.55),
                                                            },
                                                        }}
                                                    />
                                                </Box>
                                            </Stack>
                                        </Box>
                                    );
                                })}
                            </Box>
                        </Card>

                        {/* Courses + Puzzle & Learn Breakdown */}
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
                            {/* Courses Started */}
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
                                    spacing={1}
                                    mb={2}
                                    flexWrap="wrap"
                                    useFlexGap
                                >
                                    <Typography
                                        variant="subtitle1"
                                        sx={{ fontWeight: 800, color: 'text.primary' }}
                                    >
                                        Course Progress ({data.courses.length})
                                    </Typography>
                                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                                        <Chip
                                            size="small"
                                            label={`Openings: ${overview.openingLessons}`}
                                            sx={{ height: 22, fontSize: '0.68rem', fontWeight: 700 }}
                                        />
                                        <Chip
                                            size="small"
                                            label={`Mid: ${overview.middlegameLessons}`}
                                            sx={{ height: 22, fontSize: '0.68rem', fontWeight: 700 }}
                                        />
                                        <Chip
                                            size="small"
                                            label={`End: ${overview.endgameLessons}`}
                                            sx={{ height: 22, fontSize: '0.68rem', fontWeight: 700 }}
                                        />
                                    </Stack>
                                </Stack>

                                {data.courses.length === 0 ? (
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
                                            No courses started yet.
                                        </Typography>
                                    </Box>
                                ) : (
                                    <Stack spacing={1.25}>
                                        {data.courses.map((course, idx) => (
                                            <Stack
                                                key={`${course.courseType}-${course.color}-${course.topicName}-${idx}`}
                                                direction={{ xs: 'column', sm: 'row' }}
                                                alignItems={{ xs: 'flex-start', sm: 'center' }}
                                                justifyContent="space-between"
                                                spacing={1.25}
                                                sx={{
                                                    p: 1.5,
                                                    borderRadius: 2.25,
                                                    bgcolor: 'background.neutral',
                                                    border: '1px solid var(--palette-divider)',
                                                }}
                                            >
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Stack direction="row" alignItems="center" spacing={0.75}>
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
                                                    </Stack>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            color: 'text.secondary',
                                                            textTransform: 'capitalize',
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
                                                    sx={{ flexShrink: 0 }}
                                                >
                                                    <Chip
                                                        size="small"
                                                        label={`${course.completedLessonsCount} lessons`}
                                                        sx={{
                                                            height: 24,
                                                            fontSize: '0.7rem',
                                                            fontWeight: 800,
                                                            bgcolor: alpha(SUCCESS_GREEN, 0.14),
                                                            color: SUCCESS_GREEN,
                                                        }}
                                                    />
                                                    {course.bossDefeatedCount > 0 && (
                                                        <Chip
                                                            size="small"
                                                            label={`${course.bossDefeatedCount} boss`}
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

                            {/* Checkmate Arena + Learn Chess + Memory SRS */}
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
                                        <Typography
                                            variant="subtitle1"
                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                        >
                                            5,000 Checkmate Arena
                                        </Typography>
                                        <Typography
                                            variant="caption"
                                            sx={{ fontWeight: 800, color: 'text.secondary' }}
                                        >
                                            {overview.puzzlesSolved.toLocaleString()} / 5,000
                                        </Typography>
                                    </Stack>
                                    <Stack spacing={1.5}>
                                        {depthItems.map((item) => {
                                            const pct = Math.min(100, Math.round((item.count / 1000) * 100));
                                            return (
                                                <Box key={item.key}>
                                                    <Stack direction="row" justifyContent="space-between" mb={0.5}>
                                                        <Typography
                                                            variant="caption"
                                                            sx={{ fontWeight: 700, color: 'text.primary' }}
                                                        >
                                                            {item.label}
                                                        </Typography>
                                                        <Typography
                                                            variant="caption"
                                                            sx={{ fontWeight: 800, color: 'text.secondary' }}
                                                        >
                                                            {item.count.toLocaleString()}/1,000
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
                                            Learn Chess &amp; Memory Vault
                                        </Typography>
                                    </Stack>
                                    <Stack spacing={1.25}>
                                        {[
                                            {
                                                label: 'Learn Chess Stages',
                                                value: `${overview.learnStagesCompleted} stages · ${overview.learnGemsEarned} gems`,
                                            },
                                            {
                                                label: 'Foundation Lessons',
                                                value: `${overview.foundationLessonsCompleted} lessons · ${overview.foundationXp} XP`,
                                            },
                                            {
                                                label: 'Memory Deck (SRS)',
                                                value: `${overview.srsMasteredCards} mastered / ${overview.srsTotalCards} cards (${overview.srsDueCards} due)`,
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
                                                    py: 1.15,
                                                    borderRadius: 2,
                                                    bgcolor: 'background.neutral',
                                                }}
                                            >
                                                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                                    {row.label}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    sx={{ fontWeight: 800, color: 'text.primary', textAlign: 'right' }}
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
