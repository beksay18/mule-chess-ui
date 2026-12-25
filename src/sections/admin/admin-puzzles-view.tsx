import { useMemo, useState, useEffect, useCallback } from 'react';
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
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded';
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ExtensionRoundedIcon from '@mui/icons-material/ExtensionRounded';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import TuneRoundedIcon from '@mui/icons-material/TuneRounded';
import { toast } from 'react-toastify';

import {
    getAdminPuzzleTiers,
    saveAdminPuzzleTier,
    resetAdminPuzzleTier,
    type PuzzleCmsTaskDto,
    type PuzzleCmsTierDto,
    type AdminPuzzleTiersResponse,
} from 'src/api/puzzle-cms';
import { MiniChessBoard } from 'src/components/chess-board';
import { MuleGemIcon } from 'src/components/gem';
import { DashboardContent } from 'src/layouts/dashboard';
import {
    parseFen,
    INITIAL_FEN,
    isCheckmate,
    applySanMove,
    positionToFen,
    replaySanMoves,
} from 'src/utils/chess-engine';
import {
    type MateMotif,
    MATE_PUZZLE_TIERS,
    getMatePuzzleByGlobalIndex,
} from 'src/utils/mate-puzzle-bank';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';
const PREMIUM_ORANGE = '#ea580c';

const ACCENT_PALETTE = [
    '#58cc02',
    '#10b981',
    '#0ea5e9',
    '#2563eb',
    '#0d9488',
    '#ea580c',
    '#d97706',
    '#dc2626',
    '#9333ea',
    '#7c3aed',
];

const MOTIF_OPTIONS: MateMotif[] = [
    'Back Rank',
    'Smothered Mate',
    'Arabian Mate',
    'Anastasia Mate',
    'Philidor Legacy',
    'Damiano Hunt',
    'Opera Mate',
    'Kiss of Death',
    'Ladder Mate',
    'Battery Mate',
    'Corridor Sac',
    'Deflection Cascade',
];

function parseSanTokens(raw: string): string[] {
    return raw
        .replace(/\d+\.+/g, ' ')
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean);
}

function validatePuzzleLine(
    fen: string,
    sanText: string
): {
    valid: boolean;
    uciMoves: string[];
    sanMoves: string[];
    playerColor: 'w' | 'b';
    endsInCheckmate: boolean;
    finalFen: string;
    error: string | null;
} {
    const cleanFen = fen.trim();
    if (!cleanFen) {
        return {
            valid: false,
            uciMoves: [],
            sanMoves: [],
            playerColor: 'w',
            endsInCheckmate: false,
            finalFen: INITIAL_FEN,
            error: 'Enter a starting FEN position.',
        };
    }

    let pos;
    try {
        pos = parseFen(cleanFen);
    } catch {
        return {
            valid: false,
            uciMoves: [],
            sanMoves: [],
            playerColor: 'w',
            endsInCheckmate: false,
            finalFen: INITIAL_FEN,
            error: 'Invalid FEN syntax.',
        };
    }

    const startColor = pos.turn;
    const tokens = parseSanTokens(sanText);
    if (tokens.length === 0) {
        return {
            valid: false,
            uciMoves: [],
            sanMoves: [],
            playerColor: startColor,
            endsInCheckmate: false,
            finalFen: cleanFen,
            error: 'Enter the forcing solution sequence in SAN (e.g. Ra8# or Qxf7+ Kh8 Qf8#).',
        };
    }

    const uciMoves: string[] = [];
    const sanMoves: string[] = [];
    let cur = pos;
    for (let i = 0; i < tokens.length; i += 1) {
        const applied = applySanMove(cur, tokens[i]);
        if (!applied) {
            return {
                valid: false,
                uciMoves,
                sanMoves,
                playerColor: startColor,
                endsInCheckmate: false,
                finalFen: positionToFen(cur),
                error: `Move #${i + 1} ("${tokens[i]}") is not legal from that position.`,
            };
        }
        uciMoves.push(applied.move.uci);
        sanMoves.push(tokens[i]);
        cur = applied.position;
    }

    if (uciMoves.length % 2 === 0) {
        return {
            valid: false,
            uciMoves,
            sanMoves,
            playerColor: startColor,
            endsInCheckmate: false,
            finalFen: positionToFen(cur),
            error: 'Checkmate sequences must end on the player move (odd number of half-moves: 1, 3, 5, 7, or 9).',
        };
    }

    return {
        valid: true,
        uciMoves,
        sanMoves,
        playerColor: startColor,
        endsInCheckmate: isCheckmate(cur),
        finalFen: positionToFen(cur),
        error: null,
    };
}

