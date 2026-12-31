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
import { useAppLanguage } from 'src/utils/i18n';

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
    const { lang, isEs, isPt, pick } = useAppLanguage();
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
        const onUpdate = () => setGemTick((t) => t + 1);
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
            label: pick('Rapid', 'Rápida', 'Rápida'),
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
                        {pick(
                            'Connect your Chess.com account',
                            'Conecta tu cuenta de Chess.com',
                            'Conecte sua conta do Chess.com'
                        )}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
                        {pick(
                            'Link your Chess.com username to sync your recent games, discover your weaker sides, and explore your opening win rates.',
                            'Vincula tu usuario de Chess.com para sincronizar tus partidas recientes, descubrir tus puntos débiles y ver tus tasas de victoria por apertura.',
                            'Vincule seu usuário do Chess.com para sincronizar suas partidas recentes, descobrir seus pontos fracos e explorar suas taxas de vitória por abertura.'
                        )}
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
                        {pick('Go to Profile', 'Ir al Perfil', 'Ir para o Perfil')}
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
                            {isPt ? (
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
                                    {pick('Retry', 'Reintentar', 'Tentar novamente')}
                                </Button>
                                <Button
                                    size="small"
                                    color="inherit"
                                    onClick={() => router.push('/account/profile')}
                                >
                                    {pick('Update Profile', 'Actualizar perfil', 'Atualizar perfil')}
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
                            gap: { xs: 3, lg: 3 },
                            alignItems: 'start',
                        }}
                    >
                        {/* LEFT / MAIN COLUMN: Mule Chess Mentor + SRS Due Review + Last Game + Earlier Games */}
                        <Stack spacing={3.5} sx={{ minWidth: 0 }}>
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
                                            {pick('Your last game', 'Tu última partida', 'Sua última partida')}
                                        </Typography>

                                        <Stack direction="row" alignItems="center" spacing={0.5}>
                                            <Tooltip
                                                title={
                                                    lastSyncedAt
                                                        ? pick(
                                                              `Loaded from saved database snapshot · Last synced ${new Date(lastSyncedAt).toLocaleString()}`,
                                                              `Cargado desde tu copia guardada · Última sincronización ${new Date(lastSyncedAt).toLocaleString()}`,
                                                              `Carregado da cópia salva · Última sincronização ${new Date(lastSyncedAt).toLocaleString()}`
                                                          )
                                                        : pick(
                                                              'Loaded from saved database snapshot · Refreshes automatically once a day at night',
                                                              'Cargado desde tu copia guardada · Se actualiza automáticamente una vez al día por la noche',
                                                              'Carregado da cópia salva · Atualiza automaticamente uma vez por dia à noite'
                                                          )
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
                                                    {pick(
                                                        `${syncPlatformLabel} games auto-refresh once a day`,
                                                        `Las partidas de ${syncPlatformLabel} se actualizan una vez al día`,
                                                        `As partidas do ${syncPlatformLabel} são atualizadas automaticamente uma vez por dia`
                                                    )}
                                                </Typography>
                                            </Tooltip>
                                            <Tooltip
                                                title={pick(
                                                    `Sync latest ${syncPlatformLabel} games now`,
                                                    `Sincronizar las últimas partidas de ${syncPlatformLabel} ahora`,
                                                    `Sincronizar as últimas partidas do ${syncPlatformLabel} agora`
                                                )}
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
                                            p: { xs: 2, sm: 2.5 },
                                            borderRadius: 3.5,
                                            bgcolor: 'background.paper',
                                            border: '1px solid var(--palette-divider)',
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
                                                            sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}
                                                        >
                                                            {lastGame.opponentName}
                                                        </Typography>
                                                        <Typography
                                                            variant="body2"
                                                            sx={{ fontWeight: 700, color: 'text.secondary' }}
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
                                                            ? pick('Won', 'Victoria', 'Vitória')
                                                            : lastGame.outcome === 'loss'
                                                              ? pick('Lost', 'Derrota', 'Derrota')
                                                              : pick('Draw', 'Tablas', 'Empate')}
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
                                                        label={translateOpeningName(lastGame.openingName, lang)}
                                                        sx={{
                                                            fontWeight: 700,
                                                            fontSize: '0.725rem',
                                                            bgcolor: 'background.neutral',
                                                            color: 'text.secondary',
                                                        }}
                                                    />
                                                    {lastGame.playerAccuracy !== null && (
                                                        <Chip
                                                            size="small"
                                                            label={pick(
                                                                `${lastGame.playerAccuracy.toFixed(1)}% accuracy`,
                                                                `${lastGame.playerAccuracy.toFixed(1)}% precisión`,
                                                                `${lastGame.playerAccuracy.toFixed(1)}% precisão`
                                                            )}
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
                                                        {pick(
                                                            'Get Game Review',
                                                            'Ver análisis de partida',
                                                            'Ver análise da partida'
                                                        )}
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
                                            {pick('Earlier Games', 'Partidas anteriores', 'Partidas anteriores')}
                                        </Typography>
                                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                            {filteredEarlierGames.length} {pick('games', 'partidas', 'partidas')}
                                        </Typography>
                                    </Stack>

                                    {/* Filter Pills */}
                                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                                        {(
                                            [
                                                { key: 'all', label: pick('All', 'Todas', 'Todas') },
                                                { key: 'rapid', label: pick('Rapid', 'Rápida', 'Rápida') },
                                                { key: 'blitz', label: 'Blitz' },
                                                { key: 'bullet', label: 'Bullet' },
                                                { key: 'win', label: pick('Wins', 'Victorias', 'Vitórias') },
                                                { key: 'loss', label: pick('Losses', 'Derrotas', 'Derrotas') },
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
                                            {pick(
                                                'No games match this filter.',
                                                'Ninguna partida coincide con este filtro.',
                                                'Nenhuma partida corresponde a este filtro.'
                                            )}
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
                                                                            color: 'text.primary',
                                                                            fontSize: '0.95rem',
                                                                        }}
                                                                    >
                                                                        {game.opponentName}
                                                                    </Typography>
                                                                    <Typography
                                                                        variant="caption"
                                                                        sx={{
                                                                            fontWeight: 700,
                                                                            color: 'text.secondary',
                                                                            display: 'block',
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
                                                                        ? pick('Won', 'Victoria', 'Vitória')
                                                                        : game.outcome === 'loss'
                                                                          ? pick('Lost', 'Derrota', 'Derrota')
                                                                          : pick('Draw', 'Tablas', 'Empate')}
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
                                                                                {pick(
                                                                                    `analyzed (${game.playerAccuracy.toFixed(0)}%)`,
                                                                                    `analizada (${game.playerAccuracy.toFixed(0)}%)`,
                                                                                    `analisada (${game.playerAccuracy.toFixed(0)}%)`
                                                                                )}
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
                                                {pick(
                                                    `Load more games (${filteredEarlierGames.length - visibleCount} remaining)`,
                                                    `Cargar más partidas (${filteredEarlierGames.length - visibleCount} restantes)`,
                                                    `Carregar mais partidas (${filteredEarlierGames.length - visibleCount} restantes)`
                                                )}
                                            </Button>
                                        )}
                                    </Stack>
                                )}
                            </Box>
                        </Stack>

                        {/* RIGHT STICKY SIDEBAR: Ratings + Streak + Connected Account */}
                        <Stack spacing={2.5} sx={{ position: { lg: 'sticky' }, top: { lg: 24 }, minWidth: 0 }}>
                            {/* Blitz / Rapid / Bullet Rating Cards */}
                            <Stack direction="row" spacing={1.25}>
                                {ratingTiles.map((tile) => (
                                    <Tooltip
                                        key={tile.label}
                                        title={
                                            tile.best
                                                ? pick(
                                                      `Peak ${tile.label}: ${tile.best}`,
                                                      `Máximo ${tile.label}: ${tile.best}`,
                                                      `Máximo ${tile.label}: ${tile.best}`
                                                  )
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
                                                {isPt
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
                                                    ? pick('Completed for today', 'Completado hoy', 'Concluído hoje')
                                                    : pick(
                                                          'Finish a lesson today to extend your streak',
                                                          'Termina una lección hoy para extender tu racha',
                                                          'Conclua uma lição hoje para manter sua sequência'
                                                      )}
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
                                                ? pick('Mule Gem', 'Gema Mule', 'Gema Mule')
                                                : pick('Mule Gems', 'Gemas Mule', 'Gemas Mule')}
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
                                            {pick(
                                                'Your total Mule Chess Gems',
                                                'Tu total de Gemas Mule Chess',
                                                'Seu total de Gemas Mule Chess'
                                            )}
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
                                    {pick('Buy More Gems', 'Comprar más gemas', 'Comprar mais gemas')}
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
                                                {pick(
                                                    `Synced from ${syncPlatformLabel}`,
                                                    `Sincronizado desde ${syncPlatformLabel}`,
                                                    `Sincronizado do ${syncPlatformLabel}`
                                                )}
                                            </Typography>
                                        </Box>
                                    </Stack>

                                    <Tooltip
                                        title={pick(
                                            `Refresh games from ${syncPlatformLabel}`,
                                            `Actualizar partidas desde ${syncPlatformLabel}`,
                                            `Atualizar partidas do ${syncPlatformLabel}`
                                        )}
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
                                        {pick('View Openings', 'Ver aperturas', 'Ver aberturas')}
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
                                        {pick('Switch', 'Cambiar', 'Trocar')}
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
