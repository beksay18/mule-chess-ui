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
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';

import { getCurrentUser } from 'src/api';
import {
    type OpeningCmsItemDto,
    getPublishedOpeningCatalog,
} from 'src/api/opening-cms';
import { fetchSrsSummary, type SrsSummaryResponse } from 'src/api/srs';
import { MiniChessBoard } from 'src/components/chess-board';
import { useChessComData } from 'src/hooks/use-chess-com-data';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import { type OpeningStat, isPlaceholderOpeningName } from 'src/utils/chess-analysis';
import type { PieceColor } from 'src/utils/chess-engine';
import {
    listStartedOpenings,
    compareOpeningProgressDesc,
    type OpeningTrainingProgress,
} from 'src/utils/opening-curriculum';

const BRAND_BLUE = '#175195';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';

type SortKey = 'progress' | 'games' | 'weakest' | 'strongest';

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
    const [sortBy, setSortBy] = useState<SortKey>('progress');
    const [query, setQuery] = useState('');
    const [progressTick, setProgressTick] = useState(0);
    const [srsSummary, setSrsSummary] = useState<SrsSummaryResponse | null>(null);
    const [cmsCatalog, setCmsCatalog] = useState<OpeningCmsItemDto[]>([]);
    const [cmsLoading, setCmsLoading] = useState(true);
    const currentUser = getCurrentUser();

    useEffect(() => {
        let cancelled = false;
        setCmsLoading(true);
        getPublishedOpeningCatalog()
            .then((res) => {
                if (!cancelled) setCmsCatalog(res.openings ?? []);
            })
            .catch(() => {
                // Keep player view resilient even if CMS catalog fails
            })
            .finally(() => {
                if (!cancelled) setCmsLoading(false);
            });
        fetchSrsSummary()
            .then((summary) => {
                if (!cancelled) setSrsSummary(summary);
            })
            .catch(() => {
                // Optional per-opening due badge
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const dueCountByOpening = useMemo(() => {
        const map = new Map<string, number>();
        for (const item of srsSummary?.byOpening ?? []) {
            if (item.courseType === 'opening' && item.color === colorTab && item.dueCount > 0) {
                map.set(item.topicKey.toLowerCase(), item.dueCount);
            }
        }
        return map;
    }, [srsSummary, colorTab]);

    const openCourse = (op: OpeningStat) => {
        router.push(`/openings/${op.color}/${encodeURIComponent(op.name)}`);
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

    const handleColorChange = (next: PieceColor) => {
        setColorTab(next);
        setSearchParams({ color: next }, { replace: true });
    };

    const startedCatalog = useMemo(
        () => listStartedOpenings(currentUser?.userId, colorTab),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [currentUser?.userId, colorTab, progressTick]
    );

    const progressByOpening = useMemo(() => {
        const map = new Map<string, OpeningTrainingProgress>();
        for (const item of startedCatalog) {
            map.set(item.openingName.toLowerCase(), item.progress);
        }
        return map;
    }, [startedCatalog]);

    const mergedColorOpenings = useMemo(() => {
        const base = analysis
            ? colorTab === 'w'
                ? analysis.whiteOpenings
                : analysis.blackOpenings
            : [];
        const seen = new Set(base.map((o) => o.name.toLowerCase()));
        const combined: OpeningStat[] = [...base];

        for (const started of startedCatalog) {
            if (isPlaceholderOpeningName(started.openingName)) continue;
            const key = started.openingName.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            combined.push({
                name: started.openingName,
                ecoCode: '',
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
                previewFen: started.previewFen,
                recentGames: [],
            });
        }

        // Merge ALL manager-published openings from CMS so players can train any published opening
        // even if they have never played it on Chess.com or Lichess
        for (const cmsOp of cmsCatalog) {
            const key = cmsOp.name.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            combined.push({
                name: cmsOp.name,
                ecoCode: cmsOp.ecoRange || '',
                color: colorTab,
                games: 0,
                wins: 0,
                draws: 0,
                losses: 0,
                winRate: 0,
                drawRate: 0,
                lossRate: 0,
                sharePct: 0,
                avgAccuracy: null,
                previewFen: cmsOp.previewFen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
                recentGames: [],
            });
        }

        return combined;
    }, [analysis, colorTab, startedCatalog, cmsCatalog]);

    const cmsMetaByName = useMemo(() => {
        const map = new Map<string, { index: number; item: OpeningCmsItemDto }>();
        cmsCatalog.forEach((item, index) => {
            map.set(item.name.toLowerCase(), { index, item });
        });
        return map;
    }, [cmsCatalog]);

    const currentOpenings = useMemo(() => {
        const filtered = query.trim()
            ? mergedColorOpenings.filter(
                  (o) =>
                      o.name.toLowerCase().includes(query.trim().toLowerCase()) ||
                      o.ecoCode.toLowerCase().includes(query.trim().toLowerCase())
              )
            : mergedColorOpenings;

        const compareUnplayedCmsOrder = (a: OpeningStat, b: OpeningStat) => {
            const metaA = cmsMetaByName.get(a.name.toLowerCase());
            const metaB = cmsMetaByName.get(b.name.toLowerCase());
            const tasksA = metaA?.item.taskCount ?? 0;
            const tasksB = metaB?.item.taskCount ?? 0;
            if ((tasksA > 0) !== (tasksB > 0)) return tasksA > 0 ? -1 : 1;
            const recA = (metaA?.item.recommendedFor || 'both').toLowerCase();
            const recB = (metaB?.item.recommendedFor || 'both').toLowerCase();
            const matchA = recA === 'both' || recA === colorTab;
            const matchB = recB === 'both' || recB === colorTab;
            if (matchA !== matchB) return matchA ? -1 : 1;
            const idxA = metaA?.index ?? Number.MAX_SAFE_INTEGER;
            const idxB = metaB?.index ?? Number.MAX_SAFE_INTEGER;
            return idxA - idxB || a.name.localeCompare(b.name);
        };

        const copy = [...filtered];
        if (sortBy === 'progress') {
            copy.sort((a, b) => {
                // 1. In-progress openings first
                const progA = progressByOpening.get(a.name.toLowerCase());
                const progB = progressByOpening.get(b.name.toLowerCase());
                if (progA && !progB) return -1;
                if (!progA && progB) return 1;
                if (progA && progB) {
                    const diff = compareOpeningProgressDesc(progA, progB);
                    if (diff !== 0) return diff;
                }
                // 2. Most games played on Chess.com / Lichess next
                if (a.games !== b.games) return b.games - a.games;
                if (a.games > 0) return b.winRate - a.winRate;
                // 3. Remaining published openings (custom tasks & side-matched first, then CMS order)
                return compareUnplayedCmsOrder(a, b);
            });
        } else if (sortBy === 'weakest') {
            copy.sort((a, b) => {
                if (a.games === 0 && b.games > 0) return 1;
                if (b.games === 0 && a.games > 0) return -1;
                if (a.games === 0 && b.games === 0) return compareUnplayedCmsOrder(a, b);
                return a.winRate - b.winRate || b.games - a.games;
            });
        } else if (sortBy === 'strongest') {
            copy.sort((a, b) => {
                if (a.games === 0 && b.games > 0) return 1;
                if (b.games === 0 && a.games > 0) return -1;
                if (a.games === 0 && b.games === 0) return compareUnplayedCmsOrder(a, b);
                return b.winRate - a.winRate || b.games - a.games;
            });
        } else {
            copy.sort((a, b) => {
                if (a.games !== b.games) return b.games - a.games;
                if (a.games > 0) return b.winRate - a.winRate;
                return compareUnplayedCmsOrder(a, b);
            });
        }
        return copy;
    }, [mergedColorOpenings, progressByOpening, cmsMetaByName, colorTab, query, sortBy]);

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

    if (!chessComUsername && !cmsLoading && cmsCatalog.length === 0) {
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
                        Connect Chess.com or Lichess.org to see your Openings
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
                        Enter your Chess.com or Lichess.org username in Profile to view your White and Black
                        openings, win rates, and book-based training for every opening you play.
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
                {(loading && !overview && cmsCatalog.length === 0) ||
                    (!chessComUsername && cmsLoading && cmsCatalog.length === 0) ? (
                    <Box sx={{ py: 14, textAlign: 'center' }}>
                        <CircularProgress sx={{ color: BRAND_BLUE, mb: 2 }} />
                        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            {chessComUsername ? (
                                <>
                                    Building White &amp; Black opening repertoire for{' '}
                                    <strong>{chessComUsername}</strong>…
                                </>
                            ) : (
                                'Loading published opening courses…'
                            )}
                        </Typography>
                    </Box>
                ) : null}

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

                {(overview && analysis || cmsCatalog.length > 0) && (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns:
                                weakerOpenings.length > 0 || strongerOpenings.length > 0
                                    ? {
                                          xs: '1fr',
                                          lg: 'minmax(0, 1fr) 280px',
                                          xl: 'minmax(0, 1fr) 310px',
                                      }
                                    : '1fr',
                            gap: { xs: 3, lg: 3 },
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
                                    bgcolor: 'background.paper',
                                    border: '1px solid var(--palette-divider)',
                                    boxShadow: '0 4px 18px -8px rgba(15, 23, 42, 0.06)',
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    flexWrap="wrap"
                                    useFlexGap
                                    spacing={1.25}
                                >
                                    {/* White / Black Segmented Toggle */}
                                    <Stack
                                        direction="row"
                                        spacing={0.5}
                                        sx={{
                                            p: 0.5,
                                            borderRadius: 2.5,
                                            bgcolor: 'background.neutral',
                                            border: '1px solid var(--palette-divider)',
                                            flex: { xs: '1 1 100%', sm: '1 1 auto' },
                                            maxWidth: '100%',
                                            minWidth: 0,
                                        }}
                                    >
                                        {(
                                            [
                                                {
                                                    color: 'w' as PieceColor,
                                                    label: 'White Openings',
                                                    count: analysis?.whiteStats.games ?? 0,
                                                    winRate: analysis?.whiteStats.winRate ?? 0,
                                                },
                                                {
                                                    color: 'b' as PieceColor,
                                                    label: 'Black Openings',
                                                    count: analysis?.blackStats.games ?? 0,
                                                    winRate: analysis?.blackStats.winRate ?? 0,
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
                                                        flex: 1,
                                                        minWidth: 0,
                                                        px: { xs: 1.25, sm: 1.75 },
                                                        py: 0.85,
                                                        borderRadius: 2,
                                                        border: 'none',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: 0.75,
                                                        bgcolor: active ? 'background.paper' : 'transparent',
                                                        color: active ? 'text.primary' : 'text.secondary',
                                                        fontWeight: active ? 800 : 600,
                                                        fontSize: { xs: '0.78rem', sm: '0.84rem' },
                                                        whiteSpace: 'nowrap',
                                                        boxShadow: active
                                                            ? '0 2px 8px rgba(15, 23, 42, 0.08)'
                                                            : 'none',
                                                        transition: 'all 140ms ease',
                                                    }}
                                                >
                                                    <Box
                                                        sx={{
                                                            width: 13,
                                                            height: 13,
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
                                                    <Box
                                                        component="span"
                                                        sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}
                                                    >
                                                        {tab.label}
                                                    </Box>
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            px: 0.7,
                                                            py: 0.15,
                                                            borderRadius: 999,
                                                            fontSize: '0.7rem',
                                                            fontWeight: 800,
                                                            flexShrink: 0,
                                                            bgcolor: active
                                                                ? alpha(BRAND_BLUE, 0.1)
                                                                : 'background.neutral',
                                                            color: active ? BRAND_BLUE : 'text.secondary',
                                                        }}
                                                    >
                                                        {tab.count}
                                                    </Box>
                                                </Box>
                                            );
                                        })}
                                    </Stack>

                                    {/* Search + Sync */}
                                    <Stack
                                        direction="row"
                                        spacing={1}
                                        alignItems="center"
                                        sx={{ flex: '1 1 200px', minWidth: 0 }}
                                    >
                                        <TextField
                                            size="small"
                                            fullWidth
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
                                                minWidth: 0,
                                                flex: 1,
                                                '& .MuiOutlinedInput-root': {
                                                    borderRadius: 2,
                                                    bgcolor: 'background.neutral',
                                                },
                                            }}
                                        />
                                        <IconButton
                                            size="small"
                                            onClick={refresh}
                                            disabled={loading}
                                            aria-label="Refresh openings"
                                            sx={{
                                                border: '1px solid var(--palette-divider)',
                                                bgcolor: 'background.neutral',
                                                width: 36,
                                                height: 36,
                                                flexShrink: 0,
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
                                    sx={{ mt: 1.5, pt: 1.5, borderTop: '1px solid var(--palette-divider)' }}
                                >
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                        Showing {currentOpenings.length}{' '}
                                        {colorTab === 'w' ? 'White' : 'Black'} openings
                                        {analysis
                                            ? ` · ${
                                                  colorTab === 'w'
                                                      ? analysis.whiteStats.winRate
                                                      : analysis.blackStats.winRate
                                              }% overall win rate`
                                            : ''}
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
                                                        bgcolor: active ? BRAND_BLUE : 'background.neutral',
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
                            </Paper>

                            {/* Openings Card Grid */}
                            {currentOpenings.length === 0 ? (
                                <Paper
                                    elevation={0}
                                    sx={{
                                        p: 5,
                                        textAlign: 'center',
                                        borderRadius: 3.5,
                                        bgcolor: 'background.paper',
                                        border: '1px solid var(--palette-divider)',
                                    }}
                                >
                                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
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
                                            sm: 'repeat(auto-fill, minmax(230px, 1fr))',
                                        },
                                        gap: 2.25,
                                    }}
                                >
                                    {currentOpenings.map((opening) => {
                                        const hasRecentGames = opening.games > 0;
                                        const rateColor = hasRecentGames
                                            ? winRateColor(opening.winRate)
                                            : '#64748b';
                                        const winPct = hasRecentGames
                                            ? (opening.wins / opening.games) * 100
                                            : 0;
                                        const drawPct = hasRecentGames
                                            ? (opening.draws / opening.games) * 100
                                            : 0;
                                        const lossPct = hasRecentGames
                                            ? (opening.losses / opening.games) * 100
                                            : 0;
                                        const trainingProgress = progressByOpening.get(
                                            opening.name.toLowerCase()
                                        );
                                        const dueForOpening =
                                            dueCountByOpening.get(opening.name.toLowerCase()) ?? 0;
                                        const tierAccent = trainingProgress?.currentTier.accent;

                                        return (
                                            <Paper
                                                key={`${opening.color}-${opening.name}`}
                                                elevation={0}
                                                onClick={() => openCourse(opening)}
                                                sx={{
                                                    p: 2,
                                                    borderRadius: 3.25,
                                                    bgcolor: 'background.paper',
                                                    border: '1px solid',
                                                    borderColor: tierAccent
                                                        ? alpha(tierAccent, 0.35)
                                                        : 'divider',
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
                                                {/* Opening Title + SRS Due Pill */}
                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    justifyContent="center"
                                                    spacing={0.75}
                                                >
                                                    <Typography
                                                        variant="subtitle2"
                                                        noWrap
                                                        title={opening.name}
                                                        sx={{
                                                            fontWeight: 800,
                                                            fontSize: '0.95rem',
                                                            color: 'text.primary',
                                                            textAlign: 'center',
                                                        }}
                                                    >
                                                        {opening.name}
                                                    </Typography>
                                                    {dueForOpening > 0 && (
                                                        <Chip
                                                            size="small"
                                                            label={`${dueForOpening} due`}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                router.push(
                                                                    `/openings/review?color=${opening.color}&topic=${encodeURIComponent(opening.name)}`
                                                                );
                                                            }}
                                                            sx={{
                                                                height: 20,
                                                                fontSize: '0.66rem',
                                                                fontWeight: 800,
                                                                bgcolor: '#ea580c',
                                                                color: '#ffffff',
                                                                flexShrink: 0,
                                                                '&:hover': { bgcolor: '#c2410c' },
                                                            }}
                                                        />
                                                    )}
                                                </Stack>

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
                                                        {hasRecentGames
                                                            ? `Win rate: ${opening.winRate}%`
                                                            : trainingProgress
                                                              ? 'In progress'
                                                              : 'Not played yet'}
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 700,
                                                            color: 'text.secondary',
                                                            fontSize: '0.76rem',
                                                        }}
                                                    >
                                                        {hasRecentGames
                                                            ? `${opening.games} ${opening.games === 1 ? 'game' : 'games'} (${opening.sharePct}%)`
                                                            : '0 games'}
                                                    </Typography>
                                                </Stack>

                                                {/* Mini W / D / L Bar */}
                                                <Box
                                                    sx={{
                                                        height: 5,
                                                        borderRadius: 999,
                                                        overflow: 'hidden',
                                                        display: 'flex',
                                                        bgcolor: 'background.neutral',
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
                                                                    color: 'text.secondary',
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
                                                >
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 700,
                                                            color: 'text.secondary',
                                                            fontSize: '0.72rem',
                                                        }}
                                                    >
                                                        {hasRecentGames
                                                            ? `${opening.wins}W · ${opening.draws}D · ${opening.losses}L`
                                                            : trainingProgress
                                                              ? 'Saved from your training'
                                                              : 'Available to train'}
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

                        {/* RIGHT STICKY SIDEBAR: Weakest / Strongest Openings */}
                        {(weakerOpenings.length > 0 || strongerOpenings.length > 0) && (
                        <Stack spacing={2.5} sx={{ position: { lg: 'sticky' }, top: { lg: 24 }, minWidth: 0 }}>
                            {/* Weaker Openings Spotlight */}
                            {weakerOpenings.length > 0 && (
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
                                    <Stack direction="row" alignItems="center" spacing={1} mb={1.75}>
                                        <TrendingDownRoundedIcon
                                            sx={{ fontSize: 19, color: LOSS_RED }}
                                        />
                                        <Typography
                                            variant="subtitle2"
                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                        >
                                            Needs Work ({colorTab === 'w' ? 'White' : 'Black'})
                                        </Typography>
                                    </Stack>

                                    <Stack spacing={1.25}>
                                        {weakerOpenings.map((op) => (
                                            <Box
                                                key={op.name}
                                                onClick={() => openCourse(op)}
                                                sx={{
                                                    p: 1.25,
                                                    borderRadius: 2,
                                                    bgcolor: 'rgba(239, 68, 68, 0.14)',
                                                    border: '1px solid #fecaca',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: 1,
                                                    '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.14)' },
                                                }}
                                            >
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography
                                                        variant="caption"
                                                        noWrap
                                                        sx={{
                                                            fontWeight: 800,
                                                            color: 'text.primary',
                                                            display: 'block',
                                                        }}
                                                    >
                                                        {op.name}
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{ color: 'text.secondary', fontSize: '0.7rem' }}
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
                                                        bgcolor: 'background.paper',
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
                                        bgcolor: 'background.paper',
                                        border: '1px solid var(--palette-divider)',
                                        boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.05)',
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" spacing={1} mb={1.75}>
                                        <EmojiEventsRoundedIcon
                                            sx={{ fontSize: 19, color: SUCCESS_GREEN }}
                                        />
                                        <Typography
                                            variant="subtitle2"
                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                        >
                                            Strongest ({colorTab === 'w' ? 'White' : 'Black'})
                                        </Typography>
                                    </Stack>

                                    <Stack spacing={1.25}>
                                        {strongerOpenings.map((op) => (
                                            <Box
                                                key={op.name}
                                                onClick={() => openCourse(op)}
                                                sx={{
                                                    p: 1.25,
                                                    borderRadius: 2,
                                                    bgcolor: 'rgba(16, 185, 129, 0.14)',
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
                                                            color: 'text.primary',
                                                            display: 'block',
                                                        }}
                                                    >
                                                        {op.name}
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{ color: 'text.secondary', fontSize: '0.7rem' }}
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
                                                        bgcolor: 'background.paper',
                                                        color: SUCCESS_GREEN,
                                                    }}
                                                />
                                            </Box>
                                        ))}
                                    </Stack>
                                </Paper>
                            )}
                        </Stack>
                        )}
                    </Box>
                )}
            </Box>
        </DashboardContent>
    );
}
