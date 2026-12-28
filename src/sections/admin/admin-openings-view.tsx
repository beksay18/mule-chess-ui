import { useRef, useState, useEffect, useCallback, type ChangeEvent } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import CloseIcon from '@mui/icons-material/Close';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PublicRoundedIcon from '@mui/icons-material/PublicRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SearchIcon from '@mui/icons-material/Search';
import TuneRoundedIcon from '@mui/icons-material/TuneRounded';
import UploadRoundedIcon from '@mui/icons-material/UploadRounded';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { toast } from 'react-toastify';

import {
    getAdminOpenings,
    createAdminOpening,
    exportAdminCmsTasks,
    importAdminCmsTasks,
    type CurriculumSection,
    type OpeningCmsItemDto,
    type OpeningSourcePlatform,
    type OpeningCmsBackupPayload,
    type AdminOpeningListResponse,
} from 'src/api/opening-cms';
import { MiniChessBoard } from 'src/components/chess-board';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import { INITIAL_FEN, positionToFen, replaySanMoves } from 'src/utils/chess-engine';
import { MCO_CATEGORIES } from 'src/utils/opening-repertoire-book';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';
const CHESS_COM_GREEN = '#5d9948';
const LICHESS_SLATE = '#475569';
const PREMIUM_ORANGE = '#ea580c';

type SourceFilter = 'ALL' | 'CHESS_COM' | 'LICHESS';
type SideFilter = 'ALL' | 'w' | 'b';
type StatusFilter = 'ALL' | 'PUBLISHED' | 'UNPUBLISHED';

function getSideBadgeMeta(recommendedFor?: string): {
    label: string;
    bg: string;
    color: string;
    border: string;
    dot: 'w' | 'b' | 'both';
} {
    const rec = (recommendedFor || 'both').toLowerCase();
    if (rec === 'w') {
        return {
            label: 'White',
            bg: '#ffffff',
            color: '#0f172a',
            border: '#cbd5e1',
            dot: 'w',
        };
    }
    if (rec === 'b') {
        return {
            label: 'Black',
            bg: '#0f172a',
            color: '#ffffff',
            border: '#0f172a',
            dot: 'b',
        };
    }
    return {
        label: 'White & Black',
        bg: 'rgba(23, 81, 149, 0.08)',
        color: BRAND_BLUE,
        border: 'rgba(23, 81, 149, 0.25)',
        dot: 'both',
    };
}

function computePreviewFenFromSignature(movesText: string): string {
    const tokens = movesText
        .replace(/\d+\.+/g, ' ')
        .split(/\s+/)
        .map((t) => t.trim())
        .filter(Boolean);
    if (tokens.length === 0) return INITIAL_FEN;
    try {
        const replayed = replaySanMoves(tokens);
        if (replayed.positions.length > 0) {
            return positionToFen(replayed.positions[replayed.positions.length - 1]);
        }
    } catch {
        // Fallback to initial position
    }
    return INITIAL_FEN;
}

const SECTION_COPY: Record<
    CurriculumSection,
    {
        pageTitle: string;
        pageSubtitle: string;
        singular: string;
        plural: string;
        basePath: string;
        addButton: string;
        dialogTitle: string;
        namePlaceholder: string;
        codeLabel: string;
        codePlaceholder: string;
        movesLabel: string;
        movesPlaceholder: string;
        defaultMoves: string;
        defaultCategory: string;
        categories: Array<{ id: string; label: string; accent: string }>;
    }
