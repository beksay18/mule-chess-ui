import { useMemo, useState, useEffect } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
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
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import RocketLaunchRoundedIcon from '@mui/icons-material/RocketLaunchRounded';
import SpeedRoundedIcon from '@mui/icons-material/SpeedRounded';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';

import {
    getFoundationsRoadmap,
    type FoundationRoadmapResponse,
} from 'src/api/foundations';
import { MiniChessBoard } from 'src/components/chess-board';
import { GameReviewDialog } from 'src/components/chess-com/game-review-dialog';
import { useChessComData } from 'src/hooks/use-chess-com-data';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import {
    type TimeClass,
    type AnalyzedGame,
    formatRelativeTime,
    type WeaknessInsight,
    formatTimeControlLabel,
} from 'src/utils/chess-analysis';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';

type GameFilter = 'all' | 'rapid' | 'blitz' | 'bullet' | 'win' | 'loss';

function TimeClassIcon({ timeClass }: { timeClass: TimeClass }) {
    if (timeClass === 'rapid') return <TimerOutlinedIcon sx={{ fontSize: 15, color: SUCCESS_GREEN }} />;
    if (timeClass === 'bullet') return <RocketLaunchRoundedIcon sx={{ fontSize: 14, color: ACCENT_ORANGE }} />;
    return <BoltRoundedIcon sx={{ fontSize: 15, color: AMBER_XP }} />;
}

