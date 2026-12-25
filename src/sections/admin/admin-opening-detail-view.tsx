import { useMemo, useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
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
import Radio from '@mui/material/Radio';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded';
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ExtensionRoundedIcon from '@mui/icons-material/ExtensionRounded';
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import QuizRoundedIcon from '@mui/icons-material/QuizRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import { toast } from 'react-toastify';

import {
    updateAdminOpening,
    deleteAdminOpening,
    saveAdminOpeningUnit,
    type OpeningTaskType,
    getAdminOpeningDetail,
    resetAdminOpeningUnit,
    ALL_OPENING_TASK_TYPES,
    OPENING_TASK_TYPE_META,
    type CurriculumSection,
    type OpeningCmsItemDto,
    type OpeningCmsTaskDto,
    type OpeningCmsUnitDto,
    type OpeningSourcePlatform,
} from 'src/api/opening-cms';
import { MiniChessBoard } from 'src/components/chess-board';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import {
    parseFen,
    INITIAL_FEN,
    applySanMove,
    positionToFen,
    replaySanMoves,
} from 'src/utils/chess-engine';
import {
    MCO_CATEGORIES,
    getBookLinesForOpening,
    getBookVariationsForTier,
} from 'src/utils/opening-repertoire-book';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';
const PREMIUM_ORANGE = '#ea580c';

const ACCENT_PALETTE = [
    '#ea580c',
    '#2563eb',
    '#0284c7',
    '#0d9488',
    '#059669',
    '#65a30d',
    '#ca8a04',
    '#d97706',
    '#dc2626',
    '#7c3aed',
];

function getTaskTypeIcon(type: OpeningTaskType, size = 17) {
    switch (type) {
        case 'THEORY':
            return <MenuBookRoundedIcon sx={{ fontSize: size }} />;
        case 'MOVE_RECOGNITION':
            return <FitnessCenterRoundedIcon sx={{ fontSize: size }} />;
        case 'PUZZLE':
            return <ExtensionRoundedIcon sx={{ fontSize: size }} />;
        case 'QUIZ':
            return <QuizRoundedIcon sx={{ fontSize: size }} />;
        case 'PRACTICE_GAME':
            return <ShieldRoundedIcon sx={{ fontSize: size }} />;
        case 'REVIEW':
            return <ReplayRoundedIcon sx={{ fontSize: size }} />;
        default:
            return <MenuBookRoundedIcon sx={{ fontSize: size }} />;
    }
}

function parseMovesString(raw: string): string[] {
    return raw
        .replace(/\d+\.+/g, ' ')
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean);
}

function validateAndPreviewMoves(moves: string[]): {
    fen: string;
    validCount: number;
    error: string | null;
} {
    if (moves.length === 0) {
        return { fen: INITIAL_FEN, validCount: 0, error: null };
    }
    try {
        const replayed = replaySanMoves(moves);
        const lastPos = replayed.positions[replayed.positions.length - 1];
        const fen = lastPos ? positionToFen(lastPos) : INITIAL_FEN;
        if (replayed.moves.length < moves.length) {
            const badToken = moves[replayed.moves.length];
            return {
                fen,
                validCount: replayed.moves.length,
                error: `Move #${replayed.moves.length + 1} ("${badToken}") is not legal from that position.`,
            };
        }
        return { fen, validCount: replayed.moves.length, error: null };
    } catch {
        return { fen: INITIAL_FEN, validCount: 0, error: 'Could not parse SAN move sequence.' };
    }
}

function validatePuzzleSolution(fen: string, solutionSan: string): {
    valid: boolean;
    uci: string | null;
    error: string | null;
} {
    const cleanFen = fen.trim();
    const cleanSan = solutionSan.trim();
    if (!cleanFen) return { valid: false, uci: null, error: 'Enter a valid FEN position.' };
    let pos;
    try {
        pos = parseFen(cleanFen);
    } catch {
        return { valid: false, uci: null, error: 'Invalid FEN syntax.' };
    }
    if (!cleanSan) {
        return { valid: false, uci: null, error: 'Enter the winning solution move in SAN (e.g. Bxf7+).' };
    }
    const result = applySanMove(pos, cleanSan);
    if (!result) {
        return {
            valid: false,
            uci: null,
            error: `"${cleanSan}" is not a legal move for ${pos.turn === 'w' ? 'White' : 'Black'} in this FEN.`,
        };
    }
    return { valid: true, uci: result.move.uci, error: null };
}

function buildDefaultBookTasksForUnit(
    openingName: string,
    slug: string,
    tierId: string,
    unitIndex: number
): OpeningCmsTaskDto[] {
    const variations = getBookVariationsForTier(openingName, unitIndex);
    const slotTypes: Array<{ type: OpeningTaskType; xp: number }> = [
        { type: 'THEORY', xp: 15 },
        { type: 'MOVE_RECOGNITION', xp: 20 },
        { type: 'THEORY', xp: 20 },
        { type: 'PRACTICE_GAME', xp: 30 },
    ];
    return slotTypes.map((slot, idx) => {
        const v = variations[idx % variations.length];
        return {
            taskKey: `${slug}-${tierId}-task-${idx + 1}`,
            orderIndex: idx,
            taskType: slot.type,
            title: v.name,
            subtitle: v.subtitle,
            keyIdea: v.keyIdea || '',
            eco: v.eco || '',
            xpReward: slot.xp,
            enabled: true,
            moves: [...v.moves],
            startPly: v.startPly ?? null,
            endPly: v.endPly ?? null,
            fen: null,
            solutionSan: null,
            solutionUci: null,
            instruction: null,
            hint: null,
            explanation: null,
            quizQuestion: null,
            quizOptions: [],
            correctOptionIndex: null,
        };
    });
}

function createBlankTask(
    type: OpeningTaskType,
    slug: string,
    tierId: string,
    orderIndex: number,
    defaultMoves: string[],
    defaultFen: string
): OpeningCmsTaskDto {
    const key = `${slug}-${tierId}-${type.toLowerCase()}-${Date.now().toString(36).slice(-4)}`;
    if (type === 'QUIZ') {
        return {
            taskKey: key,
            orderIndex,
            taskType: 'QUIZ',
            title: 'Strategic Concept Quiz',
            subtitle: 'Test your understanding of the core opening plan.',
            keyIdea: '',
            eco: '',
            xpReward: 15,
            enabled: true,
            moves: [],
            fen: defaultFen || INITIAL_FEN,
            quizQuestion: 'What is the primary strategic goal in this opening position?',
            quizOptions: [
                'Control the center and develop pieces harmoniously',
                'Push edge pawns immediately',
                'Trade all minor pieces on move 3',
                'Delay castling indefinitely',
            ],
            correctOptionIndex: 0,
            explanation: 'Classical opening principles prioritize central control and rapid development.',
        };
    }
    if (type === 'PUZZLE') {
        return {
            taskKey: key,
            orderIndex,
            taskType: 'PUZZLE',
            title: 'Opening Tactical Puzzle',
            subtitle: 'Spot the sharp tactical blow in this opening line.',
            keyIdea: '',
            eco: '',
            xpReward: 25,
            enabled: true,
            moves: [],
            fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
            solutionSan: 'Bc5',
            solutionUci: 'f8c5',
            instruction: 'Find the strongest developing move in this position.',
            hint: 'Develop your dark-squared bishop to an active diagonal.',
            explanation: '3...Bc5 targets f2 and prepares rapid kingside castling.',
        };
    }
    return {
        taskKey: key,
        orderIndex,
        taskType: type,
        title:
            type === 'PRACTICE_GAME'
                ? 'Mentor Boss Sparring Match'
                : type === 'MOVE_RECOGNITION'
                  ? 'Key Move Recall Drill'
                  : type === 'REVIEW'
                    ? 'Quick Variation Review'
                    : 'Core Opening Theory',
        subtitle: OPENING_TASK_TYPE_META[type].description,
        keyIdea: '',
        eco: '',
        xpReward: type === 'PRACTICE_GAME' ? 30 : 20,
        enabled: true,
        moves: defaultMoves.length > 0 ? defaultMoves : ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'],
        startPly: null,
        endPly: null,
    };
}