> = {
    OPENING: {
        pageTitle: 'Openings Curriculum CMS',
        pageSubtitle:
            'Manage Chess.com & Lichess openings, configure all 10 learning units, and customize tasks shown in the Player View.',
        singular: 'Opening',
        plural: 'Openings',
        basePath: '/admin/openings',
        addButton: 'Add Opening',
        dialogTitle: 'Add Chess Opening',
        namePlaceholder: 'e.g. Stafford Gambit',
        codeLabel: 'ECO Code Range',
        codePlaceholder: 'e.g. C42',
        movesLabel: 'Signature Moves (SAN)',
        movesPlaceholder: '1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6',
        defaultMoves: '1. e4 e5 2. Nf3 Nc6 3. Bc4',
        defaultCategory: 'double-king-pawn',
        categories: MCO_CATEGORIES.map((c) => ({ id: c.id, label: c.shortTitle, accent: c.accent })),
    },
    MIDDLEGAME: {
        pageTitle: 'Middlegame Curriculum CMS',
        pageSubtitle:
            'Manage middlegame themes, configure all 10 learning units, and customize puzzles, quizzes, drills, and practice games for players.',
        singular: 'Middlegame Theme',
        plural: 'Middlegame Themes',
        basePath: '/admin/middlegame',
        addButton: 'Add Theme',
        dialogTitle: 'Add Middlegame Theme',
        namePlaceholder: 'e.g. Minority Attack',
        codeLabel: 'Theme Code',
        codePlaceholder: 'e.g. MG-9',
        movesLabel: 'Theme Focus / Signature Plan',
        movesPlaceholder: 'e.g. Queenside pawn push against c6',
        defaultMoves: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. cxd5 exd5',
        defaultCategory: 'attack',
        categories: [
            { id: 'attack', label: 'Attack', accent: '#ea580c' },
            { id: 'tactics', label: 'Tactics', accent: '#dc2626' },
            { id: 'structure', label: 'Structure', accent: '#2563eb' },
            { id: 'activity', label: 'Activity', accent: '#0284c7' },
            { id: 'transitions', label: 'Transitions', accent: '#7c3aed' },
            { id: 'sharp', label: 'Sharp', accent: '#d97706' },
            { id: 'positional', label: 'Positional', accent: '#059669' },
            { id: 'defense', label: 'Defense', accent: '#0d9488' },
        ],
    },
    ENDGAME: {
        pageTitle: 'Endgame Curriculum CMS',
        pageSubtitle:
            'Manage endgame categories, configure all 10 learning units, and customize technical drills, quizzes, and puzzles for players.',
        singular: 'Endgame Theme',
        plural: 'Endgame Themes',
        basePath: '/admin/endgame',
        addButton: 'Add Endgame',
        dialogTitle: 'Add Endgame Theme',
        namePlaceholder: 'e.g. Opposite-Colored Bishops',
        codeLabel: 'Endgame Code',
        codePlaceholder: 'e.g. EG-9',
        movesLabel: 'Endgame Focus / Key Concept',
        movesPlaceholder: 'e.g. Lucena bridge & active king play',
        defaultMoves: '',
        defaultCategory: 'classic',
        categories: [
            { id: 'classic', label: 'Classic', accent: '#175195' },
            { id: 'essential', label: 'Essential', accent: '#059669' },
            { id: 'sharp', label: 'Sharp', accent: '#dc2626' },
            { id: 'technique', label: 'Technique', accent: '#2563eb' },
            { id: 'tactical', label: 'Tactical', accent: '#d97706' },
            { id: 'strategy', label: 'Strategy', accent: '#7c3aed' },
            { id: 'technical', label: 'Technical', accent: '#0284c7' },
            { id: 'finish', label: 'Finish', accent: '#ea580c' },
        ],
    },
};

function getCategoryLabel(section: CurriculumSection, catId: string): string {
    return SECTION_COPY[section].categories.find((c) => c.id === catId)?.label ?? catId;
}