export function AdminPuzzlesView() {
    const [data, setData] = useState<AdminPuzzleTiersResponse | null>(null);
    const [tiers, setTiers] = useState<PuzzleCmsTierDto[]>([]);
    const [selectedTierIdx, setSelectedTierIdx] = useState(0);
    const [draftTier, setDraftTier] = useState<PuzzleCmsTierDto | null>(null);
    const [dirty, setDirty] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [error, setError] = useState('');

    // Puzzle editor dialog
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingIdx, setEditingIdx] = useState<number | null>(null);
    const [puzzleForm, setPuzzleForm] = useState<PuzzleCmsTaskDto | null>(null);
    const [sanSolutionText, setSanSolutionText] = useState('');
    const [fenBuilderMoves, setFenBuilderMoves] = useState('');

    const loadTiers = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const res = await getAdminPuzzleTiers();
            setData(res);
            setTiers(res.tiers);
            const target = res.tiers[selectedTierIdx] ?? res.tiers[0] ?? null;
            setDraftTier(target ? structuredClone(target) : null);
            setDirty(false);
        } catch (err) {
            console.error('Failed to load puzzle tiers:', err);
            setError('Could not load Checkmate Puzzle tiers. Please ensure the API server is running.');
        } finally {
            setLoading(false);
        }
    }, [selectedTierIdx]);

    useEffect(() => {
        void loadTiers();
    }, [loadTiers]);

    const selectTier = (idx: number) => {
        if (idx === selectedTierIdx) return;
        if (dirty) {
            const proceed = window.confirm(
                'You have unsaved changes in this puzzle tier. Switch tier and discard unsaved edits?'
            );
            if (!proceed) return;
        }
        setSelectedTierIdx(idx);
        const next = tiers[idx] ?? null;
        setDraftTier(next ? structuredClone(next) : null);
        setDirty(false);
    };

    const updateDraftTier = (patch: Partial<PuzzleCmsTierDto>) => {
        setDraftTier((prev) => (prev ? { ...prev, ...patch } : prev));
        setDirty(true);
    };

    const openNewPuzzleDialog = () => {
        if (!draftTier) return;
        const nextSlot =
            draftTier.puzzles.length > 0
                ? Math.min(500, Math.max(...draftTier.puzzles.map((p) => p.slotNumber)) + 1)
                : 1;
        const blank: PuzzleCmsTaskDto = {
            puzzleKey: `cms-puz-${draftTier.tierId}-${Date.now().toString(36).slice(-4)}`,
            orderIndex: draftTier.puzzles.length,
            slotNumber: nextSlot,
            title: `${draftTier.name} Custom Mate #${nextSlot}`,
            motif: 'Back Rank',
            mateIn: draftTier.mateIn,
            rating: Math.round((draftTier.minRating + draftTier.maxRating) / 2),
            fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1',
            moves: ['a1a8'],
            sanMoves: ['Ra8#'],
            playerColor: 'w',
            hint: 'Deliver checkmate along the vulnerable back rank.',
            explanation: 'Ra8# traps the black king behind its own pawns.',
            enabled: true,
        };
        setEditingIdx(null);
        setPuzzleForm(blank);
        setSanSolutionText((blank.sanMoves ?? []).join(' '));
        setFenBuilderMoves('');
        setDialogOpen(true);
    };

    const openEditPuzzleDialog = (idx: number) => {
        if (!draftTier) return;
        const target = draftTier.puzzles[idx];
        if (!target) return;
        setEditingIdx(idx);
        setPuzzleForm(structuredClone(target));
        setSanSolutionText((target.sanMoves && target.sanMoves.length > 0 ? target.sanMoves : target.moves).join(' '));
        setFenBuilderMoves('');
        setDialogOpen(true);
    };

    const handleImportBuiltInSample = () => {
        if (!draftTier) return;
        const tierMeta = MATE_PUZZLE_TIERS[draftTier.tierIndex] ?? MATE_PUZZLE_TIERS[0];
        const nextSlot = draftTier.puzzles.length + 1;
        const sample = getMatePuzzleByGlobalIndex(tierMeta.startIndex + Math.min(499, nextSlot - 1));
        const imported: PuzzleCmsTaskDto = {
            puzzleKey: `cms-puz-${draftTier.tierId}-${Date.now().toString(36).slice(-4)}`,
            orderIndex: draftTier.puzzles.length,
            slotNumber: nextSlot,
            title: sample.title,
            motif: sample.motif,
            mateIn: sample.mateIn,
            rating: sample.rating,
            fen: sample.fen,
            moves: [...sample.moves],
            sanMoves: [],
            playerColor: sample.playerColor,
            hint: sample.hint,
            explanation: sample.explanation,
            enabled: true,
        };
        updateDraftTier({ puzzles: [...draftTier.puzzles, imported] });
        toast.info(`Imported sample Mate in ${sample.mateIn} ("${sample.title}") into slot #${nextSlot}.`);
    };

    const lineValidation = useMemo(() => {
        if (!puzzleForm) return null;
        return validatePuzzleLine(puzzleForm.fen, sanSolutionText);
    }, [puzzleForm, sanSolutionText]);

    const handleCommitPuzzle = () => {
        if (!puzzleForm || !draftTier) return;
        if (!puzzleForm.title.trim()) {
            toast.error('Puzzle title is required.');
            return;
        }
        const check = validatePuzzleLine(puzzleForm.fen, sanSolutionText);
        // Allow editing an imported puzzle whose moves are already valid UCI if SAN text equals UCI moves
        const usingExistingUci =
            !check.valid &&
            puzzleForm.moves.length > 0 &&
            sanSolutionText.trim() === puzzleForm.moves.join(' ');

        if (!check.valid && !usingExistingUci) {
            toast.error(check.error || 'Please provide a valid FEN and legal SAN solution.');
            return;
        }

        const nextItem: PuzzleCmsTaskDto = {
            ...puzzleForm,
            title: puzzleForm.title.trim(),
            fen: puzzleForm.fen.trim(),
            moves: usingExistingUci ? puzzleForm.moves : check.uciMoves,
            sanMoves: usingExistingUci ? puzzleForm.sanMoves : check.sanMoves,
            playerColor: usingExistingUci ? puzzleForm.playerColor : check.playerColor,
            mateIn: usingExistingUci
                ? puzzleForm.mateIn
                : Math.min(5, Math.max(1, Math.ceil(check.uciMoves.length / 2))),
        };

        const list = [...draftTier.puzzles];
        if (editingIdx !== null) {
            list[editingIdx] = { ...nextItem, orderIndex: editingIdx };
        } else {
            list.push({ ...nextItem, orderIndex: list.length });
        }

        updateDraftTier({ puzzles: list });
        setDialogOpen(false);
    };

    const movePuzzle = (idx: number, dir: -1 | 1) => {
        if (!draftTier) return;
        const target = idx + dir;
        if (target < 0 || target >= draftTier.puzzles.length) return;
        const copy = [...draftTier.puzzles];
        const [item] = copy.splice(idx, 1);
        copy.splice(target, 0, item);
        updateDraftTier({
            puzzles: copy.map((p, i) => ({ ...p, orderIndex: i })),
        });
    };

    const duplicatePuzzle = (idx: number) => {
        if (!draftTier) return;
        const src = draftTier.puzzles[idx];
        if (!src) return;
        const copy: PuzzleCmsTaskDto = {
            ...structuredClone(src),
            id: undefined,
            puzzleKey: `${src.puzzleKey}-copy-${Date.now().toString(36).slice(-4)}`,
            slotNumber: Math.min(500, src.slotNumber + 1),
            title: `${src.title} (Copy)`,
        };
        const next = [...draftTier.puzzles];
        next.splice(idx + 1, 0, copy);
        updateDraftTier({
            puzzles: next.map((p, i) => ({ ...p, orderIndex: i })),
        });
    };

    const deletePuzzle = (idx: number) => {
        if (!draftTier) return;
        const next = draftTier.puzzles
            .filter((_, i) => i !== idx)
            .map((p, i) => ({ ...p, orderIndex: i }));
        updateDraftTier({ puzzles: next });
    };

    const togglePuzzleEnabled = (idx: number) => {
        if (!draftTier) return;
        updateDraftTier({
            puzzles: draftTier.puzzles.map((p, i) =>
                i === idx ? { ...p, enabled: !p.enabled } : p
            ),
        });
    };

    const handleSaveTier = async () => {
        if (!draftTier) return;
        setSaving(true);
        try {
            const res = await saveAdminPuzzleTier(draftTier.tierIndex, {
                name: draftTier.name.trim() || `Tier ${draftTier.tierIndex + 1}`,
                mateIn: draftTier.mateIn,
                tagline: draftTier.tagline.trim(),
                description: draftTier.description.trim(),
                accentColor: draftTier.accentColor || BRAND_BLUE,
                minRating: draftTier.minRating,
                maxRating: draftTier.maxRating,
                hintCostGems: draftTier.hintCostGems,
                enabled: draftTier.enabled,
                customOnly: draftTier.customOnly,
                puzzles: draftTier.puzzles.map((p, i) => ({ ...p, orderIndex: i })),
            });
            const saved = res.tier;
            setTiers((prev) => prev.map((t) => (t.tierIndex === saved.tierIndex ? saved : t)));
            setDraftTier(structuredClone(saved));
            setDirty(false);
            toast.success(`Saved Tier ${saved.tierIndex + 1} (${saved.name}) — live in Player View.`);
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Could not save puzzle tier.');
        } finally {
            setSaving(false);
        }
    };

    const handleResetTier = async () => {
        if (!draftTier) return;
        const ok = window.confirm(
            `Reset Tier ${draftTier.tierIndex + 1} (${draftTier.name}) back to default 5,000 Mate Bank settings? Custom puzzles in this tier will be cleared.`
        );
        if (!ok) return;
        setResetting(true);
        try {
            const res = await resetAdminPuzzleTier(draftTier.tierIndex);
            const saved = res.tier;
            setTiers((prev) => prev.map((t) => (t.tierIndex === saved.tierIndex ? saved : t)));
            setDraftTier(structuredClone(saved));
            setDirty(false);
            toast.success(`Tier ${saved.tierIndex + 1} reset to default.`);
        } catch {
            toast.error('Could not reset puzzle tier.');
        } finally {
            setResetting(false);
        }
    };

    const previewFen = useMemo(() => {
        if (!puzzleForm?.fen) return INITIAL_FEN;
        try {
            parseFen(puzzleForm.fen.trim());
            return puzzleForm.fen.trim();
        } catch {
            return INITIAL_FEN;
        }
    }, [puzzleForm?.fen]);

    const summary = data?.summary;
    const totalCustom = tiers.reduce((sum, t) => sum + t.puzzles.length, 0);

    return (
        <DashboardContent maxWidth="xl" sx={{ pb: 8 }}>
            <Stack spacing={3}>
                {/* Header */}
                <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    justifyContent="space-between"
                    spacing={2}
                >
                    <Box>
                        <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary' }}>
                            Puzzles Curriculum CMS
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.4 }}>
                            Manage all 10 Checkmate Tiers (Mate in 1 → Mate in 5), hint gem costs, and custom
                            checkmate puzzles rendered in the Player View.
                        </Typography>
                    </Box>

                    <Button
                        variant="outlined"
                        startIcon={<RefreshRoundedIcon fontSize="small" />}
                        onClick={() => void loadTiers()}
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
                </Stack>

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
                    {[
                        {
                            label: 'Checkmate Tiers',
                            value: String(summary?.totalTiers ?? 10),
                            sub: `${summary?.enabledTiers ?? 10} visible to players`,
                            color: BRAND_BLUE,
                            icon: <LayersOutlinedIcon sx={{ fontSize: 21 }} />,
                        },
                        {
                            label: 'Built-In Mate Bank',
                            value: (summary?.totalBuiltInPuzzles ?? 5000).toLocaleString(),
                            sub: 'Mate in 1 through Mate in 5',
                            color: SUCCESS_GREEN,
                            icon: <ExtensionRoundedIcon sx={{ fontSize: 21 }} />,
                        },
                        {
                            label: 'Custom Manager Puzzles',
                            value: String(totalCustom),
                            sub: 'Persisted in database & live in Player View',
                            color: PREMIUM_ORANGE,
                            icon: <TuneRoundedIcon sx={{ fontSize: 21 }} />,
                        },
                        {
                            label: 'Active Tier Hint Cost',
                            value: `${draftTier?.hintCostGems ?? 20} Gems`,
                            sub: 'Configurable per tier',
                            color: '#0284c7',
                            icon: <MuleGemIcon size={20} />,
                        },
                    ].map((card) => (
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
                                    <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary', mt: 0.4 }}>
                                        {card.value}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.4 }}>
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

                {error && (
                    <Alert severity="error" sx={{ borderRadius: 2.5 }}>
                        {error}
                    </Alert>
                )}

                {loading && !draftTier ? (
                    <Box sx={{ py: 10, display: 'flex', justifyContent: 'center' }}>
                        <CircularProgress sx={{ color: BRAND_BLUE }} />
                    </Box>
                ) : draftTier ? (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', lg: '290px minmax(0, 1fr)' },
                            gap: 2.5,
                            alignItems: 'start',
                        }}
                    >
                        {/* Left Rail: All 10 Checkmate Tiers */}
                        <Card
                            sx={{
                                p: 1.5,
                                borderRadius: 3,
                                bgcolor: 'background.paper',
                                border: '1px solid var(--palette-divider)',
                                boxShadow: 'none',
                                position: { lg: 'sticky' },
                                top: { lg: 24 },
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{
                                    px: 1,
                                    pb: 1,
                                    display: 'block',
                                    fontWeight: 800,
                                    color: 'text.secondary',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.06em',
                                }}
                            >
                                10 Checkmate Tiers
                            </Typography>
                            <Stack spacing={0.75}>
                                {tiers.map((t, idx) => {
                                    const selected = idx === selectedTierIdx;
                                    const accent = t.accentColor || BRAND_BLUE;
                                    return (
                                        <Box
                                            key={t.tierId}
                                            onClick={() => selectTier(idx)}
                                            sx={{
                                                p: 1.25,
                                                borderRadius: 2.25,
                                                cursor: 'pointer',
                                                bgcolor: selected ? alpha(accent, 0.1) : 'transparent',
                                                border: '1px solid',
                                                borderColor: selected ? alpha(accent, 0.45) : 'transparent',
                                                opacity: t.enabled ? 1 : 0.55,
                                                transition: 'all 140ms ease',
                                                '&:hover': {
                                                    bgcolor: selected ? alpha(accent, 0.12) : 'background.neutral',
                                                },
                                            }}
                                        >
                                            <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                                                <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
                                                    <Box
                                                        sx={{
                                                            width: 24,
                                                            height: 24,
                                                            borderRadius: 1.5,
                                                            bgcolor: accent,
                                                            color: '#ffffff',
                                                            fontWeight: 800,
                                                            fontSize: '0.72rem',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        {idx + 1}
                                                    </Box>
                                                    <Box sx={{ minWidth: 0 }}>
                                                        <Typography
                                                            variant="subtitle2"
                                                            noWrap
                                                            sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}
                                                        >
                                                            {t.name}
                                                        </Typography>
                                                        <Typography
                                                            variant="caption"
                                                            noWrap
                                                            sx={{ color: 'text.secondary', display: 'block', fontSize: '0.7rem' }}
                                                        >
                                                            {t.puzzles.length > 0
                                                                ? `${t.puzzles.length} custom puzzle${t.puzzles.length === 1 ? '' : 's'}`
                                                                : '500 built-in mates'}
                                                        </Typography>
                                                    </Box>
                                                </Stack>

                                                <Chip
                                                    size="small"
                                                    label={`M${t.mateIn}`}
                                                    sx={{
                                                        height: 20,
                                                        fontSize: '0.64rem',
                                                        fontWeight: 800,
                                                        bgcolor: alpha(accent, 0.14),
                                                        color: accent,
                                                    }}
                                                />
                                            </Stack>
                                        </Box>
                                    );
                                })}
                            </Stack>
                        </Card>

                        {/* Right Workspace: Tier Settings + Custom Puzzles */}
                        <Stack spacing={2.5} sx={{ minWidth: 0 }}>
                            <Card
                                sx={{
                                    p: { xs: 2.25, sm: 3 },
                                    borderRadius: 3,
                                    bgcolor: 'background.paper',
                                    border: '1px solid var(--palette-divider)',
                                    boxShadow: 'none',
                                }}
                            >
                                <Stack
                                    direction={{ xs: 'column', sm: 'row' }}
                                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                                    justifyContent="space-between"
                                    spacing={1.5}
                                    mb={2.25}
                                >
                                    <Stack direction="row" alignItems="center" spacing={1.25}>
                                        <Box
                                            sx={{
                                                width: 32,
                                                height: 32,
                                                borderRadius: 2,
                                                bgcolor: draftTier.accentColor || BRAND_BLUE,
                                                color: '#ffffff',
                                                fontWeight: 900,
                                                fontSize: '0.85rem',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            {draftTier.tierIndex + 1}
                                        </Box>
                                        <Box>
                                            <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}>
                                                Tier {draftTier.tierIndex + 1}: {draftTier.name} (Mate in {draftTier.mateIn})
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                Configure tier metadata, hint cost, and custom checkmate puzzles
                                            </Typography>
                                        </Box>
                                    </Stack>

                                    <Stack direction="row" spacing={1}>
                                        <Button
                                            size="small"
                                            variant="outlined"
                                            startIcon={<RestartAltRoundedIcon fontSize="small" />}
                                            onClick={() => void handleResetTier()}
                                            disabled={resetting || saving}
                                            sx={{
                                                borderRadius: 2,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                borderColor: 'divider',
                                                color: 'text.secondary',
                                            }}
                                        >
                                            Reset Default
                                        </Button>
                                        <Button
                                            size="small"
                                            variant="contained"
                                            startIcon={<SaveRoundedIcon fontSize="small" />}
                                            onClick={() => void handleSaveTier()}
                                            disabled={saving}
                                            sx={{
                                                borderRadius: 2,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                bgcolor: BRAND_BLUE,
                                                boxShadow: 'none',
                                                '&:hover': { bgcolor: '#124578', boxShadow: 'none' },
                                            }}
                                        >
                                            {saving ? 'Saving…' : dirty ? 'Save Tier & Puzzles *' : 'Save Tier & Puzzles'}
                                        </Button>
                                    </Stack>
                                </Stack>

                                <Stack spacing={2}>
                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                                            gap: 1.75,
                                        }}
                                    >
                                        <TextField
                                            label="Tier Name"
                                            value={draftTier.name}
                                            onChange={(e) => updateDraftTier({ name: e.target.value })}
                                            size="small"
                                        />
                                        <TextField
                                            label="Tier Tagline"
                                            value={draftTier.tagline || ''}
                                            onChange={(e) => updateDraftTier({ tagline: e.target.value })}
                                            size="small"
                                        />
                                    </Box>

                                    <TextField
                                        label="Tier Description"
                                        value={draftTier.description || ''}
                                        onChange={(e) => updateDraftTier({ description: e.target.value })}
                                        size="small"
                                        multiline
                                        minRows={2}
                                        fullWidth
                                    />

                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' },
                                            gap: 1.5,
                                        }}
                                    >
                                        <TextField
                                            select
                                            label="Mate Depth"
                                            value={draftTier.mateIn}
                                            onChange={(e) =>
                                                updateDraftTier({ mateIn: Number(e.target.value) || 1 })
                                            }
                                            size="small"
                                        >
                                            {[1, 2, 3, 4, 5].map((m) => (
                                                <MenuItem key={m} value={m}>
                                                    Mate in {m}
                                                </MenuItem>
                                            ))}
                                        </TextField>
                                        <TextField
                                            label="Min Elo"
                                            type="number"
                                            value={draftTier.minRating}
                                            onChange={(e) =>
                                                updateDraftTier({ minRating: Number(e.target.value) || 400 })
                                            }
                                            size="small"
                                        />
                                        <TextField
                                            label="Max Elo"
                                            type="number"
                                            value={draftTier.maxRating}
                                            onChange={(e) =>
                                                updateDraftTier({ maxRating: Number(e.target.value) || 650 })
                                            }
                                            size="small"
                                        />
                                        <TextField
                                            label="Hint Cost (Gems)"
                                            type="number"
                                            value={draftTier.hintCostGems}
                                            onChange={(e) =>
                                                updateDraftTier({
                                                    hintCostGems: Math.max(0, Number(e.target.value) || 0),
                                                })
                                            }
                                            size="small"
                                        />
                                    </Box>

                                    <Stack
                                        direction={{ xs: 'column', md: 'row' }}
                                        spacing={2}
                                        alignItems={{ md: 'center' }}
                                        justifyContent="space-between"
                                    >
                                        <Box>
                                            <Typography
                                                variant="caption"
                                                sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.75 }}
                                            >
                                                Tier Accent Color
                                            </Typography>
                                            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                                                {ACCENT_PALETTE.map((hex) => {
                                                    const active = draftTier.accentColor === hex;
                                                    return (
                                                        <Box
                                                            key={hex}
                                                            onClick={() => updateDraftTier({ accentColor: hex })}
                                                            sx={{
                                                                width: 24,
                                                                height: 24,
                                                                borderRadius: '50%',
                                                                bgcolor: hex,
                                                                cursor: 'pointer',
                                                                border: active
                                                                    ? '2.5px solid #0f172a'
                                                                    : '2px solid transparent',
                                                                outline: active
                                                                    ? `2px solid ${alpha(hex, 0.35)}`
                                                                    : 'none',
                                                            }}
                                                        />
                                                    );
                                                })}
                                            </Stack>
                                        </Box>

                                        <FormControlLabel
                                            control={
                                                <Switch
                                                    checked={draftTier.enabled}
                                                    onChange={(e) => updateDraftTier({ enabled: e.target.checked })}
                                                />
                                            }
                                            label={
                                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                                    Visible to Players
                                                </Typography>
                                            }
                                        />
                                    </Stack>
                                </Stack>
                            </Card>

                            {/* Custom Puzzles List Card */}
                            <Card
                                sx={{
                                    p: { xs: 2.25, sm: 3 },
                                    borderRadius: 3,
                                    bgcolor: 'background.paper',
                                    border: '1px solid var(--palette-divider)',
                                    boxShadow: 'none',
                                }}
                            >
                                <Stack
                                    direction={{ xs: 'column', sm: 'row' }}
                                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                                    justifyContent="space-between"
                                    spacing={1.5}
                                    mb={2.25}
                                >
                                    <Box>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                            Custom Puzzles in {draftTier.name} ({draftTier.puzzles.length})
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                            Custom puzzles automatically replace their assigned slot (#1–#500) in the Player
                                            View&apos;s Checkmate Path.
                                        </Typography>
                                    </Box>

                                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                        <Button
                                            size="small"
                                            variant="outlined"
                                            startIcon={<AutoAwesomeOutlinedIcon fontSize="small" />}
                                            onClick={handleImportBuiltInSample}
                                            sx={{
                                                borderRadius: 2,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                borderColor: 'divider',
                                                color: 'text.primary',
                                            }}
                                        >
                                            Import Sample
                                        </Button>
                                        <Button
                                            size="small"
                                            variant="contained"
                                            startIcon={<AddRoundedIcon fontSize="small" />}
                                            onClick={openNewPuzzleDialog}
                                            sx={{
                                                borderRadius: 2,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                bgcolor: BRAND_BLUE,
                                                boxShadow: 'none',
                                                '&:hover': { bgcolor: '#124578', boxShadow: 'none' },
                                            }}
                                        >
                                            Add Custom Puzzle
                                        </Button>
                                    </Stack>
                                </Stack>

                                {draftTier.puzzles.length === 0 ? (
                                    <Box
                                        sx={{
                                            py: 5,
                                            px: 2.5,
                                            borderRadius: 2.5,
                                            bgcolor: 'background.neutral',
                                            textAlign: 'center',
                                        }}
                                    >
                                        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                            Using the 500 built-in Mate in {draftTier.mateIn} puzzles for this tier
                                        </Typography>
                                        <Typography
                                            variant="caption"
                                            sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}
                                        >
                                            Click &ldquo;Add Custom Puzzle&rdquo; or &ldquo;Import Sample&rdquo; to customize
                                            positions, motifs, hints, and solutions.
                                        </Typography>
                                    </Box>
                                ) : (
                                    <Stack spacing={1.25}>
                                        {draftTier.puzzles.map((puz, idx) => (
                                            <Box
                                                key={`${puz.puzzleKey}-${idx}`}
                                                sx={{
                                                    p: 1.5,
                                                    borderRadius: 2.5,
                                                    bgcolor: 'background.neutral',
                                                    border: '1px solid var(--palette-divider)',
                                                    opacity: puz.enabled ? 1 : 0.58,
                                                }}
                                            >
                                                <Stack
                                                    direction={{ xs: 'column', sm: 'row' }}
                                                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                                                    justifyContent="space-between"
                                                    spacing={1.5}
                                                >
                                                    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                                                        <Box
                                                            sx={{
                                                                width: 56,
                                                                height: 56,
                                                                borderRadius: 1.75,
                                                                overflow: 'hidden',
                                                                flexShrink: 0,
                                                                border: '1px solid var(--palette-divider)',
                                                            }}
                                                        >
                                                            <MiniChessBoard
                                                                fen={puz.fen || INITIAL_FEN}
                                                                size={56}
                                                                orientation={puz.playerColor}
                                                            />
                                                        </Box>

                                                        <Box sx={{ minWidth: 0 }}>
                                                            <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                                                                <Chip
                                                                    size="small"
                                                                    label={`Slot #${puz.slotNumber}`}
                                                                    sx={{
                                                                        height: 20,
                                                                        fontSize: '0.65rem',
                                                                        fontWeight: 800,
                                                                        bgcolor: alpha(BRAND_BLUE, 0.12),
                                                                        color: BRAND_BLUE,
                                                                    }}
                                                                />
                                                                <Typography
                                                                    variant="subtitle2"
                                                                    noWrap
                                                                    sx={{ fontWeight: 800, color: 'text.primary' }}
                                                                >
                                                                    {puz.title}
                                                                </Typography>
                                                                <Chip
                                                                    size="small"
                                                                    label={`M${puz.mateIn} · ${puz.motif}`}
                                                                    sx={{
                                                                        height: 20,
                                                                        fontSize: '0.64rem',
                                                                        fontWeight: 700,
                                                                        bgcolor: 'background.paper',
                                                                    }}
                                                                />
                                                                <Chip
                                                                    size="small"
                                                                    label={`Elo ${puz.rating}`}
                                                                    sx={{
                                                                        height: 20,
                                                                        fontSize: '0.64rem',
                                                                        fontWeight: 700,
                                                                        bgcolor: 'background.paper',
                                                                    }}
                                                                />
                                                            </Stack>
                                                            <Typography
                                                                variant="caption"
                                                                noWrap
                                                                sx={{
                                                                    color: 'text.secondary',
                                                                    display: 'block',
                                                                    fontFamily: 'monospace',
                                                                    mt: 0.35,
                                                                }}
                                                            >
                                                                Solution:{' '}
                                                                {(puz.sanMoves && puz.sanMoves.length > 0
                                                                    ? puz.sanMoves
                                                                    : puz.moves
                                                                ).join(' ')}
                                                            </Typography>
                                                        </Box>
                                                    </Stack>

                                                    <Stack direction="row" spacing={0.25} alignItems="center" sx={{ flexShrink: 0 }}>
                                                        <Tooltip title={puz.enabled ? 'Disable puzzle' : 'Enable puzzle'}>
                                                            <Switch
                                                                size="small"
                                                                checked={puz.enabled}
                                                                onChange={() => togglePuzzleEnabled(idx)}
                                                            />
                                                        </Tooltip>
                                                        <IconButton
                                                            size="small"
                                                            disabled={idx === 0}
                                                            onClick={() => movePuzzle(idx, -1)}
                                                        >
                                                            <ArrowUpwardRoundedIcon sx={{ fontSize: 16 }} />
                                                        </IconButton>
                                                        <IconButton
                                                            size="small"
                                                            disabled={idx === draftTier.puzzles.length - 1}
                                                            onClick={() => movePuzzle(idx, 1)}
                                                        >
                                                            <ArrowDownwardRoundedIcon sx={{ fontSize: 16 }} />
                                                        </IconButton>
                                                        <IconButton size="small" onClick={() => openEditPuzzleDialog(idx)}>
                                                            <EditOutlinedIcon sx={{ fontSize: 17 }} />
                                                        </IconButton>
                                                        <IconButton size="small" onClick={() => duplicatePuzzle(idx)}>
                                                            <ContentCopyRoundedIcon sx={{ fontSize: 15 }} />
                                                        </IconButton>
                                                        <IconButton
                                                            size="small"
                                                            color="error"
                                                            onClick={() => deletePuzzle(idx)}
                                                        >
                                                            <DeleteOutlineRoundedIcon sx={{ fontSize: 17 }} />
                                                        </IconButton>
                                                    </Stack>
                                                </Stack>
                                            </Box>
                                        ))}
                                    </Stack>
                                )}
                            </Card>
                        </Stack>
                    </Box>
                ) : null}
            </Stack>

            {/* Puzzle Editor Dialog */}
            <Dialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        border: '1px solid var(--palette-divider)',
                    },
                }}
            >
                <DialogTitle sx={{ fontWeight: 800 }}>
                    {editingIdx !== null ? 'Edit Custom Checkmate Puzzle' : 'Add Custom Checkmate Puzzle'}
                </DialogTitle>
                <DialogContent dividers>
                    {puzzleForm && (
                        <Stack spacing={2.25} sx={{ pt: 0.5 }}>
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.25} alignItems="flex-start">
                                <Box
                                    sx={{
                                        width: 148,
                                        height: 148,
                                        borderRadius: 2.5,
                                        overflow: 'hidden',
                                        flexShrink: 0,
                                        border: '1px solid var(--palette-divider)',
                                        alignSelf: { xs: 'center', sm: 'flex-start' },
                                    }}
                                >
                                    <MiniChessBoard
                                        fen={previewFen}
                                        size={148}
                                        orientation={lineValidation?.playerColor ?? puzzleForm.playerColor}
                                    />
                                </Box>

                                <Stack spacing={1.5} sx={{ flex: 1, width: '100%' }}>
                                    <TextField
                                        label="Puzzle Title"
                                        value={puzzleForm.title}
                                        onChange={(e) => setPuzzleForm({ ...puzzleForm, title: e.target.value })}
                                        size="small"
                                        fullWidth
                                        required
                                    />

                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns: { xs: '1fr 1fr', sm: '1fr 1fr 1fr' },
                                            gap: 1.5,
                                        }}
                                    >
                                        <TextField
                                            label="Slot # in Tier (1–500)"
                                            type="number"
                                            value={puzzleForm.slotNumber}
                                            onChange={(e) =>
                                                setPuzzleForm({
                                                    ...puzzleForm,
                                                    slotNumber: Math.max(
                                                        1,
                                                        Math.min(500, Number(e.target.value) || 1)
                                                    ),
                                                })
                                            }
                                            size="small"
                                        />
                                        <TextField
                                            select
                                            label="Checkmate Motif"
                                            value={puzzleForm.motif}
                                            onChange={(e) => setPuzzleForm({ ...puzzleForm, motif: e.target.value })}
                                            size="small"
                                        >
                                            {MOTIF_OPTIONS.map((m) => (
                                                <MenuItem key={m} value={m}>
                                                    {m}
                                                </MenuItem>
                                            ))}
                                        </TextField>
                                        <TextField
                                            label="Puzzle Rating (Elo)"
                                            type="number"
                                            value={puzzleForm.rating}
                                            onChange={(e) =>
                                                setPuzzleForm({
                                                    ...puzzleForm,
                                                    rating: Math.max(200, Number(e.target.value) || 600),
                                                })
                                            }
                                            size="small"
                                        />
                                    </Box>
                                </Stack>
                            </Stack>

                            <Divider />

                            <TextField
                                label="Helper: Build Starting FEN from SAN Moves (Optional)"
                                value={fenBuilderMoves}
                                onChange={(e) => {
                                    const raw = e.target.value;
                                    setFenBuilderMoves(raw);
                                    const tokens = parseSanTokens(raw);
                                    if (tokens.length > 0) {
                                        try {
                                            const replayed = replaySanMoves(tokens);
                                            const last = replayed.positions[replayed.positions.length - 1];
                                            if (last && replayed.moves.length === tokens.length) {
                                                setPuzzleForm((prev) =>
                                                    prev
                                                        ? {
                                                              ...prev,
                                                              fen: positionToFen(last),
                                                              playerColor: last.turn,
                                                          }
                                                        : prev
                                                );
                                            }
                                        } catch {
                                            // Ignore partial input while typing
                                        }
                                    }
                                }}
                                placeholder="e.g. e4 e5 Bc4 Nc6 Qh5 Nf6"
                                size="small"
                                fullWidth
                            />

                            <TextField
                                label="Starting Position (FEN)"
                                value={puzzleForm.fen}
                                onChange={(e) => setPuzzleForm({ ...puzzleForm, fen: e.target.value })}
                                size="small"
                                fullWidth
                                required
                            />

                            <TextField
                                label="Forcing Solution Sequence (SAN — alternating player & opponent moves)"
                                value={sanSolutionText}
                                onChange={(e) => setSanSolutionText(e.target.value)}
                                placeholder="Mate in 1: Ra8#   |   Mate in 2: Qxf7+ Kh8 Qf8#"
                                size="small"
                                fullWidth
                                required
                            />

                            {lineValidation && (
                                <Alert
                                    severity={
                                        lineValidation.valid
                                            ? lineValidation.endsInCheckmate
                                                ? 'success'
                                                : 'info'
                                            : 'warning'
                                    }
                                    sx={{ borderRadius: 2, py: 0.25 }}
                                >
                                    {lineValidation.valid
                                        ? lineValidation.endsInCheckmate
                                            ? `Verified Mate in ${Math.ceil(lineValidation.uciMoves.length / 2)} (${lineValidation.uciMoves.join(' → ')}) — ends in checkmate!`
                                            : `Legal ${Math.ceil(lineValidation.uciMoves.length / 2)}-move line (${lineValidation.uciMoves.join(' → ')}) — note: final position is not checkmate yet.`
                                        : lineValidation.error}
                                </Alert>
                            )}

                            <TextField
                                label="Hint (shown when player spends Gems)"
                                value={puzzleForm.hint || ''}
                                onChange={(e) => setPuzzleForm({ ...puzzleForm, hint: e.target.value })}
                                size="small"
                                fullWidth
                            />

                            <TextField
                                label="Coaching Explanation"
                                value={puzzleForm.explanation || ''}
                                onChange={(e) =>
                                    setPuzzleForm({ ...puzzleForm, explanation: e.target.value })
                                }
                                size="small"
                                multiline
                                minRows={2}
                                fullWidth
                            />
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2 }}>
                    <Button
                        onClick={() => setDialogOpen(false)}
                        sx={{ textTransform: 'none', fontWeight: 700, color: 'text.secondary' }}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleCommitPuzzle}
                        sx={{
                            textTransform: 'none',
                            fontWeight: 700,
                            borderRadius: 2,
                            bgcolor: BRAND_BLUE,
                            boxShadow: 'none',
                            '&:hover': { bgcolor: '#124578', boxShadow: 'none' },
                        }}
                    >
                        {editingIdx !== null ? 'Update Puzzle' : 'Add Puzzle'}
                    </Button>
                </DialogActions>
            </Dialog>
        </DashboardContent>
    );
}
