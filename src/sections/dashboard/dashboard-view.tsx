import { useMemo, useState, useEffect } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import RocketLaunchRoundedIcon from '@mui/icons-material/RocketLaunchRounded';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';

import { getCurrentUser } from 'src/api';
import {
    getFoundationsRoadmap,
    type FoundationRoadmapResponse,
} from 'src/api/foundations';
import { MiniChessBoard } from 'src/components/chess-board';
import { GameReviewDialog } from 'src/components/chess-com/game-review-dialog';
import { MuleGemIcon, getPlayerGemTotals } from 'src/components/gem';
import { MuleMentorCard } from 'src/components/mentor/mule-mentor-card';
import { useChessComData } from 'src/hooks/use-chess-com-data';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import {
    type TimeClass,
    type AnalyzedGame,
    formatRelativeTime,
    formatTimeControlLabel,
} from 'src/utils/chess-analysis';
import { translateOpeningName } from 'src/utils/chess-i18n';
import { useTranslation } from 'src/assets/languages/useTranslation';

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
    const { lang, isEs, isPt, isFr, isKo, isJa, isRu, t } = useTranslation();
    const {
        chessComUsername,
        chessComHandle,
        lichessUsername,
        overview,
        analysis,
        lastSyncedAt,
        loading,
        error,
        refresh,
    } = useChessComData();

    const syncPlatformLabel =
        chessComHandle && lichessUsername
            ? 'Chess.com & Lichess'
            : lichessUsername
              ? 'Lichess'
              : 'Chess.com';

    const [roadmap, setRoadmap] = useState<FoundationRoadmapResponse | null>(null);
    const [filter, setFilter] = useState<GameFilter>('all');
    const [reviewGame, setReviewGame] = useState<AnalyzedGame | null>(null);
    const [visibleCount, setVisibleCount] = useState(12);
    const [gemTick, setGemTick] = useState(0);
    const currentUser = getCurrentUser();

    useEffect(() => {
        const onUpdate = () => setGemTick((prev) => prev + 1);
        window.addEventListener('mule-gems-updated', onUpdate);
        return () => window.removeEventListener('mule-gems-updated', onUpdate);
    }, []);

    const gemTotals = useMemo(
        () => getPlayerGemTotals(currentUser?.userId, roadmap?.totalXp ?? 0),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [currentUser?.userId, roadmap?.totalXp, gemTick]
    );

    useEffect(() => {
        let cancelled = false;
        const loadRoadmap = () => {
            getFoundationsRoadmap()
                .then((data) => {
                    if (!cancelled) setRoadmap(data);
                })
                .catch(() => {
                    // Streak card gracefully falls back
                });
        };
        loadRoadmap();
        window.addEventListener('mule-streak-updated', loadRoadmap);
        return () => {
            cancelled = true;
            window.removeEventListener('mule-streak-updated', loadRoadmap);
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

    const ratingTiles = [
        {
            label: 'Blitz',
            rating: overview?.stats.chess_blitz?.last?.rating,
            best: overview?.stats.chess_blitz?.best?.rating,
            icon: <BoltRoundedIcon sx={{ fontSize: 16, color: AMBER_XP }} />,
        },
        {
            label: t('dashboard.rapid'),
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
                        border: '1px solid var(--palette-divider)',
                        bgcolor: 'background.paper',
                    }}
                >
                    <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', mb: 1 }}>
                        {t('dashboard.connectYourChessComAccount')}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
                        {t('dashboard.linkYourChessComUsername')}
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
                        {t('dashboard.goToProfile')}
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
                        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            {isKo ? (
                                <>
                                    <strong>{chessComUsername}</strong>의 대국을 동기화하고 분석하는
                                    중…
                                </>
                            ) : isJa ? (
                                <>
                                    <strong>{chessComUsername}</strong>の対局を同期・分析中…
                                </>
                            ) : isRu ? (
                                <>
                                    Синхронизация и анализ партий{' '}
                                    <strong>{chessComUsername}</strong>…
                                </>
                            ) : isFr ? (
                                <>
                                    Synchronisation et analyse des parties de{' '}
                                    <strong>{chessComUsername}</strong>…
                                </>
                            ) : isPt ? (
                                <>
                                    Sincronizando e analisando partidas de{' '}
                                    <strong>{chessComUsername}</strong>…
                                </>
                            ) : isEs ? (
                                <>
                                    Sincronizando y analizando partidas de{' '}
                                    <strong>{chessComUsername}</strong>…
                                </>
                            ) : (
                                <>
                                    Syncing and analyzing games for{' '}
                                    <strong>{chessComUsername}</strong>…
                                </>
                            )}
                        </Typography>
                    </Box>
                )}

                {!loading && error && (
                    <Alert
                        severity="error"
                        sx={{ borderRadius: 2.5, mb: 3 }}
                        action={
                            <Stack direction="row" spacing={1}>
                                <Button size="small" color="inherit" onClick={refresh}>
                                    {t('dashboard.retry')}
                                </Button>
                                <Button
                                    size="small"
                                    color="inherit"
                                    onClick={() => router.push('/account/profile')}
                                >
                                    {t('dashboard.updateProfile')}
                                </Button>
                            </Stack>
                        }
                    >
                        {error}
                    </Alert>
                )}

                {overview && analysis && (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: '1fr',
                                lg: 'minmax(0, 1fr) 290px',
                                xl: 'minmax(0, 1fr) 320px',
                            },
                            gap: { xs: 2.25, lg: 3 },
                            alignItems: 'start',
                        }}
                    >
                        {/* LEFT / MAIN COLUMN: Mobile Top Summary + Mule Chess Mentor + Last Game + Earlier Games */}
                        <Stack spacing={{ xs: 2.25, lg: 3.5 }} sx={{ minWidth: 0 }}>
                            {/* Mobile-Only Top Overview: Account + Ratings + Streak & Gems */}
                            <Stack spacing={1.25} sx={{ display: { xs: 'flex', lg: 'none' } }}>
                                {/* Compact Connected Account Header */}
                                <Paper
                                    elevation={0}
                                    sx={{
                                        px: 1.5,
                                        py: 1.1,
                                        borderRadius: 2.75,
                                        bgcolor: 'background.paper',
                                        border: '1px solid var(--palette-divider)',
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        spacing={1}
                                    >
                                        <Stack
                                            direction="row"
                                            alignItems="center"
                                            spacing={1}
                                            sx={{ minWidth: 0 }}
                                        >
                                            <Avatar
                                                src={overview.profile.avatar}
                                                sx={{
                                                    width: 34,
                                                    height: 34,
                                                    bgcolor: BRAND_BLUE,
                                                    fontWeight: 800,
                                                    fontSize: '0.82rem',
                                                }}
                                            >
                                                {overview.profile.username.slice(0, 2).toUpperCase()}
                                            </Avatar>
                                            <Box sx={{ minWidth: 0 }}>
                                                <Typography
                                                    variant="subtitle2"
                                                    noWrap
                                                    sx={{
                                                        fontWeight: 800,
                                                        color: 'text.primary',
                                                        fontSize: '0.86rem',
                                                        lineHeight: 1.2,
                                                    }}
                                                >
                                                    {overview.profile.username}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    noWrap
                                                    sx={{
                                                        color: 'text.secondary',
                                                        fontSize: '0.68rem',
                                                        display: 'block',
                                                    }}
                                                >
                                                    {t('dashboard.syncedFrom', { syncPlatformLabel })}
                                                </Typography>
                                            </Box>
                                        </Stack>

                                        <Stack
                                            direction="row"
                                            alignItems="center"
                                            spacing={0.75}
                                            sx={{ flexShrink: 0 }}
                                        >
                                            <Button
                                                size="small"
                                                variant="contained"
                                                onClick={() => router.push('/openings')}
                                                sx={{
                                                    px: 1.4,
                                                    py: 0.45,
                                                    minWidth: 0,
                                                    borderRadius: 999,
                                                    textTransform: 'none',
                                                    fontWeight: 700,
                                                    fontSize: '0.72rem',
                                                    bgcolor: BRAND_BLUE,
                                                    boxShadow: 'none',
                                                    '&:hover': { bgcolor: '#124578' },
                                                }}
                                            >
                                                {t('dashboard.viewOpenings')}
                                            </Button>
                                            <IconButton
                                                size="small"
                                                onClick={refresh}
                                                disabled={loading}
                                                aria-label={t('dashboard.refreshGamesFrom', { syncPlatformLabel })}
                                                sx={{
                                                    width: 30,
                                                    height: 30,
                                                    border: '1px solid var(--palette-divider)',
                                                    bgcolor: 'background.neutral',
                                                }}
                                            >
                                                {loading ? (
                                                    <CircularProgress size={14} />
                                                ) : (
                                                    <RefreshRoundedIcon sx={{ fontSize: 16 }} />
                                                )}
                                            </IconButton>
                                        </Stack>
                                    </Stack>
                                </Paper>

                                {/* 3-Column Ratings Row (Blitz / Rapid / Bullet) */}
                                <Box
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                                        gap: 1,
                                    }}
                                >
                                    {ratingTiles.map((tile) => (
                                        <Paper
                                            key={`mobile-${tile.label}`}
                                            elevation={0}
                                            sx={{
                                                px: 1.25,
                                                py: 1.1,
                                                borderRadius: 2.5,
                                                bgcolor: 'background.paper',
                                                border: '1px solid var(--palette-divider)',
                                                minWidth: 0,
                                            }}
                                        >
                                            <Stack
                                                direction="row"
                                                alignItems="center"
                                                justifyContent="space-between"
                                                spacing={0.5}
                                                mb={0.35}
                                            >
                                                <Typography
                                                    variant="caption"
                                                    noWrap
                                                    sx={{
                                                        fontWeight: 700,
                                                        color: 'text.secondary',
                                                        fontSize: '0.7rem',
                                                    }}
                                                >
                                                    {tile.label}
                                                </Typography>
                                                {tile.icon}
                                            </Stack>
                                            <Typography
                                                variant="subtitle1"
                                                sx={{
                                                    fontWeight: 800,
                                                    color: 'text.primary',
                                                    lineHeight: 1.15,
                                                    fontSize: '1.05rem',
                                                }}
                                            >
                                                {tile.rating ?? '—'}
                                            </Typography>
                                        </Paper>
                                    ))}
                                </Box>

                                {/* Compact 2-Column Streak + Mule Gems Row */}
                                <Box
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: roadmap
                                            ? 'repeat(2, minmax(0, 1fr))'
                                            : '1fr',
                                        gap: 1,
                                    }}
                                >
                                    {roadmap && (
                                        <Paper
                                            elevation={0}
                                            sx={{
                                                p: 1.35,
                                                borderRadius: 2.5,
                                                bgcolor: 'background.paper',
                                                border: '1px solid var(--palette-divider)',
                                                minWidth: 0,
                                                display: 'flex',
                                                flexDirection: 'column',
                                                justifyContent: 'space-between',
                                                gap: 1,
                                            }}
                                        >
                                            <Stack
                                                direction="row"
                                                alignItems="center"
                                                justifyContent="space-between"
                                                spacing={0.5}
                                            >
                                                <Typography
                                                    variant="caption"
                                                    noWrap
                                                    sx={{
                                                        fontWeight: 800,
                                                        color: 'text.primary',
                                                        fontSize: '0.78rem',
                                                    }}
                                                >
                                                    {isKo
                                                        ? `${roadmap.currentStreak}일 연속`
                                                        : isJa
                                                          ? `${roadmap.currentStreak}日連続`
                                                          : isRu
                                                            ? `Серия: ${roadmap.currentStreak}`
                                                            : isFr
                                                              ? `Série : ${roadmap.currentStreak} j`
                                                              : isPt
                                                                ? `${roadmap.currentStreak} ${roadmap.currentStreak === 1 ? 'dia' : 'dias'}`
                                                                : isEs
                                                                  ? `${roadmap.currentStreak} ${roadmap.currentStreak === 1 ? 'día' : 'días'}`
                                                                  : `${roadmap.currentStreak} ${roadmap.currentStreak === 1 ? 'Day' : 'Days'}`}
                                                </Typography>
                                                <LocalFireDepartmentRoundedIcon
                                                    sx={{
                                                        fontSize: 18,
                                                        color:
                                                            roadmap.currentStreak > 0
                                                                ? ACCENT_ORANGE
                                                                : '#cbd5e1',
                                                        flexShrink: 0,
                                                    }}
                                                />
                                            </Stack>
                                            <Stack
                                                direction="row"
                                                justifyContent="space-between"
                                                spacing={0.25}
                                            >
                                                {roadmap.weekDays.map((day) => (
                                                    <Box
                                                        key={`m-day-${day.date}`}
                                                        sx={{
                                                            width: 18,
                                                            height: 18,
                                                            borderRadius: '50%',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            bgcolor: day.completed
                                                                ? ACCENT_ORANGE
                                                                : 'background.neutral',
                                                            color: day.completed
                                                                ? '#ffffff'
                                                                : 'transparent',
                                                            border:
                                                                day.today && !day.completed
                                                                    ? `1.5px solid ${ACCENT_ORANGE}`
                                                                    : '1px solid transparent',
                                                        }}
                                                    >
                                                        <CheckRoundedIcon sx={{ fontSize: 11 }} />
                                                    </Box>
                                                ))}
                                            </Stack>
                                        </Paper>
                                    )}

                                    <Paper
                                        elevation={0}
                                        onClick={() => router.push('/gems')}
                                        sx={{
                                            p: 1.35,
                                            borderRadius: 2.5,
                                            bgcolor: 'background.paper',
                                            border: '1px solid var(--palette-divider)',
                                            minWidth: 0,
                                            cursor: 'pointer',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'space-between',
                                            gap: 0.85,
                                        }}
                                    >
                                        <Stack
                                            direction="row"
                                            alignItems="center"
                                            justifyContent="space-between"
                                            spacing={0.5}
                                        >
                                            <Typography
                                                variant="caption"
                                                noWrap
                                                sx={{
                                                    fontWeight: 800,
                                                    color: 'text.primary',
                                                    fontSize: '0.78rem',
                                                }}
                                            >
                                                {gemTotals.totalGems.toLocaleString()}{' '}
                                                {gemTotals.totalGems === 1
                                                    ? t('dashboard.muleGem')
                                                    : t('dashboard.muleGems')}
                                            </Typography>
                                            <MuleGemIcon size={18} />
                                        </Stack>
                                        <Typography
                                            variant="caption"
                                            noWrap
                                            sx={{
                                                fontWeight: 800,
                                                fontSize: '0.7rem',
                                                color: BRAND_BLUE,
                                            }}
                                        >
                                            {t('dashboard.buyMoreGems')} →
                                        </Typography>
                                    </Paper>
                                </Box>
                            </Stack>

                            {/* Mule Chess Mentor: Explains Weaker Sides & Concrete Next Steps */}
                            <MuleMentorCard analysis={analysis} />

                            {/* YOUR LAST GAME Hero Card (Lotus Chess style) */}
                            {lastGame && (
                                <Box>
                                    <Stack
                                        direction={{ xs: 'column', sm: 'row' }}
                                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                                        justifyContent="space-between"
                                        spacing={0.75}
                                        sx={{ mb: 1.5 }}
                                    >
                                        <Typography
                                            variant="subtitle1"
                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                        >
                                            {t('dashboard.yourLastGame')}
                                        </Typography>

                                        <Stack direction="row" alignItems="center" spacing={0.5}>
                                            <Tooltip
                                                title={
                                                    lastSyncedAt
                                                        ? t('dashboard.loadedFromSavedDatabaseSnapshot', { new: new Date(lastSyncedAt).toLocaleString() })
                                                        : t('dashboard.loadedFromSavedDatabaseSnapshot2')
                                                }
                                            >
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        color: 'text.secondary',
                                                        fontWeight: 600,
                                                        fontSize: '0.74rem',
                                                    }}
                                                >
                                                    {t('dashboard.gamesAutoRefreshOnceA', { syncPlatformLabel })}
                                                </Typography>
                                            </Tooltip>
                                            <Tooltip
                                                title={t('dashboard.syncLatestGamesNow', { syncPlatformLabel })}
                                            >
                                                <IconButton
                                                    size="small"
                                                    onClick={refresh}
                                                    disabled={loading}
                                                    sx={{
                                                        width: 26,
                                                        height: 26,
                                                        color: 'text.secondary',
                                                        '&:hover': {
                                                            color: BRAND_BLUE,
                                                            bgcolor: alpha(BRAND_BLUE, 0.08),
                                                        },
                                                    }}
                                                >
                                                    <RefreshRoundedIcon sx={{ fontSize: 16 }} />
                                                </IconButton>
                                            </Tooltip>
                                        </Stack>
                                    </Stack>

                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p: { xs: 1.75, sm: 2.5 },
                                            borderRadius: { xs: 3, sm: 3.5 },
                                            bgcolor: 'background.paper',
                                            border: '1px solid var(--palette-divider)',
                                            boxShadow: '0 8px 26px -10px rgba(15, 23, 42, 0.08)',
                                        }}
                                    >
                                        <Stack
                                            direction="row"
                                            spacing={{ xs: 1.5, sm: 2.5 }}
                                            alignItems={{ xs: 'flex-start', sm: 'center' }}
                                        >
                                            <Box
                                                sx={{
                                                    width: { xs: 84, sm: 108 },
                                                    flexShrink: 0,
                                                }}
                                            >
                                                <MiniChessBoard
                                                    fen={lastGame.finalFen}
                                                    orientation={lastGame.playerColor}
                                                    boardTheme="walnut"
                                                    size="100%"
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
                                                            sx={{
                                                                fontWeight: 800,
                                                                color: 'text.primary',
                                                                lineHeight: 1.2,
                                                                fontSize: { xs: '0.98rem', sm: '1.15rem' },
                                                            }}
                                                        >
                                                            {lastGame.opponentName}
                                                        </Typography>
                                                        <Typography
                                                            variant="body2"
                                                            sx={{
                                                                fontWeight: 700,
                                                                color: 'text.secondary',
                                                                fontSize: { xs: '0.78rem', sm: '0.875rem' },
                                                            }}
                                                        >
                                                            {lastGame.opponentRating}
                                                        </Typography>
                                                    </Box>

                                                    <Typography
                                                        variant="subtitle1"
                                                        sx={{
                                                            fontWeight: 800,
                                                            flexShrink: 0,
                                                            fontSize: { xs: '0.9rem', sm: '1rem' },
                                                            color:
                                                                lastGame.outcome === 'win'
                                                                    ? SUCCESS_GREEN
                                                                    : lastGame.outcome === 'loss'
                                                                      ? LOSS_RED
                                                                      : '#64748b',
                                                        }}
                                                    >
                                                        {lastGame.outcome === 'win'
                                                            ? t('dashboard.won')
                                                            : lastGame.outcome === 'loss'
                                                              ? t('dashboard.lost')
                                                              : t('dashboard.draw')}
                                                    </Typography>
                                                </Stack>

                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    spacing={0.75}
                                                    flexWrap="wrap"
                                                    useFlexGap
                                                    sx={{ mt: 0.85 }}
                                                >
                                                    <Chip
                                                        size="small"
                                                        label={translateOpeningName(lastGame.openingName, lang)}
                                                        sx={{
                                                            maxWidth: '100%',
                                                            height: { xs: 22, sm: 24 },
                                                            fontWeight: 700,
                                                            fontSize: { xs: '0.68rem', sm: '0.725rem' },
                                                            bgcolor: 'background.neutral',
                                                            color: 'text.secondary',
                                                        }}
                                                    />
                                                    {lastGame.playerAccuracy !== null && (
                                                        <Chip
                                                            size="small"
                                                            label={t('dashboard.accuracy', { lastGame: lastGame.playerAccuracy.toFixed(1) })}
                                                            sx={{
                                                                height: { xs: 22, sm: 24 },
                                                                fontWeight: 700,
                                                                fontSize: { xs: '0.68rem', sm: '0.725rem' },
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
                                                    spacing={{ xs: 1, sm: 1.5 }}
                                                    sx={{ mt: { xs: 1.25, sm: 2 } }}
                                                >
                                                    <Stack direction="row" alignItems="center" spacing={0.75}>
                                                        <TimeClassIcon timeClass={lastGame.timeClass} />
                                                        <Typography
                                                            variant="caption"
                                                            sx={{ color: 'text.secondary', fontWeight: 600 }}
                                                        >
                                                            {formatRelativeTime(lastGame.endTime, lang)} ·{' '}
                                                            {formatTimeControlLabel(lastGame.timeControl)}
                                                        </Typography>
                                                    </Stack>

                                                    <Button
                                                        variant="contained"
                                                        onClick={() => setReviewGame(lastGame)}
                                                        sx={{
                                                            px: { xs: 2, sm: 3 },
                                                            py: { xs: 0.85, sm: 0.95 },
                                                            borderRadius: 2.25,
                                                            textTransform: 'none',
                                                            fontWeight: 800,
                                                            fontSize: { xs: '0.84rem', sm: '0.875rem' },
                                                            bgcolor: ACCENT_ORANGE,
                                                            boxShadow: `0 6px 16px ${alpha(ACCENT_ORANGE, 0.28)}`,
                                                            '&:hover': { bgcolor: '#c2410c' },
                                                        }}
                                                    >
                                                        {t('dashboard.getGameReview')}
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
                                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                            {t('dashboard.earlierGames')}
                                        </Typography>
                                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                            {filteredEarlierGames.length} {t('dashboard.games')}
                                        </Typography>
                                    </Stack>

                                    {/* Filter Pills (single scrollable strip on mobile, wrapped on desktop) */}
                                    <Stack
                                        direction="row"
                                        spacing={0.75}
                                        sx={{
                                            width: { xs: '100%', sm: 'auto' },
                                            flexWrap: { xs: 'nowrap', sm: 'wrap' },
                                            overflowX: { xs: 'auto', sm: 'visible' },
                                            pb: { xs: 0.25, sm: 0 },
                                            '&::-webkit-scrollbar': { display: 'none' },
                                            scrollbarWidth: 'none',
                                        }}
                                    >
                                        {(
                                            [
                                                { key: 'all', label: t('dashboard.all') },
                                                { key: 'rapid', label: t('dashboard.rapid') },
                                                { key: 'blitz', label: 'Blitz' },
                                                { key: 'bullet', label: 'Bullet' },
                                                { key: 'win', label: t('dashboard.wins') },
                                                { key: 'loss', label: t('dashboard.losses') },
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
                                                        flexShrink: 0,
                                                        fontWeight: 700,
                                                        fontSize: '0.75rem',
                                                        cursor: 'pointer',
                                                        bgcolor: active ? BRAND_BLUE : 'background.paper',
                                                        color: active ? '#ffffff' : 'text.secondary',
                                                        border: '1px solid',
                                                        borderColor: active ? BRAND_BLUE : 'divider',
                                                        '&:hover': {
                                                            bgcolor: active ? '#124578' : 'background.neutral',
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
                                            bgcolor: 'background.paper',
                                            border: '1px solid var(--palette-divider)',
                                        }}
                                    >
                                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                            {t('dashboard.noGamesMatchThisFilter')}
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
                                                        p: { xs: 1.25, sm: 1.75 },
                                                        borderRadius: { xs: 2.5, sm: 3 },
                                                        bgcolor: 'background.paper',
                                                        border: '1px solid var(--palette-divider)',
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
                                                    <Stack direction="row" spacing={{ xs: 1.25, sm: 2 }} alignItems="center">
                                                        <Box sx={{ width: { xs: 58, sm: 74 }, flexShrink: 0 }}>
                                                            <MiniChessBoard
                                                                fen={game.finalFen}
                                                                orientation={game.playerColor}
                                                                boardTheme="walnut"
                                                                size="100%"
                                                                borderRadius={1.75}
                                                            />
                                                        </Box>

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
                                                                            color: 'text.primary',
                                                                            fontSize: { xs: '0.86rem', sm: '0.95rem' },
                                                                        }}
                                                                    >
                                                                        {game.opponentName}
                                                                    </Typography>
                                                                    <Typography
                                                                        variant="caption"
                                                                        noWrap
                                                                        sx={{
                                                                            fontWeight: 700,
                                                                            color: 'text.secondary',
                                                                            display: 'block',
                                                                            fontSize: { xs: '0.7rem', sm: '0.75rem' },
                                                                        }}
                                                                    >
                                                                        {game.opponentRating} ·{' '}
                                                                        {translateOpeningName(game.openingName, lang)}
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
                                                                        ? t('dashboard.won')
                                                                        : game.outcome === 'loss'
                                                                          ? t('dashboard.lost')
                                                                          : t('dashboard.draw')}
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
                                                                        {formatRelativeTime(game.endTime, lang)}
                                                                    </Typography>
                                                                    {game.playerAccuracy !== null && (
                                                                        <>
                                                                            <Box
                                                                                component="span"
                                                                                sx={{
                                                                                    width: 3,
                                                                                    height: 3,
                                                                                    borderRadius: '50%',
                                                                                    bgcolor: 'background.neutral',
                                                                                }}
                                                                            />
                                                                            <Typography
                                                                                variant="caption"
                                                                                sx={{
                                                                                    color: ACCENT_ORANGE,
                                                                                    fontWeight: 700,
                                                                                }}
                                                                            >
                                                                                {t('dashboard.analyzed', { game: game.playerAccuracy.toFixed(0) })}
                                                                            </Typography>
                                                                        </>
                                                                    )}
                                                                </Stack>

                                                                <Stack direction="row" alignItems="center" spacing={0.5}>
                                                                    <TimeClassIcon timeClass={game.timeClass} />
                                                                    <Typography
                                                                        variant="caption"
                                                                        sx={{ fontWeight: 700, color: 'text.secondary' }}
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
                                                    borderColor: 'divider',
                                                    color: 'text.secondary',
                                                    bgcolor: 'background.paper',
                                                }}
                                            >
                                                {t('dashboard.loadMoreGamesRemaining', { visibleCount: filteredEarlierGames.length - visibleCount })}
                                            </Button>
                                        )}
                                    </Stack>
                                )}
                            </Box>
                        </Stack>

                        {/* RIGHT STICKY SIDEBAR: Ratings + Streak + Connected Account (Desktop lg+) */}
                        <Stack
                            spacing={2.5}
                            sx={{
                                display: { xs: 'none', lg: 'flex' },
                                position: { lg: 'sticky' },
                                top: { lg: 24 },
                                minWidth: 0,
                            }}
                        >
                            {/* Blitz / Rapid / Bullet Rating Cards */}
                            <Stack direction="row" spacing={1.25}>
                                {ratingTiles.map((tile) => (
                                    <Tooltip
                                        key={tile.label}
                                        title={
                                            tile.best
                                                ? t('dashboard.peak', { label: tile.label, best: tile.best })
                                                : tile.label
                                        }
                                        arrow
                                    >
                                        <Paper
                                            elevation={0}
                                            sx={{
                                                flex: 1,
                                                p: 1.6,
                                                borderRadius: 3,
                                                bgcolor: 'background.paper',
                                                border: '1px solid var(--palette-divider)',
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
                                                    sx={{ fontWeight: 700, color: 'text.secondary' }}
                                                >
                                                    {tile.label}
                                                </Typography>
                                                {tile.icon}
                                            </Stack>
                                            <Typography
                                                variant="h6"
                                                sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.1 }}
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
                                        bgcolor: 'background.paper',
                                        border: '1px solid var(--palette-divider)',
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
                                                sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}
                                            >
                                                {isKo
                                                    ? `${roadmap.currentStreak}일 연속 학습`
                                                    : isJa
                                                      ? `${roadmap.currentStreak}日連続記録`
                                                      : isRu
                                                        ? `Серия: ${roadmap.currentStreak} дн.`
                                                        : isFr
                                                          ? `Série de ${roadmap.currentStreak} ${roadmap.currentStreak === 1 ? 'jour' : 'jours'}`
                                                          : isPt
                                                            ? `Sequência de ${roadmap.currentStreak} ${roadmap.currentStreak === 1 ? 'dia' : 'dias'}`
                                                            : isEs
                                                              ? `Racha de ${roadmap.currentStreak} ${roadmap.currentStreak === 1 ? 'día' : 'días'}`
                                                              : `${roadmap.currentStreak} ${roadmap.currentStreak === 1 ? 'Day' : 'Days'} Streak`}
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
                                                    ? t('dashboard.completedForToday')
                                                    : t('dashboard.finishALessonTodayTo')}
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
                                                    roadmap.currentStreak > 0 ? 'rgba(234, 88, 12, 0.12)' : 'background.neutral',
                                                border: '1px solid',
                                                borderColor:
                                                    roadmap.currentStreak > 0
                                                        ? '#fed7aa'
                                                        : 'divider',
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
                                                            : 'background.neutral',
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

                            {/* My Mule Chess Gems Card */}
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2.5,
                                    borderRadius: 3.5,
                                    bgcolor: 'background.paper',
                                    border: '1px solid var(--palette-divider)',
                                    boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.05)',
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    spacing={1.5}
                                >
                                    <Box sx={{ minWidth: 0 }}>
                                        <Typography
                                            variant="h6"
                                            sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}
                                        >
                                            {gemTotals.totalGems.toLocaleString()}{' '}
                                            {gemTotals.totalGems === 1
                                                ? t('dashboard.muleGem')
                                                : t('dashboard.muleGems')}
                                        </Typography>
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                color: 'text.secondary',
                                                fontWeight: 600,
                                                display: 'block',
                                                mt: 0.35,
                                            }}
                                        >
                                            {t('dashboard.yourTotalMuleChessGems')}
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
                                            bgcolor: 'rgba(14, 165, 233, 0.14)',
                                            border: '1px solid #bae6fd',
                                            flexShrink: 0,
                                        }}
                                    >
                                        <MuleGemIcon size={28} />
                                    </Box>
                                </Stack>

                                <Button
                                    fullWidth
                                    size="small"
                                    variant="contained"
                                    onClick={() => router.push('/gems')}
                                    startIcon={<MuleGemIcon size={16} />}
                                    sx={{
                                        mt: 2,
                                        py: 0.9,
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        bgcolor: BRAND_BLUE,
                                        '&:hover': { bgcolor: '#124578' },
                                    }}
                                >
                                    {t('dashboard.buyMoreGems')}
                                </Button>
                            </Paper>

                            {/* Connected Chess.com Account Card */}
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2.25,
                                    borderRadius: 3.5,
                                    bgcolor: 'background.paper',
                                    border: '1px solid var(--palette-divider)',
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
                                                sx={{ fontWeight: 800, color: 'text.primary' }}
                                            >
                                                {overview.profile.username}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                {t('dashboard.syncedFrom', { syncPlatformLabel })}
                                            </Typography>
                                        </Box>
                                    </Stack>

                                    <Tooltip
                                        title={t('dashboard.refreshGamesFrom', { syncPlatformLabel })}
                                    >
                                        <IconButton
                                            size="small"
                                            onClick={refresh}
                                            disabled={loading}
                                            sx={{
                                                border: '1px solid var(--palette-divider)',
                                                bgcolor: 'background.neutral',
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
                                        {t('dashboard.viewOpenings')}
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
                                            borderColor: 'divider',
                                            color: 'text.secondary',
                                        }}
                                    >
                                        {t('dashboard.switch')}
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