export function AdminOpeningsView({ section = 'OPENING' }: { section?: CurriculumSection }) {
    const router = useRouter();
    const copy = SECTION_COPY[section];
    const isOpeningSection = section === 'OPENING';
    const [data, setData] = useState<AdminOpeningListResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [sourceFilter, setSourceFilter] = useState<SourceFilter>('ALL');
    const [sideFilter, setSideFilter] = useState<SideFilter>('ALL');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
    const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

    // Add Item dialog state
    const [createOpen, setCreateOpen] = useState(false);
    const [creating, setCreating] = useState(false);
    const [newName, setNewName] = useState('');
    const [newEco, setNewEco] = useState('');
    const [newCategory, setNewCategory] = useState(copy.defaultCategory);
    const [newSource, setNewSource] = useState<OpeningSourcePlatform>('CHESS_COM_AND_LICHESS');
    const [newRecommendedFor, setNewRecommendedFor] = useState('both');
    const [newSignatureMoves, setNewSignatureMoves] = useState(copy.defaultMoves);
    const [newSummary, setNewSummary] = useState('');
    const [newPublished, setNewPublished] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [importing, setImporting] = useState(false);
    const importInputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        setCategoryFilter('ALL');
        setSourceFilter('ALL');
        setSideFilter('ALL');
        setStatusFilter('ALL');
        setSearchInput('');
        setSearchQuery('');
        setNewCategory(copy.defaultCategory);
        setNewSignatureMoves(copy.defaultMoves);
    }, [section, copy.defaultCategory, copy.defaultMoves]);

    useEffect(() => {
        const timer = window.setTimeout(() => setSearchQuery(searchInput.trim()), 260);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    const loadOpenings = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const res = await getAdminOpenings({
                section,
                search: searchQuery || undefined,
                source: isOpeningSection ? sourceFilter : 'ALL',
                category: categoryFilter,
            });
            setData(res);
        } catch (err) {
            console.error(`Failed to load ${section} catalog:`, err);
            setError(`Could not load ${copy.plural.toLowerCase()}. Please ensure the API server is running.`);
        } finally {
            setLoading(false);
        }
    }, [section, isOpeningSection, searchQuery, sourceFilter, categoryFilter, copy.plural]);

    useEffect(() => {
        void loadOpenings();
    }, [loadOpenings]);

    const summary = data?.summary;
    const allOpenings: OpeningCmsItemDto[] = data?.openings ?? [];
    const totalCount = summary?.totalOpenings ?? allOpenings.length;
    const publishedCount =
        summary?.publishedOpenings ?? allOpenings.filter((o) => o.published).length;
    const unpublishedCount =
        summary?.unpublishedOpenings ?? Math.max(0, totalCount - publishedCount);
    const openings: OpeningCmsItemDto[] = allOpenings.filter((o) => {
        if (sideFilter !== 'ALL') {
            const rec = (o.recommendedFor || 'both').toLowerCase();
            if (rec !== sideFilter && rec !== 'both') return false;
        }
        if (statusFilter === 'PUBLISHED' && !o.published) return false;
        if (statusFilter === 'UNPUBLISHED' && o.published) return false;
        return true;
    });

    const previewFen = computePreviewFenFromSignature(newSignatureMoves);

    const handleCreateOpening = async () => {
        if (!newName.trim()) {
            toast.error('Please enter an opening name.');
            return;
        }
        setCreating(true);
        try {
            const res = await createAdminOpening({
                section,
                name: newName.trim(),
                ecoRange: newEco.trim(),
                category: newCategory,
                signatureMoves: newSignatureMoves.trim(),
                previewFen,
                sourcePlatform: newSource,
                recommendedFor: newRecommendedFor,
                style: 'Positional',
                summary: newSummary.trim(),
                published: newPublished,
            });
            toast.success(`${copy.singular} "${res.opening.name}" created with 10 learning units.`);
            setCreateOpen(false);
            setNewName('');
            setNewEco('');
            setNewSummary('');
            router.push(`${copy.basePath}/${encodeURIComponent(res.opening.slug)}`);
        } catch (err: any) {
            toast.error(err?.response?.data?.message || `Could not create ${copy.singular.toLowerCase()}.`);
        } finally {
            setCreating(false);
        }
    };

    const handleExportBackup = async () => {
        setExporting(true);
        try {
            const payload = await exportAdminCmsTasks('ALL');
            const blob = new Blob([JSON.stringify(payload, null, 2)], {
                type: 'application/json',
            });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            const stamp = new Date().toISOString().slice(0, 10);
            link.href = url;
            link.download = `mule-chess-custom-tasks-${stamp}.json`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
            toast.success(
                `Exported ${payload.taskCount ?? 0} custom task(s) across ${payload.courseCount ?? 0} course(s) (Openings, Middlegame & Endgame).`
            );
        } catch {
            toast.error('Could not export custom tasks backup.');
        } finally {
            setExporting(false);
        }
    };

    const handleImportBackupFile = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        setImporting(true);
        try {
            const text = await file.text();
            const parsed = JSON.parse(text) as OpeningCmsBackupPayload;
            if (!parsed || !Array.isArray(parsed.courses)) {
                toast.error('Invalid backup file format.');
                return;
            }
            const res = await importAdminCmsTasks(parsed);
            toast.success(
                `Restored ${res.tasksAdded} new and ${res.tasksUpdated} existing task(s) across ${res.coursesRestored} course(s).`
            );
            await loadOpenings();
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Could not import custom tasks backup.');
        } finally {
            setImporting(false);
        }
    };

    const kpiCards = [
        {
            label: `Total ${copy.plural}`,
            value: String(summary?.totalOpenings ?? 0),
            sub:
                unpublishedCount > 0
                    ? `${summary?.publishedOpenings ?? 0} published · ${unpublishedCount} unpublished`
                    : `${summary?.publishedOpenings ?? 0} published to Player View`,
            color: BRAND_BLUE,
            icon: <MenuBookOutlinedIcon sx={{ fontSize: 21 }} />,
        },
        {
            label: isOpeningSection ? 'Chess.com Openings' : 'Published Courses',
            value: String(
                isOpeningSection ? (summary?.chessComOpenings ?? 0) : (summary?.publishedOpenings ?? 0)
            ),
            sub: isOpeningSection ? 'Available for Chess.com games' : 'Live in Player View',
            color: CHESS_COM_GREEN,
            icon: <PublicRoundedIcon sx={{ fontSize: 21 }} />,
        },
        {
            label: isOpeningSection ? 'Lichess Openings' : 'Total Units',
            value: String(
                isOpeningSection
                    ? (summary?.lichessOpenings ?? 0)
                    : (summary?.totalOpenings ?? 0) * 10
            ),
            sub: isOpeningSection ? 'Available for Lichess games' : '10 configurable units per theme',
            color: '#0284c7',
            icon: <LayersOutlinedIcon sx={{ fontSize: 21 }} />,
        },
        {
            label: 'Customized Courses',
            value: String(summary?.customizedOpenings ?? 0),
            sub: 'Courses with custom unit tasks',
            color: PREMIUM_ORANGE,
            icon: <TuneRoundedIcon sx={{ fontSize: 21 }} />,
        },
    ];

    return (
        <DashboardContent maxWidth="xl" sx={{ pb: 6 }}>
            <Stack spacing={3}>
                {/* Page Header */}
                <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    justifyContent="space-between"
                    spacing={2}
                >
                    <Box>
                        <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary' }}>
                            {copy.pageTitle}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.4 }}>
                            {copy.pageSubtitle}
                        </Typography>
                    </Box>

                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                        <input
                            ref={importInputRef}
                            type="file"
                            accept="application/json,.json"
                            hidden
                            onChange={(e) => void handleImportBackupFile(e)}
                        />
                        <Button
                            variant="outlined"
                            startIcon={<DownloadRoundedIcon fontSize="small" />}
                            onClick={() => void handleExportBackup()}
                            disabled={exporting || loading}
                            sx={{
                                borderRadius: 2,
                                textTransform: 'none',
                                fontWeight: 700,
                                borderColor: 'divider',
                                color: 'text.secondary',
                                bgcolor: 'background.paper',
                            }}
                        >
                            {exporting ? 'Exporting…' : 'Export Backup'}
                        </Button>
                        <Button
                            variant="outlined"
                            startIcon={<UploadRoundedIcon fontSize="small" />}
                            onClick={() => importInputRef.current?.click()}
                            disabled={importing || loading}
                            sx={{
                                borderRadius: 2,
                                textTransform: 'none',
                                fontWeight: 700,
                                borderColor: 'divider',
                                color: 'text.secondary',
                                bgcolor: 'background.paper',
                            }}
                        >
                            {importing ? 'Importing…' : 'Import Backup'}
                        </Button>
                        <Button
                            variant="outlined"
                            startIcon={<RefreshRoundedIcon fontSize="small" />}
                            onClick={() => void loadOpenings()}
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
                        <Button
                            variant="contained"
                            startIcon={<AddRoundedIcon fontSize="small" />}
                            onClick={() => setCreateOpen(true)}
                            sx={{
                                borderRadius: 2,
                                textTransform: 'none',
                                fontWeight: 700,
                                bgcolor: BRAND_BLUE,
                                boxShadow: 'none',
                                '&:hover': { bgcolor: '#124578', boxShadow: 'none' },
                            }}
                        >
                            {copy.addButton}
                        </Button>
                    </Stack>
                </Stack>

                {/* Status Filter Segmented Switcher (All / Published / Unpublished) */}
                <Box
                    sx={{
                        display: 'inline-flex',
                        flexWrap: 'wrap',
                        p: 0.5,
                        borderRadius: 999,
                        bgcolor: 'background.neutral',
                        border: '1px solid var(--palette-divider)',
                        gap: 0.5,
                        alignSelf: { xs: 'stretch', sm: 'flex-start' },
                    }}
                >
                    {(
                        [
                            {
                                key: 'ALL' as const,
                                label: `All ${copy.plural}`,
                                count: data ? totalCount : undefined,
                                accent: BRAND_BLUE,
                                icon: <MenuBookOutlinedIcon sx={{ fontSize: 18 }} />,
                            },
                            {
                                key: 'PUBLISHED' as const,
                                label: 'Published',
                                count: data ? publishedCount : undefined,
                                accent: SUCCESS_GREEN,
                                icon: <CheckCircleOutlineRoundedIcon sx={{ fontSize: 18 }} />,
                            },
                            {
                                key: 'UNPUBLISHED' as const,
                                label: 'Unpublished',
                                count: data ? unpublishedCount : undefined,
                                accent: PREMIUM_ORANGE,
                                icon: <VisibilityOffOutlinedIcon sx={{ fontSize: 18 }} />,
                            },
                        ]
                    ).map((tab) => {
                        const active = statusFilter === tab.key;
                        return (
                            <Button
                                key={tab.key}
                                onClick={() => setStatusFilter(tab.key)}
                                startIcon={tab.icon}
                                sx={{
                                    flex: { xs: '1 1 auto', sm: '0 0 auto' },
                                    px: 2,
                                    py: 0.85,
                                    borderRadius: 999,
                                    textTransform: 'none',
                                    fontWeight: active ? 800 : 600,
                                    fontSize: '0.84rem',
                                    bgcolor: active ? 'background.paper' : 'transparent',
                                    color: active ? tab.accent : 'text.secondary',
                                    border: '1px solid',
                                    borderColor: active ? alpha(tab.accent, 0.28) : 'transparent',
                                    boxShadow: active ? '0 2px 8px rgba(15, 23, 42, 0.06)' : 'none',
                                    '&:hover': {
                                        bgcolor: active
                                            ? 'background.paper'
                                            : alpha(tab.accent, 0.06),
                                    },
                                }}
                            >
                                <span>{tab.label}</span>
                                {typeof tab.count === 'number' && (
                                    <Box
                                        component="span"
                                        sx={{
                                            ml: 0.9,
                                            px: 0.85,
                                            py: 0.1,
                                            borderRadius: 999,
                                            fontSize: '0.7rem',
                                            fontWeight: 800,
                                            bgcolor: active
                                                ? alpha(tab.accent, 0.14)
                                                : 'background.paper',
                                            color: active ? tab.accent : 'text.secondary',
                                        }}
                                    >
                                        {tab.count}
                                    </Box>
                                )}
                            </Button>
                        );
                    })}
                </Box>

                {/* KPI Cards */}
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
                    {kpiCards.map((card) => (
                        <Card
                            key={card.label}
                            sx={{
                                p: 2.25,
                                borderRadius: 3,
                                bgcolor: 'background.paper',
                                border: '1px solid var(--palette-divider)',
                                boxShadow: 'none',
                            }}
                        >
                            <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1.5}>
                                <Box sx={{ minWidth: 0 }}>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 700,
                                            color: 'text.secondary',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em',
                                        }}
                                    >
                                        {card.label}
                                    </Typography>
                                    <Typography
                                        variant="h4"
                                        sx={{ fontWeight: 800, color: 'text.primary', mt: 0.4 }}
                                    >
                                        {card.value}
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        sx={{ color: 'text.secondary', display: 'block', mt: 0.4 }}
                                    >
                                        {card.sub}
                                    </Typography>
                                </Box>
                                <Box
                                    sx={{
                                        width: 40,
                                        height: 40,
                                        borderRadius: 2,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        bgcolor: alpha(card.color, 0.12),
                                        color: card.color,
                                        flexShrink: 0,
                                    }}
                                >
                                    {card.icon}
                                </Box>
                            </Stack>
                        </Card>
                    ))}
                </Box>

                {/* Filters Bar */}
                <Card
                    sx={{
                        p: 2,
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        border: '1px solid var(--palette-divider)',
                        boxShadow: 'none',
                    }}
                >
                    <Stack spacing={1.75}>
                        <Stack
                            direction={{ xs: 'column', md: 'row' }}
                            spacing={1.5}
                            alignItems={{ md: 'center' }}
                            justifyContent="space-between"
                        >
                            <OutlinedInput
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Search openings by name, ECO code, or moves…"
                                size="small"
                                startAdornment={
                                    <InputAdornment position="start">
                                        <SearchIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                                    </InputAdornment>
                                }
                                endAdornment={
                                    searchInput ? (
                                        <InputAdornment position="end">
                                            <IconButton size="small" onClick={() => setSearchInput('')}>
                                                <CloseIcon sx={{ fontSize: 16 }} />
                                            </IconButton>
                                        </InputAdornment>
                                    ) : null
                                }
                                sx={{
                                    width: '100%',
                                    maxWidth: { md: 420 },
                                    borderRadius: 2,
                                    bgcolor: 'background.neutral',
                                }}
                            />

                            {/* Side & Platform Filters */}
                            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
                                {isOpeningSection && (
                                    <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap>
                                        {(
                                            [
                                                { value: 'ALL', label: 'All Sides' },
                                                { value: 'w', label: 'White' },
                                                { value: 'b', label: 'Black' },
                                            ] as const
                                        ).map((opt) => {
                                            const active = sideFilter === opt.value;
                                            return (
                                                <Button
                                                    key={opt.value}
                                                    size="small"
                                                    onClick={() => setSideFilter(opt.value)}
                                                    sx={{
                                                        borderRadius: 50,
                                                        px: 1.5,
                                                        py: 0.5,
                                                        gap: 0.65,
                                                        textTransform: 'none',
                                                        fontWeight: 700,
                                                        fontSize: '0.8rem',
                                                        bgcolor: active
                                                            ? opt.value === 'b'
                                                                ? '#0f172a'
                                                                : BRAND_BLUE
                                                            : 'background.neutral',
                                                        color: active ? '#ffffff' : 'text.secondary',
                                                        border: '1px solid',
                                                        borderColor: active
                                                            ? opt.value === 'b'
                                                                ? '#0f172a'
                                                                : BRAND_BLUE
                                                            : 'divider',
                                                        '&:hover': {
                                                            bgcolor: active
                                                                ? opt.value === 'b'
                                                                    ? '#1e293b'
                                                                    : '#124578'
                                                                : alpha(BRAND_BLUE, 0.08),
                                                        },
                                                    }}
                                                >
                                                    {opt.value !== 'ALL' && (
                                                        <Box
                                                            component="span"
                                                            sx={{
                                                                width: 10,
                                                                height: 10,
                                                                borderRadius: '3px',
                                                                bgcolor:
                                                                    opt.value === 'w'
                                                                        ? '#ffffff'
                                                                        : '#0f172a',
                                                                border:
                                                                    opt.value === 'w'
                                                                        ? '1.5px solid #94a3b8'
                                                                        : '1.5px solid #64748b',
                                                                display: 'inline-block',
                                                            }}
                                                        />
                                                    )}
                                                    <span>{opt.label}</span>
                                                </Button>
                                            );
                                        })}
                                    </Stack>
                                )}

                                {isOpeningSection && (
                                    <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap>
                                        {(
                                            [
                                                { value: 'ALL', label: 'All Platforms' },
                                                { value: 'CHESS_COM', label: 'Chess.com' },
                                                { value: 'LICHESS', label: 'Lichess' },
                                            ] as const
                                        ).map((opt) => {
                                            const active = sourceFilter === opt.value;
                                            return (
                                                <Button
                                                    key={opt.value}
                                                    size="small"
                                                    onClick={() => setSourceFilter(opt.value)}
                                                    sx={{
                                                        borderRadius: 50,
                                                        px: 1.5,
                                                        py: 0.5,
                                                        textTransform: 'none',
                                                        fontWeight: 700,
                                                        fontSize: '0.8rem',
                                                        bgcolor: active ? BRAND_BLUE : 'background.neutral',
                                                        color: active ? '#ffffff' : 'text.secondary',
                                                        border: '1px solid',
                                                        borderColor: active ? BRAND_BLUE : 'divider',
                                                        '&:hover': {
                                                            bgcolor: active ? '#124578' : alpha(BRAND_BLUE, 0.08),
                                                        },
                                                    }}
                                                >
                                                    {opt.label}
                                                </Button>
                                            );
                                        })}
                                    </Stack>
                                )}
                            </Stack>
                        </Stack>

                        {/* Category Pills */}
                        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                            <Chip
                                label="All Categories"
                                size="small"
                                clickable
                                onClick={() => setCategoryFilter('ALL')}
                                sx={{
                                    fontWeight: 700,
                                    bgcolor: categoryFilter === 'ALL' ? alpha(BRAND_BLUE, 0.14) : 'background.neutral',
                                    color: categoryFilter === 'ALL' ? BRAND_BLUE : 'text.secondary',
                                    border: '1px solid',
                                    borderColor: categoryFilter === 'ALL' ? alpha(BRAND_BLUE, 0.35) : 'divider',
                                }}
                            />
                            {copy.categories.map((cat) => {
                                const active = categoryFilter === cat.id;
                                return (
                                    <Chip
                                        key={cat.id}
                                        label={cat.label}
                                        size="small"
                                        clickable
                                        onClick={() => setCategoryFilter(cat.id)}
                                        sx={{
                                            fontWeight: 700,
                                            bgcolor: active ? alpha(cat.accent, 0.14) : 'background.neutral',
                                            color: active ? cat.accent : 'text.secondary',
                                            border: '1px solid',
                                            borderColor: active ? alpha(cat.accent, 0.35) : 'divider',
                                        }}
                                    />
                                );
                            })}
                        </Stack>
                    </Stack>
                </Card>

                {error && (
                    <Alert severity="error" sx={{ borderRadius: 2.5 }}>
                        {error}
                    </Alert>
                )}

                {/* Openings Grid */}
                {loading ? (
                    <Box sx={{ py: 10, display: 'flex', justifyContent: 'center' }}>
                        <CircularProgress sx={{ color: BRAND_BLUE }} />
                    </Box>
                ) : openings.length === 0 ? (
                    <Card
                        sx={{
                            py: 8,
                            px: 3,
                            textAlign: 'center',
                            borderRadius: 3,
                            bgcolor: 'background.paper',
                            border: '1px solid var(--palette-divider)',
                            boxShadow: 'none',
                        }}
                    >
                        <MenuBookOutlinedIcon sx={{ fontSize: 44, color: 'text.disabled', mb: 1 }} />
                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                            No openings match your search
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                            Try clearing filters or click &ldquo;Add Opening&rdquo; to create a new opening course.
                        </Typography>
                    </Card>
                ) : (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: '1fr',
                                sm: 'repeat(auto-fill, minmax(320px, 1fr))',
                            },
                            gap: 2,
                        }}
                    >
                        {openings.map((opening) => {
                            const showChessCom =
                                opening.sourcePlatform === 'CHESS_COM' ||
                                opening.sourcePlatform === 'CHESS_COM_AND_LICHESS';
                            const showLichess =
                                opening.sourcePlatform === 'LICHESS' ||
                                opening.sourcePlatform === 'CHESS_COM_AND_LICHESS';
                            const isCustomized =
                                opening.taskCount > 0 || opening.customizedUnitsCount > 0;

                            return (
                                <Card
                                    key={opening.slug}
                                    onClick={() =>
                                        router.push(`${copy.basePath}/${encodeURIComponent(opening.slug)}`)
                                    }
                                    sx={{
                                        p: 2,
                                        borderRadius: 3,
                                        bgcolor: 'background.paper',
                                        border: '1px solid var(--palette-divider)',
                                        boxShadow: 'none',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'space-between',
                                        gap: 1.5,
                                        transition: 'border-color 150ms ease, transform 150ms ease',
                                        '&:hover': {
                                            borderColor: alpha(BRAND_BLUE, 0.5),
                                            transform: 'translateY(-2px)',
                                        },
                                    }}
                                >
                                    <Stack direction="row" spacing={1.75} alignItems="flex-start">
                                        <Box
                                            sx={{
                                                width: 82,
                                                height: 82,
                                                borderRadius: 2,
                                                overflow: 'hidden',
                                                flexShrink: 0,
                                                border: '1px solid var(--palette-divider)',
                                            }}
                                        >
                                            <MiniChessBoard
                                                fen={opening.previewFen || INITIAL_FEN}
                                                size={82}
                                                orientation={opening.recommendedFor === 'b' ? 'b' : 'w'}
                                            />
                                        </Box>

                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Stack
                                                direction="row"
                                                alignItems="center"
                                                justifyContent="space-between"
                                                spacing={0.75}
                                            >
                                                <Typography
                                                    variant="subtitle1"
                                                    noWrap
                                                    sx={{ fontWeight: 800, color: 'text.primary' }}
                                                >
                                                    {opening.name}
                                                </Typography>
                                                <Chip
                                                    size="small"
                                                    label={opening.published ? 'Published' : 'Unpublished'}
                                                    sx={{
                                                        height: 20,
                                                        fontSize: '0.65rem',
                                                        fontWeight: 800,
                                                        flexShrink: 0,
                                                        bgcolor: opening.published
                                                            ? alpha(SUCCESS_GREEN, 0.14)
                                                            : alpha(PREMIUM_ORANGE, 0.14),
                                                        color: opening.published
                                                            ? SUCCESS_GREEN
                                                            : PREMIUM_ORANGE,
                                                    }}
                                                />
                                            </Stack>

                                            <Typography
                                                variant="caption"
                                                noWrap
                                                sx={{
                                                    display: 'block',
                                                    color: 'text.secondary',
                                                    fontFamily: 'monospace',
                                                    mt: 0.25,
                                                }}
                                            >
                                                {opening.signatureMoves || 'Custom opening line'}
                                            </Typography>

                                            <Stack
                                                direction="row"
                                                spacing={0.5}
                                                flexWrap="wrap"
                                                useFlexGap
                                                sx={{ mt: 1 }}
                                            >
                                                {isOpeningSection && (() => {
                                                    const side = getSideBadgeMeta(opening.recommendedFor);
                                                    return (
                                                        <Chip
                                                            size="small"
                                                            label={side.label}
                                                            sx={{
                                                                height: 20,
                                                                fontSize: '0.64rem',
                                                                fontWeight: 800,
                                                                bgcolor: side.bg,
                                                                color: side.color,
                                                                border: `1px solid ${side.border}`,
                                                            }}
                                                        />
                                                    );
                                                })()}
                                                {opening.ecoRange && (
                                                    <Chip
                                                        size="small"
                                                        label={opening.ecoRange}
                                                        sx={{
                                                            height: 20,
                                                            fontSize: '0.65rem',
                                                            fontWeight: 700,
                                                            bgcolor: 'background.neutral',
                                                        }}
                                                    />
                                                )}
                                                {showChessCom && (
                                                    <Chip
                                                        size="small"
                                                        label="Chess.com"
                                                        sx={{
                                                            height: 20,
                                                            fontSize: '0.64rem',
                                                            fontWeight: 800,
                                                            bgcolor: alpha(CHESS_COM_GREEN, 0.14),
                                                            color: CHESS_COM_GREEN,
                                                        }}
                                                    />
                                                )}
                                                {showLichess && (
                                                    <Chip
                                                        size="small"
                                                        label="Lichess"
                                                        sx={{
                                                            height: 20,
                                                            fontSize: '0.64rem',
                                                            fontWeight: 800,
                                                            bgcolor: alpha(LICHESS_SLATE, 0.14),
                                                            color: 'text.secondary',
                                                        }}
                                                    />
                                                )}
                                            </Stack>
                                        </Box>
                                    </Stack>

                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        sx={{
                                            pt: 1.25,
                                            borderTop: '1px solid var(--palette-divider)',
                                        }}
                                    >
                                        <Stack direction="row" spacing={0.75} alignItems="center">
                                            <Chip
                                                size="small"
                                                label={`${opening.enabledUnitCount}/${opening.unitCount || 10} Units`}
                                                sx={{
                                                    height: 22,
                                                    fontSize: '0.68rem',
                                                    fontWeight: 800,
                                                    bgcolor: alpha(BRAND_BLUE, 0.1),
                                                    color: BRAND_BLUE,
                                                }}
                                            />
                                            <Chip
                                                size="small"
                                                label={
                                                    isCustomized
                                                        ? `${opening.customizedUnitsCount} Custom · ${opening.taskCount} Tasks`
                                                        : getCategoryLabel(section, opening.category)
                                                }
                                                sx={{
                                                    height: 22,
                                                    fontSize: '0.68rem',
                                                    fontWeight: 700,
                                                    bgcolor: isCustomized
                                                        ? alpha(PREMIUM_ORANGE, 0.12)
                                                        : 'background.neutral',
                                                    color: isCustomized
                                                        ? PREMIUM_ORANGE
                                                        : 'text.secondary',
                                                }}
                                            />
                                        </Stack>

                                        <Stack
                                            direction="row"
                                            alignItems="center"
                                            spacing={0.35}
                                            sx={{ color: BRAND_BLUE, fontWeight: 700, fontSize: '0.78rem' }}
                                        >
                                            <span>Manage</span>
                                            <ArrowForwardRoundedIcon sx={{ fontSize: 15 }} />
                                        </Stack>
                                    </Stack>
                                </Card>
                            );
                        })}
                    </Box>
                )}
            </Stack>

            {/* Create Opening Dialog */}
            <Dialog
                open={createOpen}
                onClose={() => !creating && setCreateOpen(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        border: '1px solid var(--palette-divider)',
                    },
                }}
            >
                <DialogTitle sx={{ fontWeight: 800 }}>{copy.dialogTitle}</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={2} sx={{ pt: 0.5 }}>
                        <Stack direction="row" spacing={2} alignItems="center">
                            <Box
                                sx={{
                                    width: 88,
                                    height: 88,
                                    borderRadius: 2,
                                    overflow: 'hidden',
                                    flexShrink: 0,
                                    border: '1px solid var(--palette-divider)',
                                }}
                            >
                                <MiniChessBoard
                                    fen={previewFen}
                                    size={88}
                                    orientation={newRecommendedFor === 'b' ? 'b' : 'w'}
                                />
                            </Box>
                            <Stack spacing={1.25} sx={{ flex: 1 }}>
                                <TextField
                                    label={`${copy.singular} Name`}
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    placeholder={copy.namePlaceholder}
                                    size="small"
                                    fullWidth
                                    required
                                />
                                <TextField
                                    label={copy.movesLabel}
                                    value={newSignatureMoves}
                                    onChange={(e) => setNewSignatureMoves(e.target.value)}
                                    placeholder={copy.movesPlaceholder}
                                    size="small"
                                    fullWidth
                                />
                            </Stack>
                        </Stack>

                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                                gap: 1.5,
                            }}
                        >
                            <TextField
                                label={copy.codeLabel}
                                value={newEco}
                                onChange={(e) => setNewEco(e.target.value)}
                                placeholder={copy.codePlaceholder}
                                size="small"
                            />
                            <TextField
                                select
                                label="Platform Source"
                                value={newSource}
                                onChange={(e) => setNewSource(e.target.value as OpeningSourcePlatform)}
                                size="small"
                            >
                                <MenuItem value="CHESS_COM_AND_LICHESS">Chess.com &amp; Lichess</MenuItem>
                                <MenuItem value="CHESS_COM">Chess.com Only</MenuItem>
                                <MenuItem value="LICHESS">Lichess Only</MenuItem>
                            </TextField>
                            <TextField
                                select
                                label="Category"
                                value={newCategory}
                                onChange={(e) => setNewCategory(e.target.value)}
                                size="small"
                            >
                                {copy.categories.map((c) => (
                                    <MenuItem key={c.id} value={c.id}>
                                        {c.label}
                                    </MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                select
                                label="Recommended Side"
                                value={newRecommendedFor}
                                onChange={(e) => setNewRecommendedFor(e.target.value)}
                                size="small"
                            >
                                <MenuItem value="both">Both White &amp; Black</MenuItem>
                                <MenuItem value="w">White</MenuItem>
                                <MenuItem value="b">Black</MenuItem>
                            </TextField>
                        </Box>

                        <TextField
                            label="Opening Summary"
                            value={newSummary}
                            onChange={(e) => setNewSummary(e.target.value)}
                            placeholder="Brief description of the opening's core ideas…"
                            size="small"
                            multiline
                            minRows={2}
                            fullWidth
                        />

                        <FormControlLabel
                            control={
                                <Switch
                                    checked={newPublished}
                                    onChange={(e) => setNewPublished(e.target.checked)}
                                />
                            }
                            label="Publish immediately to Player View"
                        />
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2 }}>
                    <Button
                        onClick={() => setCreateOpen(false)}
                        disabled={creating}
                        sx={{ textTransform: 'none', fontWeight: 700, color: 'text.secondary' }}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={() => void handleCreateOpening()}
                        disabled={creating}
                        sx={{
                            textTransform: 'none',
                            fontWeight: 700,
                            borderRadius: 2,
                            bgcolor: BRAND_BLUE,
                            boxShadow: 'none',
                            '&:hover': { bgcolor: '#124578', boxShadow: 'none' },
                        }}
                    >
                        {creating ? 'Creating…' : 'Create & Configure 10 Units'}
                    </Button>
                </DialogActions>
            </Dialog>
        </DashboardContent>
    );
}