export function DashboardView() {
    const router = useRouter();
    const { chessComUsername, overview, analysis, loading, error, refresh } = useChessComData();

    const [roadmap, setRoadmap] = useState<FoundationRoadmapResponse | null>(null);
    const [filter, setFilter] = useState<GameFilter>('all');
    const [reviewGame, setReviewGame] = useState<AnalyzedGame | null>(null);
    const [visibleCount, setVisibleCount] = useState(12);

    useEffect(() => {
        let cancelled = false;
        getFoundationsRoadmap()
            .then((data) => {
                if (!cancelled) setRoadmap(data);
            })
            .catch(() => {
                // Streak card gracefully falls back
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const lastGame = analysis?.games[0] ?? null;

    const filteredEarlierGames = useMemo(() => {
        if (!analysis) return [];
        const rest = analysis.games.slice(1);
        if (filter === 'all') return rest;
        if (filter === 'win' || filter === 'loss') {
            return rest.filter((g) => g.outcome === filter);
        }
        return rest.filter((g) => g.timeClass === filter);
    }, [analysis, filter]);

    const handleWeaknessAction = (insight: WeaknessInsight) => {
        if (insight.actionTab === 'openings-w') {
            router.push('/openings?color=w');
        } else if (insight.actionTab === 'openings-b') {
            router.push('/openings?color=b');
        } else {
            router.push('/foundations');
        }
    };

    const ratingTiles = [
        {
            label: 'Blitz',
            rating: overview?.stats.chess_blitz?.last?.rating,
            best: overview?.stats.chess_blitz?.best?.rating,
            icon: <BoltRoundedIcon sx={{ fontSize: 16, color: AMBER_XP }} />,
        },
        {
            label: 'Rapid',
            rating: overview?.stats.chess_rapid?.last?.rating,
            best: overview?.stats.chess_rapid?.best?.rating,
            icon: <TimerOutlinedIcon sx={{ fontSize: 16, color: SUCCESS_GREEN }} />,
        },
        {
            label: 'Bullet',
            rating: overview?.stats.chess_bullet?.last?.rating,
            best: overview?.stats.chess_bullet?.best?.rating,
            icon: <RocketLaunchRoundedIcon sx={{ fontSize: 15, color: ACCENT_ORANGE }} />,
        },
    ];

    if (!chessComUsername) {
        return (
            <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
                <Paper
                    elevation={0}
                    sx={{
                        maxWidth: 560,
                        mx: 'auto',
                        p: 4,
                        textAlign: 'center',
                        borderRadius: 3.5,
                        border: '1px solid #e5e9f0',
                        bgcolor: '#ffffff',
                    }}
                >
                    <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', mb: 1 }}>
                        Connect your Chess.com account
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#64748b', mb: 3 }}>
                        Link your Chess.com username to sync your recent games, discover your weaker
                        sides, and explore your opening win rates.
                    </Typography>
                    <Button
                        variant="contained"
                        onClick={() => router.push('/account/profile')}
                        sx={{
                            px: 3,
                            borderRadius: 2.25,
                            textTransform: 'none',
                            fontWeight: 700,
                            bgcolor: BRAND_BLUE,
                            '&:hover': { bgcolor: '#124578' },
                        }}
                    >
                        Go to Profile
                    </Button>
                </Paper>
            </DashboardContent>
        );
    }

    return (
        <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
            <Box sx={{ maxWidth: 1080, mx: 'auto', width: '100%' }}>
                {loading && !overview && (
                    <Box sx={{ py: 14, textAlign: 'center' }}>
                        <CircularProgress sx={{ color: BRAND_BLUE, mb: 2 }} />
                        <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
                            Syncing and analyzing games for <strong>{chessComUsername}</strong>…
                        </Typography>
                    </Box>
                )}

                {!loading && error && (
                    <Alert
                        severity="error"
                        sx={{ borderRadius: 2.5, mb: 3 }}
                        action={
                            <Button
                                size="small"
                                color="inherit"
                                onClick={() => router.push('/account/profile')}
                            >
                                Update Profile
                            </Button>
                        }
                    >
                        {error}
                    </Alert>
                )}

                {overview && analysis && (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 320px' },
                            gap: { xs: 3, lg: 3.5 },
                            alignItems: 'start',
                        }}
                    >
                        {/* LEFT / MAIN COLUMN: Weaker Sides + Last Game + Earlier Games */}
                        <Stack spacing={3.5} sx={{ minWidth: 0 }}>
                            {/* Weaker Sides & Game Analysis Card */}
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
                                {/* Dark Navy Analytical Header */}
                                <Box
                                    sx={{
                                        px: { xs: 2.5, sm: 3 },
                                        py: 2.5,
                                        background: `linear-gradient(135deg, #102a4c 0%, ${BRAND_BLUE} 100%)`,
                                        color: '#ffffff',
                                    }}
                                >
                                    <Stack
                                        direction={{ xs: 'column', sm: 'row' }}
                                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                                        justifyContent="space-between"
                                        spacing={1.5}
                                    >
                                        <Box>
                                            <Stack direction="row" alignItems="center" spacing={1}>
                                                <SpeedRoundedIcon sx={{ fontSize: 19, color: '#fbbf24' }} />
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        fontWeight: 800,
                                                        letterSpacing: '0.08em',
                                                        textTransform: 'uppercase',
                                                        color: alpha('#ffffff', 0.8),
                                                    }}
                                                >
                                                    Game Analysis · Last {analysis.totalGames} Games
                                                </Typography>
                                            </Stack>
                                            <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.35 }}>
                                                Your Weaker Sides
                                            </Typography>
                                        </Box>

                                        <Stack direction="row" spacing={1.25} alignItems="center">
                                            <Chip
                                                size="small"
                                                label={`${analysis.winRate}% Win Rate`}
                                                sx={{
                                                    fontWeight: 800,
                                                    bgcolor: alpha('#ffffff', 0.16),
                                                    color: '#ffffff',
                                                }}
                                            />
                                            <Chip
                                                size="small"
                                                label={`${analysis.wins}W · ${analysis.draws}D · ${analysis.losses}L`}
                                                sx={{
                                                    fontWeight: 700,
                                                    bgcolor: alpha('#ffffff', 0.12),
                                                    color: alpha('#ffffff', 0.92),
                                                }}
                                            />
                                        </Stack>
                                    </Stack>

                                    {/* Color & Phase Quick Metrics */}
                                    <Box
                                        sx={{
                                            mt: 2.25,
                                            display: 'grid',
                                            gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' },
                                            gap: 1.25,
                                        }}
                                    >
                                        {[
                                            {
                                                label: 'As White',
                                                val: `${analysis.whiteStats.winRate}%`,
                                                sub: `${analysis.whiteStats.games} games`,
                                            },
                                            {
                                                label: 'As Black',
                                                val: `${analysis.blackStats.winRate}%`,
                                                sub: `${analysis.blackStats.games} games`,
                                            },
                                            {
                                                label: 'Timeout Losses',
                                                val: `${analysis.timeoutLossRate}%`,
                                                sub: `${analysis.timeoutLosses} flagged`,
                                            },
                                            {
                                                label: 'Avg Accuracy',
                                                val:
                                                    analysis.avgAccuracy !== null
                                                        ? `${analysis.avgAccuracy}%`
                                                        : 'N/A',
                                                sub:
                                                    analysis.avgAccuracy !== null
                                                        ? 'reviewed games'
                                                        : 'no reviews yet',
                                            },
                                        ].map((stat) => (
                                            <Box
                                                key={stat.label}
                                                sx={{
                                                    px: 1.5,
                                                    py: 1.15,
                                                    borderRadius: 2,
                                                    bgcolor: alpha('#ffffff', 0.1),
                                                    border: `1px solid ${alpha('#ffffff', 0.12)}`,
                                                }}
                                            >
                                                <Typography
                                                    variant="caption"
                                                    sx={{ color: alpha('#ffffff', 0.72), fontWeight: 600 }}
                                                >
                                                    {stat.label}
                                                </Typography>
                                                <Typography
                                                    variant="subtitle1"
                                                    sx={{ fontWeight: 800, color: '#ffffff', lineHeight: 1.2 }}
                                                >
                                                    {stat.val}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    sx={{ color: alpha('#ffffff', 0.65), fontSize: '0.68rem' }}
                                                >
                                                    {stat.sub}
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Box>
                                </Box>

                                {/* Weakness Insight Cards */}
                                <Box sx={{ p: { xs: 2.25, sm: 3 } }}>
                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                                            gap: 2,
                                        }}
                                    >
                                        {analysis.weaknesses.map((item) => {
                                            const isHigh = item.severity === 'high';
                                            const isMedium = item.severity === 'medium';
                                            const accent = isHigh
                                                ? LOSS_RED
                                                : isMedium
                                                  ? ACCENT_ORANGE
                                                  : BRAND_BLUE;
                                            const softBg = isHigh
                                                ? '#fef2f2'
                                                : isMedium
                                                  ? '#fff7ed'
                                                  : '#f8fafc';
                                            const border = isHigh
                                                ? '#fecaca'
                                                : isMedium
                                                  ? '#fed7aa'
                                                  : '#e2e8f0';

                                            return (
                                                <Box
                                                    key={item.id}
                                                    sx={{
                                                        p: 2,
                                                        borderRadius: 2.5,
                                                        bgcolor: softBg,
                                                        border: `1px solid ${border}`,
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        justifyContent: 'space-between',
                                                        gap: 1.25,
                                                    }}
                                                >
                                                    <Box>
                                                        <Stack
                                                            direction="row"
                                                            alignItems="center"
                                                            justifyContent="space-between"
                                                            spacing={1}
                                                            mb={0.75}
                                                        >
                                                            <Stack direction="row" alignItems="center" spacing={0.75}>
                                                                {isHigh ? (
                                                                    <TrendingDownRoundedIcon
                                                                        sx={{ fontSize: 18, color: accent }}
                                                                    />
                                                                ) : (
                                                                    <WarningAmberRoundedIcon
                                                                        sx={{ fontSize: 18, color: accent }}
                                                                    />
                                                                )}
                                                                <Typography
                                                                    variant="caption"
                                                                    sx={{
                                                                        fontWeight: 800,
                                                                        color: accent,
                                                                        textTransform: 'uppercase',
                                                                        letterSpacing: '0.04em',
                                                                    }}
                                                                >
                                                                    {item.metricLabel}
                                                                </Typography>
                                                            </Stack>
                                                        </Stack>

                                                        <Typography
                                                            variant="subtitle2"
                                                            sx={{ fontWeight: 800, color: '#0f172a', mb: 0.4 }}
                                                        >
                                                            {item.title}
                                                        </Typography>
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                color: '#475569',
                                                                display: 'block',
                                                                lineHeight: 1.5,
                                                            }}
                                                        >
                                                            {item.summary} {item.recommendation}
                                                        </Typography>
                                                    </Box>

                                                    {item.actionTab && (
                                                        <Box>
                                                            <Button
                                                                size="small"
                                                                endIcon={
                                                                    <ArrowForwardRoundedIcon
                                                                        sx={{ fontSize: 15 }}
                                                                    />
                                                                }
                                                                onClick={() => handleWeaknessAction(item)}
                                                                sx={{
                                                                    px: 1.25,
                                                                    py: 0.4,
                                                                    borderRadius: 1.5,
                                                                    textTransform: 'none',
                                                                    fontWeight: 800,
                                                                    fontSize: '0.75rem',
                                                                    color: accent,
                                                                    bgcolor: '#ffffff',
                                                                    border: `1px solid ${alpha(accent, 0.3)}`,
                                                                    '&:hover': {
                                                                        bgcolor: alpha(accent, 0.08),
                                                                    },
                                                                }}
                                                            >
                                                                {item.actionTab === 'foundations'
                                                                    ? 'Train in Learn Chess'
                                                                    : 'Inspect in Openings'}
                                                            </Button>
                                                        </Box>
                                                    )}
                                                </Box>
                                            );
                                        })}
                                    </Box>

                                    {/* Phase Performance Bar Row */}
                                    <Box
                                        sx={{
                                            mt: 2.5,
                                            pt: 2,
                                            borderTop: '1px solid #f1f5f9',
                                            display: 'grid',
                                            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
                                            gap: 2,
                                        }}
                                    >
                                        {analysis.phaseBreakdown.map((phase) => (
                                            <Box key={phase.label}>
                                                <Stack
                                                    direction="row"
                                                    justifyContent="space-between"
                                                    alignItems="baseline"
                                                    mb={0.5}
                                                >
                                                    <Typography
                                                        variant="caption"
                                                        sx={{ fontWeight: 700, color: '#334155' }}
                                                    >
                                                        {phase.label}{' '}
                                                        <Box component="span" sx={{ color: '#94a3b8' }}>
                                                            ({phase.rangeLabel})
                                                        </Box>
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 800,
                                                            color:
                                                                phase.games === 0
                                                                    ? '#94a3b8'
                                                                    : phase.winRate >= 52
                                                                      ? SUCCESS_GREEN
                                                                      : phase.winRate < 45
                                                                        ? LOSS_RED
                                                                        : AMBER_XP,
                                                        }}
                                                    >
                                                        {phase.games > 0 ? `${phase.winRate}%` : '—'}
                                                    </Typography>
                                                </Stack>
                                                <LinearProgress
                                                    variant="determinate"
                                                    value={phase.games > 0 ? phase.winRate : 0}
                                                    sx={{
                                                        height: 6,
                                                        borderRadius: 999,
                                                        bgcolor: '#eef2f7',
                                                        '& .MuiLinearProgress-bar': {
                                                            borderRadius: 999,
                                                            bgcolor:
                                                                phase.winRate >= 52
                                                                    ? SUCCESS_GREEN
                                                                    : phase.winRate < 45
                                                                      ? LOSS_RED
                                                                      : AMBER_XP,
                                                        },
                                                    }}
                                                />
                                            </Box>
                                        ))}
                                    </Box>
                                </Box>
                            </Paper>

                            {/* YOUR LAST GAME Hero Card (Lotus Chess style) */}
                            {lastGame && (
                                <Box>
                                    <Typography
                                        variant="subtitle1"
                                        sx={{ fontWeight: 800, color: '#0f172a', mb: 1.5 }}
                                    >
                                        Your last game
                                    </Typography>

                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p: { xs: 2, sm: 2.5 },
                                            borderRadius: 3.5,
                                            bgcolor: '#ffffff',
                                            border: '1px solid #e5e9f0',
                                            boxShadow: '0 8px 26px -10px rgba(15, 23, 42, 0.08)',
                                        }}
                                    >
                                        <Stack
                                            direction={{ xs: 'column', sm: 'row' }}
                                            spacing={2.5}
                                            alignItems={{ xs: 'stretch', sm: 'center' }}
                                        >
                                            <Box sx={{ width: { xs: 112, sm: 108 }, mx: { xs: 'auto', sm: 0 } }}>
                                                <MiniChessBoard
                                                    fen={lastGame.finalFen}
                                                    orientation={lastGame.playerColor}
                                                    boardTheme="walnut"
                                                    size={108}
                                                    borderRadius={2}
                                                />
                                            </Box>

                                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    justifyContent="space-between"
                                                    spacing={1}
                                                >
                                                    <Box sx={{ minWidth: 0 }}>
                                                        <Typography
                                                            variant="h6"
                                                            noWrap
                                                            sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}
                                                        >
                                                            {lastGame.opponentName}
                                                        </Typography>
                                                        <Typography
                                                            variant="body2"
                                                            sx={{ fontWeight: 700, color: '#64748b' }}
                                                        >
                                                            {lastGame.opponentRating}
                                                        </Typography>
                                                    </Box>

                                                    <Typography
                                                        variant="subtitle1"
                                                        sx={{
                                                            fontWeight: 800,
                                                            color:
                                                                lastGame.outcome === 'win'
                                                                    ? SUCCESS_GREEN
                                                                    : lastGame.outcome === 'loss'
                                                                      ? LOSS_RED
                                                                      : '#64748b',
                                                        }}
                                                    >
                                                        {lastGame.outcome === 'win'
                                                            ? 'Won'
                                                            : lastGame.outcome === 'loss'
                                                              ? 'Lost'
                                                              : 'Draw'}
                                                    </Typography>
                                                </Stack>

                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    spacing={1}
                                                    flexWrap="wrap"
                                                    useFlexGap
                                                    sx={{ mt: 1 }}
                                                >
                                                    <Chip
                                                        size="small"
                                                        label={lastGame.openingName}
                                                        sx={{
                                                            fontWeight: 700,
                                                            fontSize: '0.725rem',
                                                            bgcolor: '#f1f5f9',
                                                            color: '#334155',
                                                        }}
                                                    />
                                                    {lastGame.playerAccuracy !== null && (
                                                        <Chip
                                                            size="small"
                                                            label={`${lastGame.playerAccuracy.toFixed(1)}% accuracy`}
                                                            sx={{
                                                                fontWeight: 700,
                                                                fontSize: '0.725rem',
                                                                bgcolor: alpha(BRAND_BLUE, 0.08),
                                                                color: BRAND_BLUE,
                                                            }}
                                                        />
                                                    )}
                                                </Stack>

                                                <Stack
                                                    direction={{ xs: 'column', sm: 'row' }}
                                                    alignItems={{ xs: 'stretch', sm: 'center' }}
                                                    justifyContent="space-between"
                                                    spacing={1.5}
                                                    sx={{ mt: 2 }}
                                                >
                                                    <Stack direction="row" alignItems="center" spacing={0.75}>
                                                        <TimeClassIcon timeClass={lastGame.timeClass} />
                                                        <Typography
                                                            variant="caption"
                                                            sx={{ color: '#64748b', fontWeight: 600 }}
                                                        >
                                                            {formatRelativeTime(lastGame.endTime)} ·{' '}
                                                            {formatTimeControlLabel(lastGame.timeControl)}
                                                        </Typography>
                                                    </Stack>

                                                    <Button
                                                        variant="contained"
                                                        onClick={() => setReviewGame(lastGame)}
                                                        sx={{
                                                            px: 3,
                                                            py: 0.95,
                                                            borderRadius: 2.25,
                                                            textTransform: 'none',
                                                            fontWeight: 800,
                                                            bgcolor: ACCENT_ORANGE,
                                                            boxShadow: `0 6px 16px ${alpha(ACCENT_ORANGE, 0.28)}`,
                                                            '&:hover': { bgcolor: '#c2410c' },
                                                        }}
                                                    >
                                                        Get Game Review
                                                    </Button>
                                                </Stack>
                                            </Box>
                                        </Stack>
                                    </Paper>
                                </Box>
                            )}

                            {/* EARLIER GAMES Feed */}
                            <Box>
                                <Stack
                                    direction={{ xs: 'column', sm: 'row' }}
                                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                                    justifyContent="space-between"
                                    spacing={1.5}
                                    mb={1.75}
                                >
                                    <Stack direction="row" alignItems="baseline" spacing={1.25}>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                            Earlier Games
                                        </Typography>
                                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>
                                            {filteredEarlierGames.length} games
                                        </Typography>
                                    </Stack>

                                    {/* Filter Pills */}
                                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                                        {(
                                            [
                                                { key: 'all', label: 'All' },
                                                { key: 'rapid', label: 'Rapid' },
                                                { key: 'blitz', label: 'Blitz' },
                                                { key: 'bullet', label: 'Bullet' },
                                                { key: 'win', label: 'Wins' },
                                                { key: 'loss', label: 'Losses' },
                                            ] as Array<{ key: GameFilter; label: string }>
                                        ).map((item) => {
                                            const active = filter === item.key;
                                            return (
                                                <Chip
                                                    key={item.key}
                                                    size="small"
                                                    label={item.label}
                                                    onClick={() => {
                                                        setFilter(item.key);
                                                        setVisibleCount(12);
                                                    }}
                                                    sx={{
                                                        fontWeight: 700,
                                                        fontSize: '0.75rem',
                                                        cursor: 'pointer',
                                                        bgcolor: active ? BRAND_BLUE : '#ffffff',
                                                        color: active ? '#ffffff' : '#475569',
                                                        border: '1px solid',
                                                        borderColor: active ? BRAND_BLUE : '#e2e8f0',
                                                        '&:hover': {
                                                            bgcolor: active ? '#124578' : '#f8fafc',
                                                        },
                                                    }}
                                                />
                                            );
                                        })}
                                    </Stack>
                                </Stack>

                                {filteredEarlierGames.length === 0 ? (
                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p: 4,
                                            textAlign: 'center',
                                            borderRadius: 3,
                                            bgcolor: '#ffffff',
                                            border: '1px solid #e5e9f0',
                                        }}
                                    >
                                        <Typography variant="body2" sx={{ color: '#64748b' }}>
                                            No games match this filter.
                                        </Typography>
                                    </Paper>
                                ) : (
                                    <Stack spacing={1.5}>
                                        {filteredEarlierGames.slice(0, visibleCount).map((game) => {
                                            const outcomeColor =
                                                game.outcome === 'win'
                                                    ? SUCCESS_GREEN
                                                    : game.outcome === 'loss'
                                                      ? LOSS_RED
                                                      : '#64748b';

                                            return (
                                                <Paper
                                                    key={game.id}
                                                    elevation={0}
                                                    onClick={() => setReviewGame(game)}
                                                    sx={{
                                                        p: 1.75,
                                                        borderRadius: 3,
                                                        bgcolor: '#ffffff',
                                                        border: '1px solid #e5e9f0',
                                                        cursor: 'pointer',
                                                        transition:
                                                            'border-color 150ms ease, transform 150ms ease, box-shadow 150ms ease',
                                                        '&:hover': {
                                                            borderColor: alpha(BRAND_BLUE, 0.35),
                                                            boxShadow:
                                                                '0 6px 20px -10px rgba(15, 23, 42, 0.14)',
                                                            transform: 'translateY(-1px)',
                                                        },
                                                    }}
                                                >
                                                    <Stack direction="row" spacing={2} alignItems="center">
                                                        <MiniChessBoard
                                                            fen={game.finalFen}
                                                            orientation={game.playerColor}
                                                            boardTheme="walnut"
                                                            size={74}
                                                            borderRadius={1.75}
                                                        />

                                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                                            <Stack
                                                                direction="row"
                                                                alignItems="flex-start"
                                                                justifyContent="space-between"
                                                                spacing={1}
                                                            >
                                                                <Box sx={{ minWidth: 0 }}>
                                                                    <Typography
                                                                        variant="subtitle2"
                                                                        noWrap
                                                                        sx={{
                                                                            fontWeight: 800,
                                                                            color: '#0f172a',
                                                                            fontSize: '0.95rem',
                                                                        }}
                                                                    >
                                                                        {game.opponentName}
                                                                    </Typography>
                                                                    <Typography
                                                                        variant="caption"
                                                                        sx={{
                                                                            fontWeight: 700,
                                                                            color: '#64748b',
                                                                            display: 'block',
                                                                        }}
                                                                    >
                                                                        {game.opponentRating} ·{' '}
                                                                        {game.openingName}
                                                                    </Typography>
                                                                </Box>

                                                                <Typography
                                                                    variant="subtitle2"
                                                                    sx={{
                                                                        fontWeight: 800,
                                                                        color: outcomeColor,
                                                                        flexShrink: 0,
                                                                    }}
                                                                >
                                                                    {game.outcome === 'win'
                                                                        ? 'Won'
                                                                        : game.outcome === 'loss'
                                                                          ? 'Lost'
                                                                          : 'Draw'}
                                                                </Typography>
                                                            </Stack>

                                                            <Stack
                                                                direction="row"
                                                                alignItems="center"
                                                                justifyContent="space-between"
                                                                sx={{ mt: 1 }}
                                                            >
                                                                <Stack
                                                                    direction="row"
                                                                    alignItems="center"
                                                                    spacing={0.75}
                                                                >
                                                                    <Typography
                                                                        variant="caption"
                                                                        sx={{ color: '#94a3b8', fontWeight: 600 }}
                                                                    >
                                                                        {formatRelativeTime(game.endTime)}
                                                                    </Typography>
                                                                    {game.playerAccuracy !== null && (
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
                                                                            <Typography
                                                                                variant="caption"
                                                                                sx={{
                                                                                    color: ACCENT_ORANGE,
                                                                                    fontWeight: 700,
                                                                                }}
                                                                            >
                                                                                analyzed ({game.playerAccuracy.toFixed(0)}%)
                                                                            </Typography>
                                                                        </>
                                                                    )}
                                                                </Stack>

                                                                <Stack direction="row" alignItems="center" spacing={0.5}>
                                                                    <TimeClassIcon timeClass={game.timeClass} />
                                                                    <Typography
                                                                        variant="caption"
                                                                        sx={{ fontWeight: 700, color: '#64748b' }}
                                                                    >
                                                                        {formatTimeControlLabel(game.timeControl)}
                                                                    </Typography>
                                                                </Stack>
                                                            </Stack>
                                                        </Box>
                                                    </Stack>
                                                </Paper>
                                            );
                                        })}

                                        {filteredEarlierGames.length > visibleCount && (
                                            <Button
                                                variant="outlined"
                                                onClick={() => setVisibleCount((c) => c + 12)}
                                                sx={{
                                                    py: 1.1,
                                                    borderRadius: 2.5,
                                                    textTransform: 'none',
                                                    fontWeight: 700,
                                                    borderColor: '#cbd5e1',
                                                    color: '#334155',
                                                    bgcolor: '#ffffff',
                                                }}
                                            >
                                                Load more games ({filteredEarlierGames.length - visibleCount}{' '}
                                                remaining)
                                            </Button>
                                        )}
                                    </Stack>
                                )}
                            </Box>
                        </Stack>

                        {/* RIGHT STICKY SIDEBAR: Ratings + Streak + Connected Account */}
                        <Stack spacing={2.5} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
                            {/* Blitz / Rapid / Bullet Rating Cards */}
                            <Stack direction="row" spacing={1.25}>
                                {ratingTiles.map((tile) => (
                                    <Tooltip
                                        key={tile.label}
                                        title={tile.best ? `Peak ${tile.label}: ${tile.best}` : tile.label}
                                        arrow
                                    >
                                        <Paper
                                            elevation={0}
                                            sx={{
                                                flex: 1,
                                                p: 1.6,
                                                borderRadius: 3,
                                                bgcolor: '#ffffff',
                                                border: '1px solid #e5e9f0',
                                                boxShadow: '0 4px 16px -8px rgba(15, 23, 42, 0.06)',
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
                                                    sx={{ fontWeight: 700, color: '#64748b' }}
                                                >
                                                    {tile.label}
                                                </Typography>
                                                {tile.icon}
                                            </Stack>
                                            <Typography
                                                variant="h6"
                                                sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}
                                            >
                                                {tile.rating ?? '—'}
                                            </Typography>
                                        </Paper>
                                    </Tooltip>
                                ))}
                            </Stack>

                            {/* Daily Streak Card (Unified with Foundations) */}
                            {roadmap && (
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
                                        spacing={1.5}
                                        mb={2}
                                    >
                                        <Box>
                                            <Typography
                                                variant="h6"
                                                sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}
                                            >
                                                {roadmap.currentStreak}{' '}
                                                {roadmap.currentStreak === 1 ? 'Day' : 'Days'} Streak
                                            </Typography>
                                            <Typography
                                                variant="caption"
                                                sx={{
                                                    color: roadmap.completedToday
                                                        ? '#047857'
                                                        : '#64748b',
                                                    fontWeight: 600,
                                                    display: 'block',
                                                    mt: 0.35,
                                                }}
                                            >
                                                {roadmap.completedToday
                                                    ? 'Completed for today'
                                                    : 'Finish a lesson today to extend your streak'}
                                            </Typography>
                                        </Box>
                                        <Box
                                            sx={{
                                                width: 44,
                                                height: 44,
                                                borderRadius: 2.5,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                bgcolor:
                                                    roadmap.currentStreak > 0 ? '#fff7ed' : '#f1f5f9',
                                                border: '1px solid',
                                                borderColor:
                                                    roadmap.currentStreak > 0
                                                        ? '#fed7aa'
                                                        : '#e2e8f0',
                                            }}
                                        >
                                            <LocalFireDepartmentRoundedIcon
                                                sx={{
                                                    fontSize: 26,
                                                    color:
                                                        roadmap.currentStreak > 0
                                                            ? ACCENT_ORANGE
                                                            : '#cbd5e1',
                                                }}
                                            />
                                        </Box>
                                    </Stack>

                                    <Stack direction="row" justifyContent="space-between" spacing={0.5}>
                                        {roadmap.weekDays.map((day) => (
                                            <Stack key={day.date} alignItems="center" spacing={0.6}>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        fontWeight: 700,
                                                        fontSize: '0.7rem',
                                                        color:
                                                            day.today || day.completed
                                                                ? ACCENT_ORANGE
                                                                : '#64748b',
                                                    }}
                                                >
                                                    {day.label}
                                                </Typography>
                                                <Box
                                                    sx={{
                                                        width: 28,
                                                        height: 28,
                                                        borderRadius: '50%',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        bgcolor: day.completed
                                                            ? ACCENT_ORANGE
                                                            : '#f1f5f9',
                                                        color: day.completed
                                                            ? '#ffffff'
                                                            : 'transparent',
                                                        border:
                                                            day.today && !day.completed
                                                                ? `2px solid ${ACCENT_ORANGE}`
                                                                : '1px solid transparent',
                                                    }}
                                                >
                                                    <CheckRoundedIcon sx={{ fontSize: 15 }} />
                                                </Box>
                                            </Stack>
                                        ))}
                                    </Stack>
                                </Paper>
                            )}

                            {/* Connected Chess.com Account Card */}
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2.25,
                                    borderRadius: 3.5,
                                    bgcolor: '#ffffff',
                                    border: '1px solid #e5e9f0',
                                    boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.05)',
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    spacing={1.5}
                                >
                                    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ minWidth: 0 }}>
                                        <Avatar
                                            src={overview.profile.avatar}
                                            sx={{
                                                width: 40,
                                                height: 40,
                                                bgcolor: BRAND_BLUE,
                                                fontWeight: 800,
                                            }}
                                        >
                                            {overview.profile.username.slice(0, 2).toUpperCase()}
                                        </Avatar>
                                        <Box sx={{ minWidth: 0 }}>
                                            <Typography
                                                variant="subtitle2"
                                                noWrap
                                                sx={{ fontWeight: 800, color: '#0f172a' }}
                                            >
                                                {overview.profile.username}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: '#64748b' }}>
                                                Synced from Chess.com
                                            </Typography>
                                        </Box>
                                    </Stack>

                                    <Tooltip title="Refresh games from Chess.com">
                                        <IconButton
                                            size="small"
                                            onClick={refresh}
                                            disabled={loading}
                                            sx={{
                                                border: '1px solid #e2e8f0',
                                                bgcolor: '#f8fafc',
                                            }}
                                        >
                                            {loading ? (
                                                <CircularProgress size={16} />
                                            ) : (
                                                <RefreshRoundedIcon fontSize="small" />
                                            )}
                                        </IconButton>
                                    </Tooltip>
                                </Stack>

                                <Stack direction="row" spacing={1} mt={2}>
                                    <Button
                                        fullWidth
                                        size="small"
                                        variant="contained"
                                        onClick={() => router.push('/openings')}
                                        sx={{
                                            py: 0.85,
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            bgcolor: BRAND_BLUE,
                                            '&:hover': { bgcolor: '#124578' },
                                        }}
                                    >
                                        View Openings
                                    </Button>
                                    <Button
                                        fullWidth
                                        size="small"
                                        variant="outlined"
                                        onClick={() => router.push('/account/profile')}
                                        sx={{
                                            py: 0.85,
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            borderColor: '#cbd5e1',
                                            color: '#475569',
                                        }}
                                    >
                                        Switch
                                    </Button>
                                </Stack>
                            </Paper>
                        </Stack>
                    </Box>
                )}
            </Box>

            <GameReviewDialog game={reviewGame} onClose={() => setReviewGame(null)} />
        </DashboardContent>
    );
}
