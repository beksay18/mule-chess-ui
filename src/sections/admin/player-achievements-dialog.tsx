import { useState, useEffect } from 'react';
import dayjs from 'dayjs';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import ExtensionRoundedIcon from '@mui/icons-material/ExtensionRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import PsychologyRoundedIcon from '@mui/icons-material/PsychologyRounded';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';

import {
    getAdminMemberAchievements,
    type AdminMemberAchievementsResponse,
} from 'src/api/admin';
import { MuleGemIcon } from 'src/components/gem';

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

export interface PlayerAchievementsDialogProps {
    playerId: number | null;
    playerName?: string;
    onClose: () => void;
}

export function PlayerAchievementsDialog({
    playerId,
    playerName,
    onClose,
}: PlayerAchievementsDialogProps) {
    const [data, setData] = useState<AdminMemberAchievementsResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!playerId) {
            setData(null);
            setError('');
            return undefined;
        }
        let cancelled = false;
        setLoading(true);
        setError('');
        getAdminMemberAchievements(playerId)
            .then((res) => {
                if (!cancelled) setData(res);
            })
            .catch(() => {
                if (!cancelled) {
                    setError('Could not load player achievements. Please try again.');
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [playerId]);

    const player = data?.player;
    const overview = data?.overview;
    const isPro = player?.subscriptionPlan === 'PRO';

    const depthItems = data
        ? [
              { key: 'm1', label: 'Mate in 1 (Easy–Beginner)', count: data.puzzleDepthBreakdown.m1, color: '#58cc02' },
              { key: 'm2', label: 'Mate in 2 (Novice–Apprentice)', count: data.puzzleDepthBreakdown.m2, color: '#0ea5e9' },
              { key: 'm3', label: 'Mate in 3 (Adept–Graduate)', count: data.puzzleDepthBreakdown.m3, color: '#6366f1' },
              { key: 'm4', label: 'Mate in 4 (Expert–Master)', count: data.puzzleDepthBreakdown.m4, color: '#f97316' },
              { key: 'm5', label: 'Mate in 5 (GM–Legend)', count: data.puzzleDepthBreakdown.m5, color: '#eab308' },
          ]
        : [];

    return (
        <Dialog
            open={Boolean(playerId)}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 3.5,
                    bgcolor: 'background.paper',
                    border: '1px solid var(--palette-divider)',
                },
            }}
        >
            <DialogTitle sx={{ pb: 1.75 }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
                    <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
                        <Avatar
                            sx={{
                                width: 44,
                                height: 44,
                                fontWeight: 800,
                                fontSize: '0.95rem',
                                bgcolor: isPro ? alpha(PRO_ORANGE, 0.16) : alpha(BRAND_BLUE, 0.16),
                                color: isPro ? PRO_ORANGE : '#38bdf8',
                            }}
                        >
                            {initialsOf(player?.fullName || playerName || 'MC')}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
                                <Typography
                                    variant="h6"
                                    noWrap
                                    sx={{ fontWeight: 800, color: 'text.primary' }}
                                >
                                    {player?.fullName || playerName || 'Player Achievements'}
                                </Typography>
                                {player && (
                                    <Chip
                                        size="small"
                                        label={
                                            isPro
                                                ? `PRO · ${player.billingInterval === 'ANNUAL' ? 'Annual' : 'Monthly'}`
                                                : 'FREE'
                                        }
                                        sx={{
                                            height: 22,
                                            fontWeight: 800,
                                            fontSize: '0.68rem',
                                            bgcolor: isPro
                                                ? alpha(PRO_ORANGE, 0.15)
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
                                            height: 22,
                                            fontWeight: 700,
                                            fontSize: '0.7rem',
                                            bgcolor: 'background.neutral',
                                            color: 'text.primary',
                                        }}
                                    />
                                )}
                            </Stack>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                {player
                                    ? `${player.email} · Joined ${formatDate(player.dateCreated)}`
                                    : 'Loading player milestones and training progress…'}
                            </Typography>
                        </Box>
                    </Stack>

                    <IconButton onClick={onClose} size="small" aria-label="Close achievements">
                        <CloseRoundedIcon fontSize="small" />
                    </IconButton>
                </Stack>
            </DialogTitle>

            <Divider />

            <DialogContent sx={{ py: 2.5 }}>
                {loading ? (
                    <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}>
                        <CircularProgress sx={{ color: BRAND_BLUE }} />
                    </Box>
                ) : error ? (
                    <Alert severity="error" sx={{ borderRadius: 2.5 }}>
                        {error}
                    </Alert>
                ) : data && overview ? (
                    <Stack spacing={3}>
                        {/* 4 Headline Achievement Stat Cards */}
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
                                gap: 1.5,
                            }}
                        >
                            {[
                                {
                                    label: 'Course Lessons',
                                    value: String(overview.totalCourseLessons),
                                    sub: `${overview.bossesDefeated} bosses · ${overview.totalCoursesStarted} courses`,
                                    color: '#38bdf8',
                                    icon: <MenuBookRoundedIcon sx={{ fontSize: 18 }} />,
                                },
                                {
                                    label: 'Checkmate Puzzles',
                                    value: overview.puzzlesSolved.toLocaleString(),
                                    sub: `Elo ${overview.puzzleRating} · Best streak ${overview.puzzleBestStreak}`,
                                    color: SUCCESS_GREEN,
                                    icon: <ExtensionRoundedIcon sx={{ fontSize: 18 }} />,
                                },
                                {
                                    label: 'Training Streak',
                                    value: `${overview.currentStreak}d`,
                                    sub: `Best ${overview.longestStreak}d · ${overview.activeDaysCount} active days`,
                                    color: '#f97316',
                                    icon: <LocalFireDepartmentRoundedIcon sx={{ fontSize: 18 }} />,
                                },
                                {
                                    label: 'Mule Gems & Badges',
                                    value: overview.totalGems.toLocaleString(),
                                    sub: `${overview.badgesUnlocked}/${overview.badgesTotal} badges unlocked`,
                                    color: GOLD_AMBER,
                                    icon: <MuleGemIcon size={18} />,
                                },
                            ].map((stat) => (
                                <Box
                                    key={stat.label}
                                    sx={{
                                        p: 1.75,
                                        borderRadius: 2.5,
                                        bgcolor: 'background.neutral',
                                        border: '1px solid var(--palette-divider)',
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        mb={0.75}
                                    >
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 800,
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.04em',
                                                color: 'text.secondary',
                                                fontSize: '0.65rem',
                                            }}
                                        >
                                            {stat.label}
                                        </Typography>
                                        <Box
                                            sx={{
                                                width: 28,
                                                height: 28,
                                                borderRadius: 1.5,
                                                bgcolor: alpha(stat.color, 0.14),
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
                                        variant="h5"
                                        sx={{ fontWeight: 900, color: 'text.primary', lineHeight: 1.15 }}
                                    >
                                        {stat.value}
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            color: 'text.secondary',
                                            display: 'block',
                                            mt: 0.4,
                                            fontSize: '0.7rem',
                                        }}
                                    >
                                        {stat.sub}
                                    </Typography>
                                </Box>
                            ))}
                        </Box>

                        {/* Achievement Badges Grid */}
                        <Box>
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                mb={1.5}
                            >
                                <Stack direction="row" alignItems="center" spacing={0.85}>
                                    <EmojiEventsRoundedIcon sx={{ fontSize: 19, color: GOLD_AMBER }} />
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
                                        height: 22,
                                        fontWeight: 800,
                                        fontSize: '0.7rem',
                                        bgcolor: alpha(GOLD_AMBER, 0.16),
                                        color: GOLD_AMBER,
                                    }}
                                />
                            </Stack>

                            <Box
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                                    gap: 1.25,
                                }}
                            >
                                {data.badges.map((badge) => {
                                    const style = getBadgeStyle(badge.category);
                                    return (
                                        <Box
                                            key={badge.id}
                                            sx={{
                                                p: 1.5,
                                                borderRadius: 2.5,
                                                bgcolor: badge.unlocked
                                                    ? alpha(style.color, 0.08)
                                                    : 'background.neutral',
                                                border: '1px solid',
                                                borderColor: badge.unlocked
                                                    ? alpha(style.color, 0.4)
                                                    : 'divider',
                                                opacity: badge.unlocked ? 1 : 0.78,
                                            }}
                                        >
                                            <Stack direction="row" spacing={1.25} alignItems="flex-start">
                                                <Box
                                                    sx={{
                                                        width: 36,
                                                        height: 36,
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
                                                                fontSize: '0.68rem',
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
                                                            lineHeight: 1.35,
                                                            mt: 0.2,
                                                        }}
                                                    >
                                                        {badge.description}
                                                    </Typography>
                                                    <LinearProgress
                                                        variant="determinate"
                                                        value={badge.progressPct}
                                                        sx={{
                                                            mt: 0.85,
                                                            height: 5,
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
                        </Box>

                        {/* Courses + Puzzle & Learn Breakdown */}
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', md: '1.15fr 1fr' },
                                gap: 2,
                            }}
                        >
                            {/* Courses Started */}
                            <Box
                                sx={{
                                    p: 2,
                                    borderRadius: 2.5,
                                    bgcolor: 'background.neutral',
                                    border: '1px solid var(--palette-divider)',
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    mb={1.5}
                                >
                                    <Typography
                                        variant="subtitle2"
                                        sx={{ fontWeight: 800, color: 'text.primary' }}
                                    >
                                        Course Progress ({data.courses.length})
                                    </Typography>
                                    <Stack direction="row" spacing={0.5}>
                                        <Chip
                                            size="small"
                                            label={`Openings: ${overview.openingLessons}`}
                                            sx={{ height: 20, fontSize: '0.64rem', fontWeight: 700 }}
                                        />
                                        <Chip
                                            size="small"
                                            label={`Mid: ${overview.middlegameLessons}`}
                                            sx={{ height: 20, fontSize: '0.64rem', fontWeight: 700 }}
                                        />
                                        <Chip
                                            size="small"
                                            label={`End: ${overview.endgameLessons}`}
                                            sx={{ height: 20, fontSize: '0.64rem', fontWeight: 700 }}
                                        />
                                    </Stack>
                                </Stack>

                                {data.courses.length === 0 ? (
                                    <Typography
                                        variant="body2"
                                        sx={{ color: 'text.secondary', py: 2.5, textAlign: 'center' }}
                                    >
                                        No courses started yet.
                                    </Typography>
                                ) : (
                                    <Stack spacing={1} sx={{ maxHeight: 240, overflowY: 'auto', pr: 0.5 }}>
                                        {data.courses.map((course, idx) => (
                                            <Stack
                                                key={`${course.courseType}-${course.color}-${course.topicName}-${idx}`}
                                                direction="row"
                                                alignItems="center"
                                                justifyContent="space-between"
                                                spacing={1}
                                                sx={{
                                                    p: 1.15,
                                                    borderRadius: 2,
                                                    bgcolor: 'background.paper',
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
                                                                height: 18,
                                                                fontSize: '0.62rem',
                                                                fontWeight: 800,
                                                                bgcolor:
                                                                    course.color === 'w'
                                                                        ? 'background.neutral'
                                                                        : '#0f172a',
                                                                color:
                                                                    course.color === 'w'
                                                                        ? 'text.primary'
                                                                        : '#ffffff',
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
                                                    spacing={0.6}
                                                    alignItems="center"
                                                    sx={{ flexShrink: 0 }}
                                                >
                                                    <Chip
                                                        size="small"
                                                        label={`${course.completedLessonsCount} lessons`}
                                                        sx={{
                                                            height: 22,
                                                            fontSize: '0.68rem',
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
                                                                height: 22,
                                                                fontSize: '0.68rem',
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
                            </Box>

                            {/* Checkmate Arena + Learn Chess + Memory SRS */}
                            <Stack spacing={1.5}>
                                <Box
                                    sx={{
                                        p: 2,
                                        borderRadius: 2.5,
                                        bgcolor: 'background.neutral',
                                        border: '1px solid var(--palette-divider)',
                                    }}
                                >
                                    <Typography
                                        variant="subtitle2"
                                        sx={{ fontWeight: 800, color: 'text.primary', mb: 1.25 }}
                                    >
                                        5,000 Checkmate Arena
                                    </Typography>
                                    <Stack spacing={0.9}>
                                        {depthItems.map((item) => {
                                            const pct = Math.min(100, Math.round((item.count / 1000) * 100));
                                            return (
                                                <Box key={item.key}>
                                                    <Stack direction="row" justifyContent="space-between" mb={0.25}>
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
                                                            {item.count}/1,000
                                                        </Typography>
                                                    </Stack>
                                                    <LinearProgress
                                                        variant="determinate"
                                                        value={pct}
                                                        sx={{
                                                            height: 5,
                                                            borderRadius: 999,
                                                            bgcolor: 'background.paper',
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
                                </Box>

                                <Box
                                    sx={{
                                        p: 2,
                                        borderRadius: 2.5,
                                        bgcolor: 'background.neutral',
                                        border: '1px solid var(--palette-divider)',
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" spacing={0.75} mb={1}>
                                        <AutoAwesomeRoundedIcon
                                            sx={{ fontSize: 17, color: '#38bdf8' }}
                                        />
                                        <Typography
                                            variant="subtitle2"
                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                        >
                                            Learn Chess &amp; Memory Vault
                                        </Typography>
                                    </Stack>
                                    <Stack spacing={0.6}>
                                        <Stack direction="row" justifyContent="space-between">
                                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                Learn Chess Stages
                                            </Typography>
                                            <Typography
                                                variant="caption"
                                                sx={{ fontWeight: 800, color: 'text.primary' }}
                                            >
                                                {overview.learnStagesCompleted} stages · {overview.learnGemsEarned} gems
                                            </Typography>
                                        </Stack>
                                        <Stack direction="row" justifyContent="space-between">
                                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                Foundation Lessons
                                            </Typography>
                                            <Typography
                                                variant="caption"
                                                sx={{ fontWeight: 800, color: 'text.primary' }}
                                            >
                                                {overview.foundationLessonsCompleted} lessons · {overview.foundationXp} XP
                                            </Typography>
                                        </Stack>
                                        <Stack direction="row" justifyContent="space-between">
                                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                Memory Deck (SRS)
                                            </Typography>
                                            <Typography
                                                variant="caption"
                                                sx={{ fontWeight: 800, color: 'text.primary' }}
                                            >
                                                {overview.srsMasteredCards} mastered / {overview.srsTotalCards} cards ({overview.srsDueCards} due)
                                            </Typography>
                                        </Stack>
                                    </Stack>
                                </Box>
                            </Stack>
                        </Box>
                    </Stack>
                ) : null}
            </DialogContent>

            <Divider />

            <DialogActions sx={{ px: 3, py: 1.75 }}>
                <Button
                    onClick={onClose}
                    variant="contained"
                    sx={{
                        textTransform: 'none',
                        fontWeight: 700,
                        borderRadius: 2,
                        bgcolor: BRAND_BLUE,
                        '&:hover': { bgcolor: '#124578' },
                    }}
                >
                    Close
                </Button>
            </DialogActions>
        </Dialog>
    );
}