export function AdminOpeningDetailView({ section = 'OPENING' }: { section?: CurriculumSection }) {
    const { slug = '' } = useParams();
    const router = useRouter();
    const backPath =
        section === 'MIDDLEGAME'
            ? '/admin/middlegame'
            : section === 'ENDGAME'
              ? '/admin/endgame'
              : '/admin/openings';
    const backLabel =
        section === 'MIDDLEGAME'
            ? 'Back to Middlegame'
            : section === 'ENDGAME'
              ? 'Back to Endgame'
              : 'Back to Openings';
    const sectionNoun =
        section === 'MIDDLEGAME'
            ? 'Middlegame Theme'
            : section === 'ENDGAME'
              ? 'Endgame Theme'
              : 'Opening';

    const [opening, setOpening] = useState<OpeningCmsItemDto | null>(null);
    const [units, setUnits] = useState<OpeningCmsUnitDto[]>([]);
    const [selectedUnitIdx, setSelectedUnitIdx] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Working copy of currently selected unit
    const [draftUnit, setDraftUnit] = useState<OpeningCmsUnitDto | null>(null);
    const [dirty, setDirty] = useState(false);
    const [savingUnit, setSavingUnit] = useState(false);
    const [resettingUnit, setResettingUnit] = useState(false);

    // Task Editor Dialog state
    const [taskDialogOpen, setTaskDialogOpen] = useState(false);
    const [editingTaskIdx, setEditingTaskIdx] = useState<number | null>(null);
    const [taskForm, setTaskForm] = useState<OpeningCmsTaskDto | null>(null);
    const [movesText, setMovesText] = useState('');
    const [fenHelperMoves, setFenHelperMoves] = useState('');

    // Opening Settings Dialog state
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [savingSettings, setSavingSettings] = useState(false);
    const [metaName, setMetaName] = useState('');
    const [metaEco, setMetaEco] = useState('');
    const [metaCategory, setMetaCategory] = useState('double-king-pawn');
    const [metaSource, setMetaSource] = useState<OpeningSourcePlatform>('CHESS_COM_AND_LICHESS');
    const [metaRecommendedFor, setMetaRecommendedFor] = useState('both');
    const [metaMoves, setMetaMoves] = useState('');
    const [metaSummary, setMetaSummary] = useState('');
    const [metaPublished, setMetaPublished] = useState(true);

    const loadDetail = useCallback(async () => {
        if (!slug) return;
        setLoading(true);
        setError('');
        try {
            const res = await getAdminOpeningDetail(slug);
            setOpening(res.opening);
            setUnits(res.units);
            const target = res.units[selectedUnitIdx] ?? res.units[0] ?? null;
            setDraftUnit(target ? structuredClone(target) : null);
            setDirty(false);
        } catch (err) {
            console.error('Failed to load opening detail:', err);
            setError('Could not load opening configuration.');
        } finally {
            setLoading(false);
        }
    }, [slug, selectedUnitIdx]);

    useEffect(() => {
        void loadDetail();
    }, [loadDetail]);

    const bookVariations = useMemo(
        () => (opening ? getBookLinesForOpening(opening.name) : []),
        [opening]
    );

    const selectUnit = (idx: number) => {
        if (idx === selectedUnitIdx) return;
        if (dirty) {
            const proceed = window.confirm(
                'You have unsaved changes in this unit. Switch unit and discard unsaved edits?'
            );
            if (!proceed) return;
        }
        setSelectedUnitIdx(idx);
        const next = units[idx] ?? null;
        setDraftUnit(next ? structuredClone(next) : null);
        setDirty(false);
    };

    const updateDraftUnit = (patch: Partial<OpeningCmsUnitDto>) => {
        setDraftUnit((prev) => (prev ? { ...prev, ...patch } : prev));
        setDirty(true);
    };

    const toggleAllowedTaskType = (type: OpeningTaskType) => {
        if (!draftUnit) return;
        const current = draftUnit.allowedTaskTypes ?? [];
        const exists = current.includes(type);
        const next = exists ? current.filter((t) => t !== type) : [...current, type];
        if (next.length === 0) {
            toast.info('Keep at least one task type enabled for this unit.');
            return;
        }
        updateDraftUnit({ allowedTaskTypes: next });
    };

    const handleLoadDefaultBookTasks = () => {
        if (!opening || !draftUnit) return;
        const defaults = buildDefaultBookTasksForUnit(
            opening.name,
            opening.slug,
            draftUnit.tierId,
            draftUnit.unitIndex
        );
        updateDraftUnit({
            tasksCustomized: true,
            tasks: defaults,
        });
        toast.info('Loaded default book tasks into editor. Click "Save Unit & Tasks" to persist.');
    };

    const openNewTaskDialog = (type: OpeningTaskType) => {
        if (!opening || !draftUnit) return;
        const defaultMoves = bookVariations[0]?.moves ?? parseMovesString(opening.signatureMoves || '');
        const blank = createBlankTask(
            type,
            opening.slug,
            draftUnit.tierId,
            draftUnit.tasks.length,
            defaultMoves,
            opening.previewFen || INITIAL_FEN
        );
        setEditingTaskIdx(null);
        setTaskForm(blank);
        setMovesText((blank.moves ?? []).join(' '));
        setFenHelperMoves('');
        setTaskDialogOpen(true);
    };

    const openEditTaskDialog = (index: number) => {
        if (!draftUnit) return;
        const existing = draftUnit.tasks[index];
        if (!existing) return;
        setEditingTaskIdx(index);
        setTaskForm(structuredClone(existing));
        setMovesText((existing.moves ?? []).join(' '));
        setFenHelperMoves('');
        setTaskDialogOpen(true);
    };

    const handleCommitTaskForm = () => {
        if (!taskForm || !draftUnit) return;
        if (!taskForm.title.trim()) {
            toast.error('Task title is required.');
            return;
        }

        const nextTask: OpeningCmsTaskDto = {
            ...taskForm,
            title: taskForm.title.trim(),
            subtitle: (taskForm.subtitle || '').trim(),
            keyIdea: (taskForm.keyIdea || '').trim(),
            eco: (taskForm.eco || '').trim(),
        };

        if (nextTask.taskType === 'PUZZLE') {
            const check = validatePuzzleSolution(nextTask.fen || '', nextTask.solutionSan || '');
            if (!check.valid || !check.uci) {
                toast.error(check.error || 'Please provide a valid FEN and legal SAN solution.');
                return;
            }
            nextTask.solutionUci = check.uci;
            nextTask.moves = [];
        } else if (nextTask.taskType === 'QUIZ') {
            const opts = (nextTask.quizOptions ?? []).map((o) => o.trim()).filter(Boolean);
            if (!nextTask.quizQuestion?.trim()) {
                toast.error('Please enter a quiz question.');
                return;
            }
            if (opts.length < 2) {
                toast.error('Please provide at least 2 answer choices.');
                return;
            }
            nextTask.quizOptions = opts;
            nextTask.correctOptionIndex = Math.min(
                Math.max(0, nextTask.correctOptionIndex ?? 0),
                opts.length - 1
            );
            nextTask.moves = [];
        } else {
            const parsedMoves = parseMovesString(movesText);
            if (parsedMoves.length < 2) {
                toast.error('Please enter at least 2 valid SAN moves (e.g. e4 e5 Nf3 Nc6).');
                return;
            }
            const check = validateAndPreviewMoves(parsedMoves);
            if (check.error) {
                toast.error(check.error);
                return;
            }
            nextTask.moves = parsedMoves;
        }

        const updatedTasks = [...draftUnit.tasks];
        if (editingTaskIdx !== null) {
            updatedTasks[editingTaskIdx] = { ...nextTask, orderIndex: editingTaskIdx };
        } else {
            updatedTasks.push({ ...nextTask, orderIndex: updatedTasks.length });
        }

        // Also ensure this taskType is included in allowedTaskTypes
        const allowed = draftUnit.allowedTaskTypes.includes(nextTask.taskType)
            ? draftUnit.allowedTaskTypes
            : [...draftUnit.allowedTaskTypes, nextTask.taskType];

        updateDraftUnit({
            allowedTaskTypes: allowed,
            tasksCustomized: true,
            tasks: updatedTasks,
        });
        setTaskDialogOpen(false);
    };

    const moveTask = (idx: number, direction: -1 | 1) => {
        if (!draftUnit) return;
        const target = idx + direction;
        if (target < 0 || target >= draftUnit.tasks.length) return;
        const copy = [...draftUnit.tasks];
        const [item] = copy.splice(idx, 1);
        copy.splice(target, 0, item);
        updateDraftUnit({
            tasksCustomized: true,
            tasks: copy.map((t, i) => ({ ...t, orderIndex: i })),
        });
    };

    const duplicateTask = (idx: number) => {
        if (!draftUnit) return;
        const src = draftUnit.tasks[idx];
        if (!src) return;
        const copy: OpeningCmsTaskDto = {
            ...structuredClone(src),
            id: undefined,
            taskKey: `${src.taskKey}-copy-${Date.now().toString(36).slice(-4)}`,
            title: `${src.title} (Copy)`,
        };
        const nextTasks = [...draftUnit.tasks];
        nextTasks.splice(idx + 1, 0, copy);
        updateDraftUnit({
            tasksCustomized: true,
            tasks: nextTasks.map((t, i) => ({ ...t, orderIndex: i })),
        });
    };

    const deleteTask = (idx: number) => {
        if (!draftUnit) return;
        const nextTasks = draftUnit.tasks
            .filter((_, i) => i !== idx)
            .map((t, i) => ({ ...t, orderIndex: i }));
        updateDraftUnit({
            tasksCustomized: true,
            tasks: nextTasks,
        });
    };

    const toggleTaskEnabled = (idx: number) => {
        if (!draftUnit) return;
        const nextTasks = draftUnit.tasks.map((t, i) =>
            i === idx ? { ...t, enabled: !t.enabled } : t
        );
        updateDraftUnit({ tasksCustomized: true, tasks: nextTasks });
    };

    const handleSaveUnit = async () => {
        if (!opening || !draftUnit) return;
        setSavingUnit(true);
        try {
            const res = await saveAdminOpeningUnit(opening.slug, draftUnit.unitIndex, {
                title: draftUnit.title.trim() || `Unit ${draftUnit.unitIndex + 1}`,
                tagline: draftUnit.tagline.trim(),
                focusDescription: draftUnit.focusDescription.trim(),
                accentColor: draftUnit.accentColor || BRAND_BLUE,
                isPro: draftUnit.isPro,
                enabled: draftUnit.enabled,
                allowedTaskTypes: draftUnit.allowedTaskTypes,
                tasksCustomized: draftUnit.tasksCustomized,
                tasks: draftUnit.tasks.map((t, i) => ({ ...t, orderIndex: i })),
            });
            const saved = res.unit;
            setUnits((prev) =>
                prev.map((u) => (u.unitIndex === saved.unitIndex ? saved : u))
            );
            setDraftUnit(structuredClone(saved));
            setDirty(false);
            toast.success(
                `Saved Unit ${saved.unitIndex + 1} (${saved.title}) — changes are now live in Player View.`
            );
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Could not save unit configuration.');
        } finally {
            setSavingUnit(false);
        }
    };

    const handleResetUnit = async () => {
        if (!opening || !draftUnit) return;
        const ok = window.confirm(
            `Reset Unit ${draftUnit.unitIndex + 1} (${draftUnit.title}) back to the default opening curriculum? Custom tasks in this unit will be removed.`
        );
        if (!ok) return;
        setResettingUnit(true);
        try {
            const res = await resetAdminOpeningUnit(opening.slug, draftUnit.unitIndex);
            const resetUnit = res.unit;
            setUnits((prev) =>
                prev.map((u) => (u.unitIndex === resetUnit.unitIndex ? resetUnit : u))
            );
            setDraftUnit(structuredClone(resetUnit));
            setDirty(false);
            toast.success(`Unit ${resetUnit.unitIndex + 1} restored to default.`);
        } catch {
            toast.error('Could not reset unit.');
        } finally {
            setResettingUnit(false);
        }
    };

    const openSettingsDialog = () => {
        if (!opening) return;
        setMetaName(opening.name);
        setMetaEco(opening.ecoRange || '');
        setMetaCategory(opening.category || 'double-king-pawn');
        setMetaSource(opening.sourcePlatform || 'CHESS_COM_AND_LICHESS');
        setMetaRecommendedFor(opening.recommendedFor || 'both');
        setMetaMoves(opening.signatureMoves || '');
        setMetaSummary(opening.summary || '');
        setMetaPublished(opening.published);
        setSettingsOpen(true);
    };

    const handleSaveSettings = async () => {
        if (!opening) return;
        setSavingSettings(true);
        try {
            const previewMoves = parseMovesString(metaMoves);
            const previewCheck = validateAndPreviewMoves(previewMoves);
            const res = await updateAdminOpening(opening.slug, {
                name: metaName.trim() || opening.name,
                ecoRange: metaEco.trim(),
                category: metaCategory,
                sourcePlatform: metaSource,
                recommendedFor: metaRecommendedFor,
                signatureMoves: metaMoves.trim(),
                previewFen: previewMoves.length > 0 ? previewCheck.fen : opening.previewFen,
                summary: metaSummary.trim(),
                published: metaPublished,
            });
            setOpening(res.opening);
            setSettingsOpen(false);
            toast.success('Opening details updated.');
        } catch {
            toast.error('Could not update opening details.');
        } finally {
            setSavingSettings(false);
        }
    };

    const handleTogglePublishQuick = async (published: boolean) => {
        if (!opening) return;
        try {
            const res = await updateAdminOpening(opening.slug, { published });
            setOpening(res.opening);
            toast.success(
                published
                    ? `"${res.opening.name}" is now published in Player View.`
                    : `"${res.opening.name}" moved to Draft.`
            );
        } catch {
            toast.error('Could not update publish status.');
        }
    };

    const handleDeleteOpening = async () => {
        if (!opening) return;
        const ok = window.confirm(
            `Delete "${opening.name}" and all of its 10 learning units and tasks? This cannot be undone.`
        );
        if (!ok) return;
        try {
            await deleteAdminOpening(opening.slug);
            toast.success(`Deleted "${opening.name}".`);
            router.push(backPath);
        } catch {
            toast.error(`Could not delete ${sectionNoun.toLowerCase()}.`);
        }
    };

    // Live previews inside Task Dialog
    const taskMovesValidation = useMemo(() => {
        if (!taskForm || taskForm.taskType === 'PUZZLE' || taskForm.taskType === 'QUIZ') {
            return { fen: INITIAL_FEN, validCount: 0, error: null };
        }
        return validateAndPreviewMoves(parseMovesString(movesText));
    }, [taskForm, movesText]);

    const taskPuzzleValidation = useMemo(() => {
        if (!taskForm || taskForm.taskType !== 'PUZZLE') return null;
        return validatePuzzleSolution(taskForm.fen || '', taskForm.solutionSan || '');
    }, [taskForm]);

    const taskBoardPreviewFen = useMemo(() => {
        if (!taskForm) return INITIAL_FEN;
        if (taskForm.taskType === 'PUZZLE' || taskForm.taskType === 'QUIZ') {
            try {
                if (taskForm.fen?.trim()) {
                    parseFen(taskForm.fen.trim());
                    return taskForm.fen.trim();
                }
            } catch {
                return INITIAL_FEN;
            }
            return INITIAL_FEN;
        }
        return taskMovesValidation.fen;
    }, [taskForm, taskMovesValidation.fen]);

    if (loading && !opening) {
        return (
            <DashboardContent maxWidth="xl" sx={{ pb: 6 }}>
                <Box sx={{ py: 12, display: 'flex', justifyContent: 'center' }}>
                    <CircularProgress sx={{ color: BRAND_BLUE }} />
                </Box>
            </DashboardContent>
        );
    }

    if (error || !opening || !draftUnit) {
        return (
            <DashboardContent maxWidth="xl" sx={{ pb: 6 }}>
                <Stack spacing={2}>
                    <Button
                        variant="outlined"
                        startIcon={<ArrowBackRoundedIcon fontSize="small" />}
                        onClick={() => router.push(backPath)}
                        sx={{ alignSelf: 'flex-start', borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                    >
                        {backLabel}
                    </Button>
                    <Alert severity="error" sx={{ borderRadius: 2.5 }}>
                        {error || 'Opening not found.'}
                    </Alert>
                </Stack>
            </DashboardContent>
        );
    }

    const allowedTypes = draftUnit.allowedTaskTypes.length > 0
        ? draftUnit.allowedTaskTypes
        : ALL_OPENING_TASK_TYPES;

    return (
        <DashboardContent maxWidth="xl" sx={{ pb: 8 }}>
            <Stack spacing={3}>
                {/* Top Navigation Bar */}
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={1.5}
                    flexWrap="wrap"
                    useFlexGap
                >
                    <Button
                        variant="outlined"
                        startIcon={<ArrowBackRoundedIcon fontSize="small" />}
                        onClick={() => router.push(backPath)}
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 700,
                            borderColor: 'divider',
                            color: 'text.primary',
                            bgcolor: 'background.paper',
                        }}
                    >
                        {backLabel}
                    </Button>

                    <Stack direction="row" spacing={1} alignItems="center">
                        <FormControlLabel
                            control={
                                <Switch
                                    size="small"
                                    checked={opening.published}
                                    onChange={(e) => void handleTogglePublishQuick(e.target.checked)}
                                />
                            }
                            label={
                                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                    {opening.published ? 'Published' : 'Draft'}
                                </Typography>
                            }
                            sx={{ mr: 0.5 }}
                        />
                        <Button
                            variant="outlined"
                            size="small"
                            startIcon={<SettingsOutlinedIcon fontSize="small" />}
                            onClick={openSettingsDialog}
                            sx={{
                                borderRadius: 2,
                                textTransform: 'none',
                                fontWeight: 700,
                                borderColor: 'divider',
                                color: 'text.primary',
                                bgcolor: 'background.paper',
                            }}
                        >
                            {sectionNoun} Settings
                        </Button>
                    </Stack>
                </Stack>

                {/* Opening Summary Header Card */}
                <Card
                    sx={{
                        p: { xs: 2, sm: 2.5 },
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        border: '1px solid var(--palette-divider)',
                        boxShadow: 'none',
                    }}
                >
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                        <Box
                            sx={{
                                width: 84,
                                height: 84,
                                borderRadius: 2,
                                overflow: 'hidden',
                                flexShrink: 0,
                                border: '1px solid var(--palette-divider)',
                            }}
                        >
                            <MiniChessBoard
                                fen={opening.previewFen || INITIAL_FEN}
                                size={84}
                                orientation={opening.recommendedFor === 'b' ? 'b' : 'w'}
                            />
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                                <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                    {opening.name}
                                </Typography>
                                {opening.ecoRange && (
                                    <Chip
                                        size="small"
                                        label={opening.ecoRange}
                                        sx={{ height: 22, fontWeight: 700, fontSize: '0.7rem' }}
                                    />
                                )}
                                <Chip
                                    size="small"
                                    label={
                                        opening.sourcePlatform === 'CHESS_COM_AND_LICHESS'
                                            ? 'Chess.com · Lichess'
                                            : opening.sourcePlatform === 'CHESS_COM'
                                              ? 'Chess.com'
                                              : 'Lichess'
                                    }
                                    sx={{
                                        height: 22,
                                        fontWeight: 800,
                                        fontSize: '0.7rem',
                                        bgcolor: alpha(BRAND_BLUE, 0.1),
                                        color: BRAND_BLUE,
                                    }}
                                />
                            </Stack>
                            <Typography
                                variant="caption"
                                sx={{
                                    display: 'block',
                                    color: 'text.secondary',
                                    fontFamily: 'monospace',
                                    mt: 0.35,
                                }}
                            >
                                {opening.signatureMoves}
                            </Typography>
                            {opening.summary && (
                                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.6 }}>
                                    {opening.summary}
                                </Typography>
                            )}
                        </Box>
                    </Stack>
                </Card>

                {/* Two-Column CMS Studio: Left = 10 Units Rail, Right = Unit & Tasks Editor */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', lg: '290px minmax(0, 1fr)' },
                        gap: 2.5,
                        alignItems: 'start',
                    }}
                >
                    {/* Left Rail: All 10 Learning Units */}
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
                            10 Learning Units
                        </Typography>
                        <Stack spacing={0.75}>
                            {units.map((u, idx) => {
                                const selected = idx === selectedUnitIdx;
                                const accent = u.accentColor || BRAND_BLUE;
                                return (
                                    <Box
                                        key={u.tierId}
                                        onClick={() => selectUnit(idx)}
                                        sx={{
                                            p: 1.25,
                                            borderRadius: 2.25,
                                            cursor: 'pointer',
                                            bgcolor: selected
                                                ? alpha(accent, 0.1)
                                                : 'transparent',
                                            border: '1px solid',
                                            borderColor: selected
                                                ? alpha(accent, 0.45)
                                                : 'transparent',
                                            opacity: u.enabled ? 1 : 0.55,
                                            transition: 'all 140ms ease',
                                            '&:hover': {
                                                bgcolor: selected
                                                    ? alpha(accent, 0.12)
                                                    : 'background.neutral',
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
                                                        {u.title}
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        noWrap
                                                        sx={{ color: 'text.secondary', display: 'block', fontSize: '0.7rem' }}
                                                    >
                                                        {u.tasksCustomized
                                                            ? `${u.tasks.length} custom task${u.tasks.length === 1 ? '' : 's'}`
                                                            : 'Default book tasks'}
                                                    </Typography>
                                                </Box>
                                            </Stack>

                                            <Stack direction="row" spacing={0.5} alignItems="center" sx={{ flexShrink: 0 }}>
                                                {!u.enabled && (
                                                    <Chip
                                                        size="small"
                                                        label="Hidden"
                                                        sx={{ height: 18, fontSize: '0.6rem', fontWeight: 700 }}
                                                    />
                                                )}
                                                <Chip
                                                    size="small"
                                                    label={u.isPro ? 'PRO' : 'FREE'}
                                                    sx={{
                                                        height: 18,
                                                        fontSize: '0.6rem',
                                                        fontWeight: 800,
                                                        bgcolor: u.isPro
                                                            ? alpha(PREMIUM_ORANGE, 0.14)
                                                            : alpha(SUCCESS_GREEN, 0.14),
                                                        color: u.isPro ? PREMIUM_ORANGE : SUCCESS_GREEN,
                                                    }}
                                                />
                                            </Stack>
                                        </Stack>
                                    </Box>
                                );
                            })}
                        </Stack>
                    </Card>

                    {/* Right Workspace: Selected Unit Configuration & Tasks */}
                    <Stack spacing={2.5} sx={{ minWidth: 0 }}>
                        {/* Unit Configuration Card */}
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
                                            bgcolor: draftUnit.accentColor || BRAND_BLUE,
                                            color: '#ffffff',
                                            fontWeight: 900,
                                            fontSize: '0.85rem',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        {draftUnit.unitIndex + 1}
                                    </Box>
                                    <Box>
                                        <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}>
                                            Unit {draftUnit.unitIndex + 1}: {draftUnit.title}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                            Configure unit settings, allowed task types, and custom tasks
                                        </Typography>
                                    </Box>
                                </Stack>

                                <Stack direction="row" spacing={1} alignItems="center">
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        startIcon={<RestartAltRoundedIcon fontSize="small" />}
                                        onClick={() => void handleResetUnit()}
                                        disabled={resettingUnit || savingUnit}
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
                                        onClick={() => void handleSaveUnit()}
                                        disabled={savingUnit}
                                        sx={{
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            bgcolor: BRAND_BLUE,
                                            boxShadow: 'none',
                                            '&:hover': { bgcolor: '#124578', boxShadow: 'none' },
                                        }}
                                    >
                                        {savingUnit ? 'Saving…' : dirty ? 'Save Unit & Tasks *' : 'Save Unit & Tasks'}
                                    </Button>
                                </Stack>
                            </Stack>

                            <Stack spacing={2.25}>
                                <Box
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                                        gap: 1.75,
                                    }}
                                >
                                    <TextField
                                        label="Unit Title"
                                        value={draftUnit.title}
                                        onChange={(e) => updateDraftUnit({ title: e.target.value })}
                                        size="small"
                                        fullWidth
                                    />
                                    <TextField
                                        label="Unit Tagline"
                                        value={draftUnit.tagline || ''}
                                        onChange={(e) => updateDraftUnit({ tagline: e.target.value })}
                                        size="small"
                                        fullWidth
                                    />
                                </Box>

                                <TextField
                                    label="Focus Description"
                                    value={draftUnit.focusDescription || ''}
                                    onChange={(e) => updateDraftUnit({ focusDescription: e.target.value })}
                                    size="small"
                                    multiline
                                    minRows={2}
                                    fullWidth
                                />

                                <Stack
                                    direction={{ xs: 'column', md: 'row' }}
                                    spacing={2}
                                    alignItems={{ md: 'center' }}
                                    justifyContent="space-between"
                                >
                                    {/* Accent Color Picker */}
                                    <Box>
                                        <Typography
                                            variant="caption"
                                            sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.75 }}
                                        >
                                            Unit Accent Color
                                        </Typography>
                                        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                                            {ACCENT_PALETTE.map((hex) => {
                                                const active = draftUnit.accentColor === hex;
                                                return (
                                                    <Box
                                                        key={hex}
                                                        onClick={() => updateDraftUnit({ accentColor: hex })}
                                                        sx={{
                                                            width: 24,
                                                            height: 24,
                                                            borderRadius: '50%',
                                                            bgcolor: hex,
                                                            cursor: 'pointer',
                                                            border: active ? '2.5px solid #0f172a' : '2px solid transparent',
                                                            outline: active ? `2px solid ${alpha(hex, 0.35)}` : 'none',
                                                        }}
                                                    />
                                                );
                                            })}
                                        </Stack>
                                    </Box>

                                    {/* Visibility & Access Toggles */}
                                    <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                                        <FormControlLabel
                                            control={
                                                <Switch
                                                    checked={draftUnit.enabled}
                                                    onChange={(e) => updateDraftUnit({ enabled: e.target.checked })}
                                                />
                                            }
                                            label={
                                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                                    Visible to Players
                                                </Typography>
                                            }
                                        />
                                        <FormControlLabel
                                            control={
                                                <Switch
                                                    checked={draftUnit.isPro}
                                                    onChange={(e) => updateDraftUnit({ isPro: e.target.checked })}
                                                />
                                            }
                                            label={
                                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                                    Premium Required
                                                </Typography>
                                            }
                                        />
                                    </Stack>
                                </Stack>

                                <Divider />

                                {/* Allowed Task Types Selector */}
                                <Box>
                                    <Typography
                                        variant="subtitle2"
                                        sx={{ fontWeight: 800, color: 'text.primary', mb: 0.4 }}
                                    >
                                        Included Task Types for Unit {draftUnit.unitIndex + 1}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1.5 }}>
                                        Toggle which task types are enabled in this unit (puzzles, quizzes, move
                                        recognition, theory, practice games, review).
                                    </Typography>

                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns: {
                                                xs: '1fr',
                                                sm: 'repeat(2, minmax(0, 1fr))',
                                                md: 'repeat(3, minmax(0, 1fr))',
                                            },
                                            gap: 1.25,
                                        }}
                                    >
                                        {ALL_OPENING_TASK_TYPES.map((type) => {
                                            const meta = OPENING_TASK_TYPE_META[type];
                                            const active = draftUnit.allowedTaskTypes.includes(type);
                                            return (
                                                <Box
                                                    key={type}
                                                    onClick={() => toggleAllowedTaskType(type)}
                                                    sx={{
                                                        p: 1.35,
                                                        borderRadius: 2.25,
                                                        cursor: 'pointer',
                                                        border: '1px solid',
                                                        borderColor: active
                                                            ? alpha(meta.accent, 0.45)
                                                            : 'divider',
                                                        bgcolor: active
                                                            ? alpha(meta.accent, 0.08)
                                                            : 'background.neutral',
                                                        transition: 'all 130ms ease',
                                                    }}
                                                >
                                                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                                                        <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
                                                            <Box
                                                                sx={{
                                                                    width: 28,
                                                                    height: 28,
                                                                    borderRadius: 1.5,
                                                                    bgcolor: active
                                                                        ? meta.accent
                                                                        : alpha('#64748b', 0.16),
                                                                    color: active ? '#ffffff' : 'text.secondary',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    flexShrink: 0,
                                                                }}
                                                            >
                                                                {getTaskTypeIcon(type, 16)}
                                                            </Box>
                                                            <Typography
                                                                variant="caption"
                                                                noWrap
                                                                sx={{ fontWeight: 800, color: 'text.primary' }}
                                                            >
                                                                {meta.label}
                                                            </Typography>
                                                        </Stack>
                                                        {active && (
                                                            <CheckCircleRoundedIcon
                                                                sx={{ fontSize: 16, color: meta.accent, flexShrink: 0 }}
                                                            />
                                                        )}
                                                    </Stack>
                                                </Box>
                                            );
                                        })}
                                    </Box>
                                </Box>
                            </Stack>
                        </Card>

                        {/* Unit Tasks List Card */}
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
                                direction={{ xs: 'column', md: 'row' }}
                                alignItems={{ xs: 'flex-start', md: 'center' }}
                                justifyContent="space-between"
                                spacing={1.5}
                                mb={2}
                            >
                                <Box>
                                    <Stack direction="row" alignItems="center" spacing={1}>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                            Unit Tasks ({draftUnit.tasks.length})
                                        </Typography>
                                        <Chip
                                            size="small"
                                            label={draftUnit.tasksCustomized ? 'Custom Tasks Active' : 'Using Default Book'}
                                            sx={{
                                                height: 22,
                                                fontSize: '0.68rem',
                                                fontWeight: 800,
                                                bgcolor: draftUnit.tasksCustomized
                                                    ? alpha(PREMIUM_ORANGE, 0.14)
                                                    : 'background.neutral',
                                                color: draftUnit.tasksCustomized
                                                    ? PREMIUM_ORANGE
                                                    : 'text.secondary',
                                            }}
                                        />
                                    </Stack>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        The Player View renders these tasks in exact order on the learning path.
                                    </Typography>
                                </Box>

                                <Button
                                    size="small"
                                    variant="outlined"
                                    startIcon={<AutoStoriesOutlinedIcon fontSize="small" />}
                                    onClick={handleLoadDefaultBookTasks}
                                    sx={{
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        borderColor: 'divider',
                                        color: 'text.primary',
                                    }}
                                >
                                    Load Default Book Tasks
                                </Button>
                            </Stack>

                            {/* Quick Add Task Bar */}
                            <Box
                                sx={{
                                    p: 1.5,
                                    mb: 2.25,
                                    borderRadius: 2.5,
                                    bgcolor: 'background.neutral',
                                    border: '1px solid var(--palette-divider)',
                                }}
                            >
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 800,
                                        color: 'text.secondary',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em',
                                        display: 'block',
                                        mb: 1,
                                    }}
                                >
                                    Add New Task to Unit {draftUnit.unitIndex + 1}
                                </Typography>
                                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                    {allowedTypes.map((type) => {
                                        const meta = OPENING_TASK_TYPE_META[type];
                                        return (
                                            <Button
                                                key={type}
                                                size="small"
                                                variant="outlined"
                                                startIcon={<AddRoundedIcon sx={{ fontSize: 16 }} />}
                                                onClick={() => openNewTaskDialog(type)}
                                                sx={{
                                                    borderRadius: 2,
                                                    textTransform: 'none',
                                                    fontWeight: 700,
                                                    fontSize: '0.78rem',
                                                    bgcolor: 'background.paper',
                                                    borderColor: alpha(meta.accent, 0.4),
                                                    color: meta.accent,
                                                    '&:hover': {
                                                        borderColor: meta.accent,
                                                        bgcolor: alpha(meta.accent, 0.08),
                                                    },
                                                }}
                                            >
                                                {meta.shortLabel}
                                            </Button>
                                        );
                                    })}
                                </Stack>
                            </Box>

                            {/* Task Items List */}
                            {draftUnit.tasks.length === 0 ? (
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
                                        {draftUnit.tasksCustomized
                                            ? 'No tasks configured in this unit yet'
                                            : 'Currently using default Opening Book tasks in Player View'}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}>
                                        Click any &ldquo;+ Add&rdquo; button above or &ldquo;Load Default Book Tasks&rdquo; to
                                        customize this unit&apos;s exact tasks.
                                    </Typography>
                                </Box>
                            ) : (
                                <Stack spacing={1.25}>
                                    {draftUnit.tasks.map((task, idx) => {
                                        const meta = OPENING_TASK_TYPE_META[task.taskType];
                                        return (
                                            <Box
                                                key={`${task.taskKey}-${idx}`}
                                                sx={{
                                                    p: 1.5,
                                                    borderRadius: 2.5,
                                                    bgcolor: 'background.neutral',
                                                    border: '1px solid var(--palette-divider)',
                                                    opacity: task.enabled ? 1 : 0.58,
                                                }}
                                            >
                                                <Stack
                                                    direction={{ xs: 'column', sm: 'row' }}
                                                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                                                    justifyContent="space-between"
                                                    spacing={1.25}
                                                >
                                                    <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
                                                        <Box
                                                            sx={{
                                                                width: 28,
                                                                height: 28,
                                                                borderRadius: 1.5,
                                                                bgcolor: 'background.paper',
                                                                border: '1px solid var(--palette-divider)',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                fontWeight: 800,
                                                                fontSize: '0.75rem',
                                                                color: 'text.secondary',
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            {idx + 1}
                                                        </Box>

                                                        <Box
                                                            sx={{
                                                                width: 34,
                                                                height: 34,
                                                                borderRadius: 2,
                                                                bgcolor: alpha(meta.accent, 0.14),
                                                                color: meta.accent,
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            {getTaskTypeIcon(task.taskType, 18)}
                                                        </Box>

                                                        <Box sx={{ minWidth: 0 }}>
                                                            <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                                                                <Typography
                                                                    variant="subtitle2"
                                                                    noWrap
                                                                    sx={{ fontWeight: 800, color: 'text.primary' }}
                                                                >
                                                                    {task.title}
                                                                </Typography>
                                                                <Chip
                                                                    size="small"
                                                                    label={meta.shortLabel}
                                                                    sx={{
                                                                        height: 20,
                                                                        fontSize: '0.64rem',
                                                                        fontWeight: 800,
                                                                        bgcolor: alpha(meta.accent, 0.14),
                                                                        color: meta.accent,
                                                                    }}
                                                                />
                                                                <Chip
                                                                    size="small"
                                                                    label={`+${task.xpReward} XP`}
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
                                                                sx={{ color: 'text.secondary', display: 'block', mt: 0.2 }}
                                                            >
                                                                {task.taskType === 'QUIZ'
                                                                    ? task.quizQuestion || task.subtitle
                                                                    : task.taskType === 'PUZZLE'
                                                                      ? `Solution: ${task.solutionSan || '—'} · ${task.instruction || task.subtitle}`
                                                                      : task.moves.length > 0
                                                                        ? `${task.moves.slice(0, 8).join(' ')}${task.moves.length > 8 ? '…' : ''}`
                                                                        : task.subtitle}
                                                            </Typography>
                                                        </Box>
                                                    </Stack>

                                                    <Stack direction="row" spacing={0.25} alignItems="center" sx={{ flexShrink: 0 }}>
                                                        <Tooltip title={task.enabled ? 'Disable task' : 'Enable task'}>
                                                            <Switch
                                                                size="small"
                                                                checked={task.enabled}
                                                                onChange={() => toggleTaskEnabled(idx)}
                                                            />
                                                        </Tooltip>
                                                        <Tooltip title="Move up">
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    disabled={idx === 0}
                                                                    onClick={() => moveTask(idx, -1)}
                                                                >
                                                                    <ArrowUpwardRoundedIcon sx={{ fontSize: 16 }} />
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>
                                                        <Tooltip title="Move down">
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    disabled={idx === draftUnit.tasks.length - 1}
                                                                    onClick={() => moveTask(idx, 1)}
                                                                >
                                                                    <ArrowDownwardRoundedIcon sx={{ fontSize: 16 }} />
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>
                                                        <Tooltip title="Edit task">
                                                            <IconButton size="small" onClick={() => openEditTaskDialog(idx)}>
                                                                <EditOutlinedIcon sx={{ fontSize: 17 }} />
                                                            </IconButton>
                                                        </Tooltip>
                                                        <Tooltip title="Duplicate task">
                                                            <IconButton size="small" onClick={() => duplicateTask(idx)}>
                                                                <ContentCopyRoundedIcon sx={{ fontSize: 15 }} />
                                                            </IconButton>
                                                        </Tooltip>
                                                        <Tooltip title="Delete task">
                                                            <IconButton
                                                                size="small"
                                                                color="error"
                                                                onClick={() => deleteTask(idx)}
                                                            >
                                                                <DeleteOutlineRoundedIcon sx={{ fontSize: 17 }} />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </Stack>
                                                </Stack>
                                            </Box>
                                        );
                                    })}
                                </Stack>
                            )}
                        </Card>
                    </Stack>
                </Box>
            </Stack>

            {/* Task Editor Dialog */}
            <Dialog
                open={taskDialogOpen}
                onClose={() => setTaskDialogOpen(false)}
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
                    {editingTaskIdx !== null ? 'Edit Unit Task' : 'Add Task to Unit'}
                </DialogTitle>
                <DialogContent dividers>
                    {taskForm && (
                        <Stack spacing={2.25} sx={{ pt: 0.5 }}>
                            {/* Top Row: Board Preview + Core Fields */}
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
                                        fen={taskBoardPreviewFen}
                                        size={148}
                                        orientation={opening.recommendedFor === 'b' ? 'b' : 'w'}
                                    />
                                </Box>

                                <Stack spacing={1.5} sx={{ flex: 1, width: '100%' }}>
                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns: { xs: '1fr', sm: '1fr 120px' },
                                            gap: 1.5,
                                        }}
                                    >
                                        <TextField
                                            select
                                            label="Task Type"
                                            value={taskForm.taskType}
                                            onChange={(e) => {
                                                const nextType = e.target.value as OpeningTaskType;
                                                setTaskForm((prev) =>
                                                    prev
                                                        ? {
                                                              ...prev,
                                                              taskType: nextType,
                                                              quizOptions:
                                                                  nextType === 'QUIZ' &&
                                                                  (!prev.quizOptions || prev.quizOptions.length < 2)
                                                                      ? ['Option A', 'Option B', 'Option C', 'Option D']
                                                                      : prev.quizOptions,
                                                              correctOptionIndex:
                                                                  nextType === 'QUIZ'
                                                                      ? prev.correctOptionIndex ?? 0
                                                                      : prev.correctOptionIndex,
                                                              fen:
                                                                  (nextType === 'PUZZLE' || nextType === 'QUIZ') &&
                                                                  !prev.fen
                                                                      ? opening.previewFen || INITIAL_FEN
                                                                      : prev.fen,
                                                          }
                                                        : prev
                                                );
                                            }}
                                            size="small"
                                        >
                                            {ALL_OPENING_TASK_TYPES.map((t) => (
                                                <MenuItem key={t} value={t}>
                                                    {OPENING_TASK_TYPE_META[t].label}
                                                </MenuItem>
                                            ))}
                                        </TextField>

                                        <TextField
                                            label="XP Reward"
                                            type="number"
                                            value={taskForm.xpReward}
                                            onChange={(e) =>
                                                setTaskForm({
                                                    ...taskForm,
                                                    xpReward: Math.max(5, Number(e.target.value) || 15),
                                                })
                                            }
                                            size="small"
                                        />
                                    </Box>

                                    <TextField
                                        label="Task Title"
                                        value={taskForm.title}
                                        onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                                        size="small"
                                        fullWidth
                                        required
                                    />

                                    <TextField
                                        label="Subtitle / Description"
                                        value={taskForm.subtitle || ''}
                                        onChange={(e) => setTaskForm({ ...taskForm, subtitle: e.target.value })}
                                        size="small"
                                        fullWidth
                                    />
                                </Stack>
                            </Stack>

                            <Divider />

                            {/* Task-Type Specific Config */}
                            {taskForm.taskType === 'PUZZLE' ? (
                                <Stack spacing={1.75}>
                                    <TextField
                                        label="Helper: Build FEN from SAN Moves (Optional)"
                                        value={fenHelperMoves}
                                        onChange={(e) => {
                                            const raw = e.target.value;
                                            setFenHelperMoves(raw);
                                            const parsed = parseMovesString(raw);
                                            if (parsed.length > 0) {
                                                const check = validateAndPreviewMoves(parsed);
                                                if (!check.error) {
                                                    setTaskForm((prev) => (prev ? { ...prev, fen: check.fen } : prev));
                                                }
                                            }
                                        }}
                                        placeholder="e.g. e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5"
                                        size="small"
                                        fullWidth
                                        helperText="Type opening moves here to auto-generate the exact puzzle FEN below."
                                    />
                                    <TextField
                                        label="Puzzle Position (FEN)"
                                        value={taskForm.fen || ''}
                                        onChange={(e) => setTaskForm({ ...taskForm, fen: e.target.value })}
                                        size="small"
                                        fullWidth
                                        required
                                    />
                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns: { xs: '1fr', sm: '200px 1fr' },
                                            gap: 1.5,
                                        }}
                                    >
                                        <TextField
                                            label="Solution Move (SAN)"
                                            value={taskForm.solutionSan || ''}
                                            onChange={(e) =>
                                                setTaskForm({ ...taskForm, solutionSan: e.target.value })
                                            }
                                            placeholder="e.g. Nxf7"
                                            size="small"
                                            required
                                        />
                                        <TextField
                                            label="Prompt Instruction"
                                            value={taskForm.instruction || ''}
                                            onChange={(e) =>
                                                setTaskForm({ ...taskForm, instruction: e.target.value })
                                            }
                                            placeholder="Find the sharpest tactical strike!"
                                            size="small"
                                        />
                                    </Box>
                                    {taskPuzzleValidation && (
                                        <Alert
                                            severity={taskPuzzleValidation.valid ? 'success' : 'warning'}
                                            sx={{ borderRadius: 2, py: 0.25 }}
                                        >
                                            {taskPuzzleValidation.valid
                                                ? `Valid legal move (${taskForm.solutionSan} → ${taskPuzzleValidation.uci})`
                                                : taskPuzzleValidation.error}
                                        </Alert>
                                    )}
                                    <TextField
                                        label="Hint"
                                        value={taskForm.hint || ''}
                                        onChange={(e) => setTaskForm({ ...taskForm, hint: e.target.value })}
                                        size="small"
                                        fullWidth
                                    />
                                    <TextField
                                        label="Solution Explanation"
                                        value={taskForm.explanation || ''}
                                        onChange={(e) =>
                                            setTaskForm({ ...taskForm, explanation: e.target.value })
                                        }
                                        size="small"
                                        multiline
                                        minRows={2}
                                        fullWidth
                                    />
                                </Stack>
                            ) : taskForm.taskType === 'QUIZ' ? (
                                <Stack spacing={1.75}>
                                    <TextField
                                        label="Helper: Build Board Position from SAN Moves (Optional)"
                                        value={fenHelperMoves}
                                        onChange={(e) => {
                                            const raw = e.target.value;
                                            setFenHelperMoves(raw);
                                            const parsed = parseMovesString(raw);
                                            if (parsed.length > 0) {
                                                const check = validateAndPreviewMoves(parsed);
                                                if (!check.error) {
                                                    setTaskForm((prev) => (prev ? { ...prev, fen: check.fen } : prev));
                                                }
                                            }
                                        }}
                                        placeholder="e.g. e4 c5 Nf3 d6 d4 cxd4 Nxd4"
                                        size="small"
                                        fullWidth
                                    />
                                    <TextField
                                        label="Board Position FEN (Optional)"
                                        value={taskForm.fen || ''}
                                        onChange={(e) => setTaskForm({ ...taskForm, fen: e.target.value })}
                                        size="small"
                                        fullWidth
                                    />
                                    <TextField
                                        label="Quiz Question"
                                        value={taskForm.quizQuestion || ''}
                                        onChange={(e) =>
                                            setTaskForm({ ...taskForm, quizQuestion: e.target.value })
                                        }
                                        size="small"
                                        multiline
                                        minRows={2}
                                        fullWidth
                                        required
                                    />
                                    <Box>
                                        <Typography
                                            variant="caption"
                                            sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 1 }}
                                        >
                                            Answer Choices (Select the radio button for the correct answer)
                                        </Typography>
                                        <Stack spacing={1}>
                                            {[0, 1, 2, 3].map((optIdx) => {
                                                const options = taskForm.quizOptions ?? ['', '', '', ''];
                                                const val = options[optIdx] ?? '';
                                                return (
                                                    <Stack key={optIdx} direction="row" spacing={1} alignItems="center">
                                                        <Radio
                                                            size="small"
                                                            checked={(taskForm.correctOptionIndex ?? 0) === optIdx}
                                                            onChange={() =>
                                                                setTaskForm({ ...taskForm, correctOptionIndex: optIdx })
                                                            }
                                                        />
                                                        <TextField
                                                            size="small"
                                                            fullWidth
                                                            placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                                                            value={val}
                                                            onChange={(e) => {
                                                                const next = [...options];
                                                                while (next.length < 4) next.push('');
                                                                next[optIdx] = e.target.value;
                                                                setTaskForm({ ...taskForm, quizOptions: next });
                                                            }}
                                                        />
                                                    </Stack>
                                                );
                                            })}
                                        </Stack>
                                    </Box>
                                    <TextField
                                        label="Answer Explanation"
                                        value={taskForm.explanation || ''}
                                        onChange={(e) =>
                                            setTaskForm({ ...taskForm, explanation: e.target.value })
                                        }
                                        size="small"
                                        multiline
                                        minRows={2}
                                        fullWidth
                                    />
                                </Stack>
                            ) : (
                                <Stack spacing={1.75}>
                                    {bookVariations.length > 0 && (
                                        <TextField
                                            select
                                            label="Quick-Fill from Opening Book Variation"
                                            value=""
                                            onChange={(e) => {
                                                const chosen = bookVariations[Number(e.target.value)];
                                                if (!chosen) return;
                                                setMovesText(chosen.moves.join(' '));
                                                setTaskForm((prev) =>
                                                    prev
                                                        ? {
                                                              ...prev,
                                                              title: chosen.name,
                                                              subtitle: chosen.subtitle,
                                                              keyIdea: chosen.keyIdea || prev.keyIdea,
                                                              eco: chosen.eco || prev.eco,
                                                              moves: [...chosen.moves],
                                                              startPly: chosen.startPly ?? null,
                                                              endPly: chosen.endPly ?? null,
                                                          }
                                                        : prev
                                                );
                                            }}
                                            size="small"
                                            fullWidth
                                        >
                                            {bookVariations.map((v, vIdx) => (
                                                <MenuItem key={`${v.name}-${vIdx}`} value={String(vIdx)}>
                                                    {v.name} {v.eco ? `(${v.eco})` : ''}
                                                </MenuItem>
                                            ))}
                                        </TextField>
                                    )}

                                    <TextField
                                        label="SAN Move Sequence"
                                        value={movesText}
                                        onChange={(e) => setMovesText(e.target.value)}
                                        placeholder="e.g. e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+"
                                        size="small"
                                        multiline
                                        minRows={2}
                                        fullWidth
                                        required
                                    />

                                    {taskMovesValidation.error ? (
                                        <Alert severity="warning" sx={{ borderRadius: 2, py: 0.25 }}>
                                            {taskMovesValidation.error}
                                        </Alert>
                                    ) : (
                                        taskMovesValidation.validCount > 0 && (
                                            <Alert severity="success" sx={{ borderRadius: 2, py: 0.25 }}>
                                                {taskMovesValidation.validCount} legal half-moves validated.
                                            </Alert>
                                        )
                                    )}

                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' },
                                            gap: 1.5,
                                        }}
                                    >
                                        <TextField
                                            label="ECO Code"
                                            value={taskForm.eco || ''}
                                            onChange={(e) => setTaskForm({ ...taskForm, eco: e.target.value })}
                                            placeholder="e.g. C54"
                                            size="small"
                                        />
                                        <TextField
                                            label="Start Ply (Optional)"
                                            type="number"
                                            value={taskForm.startPly ?? ''}
                                            onChange={(e) =>
                                                setTaskForm({
                                                    ...taskForm,
                                                    startPly:
                                                        e.target.value === '' ? null : Math.max(0, Number(e.target.value)),
                                                })
                                            }
                                            size="small"
                                        />
                                        <TextField
                                            label="End Ply (Optional)"
                                            type="number"
                                            value={taskForm.endPly ?? ''}
                                            onChange={(e) =>
                                                setTaskForm({
                                                    ...taskForm,
                                                    endPly:
                                                        e.target.value === '' ? null : Math.max(0, Number(e.target.value)),
                                                })
                                            }
                                            size="small"
                                        />
                                    </Box>

                                    <TextField
                                        label="Coaching Key Idea"
                                        value={taskForm.keyIdea || ''}
                                        onChange={(e) => setTaskForm({ ...taskForm, keyIdea: e.target.value })}
                                        placeholder="Concise coaching takeaway shown to players…"
                                        size="small"
                                        multiline
                                        minRows={2}
                                        fullWidth
                                    />
                                </Stack>
                            )}
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2 }}>
                    <Button
                        onClick={() => setTaskDialogOpen(false)}
                        sx={{ textTransform: 'none', fontWeight: 700, color: 'text.secondary' }}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleCommitTaskForm}
                        sx={{
                            textTransform: 'none',
                            fontWeight: 700,
                            borderRadius: 2,
                            bgcolor: BRAND_BLUE,
                            boxShadow: 'none',
                            '&:hover': { bgcolor: '#124578', boxShadow: 'none' },
                        }}
                    >
                        {editingTaskIdx !== null ? 'Update Task' : 'Add Task'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Opening Settings Dialog */}
            <Dialog
                open={settingsOpen}
                onClose={() => !savingSettings && setSettingsOpen(false)}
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
                <DialogTitle sx={{ fontWeight: 800 }}>Opening Settings</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={2} sx={{ pt: 0.5 }}>
                        <TextField
                            label="Opening Name"
                            value={metaName}
                            onChange={(e) => setMetaName(e.target.value)}
                            size="small"
                            fullWidth
                        />
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
                            <TextField
                                label="ECO Code Range"
                                value={metaEco}
                                onChange={(e) => setMetaEco(e.target.value)}
                                size="small"
                            />
                            <TextField
                                select
                                label="Platform Source"
                                value={metaSource}
                                onChange={(e) => setMetaSource(e.target.value as OpeningSourcePlatform)}
                                size="small"
                            >
                                <MenuItem value="CHESS_COM_AND_LICHESS">Chess.com &amp; Lichess</MenuItem>
                                <MenuItem value="CHESS_COM">Chess.com Only</MenuItem>
                                <MenuItem value="LICHESS">Lichess Only</MenuItem>
                            </TextField>
                            <TextField
                                select
                                label="Category"
                                value={metaCategory}
                                onChange={(e) => setMetaCategory(e.target.value)}
                                size="small"
                            >
                                {MCO_CATEGORIES.map((c) => (
                                    <MenuItem key={c.id} value={c.id}>
                                        {c.title}
                                    </MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                select
                                label="Recommended Side"
                                value={metaRecommendedFor}
                                onChange={(e) => setMetaRecommendedFor(e.target.value)}
                                size="small"
                            >
                                <MenuItem value="both">Both White &amp; Black</MenuItem>
                                <MenuItem value="w">White</MenuItem>
                                <MenuItem value="b">Black</MenuItem>
                            </TextField>
                        </Box>
                        <TextField
                            label="Signature Moves (SAN)"
                            value={metaMoves}
                            onChange={(e) => setMetaMoves(e.target.value)}
                            size="small"
                            fullWidth
                        />
                        <TextField
                            label="Summary"
                            value={metaSummary}
                            onChange={(e) => setMetaSummary(e.target.value)}
                            size="small"
                            multiline
                            minRows={2}
                            fullWidth
                        />
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={metaPublished}
                                    onChange={(e) => setMetaPublished(e.target.checked)}
                                />
                            }
                            label="Published to Player View"
                        />
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
                    <Button
                        color="error"
                        onClick={() => void handleDeleteOpening()}
                        disabled={savingSettings}
                        sx={{ textTransform: 'none', fontWeight: 700 }}
                    >
                        Delete Opening
                    </Button>
                    <Stack direction="row" spacing={1}>
                        <Button
                            onClick={() => setSettingsOpen(false)}
                            disabled={savingSettings}
                            sx={{ textTransform: 'none', fontWeight: 700, color: 'text.secondary' }}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="contained"
                            onClick={() => void handleSaveSettings()}
                            disabled={savingSettings}
                            sx={{
                                textTransform: 'none',
                                fontWeight: 700,
                                borderRadius: 2,
                                bgcolor: BRAND_BLUE,
                                boxShadow: 'none',
                                '&:hover': { bgcolor: '#124578', boxShadow: 'none' },
                            }}
                        >
                            {savingSettings ? 'Saving…' : 'Save Settings'}
                        </Button>
                    </Stack>
                </DialogActions>
            </Dialog>
        </DashboardContent>
    );
}
