import { useMemo, useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import FirstPageRoundedIcon from '@mui/icons-material/FirstPageRounded';
import LastPageRoundedIcon from '@mui/icons-material/LastPageRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';

import { ChessBoard, ChessSoundToggle } from 'src/components/chess-board';
import {
    type AnalyzedGame,
    formatRelativeTime,
    formatTimeControlLabel,
} from 'src/utils/chess-analysis';
import { parseFen, replaySanMoves } from 'src/utils/chess-engine';
import {
    translateSide,
    translateOpeningName,
    translateTerminationLabel,
} from 'src/utils/chess-i18n';
import { useAppLanguage } from 'src/utils/i18n';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';

type GameReviewDialogProps = {
    game: AnalyzedGame | null;
    onClose: () => void;
};

export function GameReviewDialog({ game, onClose }: GameReviewDialogProps) {
    const { lang, pick } = useAppLanguage();
    const replay = useMemo(() => {
        if (!game) return null;
        if (game.sanMoves.length === 0) {
            return { positions: [parseFen(game.finalFen)], moves: [] };
        }
        return replaySanMoves(game.sanMoves);
    }, [game]);

    const [ply, setPly] = useState(0);

    useEffect(() => {
        if (replay) {
            setPly(replay.positions.length - 1);
        }
    }, [replay]);

    useEffect(() => {
        if (!game || !replay) return undefined;
        const maxPly = replay.positions.length - 1;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') setPly((p) => Math.max(0, p - 1));
            if (e.key === 'ArrowRight') setPly((p) => Math.min(maxPly, p + 1));
            if (e.key === 'Home') setPly(0);
            if (e.key === 'End') setPly(maxPly);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [game, replay]);

    if (!game || !replay) return null;

    const maxPly = replay.positions.length - 1;
    const currentPos = replay.positions[Math.min(ply, maxPly)];
    const currentMove = ply > 0 ? replay.moves[ply - 1] : null;

    const outcomeColor =
        game.outcome === 'win' ? SUCCESS_GREEN : game.outcome === 'loss' ? LOSS_RED : '#64748b';
    const outcomeBg =
        game.outcome === 'win' ? '#ecfdf5' : game.outcome === 'loss' ? '#fef2f2' : '#f1f5f9';

    // Pair moves for notation display
    const movePairs: Array<{ num: number; white?: string; whitePly: number; black?: string; blackPly: number }> = [];
    for (let i = 0; i < game.sanMoves.length; i += 2) {
        movePairs.push({
            num: Math.floor(i / 2) + 1,
            white: game.sanMoves[i],
            whitePly: i + 1,
            black: game.sanMoves[i + 1],
            blackPly: i + 2,
        });
    }

    return (
        <Dialog
            open={Boolean(game)}
            onClose={onClose}
            maxWidth="lg"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 4,
                    overflow: 'hidden',
                    border: '1px solid var(--palette-divider)',
                },
            }}
        >
            {/* Header */}
            <Box
                sx={{
                    px: { xs: 2.5, sm: 3 },
                    py: 2,
                    borderBottom: '1px solid var(--palette-divider)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                    bgcolor: 'background.neutral',
                }}
            >
                <Stack direction="row" alignItems="center" spacing={1.25} sx={{ minWidth: 0 }}>
                    <Chip
                        size="small"
                        label={translateTerminationLabel(game.terminationLabel, lang)}
                        sx={{
                            fontWeight: 800,
                            bgcolor: outcomeBg,
                            color: outcomeColor,
                            flexShrink: 0,
                        }}
                    />
                    <Box sx={{ minWidth: 0 }}>
                        <Typography variant="subtitle1" noWrap sx={{ fontWeight: 800, color: 'text.primary' }}>
                            vs {game.opponentName} ({game.opponentRating})
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            {translateOpeningName(game.openingFullName, lang)} ·{' '}
                            {formatTimeControlLabel(game.timeControl)} ·{' '}
                            {formatRelativeTime(game.endTime, lang)}
                        </Typography>
                    </Box>
                </Stack>

                <Stack direction="row" spacing={1} alignItems="center">
                    <ChessSoundToggle />
                    <IconButton
                        onClick={onClose}
                        size="small"
                        aria-label={pick('Close review', 'Cerrar análisis', 'Fechar revisão')}
                    >
                        <CloseRoundedIcon />
                    </IconButton>
                </Stack>
            </Box>

            <DialogContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 540px) minmax(0, 1fr)' },
                        gap: 3,
                        alignItems: 'stretch',
                    }}
                >
                    {/* Left: Interactive Replay Board */}
                    <Stack spacing={1.5} alignItems="center">
                        <ChessBoard
                            position={currentPos}
                            orientation={game.playerColor}
                            interactive={false}
                            boardTheme="walnut"
                            maxWidth={540}
                            lastMove={
                                currentMove
                                    ? { from: currentMove.from, to: currentMove.to }
                                    : null
                            }
                        />

                        {/* Stepper Controls */}
                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="center"
                            spacing={1}
                            sx={{
                                width: '100%',
                                py: 0.75,
                                px: 1.5,
                                borderRadius: 2.5,
                                bgcolor: 'background.neutral',
                                border: '1px solid var(--palette-divider)',
                            }}
                        >
                            <IconButton
                                size="small"
                                disabled={ply === 0}
                                onClick={() => setPly(0)}
                                aria-label={pick('First move', 'Primera jugada', 'Primeiro lance')}
                            >
                                <FirstPageRoundedIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                                size="small"
                                disabled={ply === 0}
                                onClick={() => setPly((p) => Math.max(0, p - 1))}
                                aria-label={pick('Previous move', 'Jugada anterior', 'Lance anterior')}
                            >
                                <ChevronLeftRoundedIcon fontSize="small" />
                            </IconButton>
                            <Typography
                                variant="caption"
                                sx={{
                                    minWidth: 96,
                                    textAlign: 'center',
                                    fontWeight: 700,
                                    color: 'text.secondary',
                                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                }}
                            >
                                {pick('Move', 'Jugada', 'Lance')} {Math.ceil(ply / 2)} / {game.moveCount}
                            </Typography>
                            <IconButton
                                size="small"
                                disabled={ply >= maxPly}
                                onClick={() => setPly((p) => Math.min(maxPly, p + 1))}
                                aria-label={pick('Next move', 'Siguiente jugada', 'Próximo lance')}
                            >
                                <ChevronRightRoundedIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                                size="small"
                                disabled={ply >= maxPly}
                                onClick={() => setPly(maxPly)}
                                aria-label={pick('Final move', 'Última jugada', 'Último lance')}
                            >
                                <LastPageRoundedIcon fontSize="small" />
                            </IconButton>
                        </Stack>
                    </Stack>

                    {/* Right: Stats + Move List */}
                    <Stack spacing={2} justifyContent="space-between">
                        <Stack spacing={2}>
                            {/* Accuracy & Quick Meta */}
                            <Stack direction="row" spacing={1.25}>
                                <Box
                                    sx={{
                                        flex: 1,
                                        p: 1.5,
                                        borderRadius: 2.25,
                                        bgcolor: 'background.neutral',
                                        border: '1px solid var(--palette-divider)',
                                    }}
                                >
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                        {pick('You', 'Tú', 'Você')} ({translateSide(game.playerColor, lang)})
                                    </Typography>
                                    <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                        {game.playerRating}
                                    </Typography>
                                    {game.playerAccuracy !== null && (
                                        <Typography
                                            variant="caption"
                                            sx={{ fontWeight: 700, color: BRAND_BLUE }}
                                        >
                                            {game.playerAccuracy.toFixed(1)}%{' '}
                                            {pick('accuracy', 'precisión', 'precisão')}
                                        </Typography>
                                    )}
                                </Box>

                                <Box
                                    sx={{
                                        flex: 1,
                                        p: 1.5,
                                        borderRadius: 2.25,
                                        bgcolor: 'background.neutral',
                                        border: '1px solid var(--palette-divider)',
                                    }}
                                >
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                        {game.opponentName}
                                    </Typography>
                                    <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                        {game.opponentRating}
                                    </Typography>
                                    {game.opponentAccuracy !== null && (
                                        <Typography
                                            variant="caption"
                                            sx={{ fontWeight: 700, color: 'text.secondary' }}
                                        >
                                            {game.opponentAccuracy.toFixed(1)}%{' '}
                                            {pick('accuracy', 'precisión', 'precisão')}
                                        </Typography>
                                    )}
                                </Box>
                            </Stack>

                            {/* Scrollable Move Sheet */}
                            <Box
                                sx={{
                                    borderRadius: 2.5,
                                    border: '1px solid var(--palette-divider)',
                                    bgcolor: 'background.paper',
                                    maxHeight: 260,
                                    overflowY: 'auto',
                                    p: 1.5,
                                }}
                            >
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 800,
                                        color: 'text.secondary',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.06em',
                                        display: 'block',
                                        mb: 1,
                                    }}
                                >
                                    {pick(
                                        'Game Moves (Use ← / → keys)',
                                        'Jugadas de la partida (Usa las teclas ← / →)',
                                        'Lances da partida (Use as teclas ← / →)'
                                    )}
                                </Typography>

                                {movePairs.length === 0 ? (
                                    <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                                        {pick(
                                            'No PGN moves available for this game.',
                                            'No hay jugadas PGN disponibles para esta partida.',
                                            'Nenhum lance PGN disponível para esta partida.'
                                        )}
                                    </Typography>
                                ) : (
                                    <Stack spacing={0.5}>
                                        {movePairs.map((pair) => (
                                            <Box
                                                key={pair.num}
                                                sx={{
                                                    display: 'grid',
                                                    gridTemplateColumns: '34px 1fr 1fr',
                                                    alignItems: 'center',
                                                    gap: 0.75,
                                                    fontSize: '0.825rem',
                                                    fontFamily:
                                                        'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                }}
                                            >
                                                <Typography
                                                    variant="caption"
                                                    sx={{ color: '#94a3b8', fontWeight: 700 }}
                                                >
                                                    {pair.num}.
                                                </Typography>

                                                <Box
                                                    component="button"
                                                    type="button"
                                                    onClick={() => setPly(pair.whitePly)}
                                                    sx={{
                                                        textAlign: 'left',
                                                        px: 1,
                                                        py: 0.35,
                                                        borderRadius: 1,
                                                        border: 'none',
                                                        cursor: 'pointer',
                                                        fontFamily: 'inherit',
                                                        fontWeight: ply === pair.whitePly ? 800 : 600,
                                                        bgcolor:
                                                            ply === pair.whitePly
                                                                ? alpha(BRAND_BLUE, 0.14)
                                                                : 'transparent',
                                                        color:
                                                            ply === pair.whitePly
                                                                ? BRAND_BLUE
                                                                : '#1e293b',
                                                        '&:hover': { bgcolor: 'background.neutral' },
                                                    }}
                                                >
                                                    {pair.white}
                                                </Box>

                                                {pair.black ? (
                                                    <Box
                                                        component="button"
                                                        type="button"
                                                        onClick={() => setPly(pair.blackPly)}
                                                        sx={{
                                                            textAlign: 'left',
                                                            px: 1,
                                                            py: 0.35,
                                                            borderRadius: 1,
                                                            border: 'none',
                                                            cursor: 'pointer',
                                                            fontFamily: 'inherit',
                                                            fontWeight:
                                                                ply === pair.blackPly ? 800 : 600,
                                                            bgcolor:
                                                                ply === pair.blackPly
                                                                    ? alpha(BRAND_BLUE, 0.14)
                                                                    : 'transparent',
                                                            color:
                                                                ply === pair.blackPly
                                                                    ? BRAND_BLUE
                                                                    : '#1e293b',
                                                            '&:hover': { bgcolor: 'background.neutral' },
                                                        }}
                                                    >
                                                        {pair.black}
                                                    </Box>
                                                ) : (
                                                    <Box />
                                                )}
                                            </Box>
                                        ))}
                                    </Stack>
                                )}
                            </Box>
                        </Stack>

                        {game.url && (
                            <Button
                                fullWidth
                                variant="outlined"
                                component="a"
                                href={game.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                endIcon={<OpenInNewRoundedIcon sx={{ fontSize: 16 }} />}
                                sx={{
                                    py: 1,
                                    borderRadius: 2.25,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderColor: 'divider',
                                    color: 'text.secondary',
                                }}
                            >
                                {game.source === 'lichess'
                                    ? pick(
                                          'Open Full Analysis on Lichess',
                                          'Abrir análisis completo en Lichess',
                                          'Abrir análise completa no Lichess'
                                      )
                                    : pick(
                                          'Open Full Analysis on Chess.com',
                                          'Abrir análisis completo en Chess.com',
                                          'Abrir análise completa no Chess.com'
                                      )}
                            </Button>
                        )}
                    </Stack>
                </Box>
            </DialogContent>
        </Dialog>
    );
}
