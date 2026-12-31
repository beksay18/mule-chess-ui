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
import { translateSide, translateTierName, translateOpeningName } from 'src/utils/chess-i18n';
import { useTranslation } from 'src/assets/languages/useTranslation';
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

function slugifyOpening(raw: string): string {
    return raw
        .trim()
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function resolveOpeningAliasSlug(lower: string): string | null {
    if (lower.includes('sicilian')) return 'sicilian-defense';
    if (lower.includes('ruy lopez') || lower.includes('spanish')) return 'ruy-lopez';
    if (lower.includes('evans gambit')) return 'evans-gambit';
    if (lower.includes('two knights') || lower.includes('fried liver')) return 'two-knights-defense';
    if (lower.includes('italian') || lower.includes('giuoco')) return 'italian-game';
    if (lower.includes("king's gambit") || lower.includes('kings gambit')) return 'kings-gambit';
    if (lower.includes('scotch')) return 'scotch-game';
    if (lower.includes('petrov') || lower.includes('petroff') || lower.includes('stafford'))
        return 'petrov-defense';
    if (lower.includes('vienna')) return 'vienna-game';
    if (lower.includes('four knights') || lower.includes('three knights')) return 'four-knights-game';
    if (lower.includes('philidor')) return 'philidor-defense';
    if (lower.includes('ponziani')) return 'ponziani-opening';
    if (lower.includes("bishop's opening") || lower.includes('bishops opening'))
        return 'bishops-opening';
    if (lower.includes('danish') || lower.includes('center game')) return 'center-game-danish';
    if (lower.includes('latvian') || lower.includes('elephant')) return 'latvian-elephant-gambit';
    if (lower.includes('french')) return 'french-defense';
    if (lower.includes('caro-kann') || lower.includes('caro kann')) return 'caro-kann-defense';
    if (lower.includes('scandinavian') || lower.includes('center counter'))
        return 'scandinavian-defense';
    if (lower.includes('pirc') || lower.includes('modern defense') || lower.includes('robatsch'))
        return 'pirc-modern-defense';
    if (lower.includes('alekhine')) return 'alekhine-defense';
    if (lower.includes('nimzowitsch') || lower.includes('nimzovich')) return 'nimzowitsch-defense';
    if (lower.includes('owen')) return 'owens-st-george-defense';
    if (lower.includes("queen's gambit accepted") || lower.includes('queens gambit accepted'))
        return 'queens-gambit-accepted';
    if (lower.includes('slav')) return 'slav-defense';
    if (lower.includes('tarrasch')) return 'tarrasch-defense';
    if (lower.includes("queen's gambit") || lower.includes('queens gambit'))
        return 'queens-gambit-declined';
    if (lower.includes('london')) return 'london-system';
    if (lower.includes('dutch')) return 'dutch-defense';
    if (lower.includes('trompowsky') || lower.includes('colle') || lower.includes('torre'))
        return 'trompowsky-colle-torre';
    if (
        lower.includes('budapest') ||
        lower.includes('englund') ||
        lower.includes('blackmar') ||
        lower.includes('veresov')
    )
        return 'englund-blackmar-veresov';
    if (lower.includes("king's indian attack") || lower.includes('kings indian attack'))
        return 'reti-kia';
    if (lower.includes("king's indian") || lower.includes('kings indian'))
        return 'kings-indian-defense';
    if (lower.includes('nimzo-indian') || lower.includes('nimzo indian'))
        return 'nimzo-indian-defense';
    if (lower.includes('grunfeld') || lower.includes('grünfeld')) return 'grunfeld-defense';
    if (
        lower.includes("queen's indian") ||
        lower.includes('queens indian') ||
        lower.includes('bogo-indian')
    )
        return 'queens-indian-defense';
    if (lower.includes('catalan')) return 'catalan-opening';
    if (lower.includes('benoni') || lower.includes('benko')) return 'benoni-benko';
    if (lower.includes('old indian') || lower.includes('blumenfeld')) return 'old-indian-blumenfeld';
    if (lower.includes('indian defense') || lower.includes('indian game')) return 'indian-defense';
    if (lower.includes('english')) return 'english-opening';
    if (lower.includes('reti') || lower.includes('réti') || lower.includes('zukertort'))
        return 'reti-kia';
    if (lower.includes('bird') || lower.includes('larsen')) return 'birds-larsens';
    if (lower.includes('polish') || lower.includes('grob')) return 'unusual-flank-openings';
    if (lower.includes("king's pawn") || lower.includes('kings pawn')) return 'kings-pawn-game';
    if (lower.includes("queen's pawn") || lower.includes('queens pawn')) return 'queens-pawn-game';
    return null;
}

export function OpeningsView() {
    const router = useRouter();
    const { t, lang } = useTranslation();
    const [searchParams, setSearchParams] = useSearchParams();
    const { chessComUsername, overview, analysis, loading, error, refresh } = useChessComData();

    const initialColor: PieceColor = searchParams.get('color') === 'b' ? 'b' : 'w';
    const [colorTab, setColorTab] = useState<PieceColor>(initialColor);
    const [sortBy, setSortBy] = useState<SortKey>('progress');
    const [mobileSpotlightTab, setMobileSpotlightTab] = useState<'weak' | 'strong'>('weak');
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
                if (!cancelled) {
                    const ready = (res.openings ?? []).filter(
                        (item) => item.published && (item.taskCount ?? 0) > 0
                    );
                    setCmsCatalog(ready);
                }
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
        const onProgressChange = () => setProgressTick((prev) => prev + 1);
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

    const cmsLookup = useMemo(() => {
        const byName = new Map<string, OpeningCmsItemDto>();
        const bySlug = new Map<string, OpeningCmsItemDto>();
        for (const item of cmsCatalog) {
            byName.set(item.name.trim().toLowerCase(), item);
            bySlug.set(item.slug.trim().toLowerCase(), item);
            const normalized = slugifyOpening(item.name);
            if (normalized && !bySlug.has(normalized)) {
                bySlug.set(normalized, item);
            }
        }
        return { byName, bySlug };
    }, [cmsCatalog]);

    const matchToPublishedCms = useMemo(() => {
        const resolve = (rawName: string): OpeningCmsItemDto | null => {
            if (isPlaceholderOpeningName(rawName)) return null;
            const lower = rawName.trim().toLowerCase();
            const direct = cmsLookup.byName.get(lower);
            if (direct) return direct;
            const slug = slugifyOpening(rawName);
            if (slug) {
                const bySlug = cmsLookup.bySlug.get(slug);
                if (bySlug) return bySlug;
            }
            const alias = resolveOpeningAliasSlug(lower);
            if (alias) {
                const byAlias = cmsLookup.bySlug.get(alias);
                if (byAlias) return byAlias;
            }
            return null;
        };
        return resolve;
    }, [cmsLookup]);

    const progressByOpening = useMemo(() => {
        const map = new Map<string, OpeningTrainingProgress>();
        for (const item of startedCatalog) {
            if (isPlaceholderOpeningName(item.openingName)) continue;
            const matchedCms = matchToPublishedCms(item.openingName);
            const canonicalKey = (matchedCms ? matchedCms.name : item.openingName)
                .trim()
                .toLowerCase();
            const existing = map.get(canonicalKey);
            if (!existing || compareOpeningProgressDesc(item.progress, existing) < 0) {
                map.set(canonicalKey, item.progress);
            }
        }
        return map;
    }, [startedCatalog, matchToPublishedCms]);

    // Strictly mirror the exact published Manager CMS catalog (1-to-1 match, zero duplicate aliases,
    // unpublished courses stay hidden until published), enriched with the player's Chess.com / Lichess stats.
    const mergedColorOpenings = useMemo(() => {
        const base = analysis
            ? colorTab === 'w'
                ? analysis.whiteOpenings
                : analysis.blackOpenings
            : [];
        const totalColorGames =
            (colorTab === 'w' ? analysis?.whiteStats.games : analysis?.blackStats.games) || 1;

        // Group player's Chess.com / Lichess game stats onto their canonical published CMS slug
        const statsByCmsSlug = new Map<string, OpeningStat[]>();
        for (const stat of base) {
            const matched = matchToPublishedCms(stat.name);
            if (!matched) continue;
            const slugKey = matched.slug.toLowerCase();
            const bucket = statsByCmsSlug.get(slugKey) ?? [];
            bucket.push(stat);
            statsByCmsSlug.set(slugKey, bucket);
        }

        const defaultFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

        return cmsCatalog.map((cmsOp): OpeningStat => {
            const bucket = statsByCmsSlug.get(cmsOp.slug.toLowerCase()) ?? [];
            if (bucket.length === 0) {
                return {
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
                    previewFen: cmsOp.previewFen || defaultFen,
                    recentGames: [],
                };
            }

            const games = bucket.reduce((sum, s) => sum + s.games, 0);
            const wins = bucket.reduce((sum, s) => sum + s.wins, 0);
            const draws = bucket.reduce((sum, s) => sum + s.draws, 0);
            const losses = bucket.reduce((sum, s) => sum + s.losses, 0);
            const recentGames = bucket
                .flatMap((s) => s.recentGames)
                .sort((a, b) => b.endTime - a.endTime)
                .slice(0, 12);
            const accEntries = bucket.filter((s) => s.avgAccuracy !== null);
            const avgAccuracy =
                accEntries.length > 0
                    ? Math.round(
                          (accEntries.reduce((sum, s) => sum + (s.avgAccuracy ?? 0), 0) /
                              accEntries.length) *
                              10
                      ) / 10
                    : null;
            const primaryStat = [...bucket].sort((a, b) => b.games - a.games)[0];

            return {
                name: cmsOp.name,
                ecoCode: cmsOp.ecoRange || primaryStat?.ecoCode || '',
                color: colorTab,
                games,
                wins,
                draws,
                losses,
                winRate: games > 0 ? Math.round((wins / games) * 100) : 0,
                drawRate: games > 0 ? Math.round((draws / games) * 100) : 0,
                lossRate: games > 0 ? Math.round((losses / games) * 100) : 0,
                sharePct: Math.round((games / totalColorGames) * 100),
                avgAccuracy,
                previewFen: cmsOp.previewFen || primaryStat?.previewFen || defaultFen,
                recentGames,
            };
        });
    }, [analysis, colorTab, cmsCatalog, matchToPublishedCms]);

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
                        {t('openings.connectChessComOrLichess')}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
                        {t('openings.enterYourChessComOr')}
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
                        {t('openings.goToProfile')}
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
                                    {t('openings.buildingRepertoirePrefix')}{' '}
                                    <strong>{chessComUsername}</strong>…
                                </>
                            ) : (
                                t('openings.loadingPublishedOpeningCourses')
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
                                {t('openings.updateProfile')}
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
                                                    label: t('openings.whiteOpenings'),
                                                    count: analysis?.whiteStats.games ?? 0,
                                                    winRate: analysis?.whiteStats.winRate ?? 0,
                                                },
                                                {
                                                    color: 'b' as PieceColor,
                                                    label: t('openings.blackOpenings'),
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
                                            placeholder={t('openings.searchOpenings')}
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
                                            aria-label={t('openings.refreshOpenings')}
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
                                        {t('openings.showingColorOpenings', {
                                                count: currentOpenings.length,
                                                side: translateSide(colorTab, lang),
                                            })}
                                        {analysis
                                            ? ` · ${
                                                  colorTab === 'w'
                                                      ? analysis.whiteStats.winRate
                                                      : analysis.blackStats.winRate
                                              }% ${t('openings.overallWinRate')}`
                                            : ''}
                                    </Typography>

                                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                                        {(
                                            [
                                                {
                                                    key: 'progress',
                                                    label: t('openings.inProgress'),
                                                },
                                                {
                                                    key: 'games',
                                                    label: t('openings.mostPlayed'),
                                                },
                                                {
                                                    key: 'weakest',
                                                    label: t('openings.weakestFirst'),
                                                },
                                                {
                                                    key: 'strongest',
                                                    label: t('openings.strongestFirst'),
                                                },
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

                            {/* Mobile Compact Spotlight Strip (Needs Work / Strongest) */}
                            {(weakerOpenings.length > 0 || strongerOpenings.length > 0) && (() => {
                                const activeTab =
                                    mobileSpotlightTab === 'weak' && weakerOpenings.length > 0
                                        ? 'weak'
                                        : strongerOpenings.length > 0
                                          ? 'strong'
                                          : 'weak';
                                const activeList =
                                    activeTab === 'weak' ? weakerOpenings : strongerOpenings;
                                const isWeak = activeTab === 'weak';

                                return (
                                    <Paper
                                        elevation={0}
                                        sx={{
                                            display: { xs: 'block', lg: 'none' },
                                            p: 1.5,
                                            borderRadius: 3,
                                            bgcolor: 'background.paper',
                                            border: '1px solid var(--palette-divider)',
                                            boxShadow: '0 4px 18px -8px rgba(15, 23, 42, 0.05)',
                                        }}
                                    >
                                        <Stack
                                            direction="row"
                                            spacing={0.75}
                                            sx={{
                                                p: 0.4,
                                                mb: 1.25,
                                                borderRadius: 2,
                                                bgcolor: 'background.neutral',
                                                border: '1px solid var(--palette-divider)',
                                            }}
                                        >
                                            {weakerOpenings.length > 0 && (
                                                <Box
                                                    component="button"
                                                    type="button"
                                                    onClick={() => setMobileSpotlightTab('weak')}
                                                    sx={{
                                                        flex: 1,
                                                        minWidth: 0,
                                                        py: 0.65,
                                                        px: 1,
                                                        borderRadius: 1.5,
                                                        border: 'none',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: 0.6,
                                                        bgcolor: isWeak
                                                            ? 'background.paper'
                                                            : 'transparent',
                                                        color: isWeak ? LOSS_RED : 'text.secondary',
                                                        fontWeight: isWeak ? 800 : 600,
                                                        fontSize: '0.76rem',
                                                        boxShadow: isWeak
                                                            ? '0 2px 6px rgba(15, 23, 42, 0.08)'
                                                            : 'none',
                                                        transition: 'all 140ms ease',
                                                    }}
                                                >
                                                    <TrendingDownRoundedIcon
                                                        sx={{ fontSize: 16, flexShrink: 0 }}
                                                    />
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                            whiteSpace: 'nowrap',
                                                        }}
                                                    >
                                                        {t('openings.needsWork')}
                                                    </Box>
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            px: 0.6,
                                                            py: 0.1,
                                                            borderRadius: 999,
                                                            fontSize: '0.66rem',
                                                            fontWeight: 800,
                                                            bgcolor: isWeak
                                                                ? alpha(LOSS_RED, 0.12)
                                                                : 'rgba(148, 163, 184, 0.16)',
                                                            color: isWeak
                                                                ? LOSS_RED
                                                                : 'text.secondary',
                                                        }}
                                                    >
                                                        {weakerOpenings.length}
                                                    </Box>
                                                </Box>
                                            )}
                                            {strongerOpenings.length > 0 && (
                                                <Box
                                                    component="button"
                                                    type="button"
                                                    onClick={() => setMobileSpotlightTab('strong')}
                                                    sx={{
                                                        flex: 1,
                                                        minWidth: 0,
                                                        py: 0.65,
                                                        px: 1,
                                                        borderRadius: 1.5,
                                                        border: 'none',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: 0.6,
                                                        bgcolor: !isWeak
                                                            ? 'background.paper'
                                                            : 'transparent',
                                                        color: !isWeak
                                                            ? SUCCESS_GREEN
                                                            : 'text.secondary',
                                                        fontWeight: !isWeak ? 800 : 600,
                                                        fontSize: '0.76rem',
                                                        boxShadow: !isWeak
                                                            ? '0 2px 6px rgba(15, 23, 42, 0.08)'
                                                            : 'none',
                                                        transition: 'all 140ms ease',
                                                    }}
                                                >
                                                    <EmojiEventsRoundedIcon
                                                        sx={{ fontSize: 16, flexShrink: 0 }}
                                                    />
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                            whiteSpace: 'nowrap',
                                                        }}
                                                    >
                                                        {t('openings.strongest')}
                                                    </Box>
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            px: 0.6,
                                                            py: 0.1,
                                                            borderRadius: 999,
                                                            fontSize: '0.66rem',
                                                            fontWeight: 800,
                                                            bgcolor: !isWeak
                                                                ? alpha(SUCCESS_GREEN, 0.14)
                                                                : 'rgba(148, 163, 184, 0.16)',
                                                            color: !isWeak
                                                                ? SUCCESS_GREEN
                                                                : 'text.secondary',
                                                        }}
                                                    >
                                                        {strongerOpenings.length}
                                                    </Box>
                                                </Box>
                                            )}
                                        </Stack>

                                        <Box
                                            sx={{
                                                display: 'flex',
                                                gap: 1,
                                                overflowX: 'auto',
                                                scrollSnapType: 'x mandatory',
                                                pb: 0.25,
                                                '&::-webkit-scrollbar': { display: 'none' },
                                                scrollbarWidth: 'none',
                                            }}
                                        >
                                            {activeList.map((op) => {
                                                const publishedTarget = matchToPublishedCms(
                                                    op.name
                                                );
                                                return (
                                                    <Box
                                                        key={op.name}
                                                        onClick={
                                                            publishedTarget
                                                                ? () =>
                                                                      openCourse({
                                                                          ...op,
                                                                          name: publishedTarget.name,
                                                                      })
                                                                : undefined
                                                        }
                                                        sx={{
                                                            flex: '0 0 auto',
                                                            minWidth: 196,
                                                            maxWidth: 230,
                                                            scrollSnapAlign: 'start',
                                                            p: 1.15,
                                                            borderRadius: 2,
                                                            bgcolor: isWeak
                                                                ? 'rgba(239, 68, 68, 0.12)'
                                                                : 'rgba(16, 185, 129, 0.12)',
                                                            border: '1px solid',
                                                            borderColor: isWeak
                                                                ? '#fecaca'
                                                                : '#a7f3d0',
                                                            cursor: publishedTarget
                                                                ? 'pointer'
                                                                : 'default',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'space-between',
                                                            gap: 0.85,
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
                                                                    fontSize: '0.76rem',
                                                                }}
                                                            >
                                                                {translateOpeningName(
                                                                    publishedTarget?.name ||
                                                                        op.name,
                                                                    lang
                                                                )}
                                                            </Typography>
                                                            <Typography
                                                                variant="caption"
                                                                noWrap
                                                                sx={{
                                                                    color: 'text.secondary',
                                                                    fontSize: '0.66rem',
                                                                    display: 'block',
                                                                }}
                                                            >
                                                                {op.games}{' '}
                                                                {t('openings.games')} ·{' '}
                                                                {t('openings.wL', {
                                                                    wins: op.wins,
                                                                    losses: op.losses,
                                                                })}
                                                            </Typography>
                                                        </Box>
                                                        <Chip
                                                            size="small"
                                                            label={`${op.winRate}%`}
                                                            sx={{
                                                                height: 20,
                                                                fontWeight: 800,
                                                                fontSize: '0.68rem',
                                                                bgcolor: 'background.paper',
                                                                color: isWeak
                                                                    ? LOSS_RED
                                                                    : SUCCESS_GREEN,
                                                                flexShrink: 0,
                                                            }}
                                                        />
                                                    </Box>
                                                );
                                            })}
                                        </Box>
                                    </Paper>
                                );
                            })()}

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
                                        {query.trim()
                                            ? t('openings.noColorOpeningsMatch', {
                                                      side: translateSide(colorTab, lang),
                                                  })
                                            : t('openings.noPublishedOpeningCoursesWith')}
                                    </Typography>
                                </Paper>
                            ) : (
                                <Box
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: {
                                            xs: 'repeat(2, minmax(0, 1fr))',
                                            sm: 'repeat(auto-fill, minmax(230px, 1fr))',
                                        },
                                        gap: { xs: 1.25, sm: 2.25 },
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
                                                    p: { xs: 1.25, sm: 2 },
                                                    borderRadius: { xs: 2.5, sm: 3.25 },
                                                    minWidth: 0,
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
                                                    gap: { xs: 0.85, sm: 1.25 },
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
                                                    spacing={0.5}
                                                    sx={{ minWidth: 0 }}
                                                >
                                                    <Typography
                                                        variant="subtitle2"
                                                        noWrap
                                                        title={translateOpeningName(opening.name, lang)}
                                                        sx={{
                                                            fontWeight: 800,
                                                            fontSize: { xs: '0.8rem', sm: '0.95rem' },
                                                            color: 'text.primary',
                                                            textAlign: 'center',
                                                        }}
                                                    >
                                                        {translateOpeningName(opening.name, lang)}
                                                    </Typography>
                                                    {dueForOpening > 0 && (
                                                        <Chip
                                                            size="small"
                                                            label={t('openings.due', { dueForOpening })}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                router.push(
                                                                    `/openings/review?color=${opening.color}&topic=${encodeURIComponent(opening.name)}`
                                                                );
                                                            }}
                                                            sx={{
                                                                height: { xs: 18, sm: 20 },
                                                                fontSize: { xs: '0.6rem', sm: '0.66rem' },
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
                                                    spacing={0.5}
                                                    sx={{ minWidth: 0 }}
                                                >
                                                    <Typography
                                                        variant="caption"
                                                        noWrap
                                                        sx={{
                                                            fontWeight: 800,
                                                            color: rateColor,
                                                            fontSize: { xs: '0.65rem', sm: '0.76rem' },
                                                            minWidth: 0,
                                                        }}
                                                    >
                                                        {hasRecentGames
                                                            ? t('openings.winRate', { winRate: opening.winRate })
                                                            : trainingProgress
                                                              ? t('openings.inProgress2')
                                                              : t('openings.notPlayedYet')}
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        noWrap
                                                        sx={{
                                                            fontWeight: 700,
                                                            color: 'text.secondary',
                                                            fontSize: { xs: '0.65rem', sm: '0.76rem' },
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        {hasRecentGames
                                                            ? `${opening.games} ${opening.games === 1 ? t('openings.game') : t('openings.games')} (${opening.sharePct}%)`
                                                            : t('openings.0Games')}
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
                                                            px: { xs: 0.85, sm: 1.15 },
                                                            py: { xs: 0.55, sm: 0.75 },
                                                            borderRadius: { xs: 1.5, sm: 2 },
                                                            bgcolor: alpha(tierAccent, 0.08),
                                                            border: `1px solid ${alpha(tierAccent, 0.25)}`,
                                                        }}
                                                    >
                                                        <Stack
                                                            direction="row"
                                                            alignItems="center"
                                                            justifyContent="space-between"
                                                            spacing={0.5}
                                                            mb={0.4}
                                                        >
                                                            <Stack
                                                                direction="row"
                                                                alignItems="center"
                                                                spacing={0.35}
                                                                sx={{ minWidth: 0 }}
                                                            >
                                                                <StarRoundedIcon
                                                                    sx={{
                                                                        fontSize: { xs: 12, sm: 14 },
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
                                                                        fontSize: { xs: '0.64rem', sm: '0.72rem' },
                                                                    }}
                                                                >
                                                                    {translateTierName(
                                                                        trainingProgress.currentTier
                                                                            .id,
                                                                        lang
                                                                    )}
                                                                </Typography>
                                                            </Stack>
                                                            <Typography
                                                                variant="caption"
                                                                sx={{
                                                                    fontWeight: 800,
                                                                    color: 'text.secondary',
                                                                    fontSize: { xs: '0.62rem', sm: '0.68rem' },
                                                                    flexShrink: 0,
                                                                }}
                                                            >
                                                                {trainingProgress.allCompleted
                                                                    ? t('openings.mastered')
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
                                                    spacing={0.5}
                                                    sx={{ minWidth: 0 }}
                                                >
                                                    <Typography
                                                        variant="caption"
                                                        noWrap
                                                        sx={{
                                                            fontWeight: 700,
                                                            color: 'text.secondary',
                                                            fontSize: { xs: '0.62rem', sm: '0.72rem' },
                                                            minWidth: 0,
                                                        }}
                                                    >
                                                        {hasRecentGames
                                                            ? t('openings.wDL', { wins: opening.wins, draws: opening.draws, losses: opening.losses })
                                                            : trainingProgress
                                                              ? t('openings.savedFromYourTraining')
                                                              : t('openings.availableToTrain')}
                                                    </Typography>
                                                    {opening.ecoCode && (
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                fontFamily:
                                                                    'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                                fontWeight: 700,
                                                                color: '#94a3b8',
                                                                fontSize: { xs: '0.6rem', sm: '0.7rem' },
                                                                flexShrink: 0,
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

                        {/* RIGHT STICKY SIDEBAR: Weakest / Strongest Openings (Desktop) */}
                        {(weakerOpenings.length > 0 || strongerOpenings.length > 0) && (
                        <Stack
                            spacing={2.5}
                            sx={{
                                display: { xs: 'none', lg: 'flex' },
                                position: { lg: 'sticky' },
                                top: { lg: 24 },
                                minWidth: 0,
                            }}
                        >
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
                                            {t('openings.needsWork')} (
                                            {colorTab === 'w'
                                                ? t('openings.white')
                                                : t('openings.black')}
                                            )
                                        </Typography>
                                    </Stack>

                                    <Stack spacing={1.25}>
                                        {weakerOpenings.map((op) => {
                                            const publishedTarget = matchToPublishedCms(op.name);
                                            return (
                                                <Box
                                                    key={op.name}
                                                    onClick={
                                                        publishedTarget
                                                            ? () =>
                                                                  openCourse({
                                                                      ...op,
                                                                      name: publishedTarget.name,
                                                                  })
                                                            : undefined
                                                    }
                                                    sx={{
                                                        p: 1.25,
                                                        borderRadius: 2,
                                                        bgcolor: 'rgba(239, 68, 68, 0.14)',
                                                        border: '1px solid #fecaca',
                                                        cursor: publishedTarget
                                                            ? 'pointer'
                                                            : 'default',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        gap: 1,
                                                        ...(publishedTarget && {
                                                            '&:hover': {
                                                                bgcolor: 'rgba(239, 68, 68, 0.2)',
                                                            },
                                                        }),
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
                                                            {translateOpeningName(
                                                                publishedTarget?.name || op.name,
                                                                lang
                                                            )}
                                                        </Typography>
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                color: 'text.secondary',
                                                                fontSize: '0.7rem',
                                                            }}
                                                        >
                                                            {op.games}{' '}
                                                            {t('openings.games')} ·{' '}
                                                            {t('openings.wL', { wins: op.wins, losses: op.losses })}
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
                                            );
                                        })}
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
                                            {t('openings.strongest')} (
                                            {colorTab === 'w'
                                                ? t('openings.white')
                                                : t('openings.black')}
                                            )
                                        </Typography>
                                    </Stack>

                                    <Stack spacing={1.25}>
                                        {strongerOpenings.map((op) => {
                                            const publishedTarget = matchToPublishedCms(op.name);
                                            return (
                                                <Box
                                                    key={op.name}
                                                    onClick={
                                                        publishedTarget
                                                            ? () =>
                                                                  openCourse({
                                                                      ...op,
                                                                      name: publishedTarget.name,
                                                                  })
                                                            : undefined
                                                    }
                                                    sx={{
                                                        p: 1.25,
                                                        borderRadius: 2,
                                                        bgcolor: 'rgba(16, 185, 129, 0.14)',
                                                        border: '1px solid #a7f3d0',
                                                        cursor: publishedTarget
                                                            ? 'pointer'
                                                            : 'default',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        gap: 1,
                                                        ...(publishedTarget && {
                                                            '&:hover': { bgcolor: '#d1fae5' },
                                                        }),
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
                                                            {translateOpeningName(
                                                                publishedTarget?.name || op.name,
                                                                lang
                                                            )}
                                                        </Typography>
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                color: 'text.secondary',
                                                                fontSize: '0.7rem',
                                                            }}
                                                        >
                                                            {op.games}{' '}
                                                            {t('openings.games')} ·{' '}
                                                            {t('openings.wL', { wins: op.wins, losses: op.losses })}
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
                                            );
                                        })}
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
