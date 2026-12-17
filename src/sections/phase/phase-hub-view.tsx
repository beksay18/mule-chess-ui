import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';

import { getCurrentUser } from 'src/api';
import {
    getFoundationsRoadmap,
    type FoundationRoadmapResponse,
} from 'src/api/foundations';
import { MiniChessBoard } from 'src/components/chess-board';
import { useChessComData } from 'src/hooks/use-chess-com-data';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import { INITIAL_FEN, type PieceColor } from 'src/utils/chess-engine';
import {
    compareOpeningProgressDesc,
    type OpeningTrainingProgress,
} from 'src/utils/opening-curriculum';
import {
    type PhaseKind,
    buildPhaseStats,
    type PhaseTopicStat,
    listStartedPhaseTopics,
} from 'src/utils/phase-curriculum';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';

type SortKey = 'progress' | 'games' | 'weakest' | 'strongest';

function winRateColor(rate: number, games: number): string {
    if (games === 0) return '#64748b';
    if (rate >= 55) return SUCCESS_GREEN;
    if (rate >= 45) return AMBER_XP;
    return LOSS_RED;
}

type PhaseHubViewProps = {
    phase: PhaseKind;
};

export function PhaseHubView({ phase }: PhaseHubViewProps) {
    const router = useRouter();
    const [searchParams, setSearchParams] = useSearchParams();
    const { chessComUsername, overview, analysis, loading, error, refresh } = useChessComData();

    const initialColor: PieceColor = searchParams.get('color') === 'b' ? 'b' : 'w';
    const [colorTab, setColorTab] = useState<PieceColor>(initialColor);
    const [sortBy, setSortBy] = useState<SortKey>('progress');
    const [query, setQuery] = useState('');
    const [roadmap, setRoadmap] = useState<FoundationRoadmapResponse | null>(null);
    const [progressTick, setProgressTick] = useState(0);
    const currentUser = getCurrentUser();

    const phaseLabel = phase === 'middlegame' ? 'Middlegame' : 'Endgame';
    const phasePlural = phase === 'middlegame' ? 'middlegame themes' : 'endgame types';
    const basePath = `/${phase}`;

    const openCourse = (topic: PhaseTopicStat) => {
        router.push(`${basePath}/${topic.color}/${encodeURIComponent(topic.name)}`);
    };

    useEffect(() => {
        const onProgressChange = () => setProgressTick((t) => t + 1);
        window.addEventListener('mule-gems-updated', onProgressChange);
        window.addEventListener('focus', onProgressChange);
        return () => {
            window.removeEventListener('mule-gems-updated', onProgressChange);
            window.removeEventListener('focus', onProgressChange);
        };
    }, []);

    useEffect(() => {
        const paramColor = searchParams.get('color');
        if (paramColor === 'w' || paramColor === 'b') {
            setColorTab(paramColor);
        }
    }, [searchParams]);

    useEffect(() => {
        let cancelled = false;
        const loadRoadmap = () => {
            getFoundationsRoadmap()
                .then((data) => {
                    if (!cancelled) setRoadmap(data);
                })
                .catch(() => {
                    // Optional streak widget
                });
        };
        loadRoadmap();
        window.addEventListener('mule-streak-updated', loadRoadmap);
        return () => {
            cancelled = true;
            window.removeEventListener('mule-streak-updated', loadRoadmap);
        };
    }, []);

    const handleColorChange = (next: PieceColor) => {
        setColorTab(next);
        setSearchParams({ color: next }, { replace: true });
    };

    const whiteSummary = useMemo(
        () => buildPhaseStats(phase, analysis?.games ?? [], 'w'),
        [phase, analysis]
    );
    const blackSummary = useMemo(
        () => buildPhaseStats(phase, analysis?.games ?? [], 'b'),
        [phase, analysis]
    );

    const activeSummary = colorTab === 'w' ? whiteSummary : blackSummary;

    const startedCatalog = useMemo(
        () => listStartedPhaseTopics(currentUser?.userId, phase, colorTab),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [currentUser?.userId, phase, colorTab, progressTick]
    );

    const progressByTopic = useMemo(() => {
        const map = new Map<string, OpeningTrainingProgress>();
        for (const item of startedCatalog) {
            map.set(item.topicName.toLowerCase(), item.progress);
        }
        return map;
    }, [startedCatalog]);

    const mergedTopics = useMemo(() => {
        const base = activeSummary.topics;
        const seen = new Set(base.map((t) => t.name.toLowerCase()));
        const combined: PhaseTopicStat[] = [...base];

        for (const started of startedCatalog) {
            const key = started.topicName.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            combined.push({
                phase,
                name: started.topicName,
                code: phase === 'middlegame' ? 'MG' : 'EG',
                tag: phaseLabel,
                shortDescription: 'Saved from your training',
                color: started.color,
                games: 0,
                wins: 0,
                draws: 0,
                losses: 0,
                winRate: 0,
                drawRate: 0,
                lossRate: 0,
                sharePct: 0,
                avgAccuracy: null,
                previewFen: INITIAL_FEN,
                recentGames: [],
            });
        }
        return combined;
    }, [activeSummary.topics, phase, phaseLabel, startedCatalog]);

    const currentTopics = useMemo(() => {
        const filtered = query.trim()
            ? mergedTopics.filter(
                  (t) =>
                      t.name.toLowerCase().includes(query.trim().toLowerCase()) ||
                      t.tag.toLowerCase().includes(query.trim().toLowerCase()) ||
                      t.shortDescription.toLowerCase().includes(query.trim().toLowerCase())
              )
            : mergedTopics;

        const copy = [...filtered];
        if (sortBy === 'progress') {
            copy.sort((a, b) => {
                const progA = progressByTopic.get(a.name.toLowerCase());
                const progB = progressByTopic.get(b.name.toLowerCase());
                if (progA && !progB) return -1;
                if (!progA && progB) return 1;
                if (progA && progB) {
                    const diff = compareOpeningProgressDesc(progA, progB);
                    if (diff !== 0) return diff;
                }
                return b.games - a.games || b.winRate - a.winRate;
            });
        } else if (sortBy === 'weakest') {
            copy.sort((a, b) => {
                if (a.games === 0 && b.games > 0) return 1;
                if (b.games === 0 && a.games > 0) return -1;
                return a.winRate - b.winRate || b.games - a.games;
            });
        } else if (sortBy === 'strongest') {
            copy.sort((a, b) => {
                if (a.games === 0 && b.games > 0) return 1;
                if (b.games === 0 && a.games > 0) return -1;
                return b.winRate - a.winRate || b.games - a.games;
            });
        } else {
            copy.sort((a, b) => b.games - a.games || b.winRate - a.winRate);
        }
        return copy;
    }, [mergedTopics, progressByTopic, query, sortBy]);

    const weakerTopics = useMemo(
        () =>
            [...activeSummary.topics]
                .filter((t) => t.games >= 1)
                .sort((a, b) => a.winRate - b.winRate || b.games - a.games)
                .slice(0, 3),
        [activeSummary]
    );

    const strongerTopics = useMemo(
        () =>
            [...activeSummary.topics]
                .filter((t) => t.games >= 1)
                .sort((a, b) => b.winRate - a.winRate || b.games - a.games)
                .slice(0, 3),
        [activeSummary]
    );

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
                        Connect Chess.com to see your {phaseLabel}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#64748b', mb: 3 }}>
                        Enter your Chess.com username in Profile to analyze your White and Black{' '}
                        {phasePlural}, win rates, and personalized 10-tier lessons.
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
                            Analyzing {phaseLabel.toLowerCase()} positions for{' '}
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
                        {/* LEFT / MAIN COLUMN */}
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
                                                    label: `White ${phaseLabel}`,
                                                    count: whiteSummary.totalPhaseGames,
                                                },
                                                {
                                                    color: 'b' as PieceColor,
                                                    label: `Black ${phaseLabel}`,
                                                    count: blackSummary.totalPhaseGames,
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
                                                        flex: { xs: 1, sm: 'initial' },
                                                        px: 2,
                                                        py: 0.9,
                                                        borderRadius: 2,
                                                        border: 'none',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: 1,
                                                        bgcolor: active ? '#ffffff' : 'transparent',
                                                        color: active ? '#0f172a' : '#64748b',
                                                        fontWeight: active ? 800 : 600,
                                                        fontSize: '0.85rem',
                                                        boxShadow: active
                                                            ? '0 2px 8px rgba(15, 23, 42, 0.08)'
                                                            : 'none',
                                                        transition: 'all 140ms ease',
                                                    }}
                                                >
                                                    <Box
                                                        sx={{
                                                            width: 14,
                                                            height: 14,
                                                            borderRadius: 0.6,
                                                            bgcolor:
                                                                tab.color === 'w'
                                                                    ? '#ffffff'
                                                                    : '#1e293b',
                                                            border: '1.5px solid',
                                                            borderColor:
                                                                tab.color === 'w'
                                                                    ? '#94a3b8'
                                                                    : '#0f172a',
                                                            flexShrink: 0,
                                                        }}
                                                    />
                                                    <span>{tab.label}</span>
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            px: 0.75,
                                                            py: 0.15,
                                                            borderRadius: 999,
                                                            fontSize: '0.7rem',
                                                            fontWeight: 800,
                                                            bgcolor: active
                                                                ? alpha(BRAND_BLUE, 0.1)
                                                                : '#e2e8f0',
                                                            color: active ? BRAND_BLUE : '#475569',
                                                        }}
                                                    >
                                                        {tab.count}
                                                    </Box>
                                                </Box>
                                            );
                                        })}
                                    </Stack>

                                    {/* Search + Refresh */}
                                    <Stack direction="row" spacing={1} alignItems="center">
                                        <TextField
                                            size="small"
                                            placeholder={`Search ${phaseLabel.toLowerCase()}…`}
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
                                                width: { xs: '100%', sm: 210 },
                                                '& .MuiOutlinedInput-root': {
                                                    borderRadius: 2,
                                                    bgcolor: '#f8fafc',
                                                    fontSize: '0.85rem',
                                                },
                                            }}
                                        />
                                        <IconButton
                                            size="small"
                                            onClick={refresh}
                                            disabled={loading}
                                            aria-label={`Refresh ${phaseLabel.toLowerCase()}`}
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
                                        Showing {currentTopics.length}{' '}
                                        {colorTab === 'w' ? 'White' : 'Black'} {phasePlural} ·{' '}
                                        {activeSummary.totalPhaseGames > 0
                                            ? `${activeSummary.overallWinRate}% win rate across ${activeSummary.totalPhaseGames} games`
                                            : 'Starter lessons ready to train'}
                                    </Typography>

                                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                                        {(
                                            [
                                                { key: 'progress', label: 'In Progress' },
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

                            {/* Topic Card Grid (Exact same card design as Openings) */}
                            {currentTopics.length === 0 ? (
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
                                        No {phasePlural} found matching your search.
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
                                    {currentTopics.map((topic) => {
                                        const rateColor = winRateColor(topic.winRate, topic.games);
                                        const winPct =
                                            topic.games > 0 ? (topic.wins / topic.games) * 100 : 0;
                                        const drawPct =
                                            topic.games > 0 ? (topic.draws / topic.games) * 100 : 0;
                                        const lossPct =
                                            topic.games > 0 ? (topic.losses / topic.games) * 100 : 0;
                                        const trainingProgress = progressByTopic.get(
                                            topic.name.toLowerCase()
                                        );
                                        const tierAccent = trainingProgress?.currentTier.accent;

                                        return (
                                            <Paper
                                                key={`${topic.color}-${topic.name}`}
                                                elevation={0}
                                                onClick={() => openCourse(topic)}
                                                sx={{
                                                    p: 2,
                                                    borderRadius: 3.25,
                                                    bgcolor: '#ffffff',
                                                    border: '1px solid',
                                                    borderColor: tierAccent
                                                        ? alpha(tierAccent, 0.35)
                                                        : '#e5e9f0',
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
                                                        borderColor: tierAccent
                                                            ? tierAccent
                                                            : alpha(BRAND_BLUE, 0.4),
                                                        boxShadow:
                                                            '0 14px 28px -12px rgba(15, 23, 42, 0.14)',
                                                    },
                                                }}
                                            >
                                                {/* Topic Title */}
                                                <Typography
                                                    variant="subtitle2"
                                                    noWrap
                                                    title={topic.name}
                                                    sx={{
                                                        fontWeight: 800,
                                                        fontSize: '0.95rem',
                                                        color: '#0f172a',
                                                        textAlign: 'center',
                                                    }}
                                                >
                                                    {topic.name}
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
                                                        {topic.games > 0
                                                            ? `Win rate: ${topic.winRate}%`
                                                            : 'Starter ready'}
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 700,
                                                            color: '#475569',
                                                            fontSize: '0.76rem',
                                                        }}
                                                    >
                                                        {topic.games}{' '}
                                                        {topic.games === 1 ? 'game' : 'games'}
                                                        {topic.games > 0 ? ` (${topic.sharePct}%)` : ''}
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

                                                {/* Square Mini Chessboard */}
                                                <MiniChessBoard
                                                    fen={topic.previewFen}
                                                    orientation={topic.color}
                                                    boardTheme="walnut"
                                                    size="100%"
                                                    borderRadius={0}
                                                />

                                                {/* Training Stage Badge (only shown if started) */}
                                                {trainingProgress && tierAccent && (
                                                    <Box
                                                        sx={{
                                                            px: 1.15,
                                                            py: 0.75,
                                                            borderRadius: 2,
                                                            bgcolor: alpha(tierAccent, 0.08),
                                                            border: `1px solid ${alpha(tierAccent, 0.25)}`,
                                                        }}
                                                    >
                                                        <Stack
                                                            direction="row"
                                                            alignItems="center"
                                                            justifyContent="space-between"
                                                            spacing={0.75}
                                                            mb={0.5}
                                                        >
                                                            <Stack
                                                                direction="row"
                                                                alignItems="center"
                                                                spacing={0.45}
                                                                sx={{ minWidth: 0 }}
                                                            >
                                                                <StarRoundedIcon
                                                                    sx={{
                                                                        fontSize: 14,
                                                                        color: tierAccent,
                                                                        flexShrink: 0,
                                                                    }}
                                                                />
                                                                <Typography
                                                                    variant="caption"
                                                                    noWrap
                                                                    sx={{
                                                                        fontWeight: 800,
                                                                        color: tierAccent,
                                                                        fontSize: '0.72rem',
                                                                    }}
                                                                >
                                                                    {trainingProgress.currentTier.name}
                                                                </Typography>
                                                            </Stack>
                                                            <Typography
                                                                variant="caption"
                                                                sx={{
                                                                    fontWeight: 800,
                                                                    color: '#475569',
                                                                    fontSize: '0.68rem',
                                                                    flexShrink: 0,
                                                                }}
                                                            >
                                                                {trainingProgress.allCompleted
                                                                    ? 'Mastered'
                                                                    : `${trainingProgress.completedInTier}/${trainingProgress.totalInTier}`}
                                                            </Typography>
                                                        </Stack>
                                                        <Box
                                                            sx={{
                                                                height: 4,
                                                                borderRadius: 999,
                                                                overflow: 'hidden',
                                                                bgcolor: alpha(tierAccent, 0.18),
                                                            }}
                                                        >
                                                            <Box
                                                                sx={{
                                                                    height: '100%',
                                                                    width: trainingProgress.allCompleted
                                                                        ? '100%'
                                                                        : `${Math.max(
                                                                              10,
                                                                              (trainingProgress.completedInTier /
                                                                                  trainingProgress.totalInTier) *
                                                                                  100
                                                                          )}%`,
                                                                    bgcolor: tierAccent,
                                                                    borderRadius: 999,
                                                                }}
                                                            />
                                                        </Box>
                                                    </Box>
                                                )}

                                                {/* Subtle W-D-L Footer */}
                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    justifyContent="space-between"
                                                    spacing={1}
                                                    sx={{ pt: 0.25 }}
                                                >
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            color: '#64748b',
                                                            fontWeight: 700,
                                                            fontSize: '0.72rem',
                                                        }}
                                                    >
                                                        {topic.games > 0
                                                            ? `${topic.wins}W · ${topic.draws}D · ${topic.losses}L`
                                                            : '10-tier course'}
                                                    </Typography>
                                                    <Chip
                                                        size="small"
                                                        label={topic.tag}
                                                        sx={{
                                                            height: 20,
                                                            fontSize: '0.66rem',
                                                            fontWeight: 800,
                                                            bgcolor: alpha(BRAND_BLUE, 0.08),
                                                            color: BRAND_BLUE,
                                                        }}
                                                    />
                                                </Stack>
                                            </Paper>
                                        );
                                    })}
                                </Box>
                            )}
                        </Stack>

                        {/* RIGHT STICKY SIDEBAR: Streak + Weakest & Strongest */}
                        <Stack spacing={2.5} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
                            {/* Daily Streak Card (On Top, matching Openings) */}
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
                                            {roadmap?.currentStreak ?? 0}{' '}
                                            {(roadmap?.currentStreak ?? 0) === 1 ? 'Day' : 'Days'} Streak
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
                                            {roadmap?.completedToday
                                                ? 'Streak completed for today'
                                                : `Practice a ${phaseLabel.toLowerCase()} lesson today!`}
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
                                                (roadmap?.currentStreak ?? 0) > 0 ? '#fff7ed' : '#f1f5f9',
                                            border: '1px solid',
                                            borderColor:
                                                (roadmap?.currentStreak ?? 0) > 0
                                                    ? '#fed7aa'
                                                    : '#e2e8f0',
                                        }}
                                    >
                                        <LocalFireDepartmentRoundedIcon
                                            sx={{
                                                fontSize: 26,
                                                color:
                                                    (roadmap?.currentStreak ?? 0) > 0
                                                        ? ACCENT_ORANGE
                                                        : '#cbd5e1',
                                            }}
                                        />
                                    </Box>
                                </Stack>

                                <Stack direction="row" justifyContent="space-between" spacing={0.5}>
                                    {(roadmap?.weekDays ??
                                        ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((label, idx) => ({
                                            date: label,
                                            label,
                                            completed: false,
                                            today: idx === (new Date().getDay() + 6) % 7,
                                        }))
                                    ).map((day) => (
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

                            {/* Needs Attention Card */}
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
                                <Stack direction="row" alignItems="center" spacing={1} mb={1.75}>
                                    <TrendingDownRoundedIcon sx={{ fontSize: 19, color: LOSS_RED }} />
                                    <Typography
                                        variant="subtitle2"
                                        sx={{ fontWeight: 800, color: '#0f172a' }}
                                    >
                                        Weakest {phaseLabel} ({colorTab === 'w' ? 'White' : 'Black'})
                                    </Typography>
                                </Stack>

                                {weakerTopics.length === 0 ? (
                                    <Typography variant="caption" sx={{ color: '#64748b' }}>
                                        Play more games reaching the {phaseLabel.toLowerCase()} to spot
                                        your weakest themes here.
                                    </Typography>
                                ) : (
                                    <Stack spacing={1.25}>
                                        {weakerTopics.map((item) => (
                                            <Box
                                                key={item.name}
                                                onClick={() => openCourse(item)}
                                                sx={{
                                                    p: 1.4,
                                                    borderRadius: 2.25,
                                                    bgcolor: '#fef2f2',
                                                    border: '1px solid #fecaca',
                                                    cursor: 'pointer',
                                                    transition: 'transform 140ms ease',
                                                    '&:hover': { transform: 'translateX(3px)' },
                                                }}
                                            >
                                                <Stack
                                                    direction="row"
                                                    justifyContent="space-between"
                                                    alignItems="center"
                                                    spacing={1}
                                                >
                                                    <Typography
                                                        variant="caption"
                                                        noWrap
                                                        sx={{ fontWeight: 800, color: '#0f172a' }}
                                                    >
                                                        {item.name}
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 800,
                                                            color: LOSS_RED,
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        {item.winRate}%
                                                    </Typography>
                                                </Stack>
                                                <Typography
                                                    variant="caption"
                                                    sx={{ color: '#64748b', fontSize: '0.7rem' }}
                                                >
                                                    {item.games} {item.games === 1 ? 'game' : 'games'} ·{' '}
                                                    {item.wins}W {item.draws}D {item.losses}L
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Stack>
                                )}
                            </Paper>

                            {/* Strongest Card */}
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
                                <Stack direction="row" alignItems="center" spacing={1} mb={1.75}>
                                    <EmojiEventsRoundedIcon sx={{ fontSize: 19, color: SUCCESS_GREEN }} />
                                    <Typography
                                        variant="subtitle2"
                                        sx={{ fontWeight: 800, color: '#0f172a' }}
                                    >
                                        Strongest {phaseLabel} ({colorTab === 'w' ? 'White' : 'Black'})
                                    </Typography>
                                </Stack>

                                {strongerTopics.length === 0 ? (
                                    <Typography variant="caption" sx={{ color: '#64748b' }}>
                                        Complete games in this phase to unlock your top themes.
                                    </Typography>
                                ) : (
                                    <Stack spacing={1.25}>
                                        {strongerTopics.map((item) => (
                                            <Box
                                                key={item.name}
                                                onClick={() => openCourse(item)}
                                                sx={{
                                                    p: 1.4,
                                                    borderRadius: 2.25,
                                                    bgcolor: '#ecfdf5',
                                                    border: '1px solid #a7f3d0',
                                                    cursor: 'pointer',
                                                    transition: 'transform 140ms ease',
                                                    '&:hover': { transform: 'translateX(3px)' },
                                                }}
                                            >
                                                <Stack
                                                    direction="row"
                                                    justifyContent="space-between"
                                                    alignItems="center"
                                                    spacing={1}
                                                >
                                                    <Typography
                                                        variant="caption"
                                                        noWrap
                                                        sx={{ fontWeight: 800, color: '#0f172a' }}
                                                    >
                                                        {item.name}
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 800,
                                                            color: SUCCESS_GREEN,
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        {item.winRate}%
                                                    </Typography>
                                                </Stack>
                                                <Typography
                                                    variant="caption"
                                                    sx={{ color: '#64748b', fontSize: '0.7rem' }}
                                                >
                                                    {item.games} {item.games === 1 ? 'game' : 'games'} ·{' '}
                                                    {item.wins}W {item.draws}D {item.losses}L
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Stack>
                                )}
                            </Paper>
                        </Stack>
                    </Box>
                )}
            </Box>
        </DashboardContent>
    );
}
