import { useMemo, useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import FirstPageRoundedIcon from '@mui/icons-material/FirstPageRounded';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import SwapVertRoundedIcon from '@mui/icons-material/SwapVertRounded';

import {
    ChessBoard,
    type BoardArrow,
    ChessSoundToggle,
} from 'src/components/chess-board';
import { parseFen, type PieceColor } from 'src/utils/chess-engine';
import {
    translateSide,
    translateOpeningName,
    translateMcoEvalLabel,
} from 'src/utils/chess-i18n';
import { playChessSound } from 'src/utils/chess-sounds';
import { useTranslation } from 'src/assets/languages/useTranslation';
import {
    getMcoEvalLabel,
    type McoEvalSymbol,
    buildOpeningBookTree,
    getOpeningBookFamily,
    type RepertoireVariation,
} from 'src/utils/opening-repertoire-book';
import { useTranslatedMap } from 'src/utils/use-translated-text';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const SUCCESS_GREEN = '#059669';
const PURPLE_ACCENT = '#7c3aed';

export function getEvalBadgeColors(symbol?: McoEvalSymbol): { bg: string; color: string; border: string } {
    switch (symbol) {
        case '⩲':
        case '±':
            return { bg: 'rgba(16, 185, 129, 0.14)', color: '#10b981', border: 'rgba(16, 185, 129, 0.35)' };
        case '∞':
        case '⩲/∞':
            return { bg: 'rgba(234, 88, 12, 0.14)', color: '#ea580c', border: 'rgba(234, 88, 12, 0.35)' };
        case '⩱':
        case '∓':
            return { bg: 'rgba(239, 68, 68, 0.14)', color: '#ef4444', border: 'rgba(239, 68, 68, 0.35)' };
        default:
            return { bg: 'background.neutral', color: 'text.secondary', border: 'var(--palette-divider)' };
    }
}

function formatMoveSequence(moves: string[], maxPlies = 12): string {
    const slice = moves.slice(0, maxPlies);
    const parts: string[] = [];
    for (let i = 0; i < slice.length; i += 2) {
        const moveNum = Math.floor(i / 2) + 1;
        const w = slice[i];
        const b = slice[i + 1];
        parts.push(b ? `${moveNum}.${w} ${b}` : `${moveNum}.${w}`);
    }
    return moves.length > maxPlies ? `${parts.join(' ')} …` : parts.join(' ');
}

export interface OpeningBookExplorerProps {
    openingName: string;
    color: PieceColor;
    bookLines: RepertoireVariation[];
    onTrainVariation?: (variationName: string, lineIndex: number) => void;
}

export function OpeningBookExplorer({
    openingName,
    color,
    bookLines,
    onTrainVariation,
}: OpeningBookExplorerProps) {
    const { t, lang } = useTranslation();
    const [currentMoves, setCurrentMoves] = useState<string[]>([]);
    const [flipped, setFlipped] = useState(false);
    const [search, setSearch] = useState('');
    const family = useMemo(() => getOpeningBookFamily(openingName), [openingName]);
    const localizedOpeningName = translateOpeningName(openingName, lang);

    const translatableBookTexts = useMemo(() => {
        const list: Array<string | null | undefined> = [];
        for (const line of bookLines) {
            list.push(line.name, line.subtitle, line.keyIdea, line.style);
        }
        return list;
    }, [bookLines]);
    const tBook = useTranslatedMap(translatableBookTexts);

    // Start at the common root prefix (up to 4 plies) so the board opens right into the opening's signature position
    const commonPrefix = useMemo(() => {
        if (bookLines.length === 0) return [];
        const first = bookLines[0].moves;
        const prefix: string[] = [];
        for (let i = 0; i < Math.min(4, first.length); i += 1) {
            const candidate = first[i];
            if (bookLines.every((l) => l.moves[i] === candidate)) {
                prefix.push(candidate);
            } else {
                break;
            }
        }
        return prefix;
    }, [bookLines]);

    useEffect(() => {
        setCurrentMoves(commonPrefix);
        setFlipped(false);
    }, [openingName, commonPrefix]);

    const tree = useMemo(
        () => buildOpeningBookTree(bookLines, currentMoves),
        [bookLines, currentMoves]
    );

    const position = useMemo(() => parseFen(tree.fen), [tree.fen]);
    const orientation: PieceColor = flipped ? (color === 'w' ? 'b' : 'w') : color;

    const candidateArrows: BoardArrow[] = useMemo(
        () =>
            tree.nextMoves.slice(0, 3).map((m, idx) => ({
                from: m.from,
                to: m.to,
                color: idx === 0 ? 'green' : 'blue',
            })),
        [tree.nextMoves]
    );

    const handleAdvanceSan = (san: string) => {
        setCurrentMoves((prev) => [...prev, san]);
        playChessSound(san.includes('x') ? 'capture' : san.includes('+') ? 'check' : 'move');
    };

    const handleBoardMove = (uci: string) => {
        const match = tree.nextMoves.find((m) => m.uci.slice(0, 4) === uci.slice(0, 4));
        if (match) {
            handleAdvanceSan(match.san);
        } else {
            playChessSound('illegal');
        }
    };

    const handleLoadVariation = (variation: RepertoireVariation) => {
        const stopPly = Math.min(variation.moves.length, Math.max(8, (variation.startPly ?? 0) + 6));
        setCurrentMoves(variation.moves.slice(0, stopPly));
        playChessSound('move');
    };

    const filteredLines = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return bookLines.map((line, index) => ({ line, index }));
        return bookLines
            .map((line, index) => ({ line, index }))
            .filter(
                ({ line }) =>
                    line.name.toLowerCase().includes(q) ||
                    line.subtitle.toLowerCase().includes(q) ||
                    (line.eco ?? '').toLowerCase().includes(q) ||
                    (line.keyIdea ?? '').toLowerCase().includes(q) ||
                    line.moves.join(' ').toLowerCase().includes(q)
            );
    }, [bookLines, search]);

    const activeLeadLine = tree.matchingLines[0]?.line ?? null;
    const currentMoveNum = Math.floor(currentMoves.length / 2) + 1;
    const isWhiteToMove = currentMoves.length % 2 === 0;

    return (
        <Stack spacing={2.5}>
            {/* Interactive Board + Candidate Book Moves Explorer */}
            <Paper
                elevation={0}
                sx={{
                    p: { xs: 2, sm: 2.5 },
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
                    spacing={1}
                    mb={2}
                    flexWrap="wrap"
                    useFlexGap
                >
                    <Stack direction="row" alignItems="center" spacing={1}>
                        <AutoStoriesOutlinedIcon sx={{ fontSize: 20, color: BRAND_BLUE }} />
                        <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}>
                                {t('openingBook.interactiveOpeningBookExplorer')}
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                {family?.mcoRef && family?.bcoRef
                                    ? `${family.mcoRef} · ${family.bcoRef}`
                                    : t('openingBook.clickCandidateBookMovesOr')}
                            </Typography>
                        </Box>
                    </Stack>

                    <Stack direction="row" alignItems="center" spacing={0.75}>
                        <ChessSoundToggle />
                        <Tooltip title={t('openingBook.flipBoard')}>
                            <IconButton
                                size="small"
                                onClick={() => setFlipped((f) => !f)}
                                sx={{ border: '1px solid var(--palette-divider)', bgcolor: 'background.neutral' }}
                            >
                                <SwapVertRoundedIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    </Stack>
                </Stack>

                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', md: 'minmax(280px, 390px) minmax(0, 1fr)' },
                        gap: 2.5,
                        alignItems: 'start',
                    }}
                >
                    {/* Left: Interactive Chessboard + Navigation */}
                    <Stack spacing={1.25}>
                        <ChessBoard
                            position={position}
                            orientation={orientation}
                            interactive={tree.nextMoves.length > 0}
                            onMove={handleBoardMove}
                            lastMove={tree.lastMove}
                            arrows={candidateArrows}
                            boardTheme="walnut"
                        />

                        {/* Move Breadcrumb & Step Controls */}
                        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                            <Stack direction="row" spacing={0.5}>
                                <Tooltip title={t('openingBook.resetToOpeningStart')}>
                                    <span>
                                        <IconButton
                                            size="small"
                                            disabled={currentMoves.length === 0}
                                            onClick={() => setCurrentMoves([])}
                                            sx={{ border: '1px solid var(--palette-divider)', bgcolor: 'background.neutral' }}
                                        >
                                            <FirstPageRoundedIcon fontSize="small" />
                                        </IconButton>
                                    </span>
                                </Tooltip>
                                <Tooltip title={t('openingBook.stepBack')}>
                                    <span>
                                        <IconButton
                                            size="small"
                                            disabled={currentMoves.length === 0}
                                            onClick={() => setCurrentMoves((prev) => prev.slice(0, -1))}
                                            sx={{ border: '1px solid var(--palette-divider)', bgcolor: 'background.neutral' }}
                                        >
                                            <ChevronLeftRoundedIcon fontSize="small" />
                                        </IconButton>
                                    </span>
                                </Tooltip>
                            </Stack>

                            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                {t(
                                        tree.matchingLines.length === 1
                                            ? 'openingBook.linesMatchSingle'
                                            : 'openingBook.linesMatchPlural',
                                        {
                                            count: tree.matchingLines.length,
                                            move: currentMoveNum,
                                            side: translateSide(isWhiteToMove ? 'w' : 'b', lang),
                                        }
                                    )}
                            </Typography>
                        </Stack>

                        {/* Clickable Move Path Trail */}
                        {currentMoves.length > 0 && (
                            <Box
                                sx={{
                                    p: 1,
                                    borderRadius: 2,
                                    bgcolor: 'background.neutral',
                                    border: '1px solid var(--palette-divider)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: 0.5,
                                }}
                            >
                                {currentMoves.map((san, idx) => {
                                    const num = Math.floor(idx / 2) + 1;
                                    const label = idx % 2 === 0 ? `${num}.${san}` : san;
                                    const isLast = idx === currentMoves.length - 1;
                                    return (
                                        <Chip
                                            key={`${idx}-${san}`}
                                            size="small"
                                            label={label}
                                            onClick={() => setCurrentMoves(currentMoves.slice(0, idx + 1))}
                                            sx={{
                                                height: 22,
                                                fontSize: '0.72rem',
                                                fontWeight: isLast ? 800 : 600,
                                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                bgcolor: isLast ? BRAND_BLUE : 'background.paper',
                                                color: isLast ? '#ffffff' : 'text.secondary',
                                                border: '1px solid',
                                                borderColor: isLast ? BRAND_BLUE : 'divider',
                                                cursor: 'pointer',
                                            }}
                                        />
                                    );
                                })}
                            </Box>
                        )}
                    </Stack>

                    {/* Right: Candidate Book Moves Tree + Key Idea */}
                    <Stack spacing={1.5} sx={{ minWidth: 0 }}>
                        <Stack direction="row" alignItems="center" justifyContent="space-between">
                            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                {t('openingBook.bookContinuations', { nextMovesCount: tree.nextMoves.length })}
                            </Typography>
                            {currentMoves.length > commonPrefix.length && (
                                <Button
                                    size="small"
                                    onClick={() => setCurrentMoves(commonPrefix)}
                                    sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.74rem', minWidth: 0, py: 0.25 }}
                                >
                                    {t('openingBook.backToRoot', { localizedOpeningName })}
                                </Button>
                            )}
                        </Stack>

                        {tree.nextMoves.length === 0 ? (
                            <Box
                                sx={{
                                    p: 2.25,
                                    borderRadius: 2.5,
                                    bgcolor: 'background.neutral',
                                    border: '1px dashed var(--palette-divider)',
                                    textAlign: 'center',
                                }}
                            >
                                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', mb: 0.5 }}>
                                    {t('openingBook.endOfBookLineReached')}
                                </Typography>
                                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1.5 }}>
                                    {activeLeadLine
                                        ? t('openingBook.youCompletedReadyToDrill', { tBook: tBook(activeLeadLine.name) })
                                        : t('openingBook.stepBackToExploreOther')}
                                </Typography>
                                <Stack direction="row" spacing={1} justifyContent="center">
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        onClick={() => setCurrentMoves(commonPrefix)}
                                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                                    >
                                        {t('openingBook.resetPosition')}
                                    </Button>
                                    {activeLeadLine && onTrainVariation && (
                                        <Button
                                            size="small"
                                            variant="contained"
                                            startIcon={<PlayArrowRoundedIcon sx={{ fontSize: 16 }} />}
                                            onClick={() =>
                                                onTrainVariation(
                                                    activeLeadLine.name,
                                                    tree.matchingLines[0]?.index ?? 0
                                                )
                                            }
                                            sx={{
                                                textTransform: 'none',
                                                fontWeight: 800,
                                                borderRadius: 2,
                                                bgcolor: ACCENT_ORANGE,
                                                '&:hover': { bgcolor: '#c2410c' },
                                            }}
                                        >
                                            {t('openingBook.trainThisLine')}
                                        </Button>
                                    )}
                                </Stack>
                            </Box>
                        ) : (
                            <Stack spacing={1}>
                                {tree.nextMoves.map((move, idx) => {
                                    const evalStyle = getEvalBadgeColors(move.mcoEval);
                                    return (
                                        <Box
                                            key={move.san}
                                            onClick={() => handleAdvanceSan(move.san)}
                                            sx={{
                                                p: 1.35,
                                                borderRadius: 2.25,
                                                border: '1px solid',
                                                borderColor: idx === 0 ? alpha(SUCCESS_GREEN, 0.35) : 'divider',
                                                bgcolor: idx === 0 ? alpha(SUCCESS_GREEN, 0.04) : 'background.paper',
                                                cursor: 'pointer',
                                                transition: 'all 140ms ease',
                                                '&:hover': {
                                                    borderColor: BRAND_BLUE,
                                                    bgcolor: alpha(BRAND_BLUE, 0.04),
                                                    transform: 'translateX(2px)',
                                                },
                                            }}
                                        >
                                            <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                                                <Stack direction="row" alignItems="center" spacing={1.25} sx={{ minWidth: 0 }}>
                                                    <Box
                                                        sx={{
                                                            minWidth: 58,
                                                            px: 1,
                                                            py: 0.35,
                                                            borderRadius: 1.5,
                                                            textAlign: 'center',
                                                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                            fontWeight: 800,
                                                            fontSize: '0.84rem',
                                                            bgcolor: idx === 0 ? SUCCESS_GREEN : 'text.primary',
                                                            color: '#ffffff',
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        {currentMoveNum}
                                                        {isWhiteToMove ? '.' : '...'}
                                                        {move.san}
                                                    </Box>
                                                    <Box sx={{ minWidth: 0 }}>
                                                        <Typography
                                                            variant="caption"
                                                            noWrap
                                                            sx={{ fontWeight: 800, color: 'text.primary', display: 'block', fontSize: '0.8rem' }}
                                                        >
                                                            {tBook(move.topVariationName)}
                                                        </Typography>
                                                        {move.keyIdea && (
                                                            <Typography
                                                                variant="caption"
                                                                noWrap
                                                                sx={{ color: 'text.secondary', display: 'block', fontSize: '0.72rem' }}
                                                            >
                                                                {tBook(move.keyIdea)}
                                                            </Typography>
                                                        )}
                                                    </Box>
                                                </Stack>

                                                <Stack direction="row" alignItems="center" spacing={0.6} sx={{ flexShrink: 0 }}>
                                                    {move.eco && (
                                                        <Chip
                                                            size="small"
                                                            label={move.eco}
                                                            sx={{
                                                                height: 20,
                                                                fontSize: '0.66rem',
                                                                fontWeight: 800,
                                                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                                bgcolor: 'background.neutral',
                                                                color: 'text.secondary',
                                                            }}
                                                        />
                                                    )}
                                                    {move.mcoEval && (
                                                        <Tooltip title={translateMcoEvalLabel(getMcoEvalLabel(move.mcoEval), lang)}>
                                                            <Chip
                                                                size="small"
                                                                label={move.mcoEval}
                                                                sx={{
                                                                    height: 20,
                                                                    fontSize: '0.7rem',
                                                                    fontWeight: 800,
                                                                    bgcolor: evalStyle.bg,
                                                                    color: evalStyle.color,
                                                                    border: `1px solid ${evalStyle.border}`,
                                                                }}
                                                            />
                                                        </Tooltip>
                                                    )}
                                                    <Chip
                                                        size="small"
                                                        label={`${move.lineCount}L`}
                                                        sx={{
                                                            height: 20,
                                                            fontSize: '0.66rem',
                                                            fontWeight: 700,
                                                            bgcolor: alpha(BRAND_BLUE, 0.08),
                                                            color: BRAND_BLUE,
                                                        }}
                                                    />
                                                </Stack>
                                            </Stack>
                                        </Box>
                                    );
                                })}
                            </Stack>
                        )}

                        {/* Active Variation Key Idea Callout */}
                        {activeLeadLine?.keyIdea && (
                            <Box
                                sx={{
                                    p: 1.5,
                                    borderRadius: 2.25,
                                    bgcolor: alpha(PURPLE_ACCENT, 0.05),
                                    border: `1px solid ${alpha(PURPLE_ACCENT, 0.2)}`,
                                }}
                            >
                                <Stack direction="row" spacing={1} alignItems="flex-start">
                                    <LightbulbOutlinedIcon sx={{ fontSize: 18, color: PURPLE_ACCENT, mt: 0.15 }} />
                                    <Box>
                                        <Typography variant="caption" sx={{ fontWeight: 800, color: PURPLE_ACCENT, display: 'block' }}>
                                            {t('openingBook.keyStrategicIdea')}{' '}
                                            · {tBook(activeLeadLine.name)}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.45 }}>
                                            {tBook(activeLeadLine.keyIdea)}
                                        </Typography>
                                    </Box>
                                </Stack>
                            </Box>
                        )}
                    </Stack>
                </Box>
            </Paper>

            {/* Full MCO-15 & BCO Reference Table for this Opening */}
            <Paper
                elevation={0}
                sx={{
                    p: { xs: 2, sm: 2.5 },
                    borderRadius: 3.5,
                    bgcolor: 'background.paper',
                    border: '1px solid var(--palette-divider)',
                    boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.05)',
                }}
            >
                <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    alignItems={{ xs: 'stretch', sm: 'center' }}
                    justifyContent="space-between"
                    spacing={1.5}
                    mb={2}
                >
                    <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                            {t('openingBook.bookVariationsReference', { bookLinesCount: bookLines.length })}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            {t('openingBook.combinedMco15BatsfordChess')}
                        </Typography>
                    </Box>

                    <TextField
                        size="small"
                        placeholder={t('openingBook.filterVariationsEcoMoves')}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchRoundedIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
                                    </InputAdornment>
                                ),
                            },
                        }}
                        sx={{
                            width: { xs: '100%', sm: 230 },
                            '& .MuiOutlinedInput-root': { borderRadius: 2, bgcolor: 'background.neutral' },
                        }}
                    />
                </Stack>

                <Stack spacing={1.15}>
                    {filteredLines.map(({ line, index }) => {
                        const evalStyle = getEvalBadgeColors(line.mcoEval);
                        return (
                            <Box
                                key={`${index}-${line.name}`}
                                onClick={() => handleLoadVariation(line)}
                                sx={{
                                    p: 1.5,
                                    borderRadius: 2.5,
                                    border: '1px solid var(--palette-divider)',
                                    bgcolor: 'background.paper',
                                    cursor: 'pointer',
                                    transition: 'all 140ms ease',
                                    '&:hover': {
                                        borderColor: alpha(BRAND_BLUE, 0.45),
                                        bgcolor: 'background.neutral',
                                    },
                                }}
                            >
                                <Stack
                                    direction={{ xs: 'column', sm: 'row' }}
                                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                                    justifyContent="space-between"
                                    spacing={1.25}
                                >
                                    <Box sx={{ minWidth: 0, flex: 1 }}>
                                        <Stack direction="row" alignItems="center" spacing={0.75} flexWrap="wrap" useFlexGap mb={0.35}>
                                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', fontSize: '0.86rem' }}>
                                                {tBook(line.name)}
                                            </Typography>
                                            {line.eco && (
                                                <Chip
                                                    size="small"
                                                    label={line.eco}
                                                    sx={{
                                                        height: 20,
                                                        fontSize: '0.67rem',
                                                        fontWeight: 800,
                                                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                        bgcolor: 'background.neutral',
                                                        color: 'text.secondary',
                                                    }}
                                                />
                                            )}
                                            {line.mcoEval && (
                                                <Tooltip title={translateMcoEvalLabel(getMcoEvalLabel(line.mcoEval), lang)}>
                                                    <Chip
                                                        size="small"
                                                        label={`${line.mcoEval} ${translateMcoEvalLabel(getMcoEvalLabel(line.mcoEval), lang)}`}
                                                        sx={{
                                                            height: 20,
                                                            fontSize: '0.67rem',
                                                            fontWeight: 700,
                                                            bgcolor: evalStyle.bg,
                                                            color: evalStyle.color,
                                                            border: `1px solid ${evalStyle.border}`,
                                                        }}
                                                    />
                                                </Tooltip>
                                            )}
                                            {line.bookRef && (
                                                <Chip
                                                    size="small"
                                                    icon={
                                                        <AutoStoriesOutlinedIcon
                                                            sx={{
                                                                fontSize: '12px !important',
                                                                color: `${line.bookSource === 'BCO' ? PURPLE_ACCENT : BRAND_BLUE} !important`,
                                                            }}
                                                        />
                                                    }
                                                    label={line.bookRef}
                                                    sx={{
                                                        height: 20,
                                                        fontSize: '0.64rem',
                                                        fontWeight: 800,
                                                        bgcolor:
                                                            line.bookSource === 'BCO'
                                                                ? '#f5f3ff'
                                                                : alpha(BRAND_BLUE, 0.08),
                                                        color:
                                                            line.bookSource === 'BCO'
                                                                ? PURPLE_ACCENT
                                                                : BRAND_BLUE,
                                                        border: '1px solid',
                                                        borderColor:
                                                            line.bookSource === 'BCO'
                                                                ? '#ddd6fe'
                                                                : alpha(BRAND_BLUE, 0.2),
                                                    }}
                                                />
                                            )}
                                            {line.style && (
                                                <Chip
                                                    size="small"
                                                    label={tBook(line.style)}
                                                    sx={{
                                                        height: 20,
                                                        fontSize: '0.66rem',
                                                        fontWeight: 700,
                                                        bgcolor: alpha(BRAND_BLUE, 0.08),
                                                        color: BRAND_BLUE,
                                                    }}
                                                />
                                            )}
                                        </Stack>

                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                color: 'text.secondary',
                                                display: 'block',
                                                mb: 0.35,
                                            }}
                                        >
                                            {formatMoveSequence(line.moves, 14)}
                                        </Typography>

                                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                                            {tBook(line.keyIdea || line.subtitle)}
                                        </Typography>
                                    </Box>

                                    {onTrainVariation && (
                                        <Button
                                            size="small"
                                            variant="outlined"
                                            endIcon={<PlayArrowRoundedIcon sx={{ fontSize: 16 }} />}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onTrainVariation(line.name, index);
                                            }}
                                            sx={{
                                                flexShrink: 0,
                                                borderRadius: 2,
                                                textTransform: 'none',
                                                fontWeight: 800,
                                                borderColor: alpha(ACCENT_ORANGE, 0.5),
                                                color: ACCENT_ORANGE,
                                                '&:hover': {
                                                    borderColor: ACCENT_ORANGE,
                                                    bgcolor: alpha(ACCENT_ORANGE, 0.06),
                                                },
                                            }}
                                        >
                                            {t('openingBook.train')}
                                        </Button>
                                    )}
                                </Stack>
                            </Box>
                        );
                    })}
                </Stack>
            </Paper>
        </Stack>
    );
}
