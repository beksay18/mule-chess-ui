import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';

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
    type OpeningStat,
    type AnalyzedGame,
    formatRelativeTime,
    formatTimeControlLabel,
} from 'src/utils/chess-analysis';
import type { PieceColor } from 'src/utils/chess-engine';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';

type SortKey = 'games' | 'weakest' | 'strongest';

function winRateColor(rate: number): string {
    if (rate >= 55) return SUCCESS_GREEN;
    if (rate >= 45) return AMBER_XP;
    return LOSS_RED;
}

export function OpeningsView() {
    const router = useRouter();
    const [searchParams, setSearchParams] = useSearchParams();
    const { chessComUsername, overview, analysis, loading, error, refresh } = useChessComData();

    const initialColor: PieceColor = searchParams.get('color') === 'b' ? 'b' : 'w';
    const [colorTab, setColorTab] = useState<PieceColor>(initialColor);
    const [sortBy, setSortBy] = useState<SortKey>('games');
    const [query, setQuery] = useState('');
    const [selectedOpening, setSelectedOpening] = useState<OpeningStat | null>(null);
    const [reviewGame, setReviewGame] = useState<AnalyzedGame | null>(null);
    const [roadmap, setRoadmap] = useState<FoundationRoadmapResponse | null>(null);

    useEffect(() => {
        const paramColor = searchParams.get('color');
        if (paramColor === 'w' || paramColor === 'b') {
            setColorTab(paramColor);
        }
    }, [searchParams]);

    useEffect(() => {
        let cancelled = false;
        getFoundationsRoadmap()
            .then((data) => {
                if (!cancelled) setRoadmap(data);
            })
            .catch(() => {
                // Optional streak widget
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const handleColorChange = (next: PieceColor) => {
        setColorTab(next);
        setSearchParams({ color: next }, { replace: true });
    };

    const currentOpenings = useMemo(() => {
        if (!analysis) return [];
        const base = colorTab === 'w' ? analysis.whiteOpenings : analysis.blackOpenings;
        const filtered = query.trim()
            ? base.filter(
                  (o) =>
                      o.name.toLowerCase().includes(query.trim().toLowerCase()) ||
                      o.ecoCode.toLowerCase().includes(query.trim().toLowerCase())
              )
            : base;

        const copy = [...filtered];
        if (sortBy === 'weakest') {
            copy.sort((a, b) => a.winRate - b.winRate || b.games - a.games);
        } else if (sortBy === 'strongest') {
            copy.sort((a, b) => b.winRate - a.winRate || b.games - a.games);
        } else {
            copy.sort((a, b) => b.games - a.games || b.winRate - a.winRate);
        }
        return copy;
    }, [analysis, colorTab, query, sortBy]);

    const weakerOpenings = useMemo(() => {
        if (!analysis) return [];
        const base = colorTab === 'w' ? analysis.whiteOpenings : analysis.blackOpenings;
        return [...base]
            .filter((o) => o.games >= 2)
            .sort((a, b) => a.winRate - b.winRate || b.games - a.games)
            .slice(0, 3);
    }, [analysis, colorTab]);

    const strongerOpenings = useMemo(() => {
        if (!analysis) return [];
        const base = colorTab === 'w' ? analysis.whiteOpenings : analysis.blackOpenings;
        return [...base]
            .filter((o) => o.games >= 2)
            .sort((a, b) => b.winRate - a.winRate || b.games - a.games)
            .slice(0, 3);
    }, [analysis, colorTab]);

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
                        Connect Chess.com to see your Openings
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#64748b', mb: 3 }}>
                        Enter your Chess.com username in Profile to view your White and Black
                        openings, win rates, and total games played in each line.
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
            <Box sx={{ maxWidth: 1120, mx: 'auto', width: '100%' }}>
                {loading && !overview && (
                    <Box sx={{ py: 14, textAlign: 'center' }}>
                        <CircularProgress sx={{ color: BRAND_BLUE, mb: 2 }} />
                        <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
                            Building White &amp; Black opening repertoire for{' '}
                            <strong>{chessComUsername}</strong>…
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
                            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 310px' },
                            gap: { xs: 3, lg: 3.5 },
                            alignItems: 'start',
                        }}
                    >
                        {/* LEFT / MAIN COLUMN: White & Black Opening Cards */}
                        <Stack spacing={2.5} sx={{ minWidth: 0 }}>
                            {/* Top Controls Bar */}
                            <Paper
                                elevation={0}
                                sx={{
                                    p: { xs: 1.75, sm: 2 },
                                    borderRadius: 3.5,
                                    bgcolor: '#ffffff',
                                    border: '1px solid #e5e9f0',
                                    boxShadow: '0 4px 18px -8px rgba(15, 23, 42, 0.06)',
                                }}
                            >
                                <Stack
                                    direction={{ xs: 'column', sm: 'row' }}
                                    alignItems={{ xs: 'stretch', sm: 'center' }}
                                    justifyContent="space-between"
                                    spacing={1.5}
                                >
                                    {/* White / Black Segmented Toggle */}
                                    <Stack
                                        direction="row"
                                        spacing={0.75}
                                        sx={{
                                            p: 0.5,
                                            borderRadius: 2.5,
                                            bgcolor: '#f1f5f9',
                                            border: '1px solid #e2e8f0',
                                        }}
                                    >
                                        {(
                                            [
                                                {
                                                    color: 'w' as PieceColor,
                                                    label: 'White Openings',
                                                    count: analysis.whiteStats.games,
                                                    winRate: analysis.whiteStats.winRate,
                                                },
                                                {
                                                    color: 'b' as PieceColor,
                                                    label: 'Black Openings',
                                                    count: analysis.blackStats.games,
                                                    winRate: analysis.blackStats.winRate,
                                                },
                                            ]
                                        ).map((tab) => {
                                            const active = colorTab === tab.color;
                                            return (
                                                <Box
                                                    key={tab.color}
                                                    component="button"
                                                    type="button"
                                                    onClick={() => handleColorChange(tab.color)}
                                                    sx={{
                                                        flex: { xs: 1, sm: 'none' },
                                                        px: 2,
                                                        py: 0.9,
                                                        borderRadius: 2,
                                                        border: 'none',
                                                        cursor: 'pointer',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: 1,
                                                        fontWeight: 800,
                                                        fontSize: '0.825rem',
                                                        bgcolor: active ? '#ffffff' : 'transparent',
                                                        color: active ? '#0f172a' : '#64748b',
                                                        boxShadow: active
                                                            ? '0 2px 8px rgba(15, 23, 42, 0.08)'
                                                            : 'none',
                                                        transition: 'all 150ms ease',
                                                    }}
                                                >
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            width: 11,
                                                            height: 11,
                                                            borderRadius: '50%',
                                                            bgcolor:
                                                                tab.color === 'w'
                                                                    ? '#ffffff'
                                                                    : '#1e293b',
                                                            border: '1.5px solid #475569',
                                                        }}
                                                    />
                                                    <span>{tab.label}</span>
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            fontSize: '0.72rem',
                                                            fontWeight: 700,
                                                            color: active ? BRAND_BLUE : '#94a3b8',
                                                        }}
                                                    >
                                                        ({tab.count})
                                                    </Box>
                                                </Box>
                                            );
                                        })}
                                    </Stack>

                                    {/* Search + Sync */}
                                    <Stack direction="row" spacing={1} alignItems="center">
                                        <TextField
                                            size="small"
                                            placeholder="Search openings…"
                                            value={query}
                                            onChange={(e) => setQuery(e.target.value)}
                                            slotProps={{
                                                input: {
                                                    startAdornment: (
                                                        <InputAdornment position="start">
                                                            <SearchRoundedIcon
                                                                sx={{ fontSize: 18, color: '#94a3b8' }}
                                                            />
                                                        </InputAdornment>
                                                    ),
                                                },
                                            }}
                                            sx={{
                                                width: { xs: '100%', sm: 190 },
                                                '& .MuiOutlinedInput-root': {
                                                    borderRadius: 2,
                                                    bgcolor: '#f8fafc',
                                                },
                                            }}
                                        />
                                        <IconButton
                                            size="small"
                                            onClick={refresh}
                                            disabled={loading}
                                            aria-label="Refresh openings"
                                            sx={{
                                                border: '1px solid #e2e8f0',
                                                bgcolor: '#f8fafc',
                                                width: 36,
                                                height: 36,
                                            }}
                                        >
                                            {loading ? (
                                                <CircularProgress size={16} />
                                            ) : (
                                                <RefreshRoundedIcon fontSize="small" />
                                            )}
                                        </IconButton>
                                    </Stack>
                                </Stack>

                                {/* Sort Pills Row */}
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    flexWrap="wrap"
                                    gap={1}
                                    sx={{ mt: 1.5, pt: 1.5, borderTop: '1px solid #f1f5f9' }}
                                >
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>
                                        Showing {currentOpenings.length}{' '}
                                        {colorTab === 'w' ? 'White' : 'Black'} openings ·{' '}
                                        {colorTab === 'w'
                                            ? analysis.whiteStats.winRate
                                            : analysis.blackStats.winRate}
                                        % overall win rate
                                    </Typography>

                                    <Stack direction="row" spacing={0.75}>
                                        {(
                                            [
                                                { key: 'games', label: 'Most Played' },
                                                { key: 'weakest', label: 'Weakest First' },
                                                { key: 'strongest', label: 'Strongest First' },
                                            ] as Array<{ key: SortKey; label: string }>
                                        ).map((opt) => {
                                            const active = sortBy === opt.key;
                                            return (
                                                <Chip
                                                    key={opt.key}
                                                    size="small"
                                                    label={opt.label}
                                                    onClick={() => setSortBy(opt.key)}
                                                    sx={{
                                                        fontWeight: 700,
                                                        fontSize: '0.725rem',
                                                        cursor: 'pointer',
                                                        bgcolor: active ? BRAND_BLUE : '#f8fafc',
                                                        color: active ? '#ffffff' : '#475569',
                                                        border: '1px solid',
                                                        borderColor: active ? BRAND_BLUE : '#e2e8f0',
                                                        '&:hover': {
                                                            bgcolor: active ? '#124578' : '#f1f5f9',
                                                        },
                                                    }}
                                                />
                                            );
                                        })}
                                    </Stack>
                                </Stack>
                            </Paper>

                            {/* Openings Card Grid (Lotus Chess inspired!) */}
                            {currentOpenings.length === 0 ? (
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
                                    <Typography variant="body2" sx={{ color: '#64748b' }}>
                                        No {colorTab === 'w' ? 'White' : 'Black'} openings found
                                        matching your search.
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
                                    {currentOpenings.map((opening) => {
                                        const rateColor = winRateColor(opening.winRate);
                                        const winPct = (opening.wins / opening.games) * 100;
                                        const drawPct = (opening.draws / opening.games) * 100;
                                        const lossPct = (opening.losses / opening.games) * 100;

                                        return (
                                            <Paper
                                                key={`${opening.color}-${opening.name}`}
                                                elevation={0}
                                                onClick={() => setSelectedOpening(opening)}
                                                sx={{
                                                    p: 2,
                                                    borderRadius: 3.25,
                                                    bgcolor: '#ffffff',
                                                    border: '1px solid #e5e9f0',
                                                    boxShadow:
                                                        '0 4px 18px -8px rgba(15, 23, 42, 0.06)',
                                                    cursor: 'pointer',
                                                    transition:
                                                        'transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    gap: 1.25,
                                                    '&:hover': {
                                                        transform: 'translateY(-3px)',
                                                        borderColor: alpha(BRAND_BLUE, 0.4),
                                                        boxShadow:
                                                            '0 14px 28px -12px rgba(15, 23, 42, 0.14)',
                                                    },
                                                }}
                                            >
                                                {/* Opening Title */}
                                                <Typography
                                                    variant="subtitle2"
                                                    noWrap
                                                    title={opening.name}
                                                    sx={{
                                                        fontWeight: 800,
                                                        fontSize: '0.95rem',
                                                        color: '#0f172a',
                                                        textAlign: 'center',
                                                    }}
                                                >
                                                    {opening.name}
                                                </Typography>

                                                {/* Win Rate + Total Games Row */}
                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    justifyContent="space-between"
                                                    spacing={1}
                                                >
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 800,
                                                            color: rateColor,
                                                            fontSize: '0.76rem',
                                                        }}
                                                    >
                                                        Win rate: {opening.winRate}%
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 700,
                                                            color: '#475569',
                                                            fontSize: '0.76rem',
                                                        }}
                                                    >
                                                        {opening.games}{' '}
                                                        {opening.games === 1 ? 'game' : 'games'} (
                                                        {opening.sharePct}%)
                                                    </Typography>
                                                </Stack>

                                                {/* Mini W / D / L Bar */}
                                                <Box
                                                    sx={{
                                                        height: 5,
                                                        borderRadius: 999,
                                                        overflow: 'hidden',
                                                        display: 'flex',
                                                        bgcolor: '#e2e8f0',
                                                    }}
                                                >
                                                    <Box
                                                        sx={{
                                                            width: `${winPct}%`,
                                                            bgcolor: SUCCESS_GREEN,
                                                        }}
                                                    />
                                                    <Box
                                                        sx={{
                                                            width: `${drawPct}%`,
                                                            bgcolor: '#94a3b8',
                                                        }}
                                                    />
                                                    <Box
                                                        sx={{
                                                            width: `${lossPct}%`,
                                                            bgcolor: LOSS_RED,
                                                        }}
                                                    />
                                                </Box>

                                                {/* Opening Position Mini Chessboard */}
                                                <MiniChessBoard
                                                    fen={opening.previewFen}
                                                    orientation={opening.color}
                                                    boardTheme="walnut"
                                                    size="100%"
                                                    borderRadius={1.75}
                                                />

                                                {/* Subtle W-D-L Footer */}
                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    justifyContent="space-between"
                                                >
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 700,
                                                            color: '#64748b',
                                                            fontSize: '0.72rem',
                                                        }}
                                                    >
                                                        {opening.wins}W · {opening.draws}D ·{' '}
                                                        {opening.losses}L
                                                    </Typography>
                                                    {opening.ecoCode && (
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                fontFamily:
                                                                    'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                                fontWeight: 700,
                                                                color: '#94a3b8',
                                                                fontSize: '0.7rem',
                                                            }}
                                                        >
                                                            {opening.ecoCode}
                                                        </Typography>
                                                    )}
                                                </Stack>
                                            </Paper>
                                        );
                                    })}
                                </Box>
                            )}
                        </Stack>

                        {/* RIGHT STICKY SIDEBAR: Streak + Weakest / Strongest Openings */}
                        <Stack spacing={2.5} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
                            {/* Daily Streak Card (Matching Screenshot 3) */}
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
                                                    color: '#64748b',
                                                    fontWeight: 600,
                                                    display: 'block',
                                                    mt: 0.35,
                                                }}
                                            >
                                                {roadmap.completedToday
                                                    ? 'Streak completed for today'
                                                    : 'Review an opening or lesson today!'}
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

                            {/* Weaker Openings Spotlight */}
                            {weakerOpenings.length > 0 && (
                                <Paper
                                    elevation={0}
                                    sx={{
                                        p: 2.5,
                                        borderRadius: 3.5,
                                        bgcolor: '#ffffff',
                                        border: '1px solid #e5e9f0',
                                        boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.05)',
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" spacing={1} mb={1.75}>
                                        <TrendingDownRoundedIcon
                                            sx={{ fontSize: 19, color: LOSS_RED }}
                                        />
                                        <Typography
                                            variant="subtitle2"
                                            sx={{ fontWeight: 800, color: '#0f172a' }}
                                        >
                                            Needs Work ({colorTab === 'w' ? 'White' : 'Black'})
                                        </Typography>
                                    </Stack>

                                    <Stack spacing={1.25}>
                                        {weakerOpenings.map((op) => (
                                            <Box
                                                key={op.name}
                                                onClick={() => setSelectedOpening(op)}
                                                sx={{
                                                    p: 1.25,
                                                    borderRadius: 2,
                                                    bgcolor: '#fef2f2',
                                                    border: '1px solid #fecaca',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: 1,
                                                    '&:hover': { bgcolor: '#fee2e2' },
                                                }}
                                            >
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography
                                                        variant="caption"
                                                        noWrap
                                                        sx={{
                                                            fontWeight: 800,
                                                            color: '#0f172a',
                                                            display: 'block',
                                                        }}
                                                    >
                                                        {op.name}
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{ color: '#64748b', fontSize: '0.7rem' }}
                                                    >
                                                        {op.games} games · {op.wins}W–{op.losses}L
                                                    </Typography>
                                                </Box>
                                                <Chip
                                                    size="small"
                                                    label={`${op.winRate}%`}
                                                    sx={{
                                                        height: 22,
                                                        fontWeight: 800,
                                                        fontSize: '0.72rem',
                                                        bgcolor: '#ffffff',
                                                        color: LOSS_RED,
                                                    }}
                                                />
                                            </Box>
                                        ))}
                                    </Stack>
                                </Paper>
                            )}

                            {/* Strongest Openings Spotlight */}
                            {strongerOpenings.length > 0 && (
                                <Paper
                                    elevation={0}
                                    sx={{
                                        p: 2.5,
                                        borderRadius: 3.5,
                                        bgcolor: '#ffffff',
                                        border: '1px solid #e5e9f0',
                                        boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.05)',
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" spacing={1} mb={1.75}>
                                        <EmojiEventsRoundedIcon
                                            sx={{ fontSize: 19, color: SUCCESS_GREEN }}
                                        />
                                        <Typography
                                            variant="subtitle2"
                                            sx={{ fontWeight: 800, color: '#0f172a' }}
                                        >
                                            Strongest ({colorTab === 'w' ? 'White' : 'Black'})
                                        </Typography>
                                    </Stack>

                                    <Stack spacing={1.25}>
                                        {strongerOpenings.map((op) => (
                                            <Box
                                                key={op.name}
                                                onClick={() => setSelectedOpening(op)}
                                                sx={{
                                                    p: 1.25,
                                                    borderRadius: 2,
                                                    bgcolor: '#ecfdf5',
                                                    border: '1px solid #a7f3d0',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: 1,
                                                    '&:hover': { bgcolor: '#d1fae5' },
                                                }}
                                            >
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography
                                                        variant="caption"
                                                        noWrap
                                                        sx={{
                                                            fontWeight: 800,
                                                            color: '#0f172a',
                                                            display: 'block',
                                                        }}
                                                    >
                                                        {op.name}
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{ color: '#64748b', fontSize: '0.7rem' }}
                                                    >
                                                        {op.games} games · {op.wins}W–{op.losses}L
                                                    </Typography>
                                                </Box>
                                                <Chip
                                                    size="small"
                                                    label={`${op.winRate}%`}
                                                    sx={{
                                                        height: 22,
                                                        fontWeight: 800,
                                                        fontSize: '0.72rem',
                                                        bgcolor: '#ffffff',
                                                        color: SUCCESS_GREEN,
                                                    }}
                                                />
                                            </Box>
                                        ))}
                                    </Stack>
                                </Paper>
                            )}
                        </Stack>
                    </Box>
                )}
            </Box>

            {/* Opening Detail Modal */}
            <Dialog
                open={Boolean(selectedOpening)}
                onClose={() => setSelectedOpening(null)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3.5, overflow: 'hidden' } }}
            >
                {selectedOpening && (
                    <>
                        <Box
                            sx={{
                                px: 3,
                                py: 2.25,
                                bgcolor: '#f8fafc',
                                borderBottom: '1px solid #e5e9f0',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                            }}
                        >
                            <Box>
                                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                    {selectedOpening.name}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                                    Playing as {selectedOpening.color === 'w' ? 'White' : 'Black'} ·{' '}
                                    {selectedOpening.games} games · {selectedOpening.winRate}% win
                                    rate
                                </Typography>
                            </Box>
                            <IconButton
                                size="small"
                                onClick={() => setSelectedOpening(null)}
                                aria-label="Close"
                            >
                                <CloseRoundedIcon />
                            </IconButton>
                        </Box>

                        <DialogContent sx={{ p: 3 }}>
                            <Stack spacing={2.5}>
                                <Stack direction="row" spacing={2} alignItems="center">
                                    <MiniChessBoard
                                        fen={selectedOpening.previewFen}
                                        orientation={selectedOpening.color}
                                        boardTheme="walnut"
                                        size={120}
                                        borderRadius={2}
                                    />
                                    <Stack spacing={1} sx={{ flex: 1 }}>
                                        <Stack direction="row" spacing={1}>
                                            <Chip
                                                size="small"
                                                label={`${selectedOpening.wins} Wins`}
                                                sx={{
                                                    fontWeight: 700,
                                                    bgcolor: '#ecfdf5',
                                                    color: SUCCESS_GREEN,
                                                }}
                                            />
                                            <Chip
                                                size="small"
                                                label={`${selectedOpening.draws} Draws`}
                                                sx={{ fontWeight: 700, bgcolor: '#f1f5f9', color: '#475569' }}
                                            />
                                            <Chip
                                                size="small"
                                                label={`${selectedOpening.losses} Losses`}
                                                sx={{
                                                    fontWeight: 700,
                                                    bgcolor: '#fef2f2',
                                                    color: LOSS_RED,
                                                }}
                                            />
                                        </Stack>
                                        <Typography variant="body2" sx={{ color: '#475569', lineHeight: 1.55 }}>
                                            {selectedOpening.winRate < 48
                                                ? `This is one of your weaker ${selectedOpening.color === 'w' ? 'White' : 'Black'} lines. Review the recent losses below to spot recurring opening mistakes.`
                                                : `You score well in the ${selectedOpening.name} (${selectedOpening.winRate}% win rate across ${selectedOpening.games} games).`}
                                        </Typography>
                                    </Stack>
                                </Stack>

                                <Box>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 800,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.06em',
                                            display: 'block',
                                            mb: 1,
                                        }}
                                    >
                                        Recent Games in this Opening
                                    </Typography>
                                    <Stack spacing={1}>
                                        {selectedOpening.recentGames.map((g) => (
                                            <Box
                                                key={g.id}
                                                onClick={() => setReviewGame(g)}
                                                sx={{
                                                    px: 1.75,
                                                    py: 1.25,
                                                    borderRadius: 2,
                                                    border: '1px solid #e5e9f0',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    '&:hover': {
                                                        bgcolor: '#f8fafc',
                                                        borderColor: alpha(BRAND_BLUE, 0.35),
                                                    },
                                                }}
                                            >
                                                <Box>
                                                    <Typography
                                                        variant="subtitle2"
                                                        sx={{ fontWeight: 700, color: '#0f172a' }}
                                                    >
                                                        vs {g.opponentName} ({g.opponentRating})
                                                    </Typography>
                                                    <Typography variant="caption" sx={{ color: '#64748b' }}>
                                                        {formatRelativeTime(g.endTime)} ·{' '}
                                                        {formatTimeControlLabel(g.timeControl)} ·{' '}
                                                        {g.moveCount} moves
                                                    </Typography>
                                                </Box>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        fontWeight: 800,
                                                        color:
                                                            g.outcome === 'win'
                                                                ? SUCCESS_GREEN
                                                                : g.outcome === 'loss'
                                                                  ? LOSS_RED
                                                                  : '#64748b',
                                                    }}
                                                >
                                                    {g.terminationLabel}
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Stack>
                                </Box>
                            </Stack>
                        </DialogContent>
                    </>
                )}
            </Dialog>

            <GameReviewDialog game={reviewGame} onClose={() => setReviewGame(null)} />
        </DashboardContent>
    );
}
