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
import { MiniChessBoard } from 'src/components/chess-board';
import { useChessComData } from 'src/hooks/use-chess-com-data';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import { INITIAL_FEN, type PieceColor } from 'src/utils/chess-engine';
import { translateTierName } from 'src/utils/chess-i18n';
import { useAppLanguage } from 'src/utils/i18n';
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
import { useTranslatedMap } from 'src/utils/use-translated-text';

const BRAND_BLUE = '#175195';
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
    const { lang, pick } = useAppLanguage();
    const [searchParams, setSearchParams] = useSearchParams();
    const { chessComUsername, overview, analysis, loading, error, refresh } = useChessComData();

    const initialColor: PieceColor = searchParams.get('color') === 'b' ? 'b' : 'w';
    const [colorTab, setColorTab] = useState<PieceColor>(initialColor);
    const [sortBy, setSortBy] = useState<SortKey>('progress');
    const [query, setQuery] = useState('');
    const [progressTick, setProgressTick] = useState(0);
    const [cmsCatalog, setCmsCatalog] = useState<OpeningCmsItemDto[]>([]);
    const [cmsLoaded, setCmsLoaded] = useState(false);
    const currentUser = getCurrentUser();
    const cmsSection = phase === 'middlegame' ? 'MIDDLEGAME' : 'ENDGAME';

    useEffect(() => {
        let cancelled = false;
        setCmsLoaded(false);
        getPublishedOpeningCatalog(cmsSection)
            .then((res) => {
                if (!cancelled) {
                    const ready = (res.openings ?? []).filter(
                        (item) => item.published && (item.taskCount ?? 0) > 0
                    );
                    setCmsCatalog(ready);
                }
            })
            .catch(() => {
                // Keep player hub resilient
            })
            .finally(() => {
                if (!cancelled) setCmsLoaded(true);
            });
        return () => {
            cancelled = true;
        };
    }, [cmsSection]);

    const phaseLabel =
        phase === 'middlegame'
            ? pick('Middlegame', 'Medio Juego', 'Meio-Jogo')
            : pick('Endgame', 'Finales', 'Final');
    const phasePlural =
        phase === 'middlegame'
            ? pick('middlegame themes', 'temas de medio juego', 'temas de meio-jogo')
            : pick('endgame types', 'tipos de finales', 'tipos de finais');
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

    // Strictly mirror the exact published Manager CMS themes for Middlegame / Endgame,
    // enriched with the player's analyzed game stats when available.
    const mergedTopics = useMemo(() => {
        if (!cmsLoaded) return [];
        const statsByName = new Map<string, PhaseTopicStat>();
        for (const stat of activeSummary.topics) {
            statsByName.set(stat.name.trim().toLowerCase(), stat);
        }

        return cmsCatalog.map((cmsItem): PhaseTopicStat => {
            const matchedStat = statsByName.get(cmsItem.name.trim().toLowerCase());
            if (matchedStat) {
                return {
                    ...matchedStat,
                    name: cmsItem.name,
                    code: cmsItem.ecoRange || matchedStat.code,
                    tag: cmsItem.category || matchedStat.tag,
                    shortDescription:
                        cmsItem.summary || cmsItem.signatureMoves || matchedStat.shortDescription,
                    previewFen: cmsItem.previewFen || matchedStat.previewFen || INITIAL_FEN,
                };
            }
            return {
                phase,
                name: cmsItem.name,
                code: cmsItem.ecoRange || (phase === 'middlegame' ? 'MG' : 'EG'),
                tag: cmsItem.category || phaseLabel,
                shortDescription:
                    cmsItem.summary || cmsItem.signatureMoves || `${phaseLabel} curriculum`,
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
                previewFen: cmsItem.previewFen || INITIAL_FEN,
                recentGames: [],
            };
        });
    }, [cmsLoaded, activeSummary.topics, phase, phaseLabel, cmsCatalog, colorTab]);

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

    const publishedTopicNames = useMemo(
        () => new Set(cmsCatalog.map((item) => item.name.trim().toLowerCase())),
        [cmsCatalog]
    );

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

    const translatableTopicTexts = useMemo(() => {
        const list: Array<string | null | undefined> = [];
        for (const t of mergedTopics) {
            list.push(t.name, t.tag);
        }
        for (const t of weakerTopics) {
            list.push(t.name);
        }
        for (const t of strongerTopics) {
            list.push(t.name);
        }
        return list;
    }, [mergedTopics, weakerTopics, strongerTopics]);
    const tTopic = useTranslatedMap(translatableTopicTexts);

    if (!chessComUsername && cmsLoaded && cmsCatalog.length === 0) {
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
                            `Connect Chess.com or Lichess.org to see your ${phaseLabel}`,
                            `Conecta Chess.com o Lichess.org para ver tus cursos de ${phaseLabel}`,
                            `Conecte o Chess.com ou Lichess.org para ver seus cursos de ${phaseLabel}`
                        )}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
                        {pick(
                            `Enter your Chess.com or Lichess.org username in Profile to analyze your White and Black ${phasePlural}, win rates, and personalized 10-tier lessons.`,
                            `Ingresa tu usuario de Chess.com o Lichess.org en Perfil para analizar tus ${phasePlural} con Blancas y Negras, tasas de victoria y lecciones en 10 niveles.`,
                            `Informe seu usuário do Chess.com ou Lichess.org no Perfil para analisar seus ${phasePlural} de Brancas e Pretas, taxas de vitória e lições personalizadas em 10 níveis.`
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
            <Box sx={{ maxWidth: 1120, mx: 'auto', width: '100%' }}>
                {loading && !overview && (
                    <Box sx={{ py: 14, textAlign: 'center' }}>
                        <CircularProgress sx={{ color: BRAND_BLUE, mb: 2 }} />
                        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            {pick(
                                <>
                                    Analyzing {phaseLabel.toLowerCase()} positions for{' '}
                                    <strong>{chessComUsername}</strong>…
                                </>,
                                <>
                                    Analizando posiciones de {phaseLabel.toLowerCase()} para{' '}
                                    <strong>{chessComUsername}</strong>…
                                </>,
                                <>
                                    Analisando posições de {phaseLabel.toLowerCase()} para{' '}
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
                            <Button
                                size="small"
                                color="inherit"
                                onClick={() => router.push('/account/profile')}
                            >
                                {pick('Update Profile', 'Actualizar perfil', 'Atualizar perfil')}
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
                            gridTemplateColumns: {
                                xs: '1fr',
                                lg: 'minmax(0, 1fr) 280px',
                                xl: 'minmax(0, 1fr) 310px',
                            },
                            gap: { xs: 3, lg: 3 },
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
                                                    label: pick(
                                                        `White ${phaseLabel}`,
                                                        `${phaseLabel} (Blancas)`,
                                                        `${phaseLabel} (Brancas)`
                                                    ),
                                                    count: whiteSummary.totalPhaseGames,
                                                },
                                                {
                                                    color: 'b' as PieceColor,
                                                    label: pick(
                                                        `Black ${phaseLabel}`,
                                                        `${phaseLabel} (Negras)`,
                                                        `${phaseLabel} (Pretas)`
                                                    ),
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

                                    {/* Search + Refresh */}
                                    <Stack
                                        direction="row"
                                        spacing={1}
                                        alignItems="center"
                                        sx={{ flex: '1 1 200px', minWidth: 0 }}
                                    >
                                        <TextField
                                            size="small"
                                            fullWidth
                                            placeholder={pick(
                                                `Search ${phaseLabel.toLowerCase()}…`,
                                                `Buscar en ${phaseLabel.toLowerCase()}…`,
                                                `Buscar em ${phaseLabel.toLowerCase()}…`
                                            )}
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
                                                    fontSize: '0.85rem',
                                                },
                                            }}
                                        />
                                        <IconButton
                                            size="small"
                                            onClick={refresh}
                                            disabled={loading}
                                            aria-label={pick(
                                                `Refresh ${phaseLabel.toLowerCase()}`,
                                                `Actualizar ${phaseLabel.toLowerCase()}`,
                                                `Atualizar ${phaseLabel.toLowerCase()}`
                                            )}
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
                                        {pick(
                                            `Showing ${currentTopics.length} ${colorTab === 'w' ? 'White' : 'Black'} ${phasePlural} · `,
                                            `Mostrando ${currentTopics.length} ${phasePlural} (${colorTab === 'w' ? 'Blancas' : 'Negras'}) · `,
                                            `Mostrando ${currentTopics.length} ${phasePlural} (${colorTab === 'w' ? 'Brancas' : 'Pretas'}) · `
                                        )}
                                        {activeSummary.totalPhaseGames > 0
                                            ? pick(
                                                  `${activeSummary.overallWinRate}% win rate across ${activeSummary.totalPhaseGames} games`,
                                                  `${activeSummary.overallWinRate}% de victorias en ${activeSummary.totalPhaseGames} partidas`,
                                                  `${activeSummary.overallWinRate}% de vitórias em ${activeSummary.totalPhaseGames} partidas`
                                              )
                                            : pick(
                                                  'Starter lessons ready to train',
                                                  'Lecciones iniciales listas para entrenar',
                                                  'Lições iniciais prontas para treinar'
                                              )}
                                    </Typography>

                                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                                        {(
                                            [
                                                {
                                                    key: 'progress',
                                                    label: pick(
                                                        'In Progress',
                                                        'En progreso',
                                                        'Em andamento'
                                                    ),
                                                },
                                                {
                                                    key: 'games',
                                                    label: pick(
                                                        'Most Played',
                                                        'Más jugados',
                                                        'Mais jogados'
                                                    ),
                                                },
                                                {
                                                    key: 'weakest',
                                                    label: pick(
                                                        'Weakest First',
                                                        'Más débiles primero',
                                                        'Mais fracos primeiro'
                                                    ),
                                                },
                                                {
                                                    key: 'strongest',
                                                    label: pick(
                                                        'Strongest First',
                                                        'Más fuertes primero',
                                                        'Mais fortes primeiro'
                                                    ),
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

                            {/* Topic Card Grid (Exact same card design as Openings) */}
                            {currentTopics.length === 0 ? (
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
                                            ? pick(
                                                  `No ${phasePlural} found matching your search.`,
                                                  `No se encontraron ${phasePlural} para tu búsqueda.`,
                                                  `Nenhum resultado em ${phasePlural} para sua busca.`
                                              )
                                            : pick(
                                                  `No published ${phasePlural} with custom tasks are available yet.`,
                                                  `Aún no hay ${phasePlural} publicados disponibles.`,
                                                  `Ainda não há ${phasePlural} publicados disponíveis.`
                                              )}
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
                                                {/* Topic Title */}
                                                <Typography
                                                    variant="subtitle2"
                                                    noWrap
                                                    title={tTopic(topic.name)}
                                                    sx={{
                                                        fontWeight: 800,
                                                        fontSize: '0.95rem',
                                                        color: 'text.primary',
                                                        textAlign: 'center',
                                                    }}
                                                >
                                                    {tTopic(topic.name)}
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
                                                            ? pick(
                                                                  `Win rate: ${topic.winRate}%`,
                                                                  `Victorias: ${topic.winRate}%`,
                                                                  `Vitórias: ${topic.winRate}%`
                                                              )
                                                            : pick(
                                                                  'Starter ready',
                                                                  'Inicial listo',
                                                                  'Inicial pronto'
                                                              )}
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 700,
                                                            color: 'text.secondary',
                                                            fontSize: '0.76rem',
                                                        }}
                                                    >
                                                        {topic.games}{' '}
                                                        {topic.games === 1
                                                            ? pick('game', 'partida', 'partida')
                                                            : pick('games', 'partidas', 'partidas')}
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
                                                                    {translateTierName(
                                                                        trainingProgress.currentTier.name,
                                                                        lang
                                                                    )}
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
                                                                    ? pick('Mastered', 'Dominado', 'Dominado')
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
                                                            color: 'text.secondary',
                                                            fontWeight: 700,
                                                            fontSize: '0.72rem',
                                                        }}
                                                    >
                                                        {topic.games > 0
                                                            ? pick(
                                                                  `${topic.wins}W · ${topic.draws}D · ${topic.losses}L`,
                                                                  `${topic.wins}V · ${topic.draws}T · ${topic.losses}D`,
                                                                  `${topic.wins}V · ${topic.draws}E · ${topic.losses}D`
                                                              )
                                                            : pick(
                                                                  '10-tier course',
                                                                  'Curso de 10 niveles',
                                                                  'Curso de 10 níveis'
                                                              )}
                                                    </Typography>
                                                    <Chip
                                                        size="small"
                                                        label={tTopic(topic.tag)}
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

                        {/* RIGHT STICKY SIDEBAR: Weakest & Strongest */}
                        <Stack spacing={2.5} sx={{ position: { lg: 'sticky' }, top: { lg: 24 }, minWidth: 0 }}>
                            {/* Needs Attention Card */}
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2.5,
                                    borderRadius: 3.5,
                                    bgcolor: 'background.paper',
                                    border: '1px solid var(--palette-divider)',
                                    boxShadow: '0 4px 18px -8px rgba(15, 23, 42, 0.05)',
                                }}
                            >
                                <Stack direction="row" alignItems="center" spacing={1} mb={1.75}>
                                    <TrendingDownRoundedIcon sx={{ fontSize: 19, color: LOSS_RED }} />
                                    <Typography
                                        variant="subtitle2"
                                        sx={{ fontWeight: 800, color: 'text.primary' }}
                                    >
                                        {pick(
                                            `Weakest ${phaseLabel} (${colorTab === 'w' ? 'White' : 'Black'})`,
                                            `${phaseLabel} más débil (${colorTab === 'w' ? 'Blancas' : 'Negras'})`,
                                            `${phaseLabel} mais fraco (${colorTab === 'w' ? 'Brancas' : 'Pretas'})`
                                        )}
                                    </Typography>
                                </Stack>

                                {weakerTopics.length === 0 ? (
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        {pick(
                                            `Play more games reaching the ${phaseLabel.toLowerCase()} to spot your weakest themes here.`,
                                            `Juega más partidas que lleguen a ${phaseLabel.toLowerCase()} para detectar aquí tus temas más débiles.`,
                                            `Jogue mais partidas que cheguem ao ${phaseLabel.toLowerCase()} para identificar aqui seus temas mais fracos.`
                                        )}
                                    </Typography>
                                ) : (
                                    <Stack spacing={1.25}>
                                        {weakerTopics.map((item) => {
                                            const isPlayable = publishedTopicNames.has(
                                                item.name.trim().toLowerCase()
                                            );
                                            return (
                                                <Box
                                                    key={item.name}
                                                    onClick={
                                                        isPlayable
                                                            ? () => openCourse(item)
                                                            : undefined
                                                    }
                                                    sx={{
                                                        p: 1.4,
                                                        borderRadius: 2.25,
                                                        bgcolor: 'rgba(239, 68, 68, 0.14)',
                                                        border: '1px solid #fecaca',
                                                        cursor: isPlayable ? 'pointer' : 'default',
                                                        transition: 'transform 140ms ease',
                                                        ...(isPlayable && {
                                                            '&:hover': {
                                                                transform: 'translateX(3px)',
                                                            },
                                                        }),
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
                                                            sx={{
                                                                fontWeight: 800,
                                                                color: 'text.primary',
                                                            }}
                                                        >
                                                            {tTopic(item.name)}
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
                                                        sx={{
                                                            color: 'text.secondary',
                                                            fontSize: '0.7rem',
                                                        }}
                                                    >
                                                        {item.games}{' '}
                                                        {item.games === 1
                                                            ? pick('game', 'partida', 'partida')
                                                            : pick('games', 'partidas', 'partidas')}{' '}
                                                        ·{' '}
                                                        {pick(
                                                            `${item.wins}W ${item.draws}D ${item.losses}L`,
                                                            `${item.wins}V ${item.draws}T ${item.losses}D`,
                                                            `${item.wins}V ${item.draws}E ${item.losses}D`
                                                        )}
                                                    </Typography>
                                                </Box>
                                            );
                                        })}
                                    </Stack>
                                )}
                            </Paper>

                            {/* Strongest Card */}
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2.5,
                                    borderRadius: 3.5,
                                    bgcolor: 'background.paper',
                                    border: '1px solid var(--palette-divider)',
                                    boxShadow: '0 4px 18px -8px rgba(15, 23, 42, 0.05)',
                                }}
                            >
                                <Stack direction="row" alignItems="center" spacing={1} mb={1.75}>
                                    <EmojiEventsRoundedIcon sx={{ fontSize: 19, color: SUCCESS_GREEN }} />
                                    <Typography
                                        variant="subtitle2"
                                        sx={{ fontWeight: 800, color: 'text.primary' }}
                                    >
                                        {pick(
                                            `Strongest ${phaseLabel} (${colorTab === 'w' ? 'White' : 'Black'})`,
                                            `${phaseLabel} más fuerte (${colorTab === 'w' ? 'Blancas' : 'Negras'})`,
                                            `${phaseLabel} mais forte (${colorTab === 'w' ? 'Brancas' : 'Pretas'})`
                                        )}
                                    </Typography>
                                </Stack>

                                {strongerTopics.length === 0 ? (
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        {pick(
                                            'Complete games in this phase to unlock your top themes.',
                                            'Completa partidas en esta fase para desbloquear tus mejores temas.',
                                            'Conclua partidas nesta fase para desbloquear seus melhores temas.'
                                        )}
                                    </Typography>
                                ) : (
                                    <Stack spacing={1.25}>
                                        {strongerTopics.map((item) => {
                                            const isPlayable = publishedTopicNames.has(
                                                item.name.trim().toLowerCase()
                                            );
                                            return (
                                                <Box
                                                    key={item.name}
                                                    onClick={
                                                        isPlayable
                                                            ? () => openCourse(item)
                                                            : undefined
                                                    }
                                                    sx={{
                                                        p: 1.4,
                                                        borderRadius: 2.25,
                                                        bgcolor: 'rgba(16, 185, 129, 0.14)',
                                                        border: '1px solid #a7f3d0',
                                                        cursor: isPlayable ? 'pointer' : 'default',
                                                        transition: 'transform 140ms ease',
                                                        ...(isPlayable && {
                                                            '&:hover': {
                                                                transform: 'translateX(3px)',
                                                            },
                                                        }),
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
                                                            sx={{
                                                                fontWeight: 800,
                                                                color: 'text.primary',
                                                            }}
                                                        >
                                                            {tTopic(item.name)}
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
                                                        sx={{
                                                            color: 'text.secondary',
                                                            fontSize: '0.7rem',
                                                        }}
                                                    >
                                                        {item.games}{' '}
                                                        {item.games === 1
                                                            ? pick('game', 'partida', 'partida')
                                                            : pick('games', 'partidas', 'partidas')}{' '}
                                                        ·{' '}
                                                        {pick(
                                                            `${item.wins}W ${item.draws}D ${item.losses}L`,
                                                            `${item.wins}V ${item.draws}T ${item.losses}D`,
                                                            `${item.wins}V ${item.draws}E ${item.losses}D`
                                                        )}
                                                    </Typography>
                                                </Box>
                                            );
                                        })}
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
