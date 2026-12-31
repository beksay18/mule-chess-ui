import { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';

import { ChessBoard } from 'src/components/chess-board';
import { MuleGemIcon } from 'src/components/gem';
import { parseFen, applyUciMove, type ChessPosition } from 'src/utils/chess-engine';
import { translateTierName, translateOpeningName } from 'src/utils/chess-i18n';
import { useAppLanguage } from 'src/utils/i18n';
import type { OpeningLessonItem } from 'src/utils/opening-curriculum';
import { useTranslatedMap } from 'src/utils/use-translated-text';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#d97706';
const SUCCESS_GREEN = '#059669';

type OpeningLessonModalProps = {
    lesson: OpeningLessonItem | null;
    openingName: string;
    tierName: string;
    onClose: () => void;
    onCompleted: (lessonId: string) => void;
};

export function OpeningLessonModal({
    lesson,
    openingName,
    tierName,
    onClose,
    onCompleted,
}: OpeningLessonModalProps) {
    const { lang, pick } = useAppLanguage();
    const [stepIdx, setStepIdx] = useState(0);
    const [position, setPosition] = useState<ChessPosition | null>(null);
    const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
    const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
    const [solved, setSolved] = useState(false);
    const [showHint, setShowHint] = useState(false);

    const timerRef = useRef<number | null>(null);

    const clearTimer = () => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    };

    useEffect(() => () => clearTimer(), []);

    const loadStep = useCallback((item: OpeningLessonItem, idx: number) => {
        clearTimer();
        const step = item.steps[idx];
        if (!step) return;
        setStepIdx(idx);
        setPosition(parseFen(step.fen));
        setLastMove(null);
        setFeedback('idle');
        setSolved(false);
        setShowHint(false);
    }, []);

    useEffect(() => {
        if (lesson && lesson.steps.length > 0) {
            loadStep(lesson, 0);
        }
    }, [lesson, loadStep]);

    const currentStep = useMemo(() => {
        if (!lesson) return null;
        return lesson.steps[stepIdx] ?? null;
    }, [lesson, stepIdx]);

    const translatableTexts = useMemo(() => {
        if (!lesson) return [];
        const list: Array<string | null | undefined> = [lesson.title];
        for (const s of lesson.steps) {
            list.push(s.title, s.instruction, s.hint, s.explanation, s.sourceLabel);
        }
        return list;
    }, [lesson]);
    const tModal = useTranslatedMap(translatableTexts);

    const hintArrow = useMemo(() => {
        if (!showHint || solved || !currentStep) return null;
        const uci = currentStep.solutionUci;
        if (!uci || uci.length < 4) return null;
        return { from: uci.slice(0, 2), to: uci.slice(2, 4) };
    }, [showHint, solved, currentStep]);

    const handleMove = (uci: string) => {
        if (!currentStep || !position || solved) return;
        const nextPos = applyUciMove(position, uci);
        if (!nextPos) return;

        const played = uci.slice(0, 4).toLowerCase();
        const expected = currentStep.solutionUci.slice(0, 4).toLowerCase();

        if (played !== expected) {
            setPosition(nextPos);
            setLastMove({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
            setFeedback('wrong');

            const snap = position;
            clearTimer();
            timerRef.current = window.setTimeout(() => {
                setPosition(snap);
                setLastMove(null);
                setFeedback('idle');
            }, 650);
            return;
        }

        setPosition(nextPos);
        setLastMove({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
        setShowHint(false);
        setFeedback('correct');
        setSolved(true);
    };

    const handleNext = () => {
        if (!lesson) return;
        if (stepIdx + 1 < lesson.steps.length) {
            loadStep(lesson, stepIdx + 1);
        } else {
            onCompleted(lesson.id);
            onClose();
        }
    };

    if (!lesson || !currentStep || !position) return null;

    return (
        <Dialog
            open={Boolean(lesson)}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 4,
                    overflow: 'hidden',
                    border: '1px solid var(--palette-divider)',
                },
            }}
        >
            {/* Header Bar */}
            <Box
                sx={{
                    px: { xs: 2.5, sm: 3 },
                    py: 2,
                    bgcolor: 'background.neutral',
                    borderBottom: '1px solid var(--palette-divider)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                }}
            >
                <Box sx={{ minWidth: 0 }}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography
                            variant="caption"
                            sx={{
                                fontWeight: 800,
                                color: BRAND_BLUE,
                                textTransform: 'uppercase',
                                letterSpacing: '0.06em',
                            }}
                        >
                            {translateOpeningName(openingName, lang)} · {translateTierName(tierName, lang)}
                        </Typography>
                        <Chip
                            size="small"
                            icon={<MuleGemIcon size={14} sx={{ ml: 0.5 }} />}
                            label={`+${lesson.xpReward} ${pick('Gems', 'Gemas', 'Gemas')}`}
                            sx={{
                                height: 22,
                                fontWeight: 800,
                                fontSize: '0.7rem',
                                bgcolor: '#e0f2fe',
                                color: '#0369a1',
                                border: '1px solid #bae6fd',
                            }}
                        />
                    </Stack>
                    <Typography variant="subtitle1" noWrap sx={{ fontWeight: 800, color: 'text.primary' }}>
                        {tModal(lesson.title)}
                    </Typography>
                </Box>

                {/* Step Progress Segments */}
                <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Stack direction="row" spacing={0.6} sx={{ width: { xs: 70, sm: 120 } }}>
                        {lesson.steps.map((s, i) => (
                            <Box
                                key={s.id}
                                sx={{
                                    flex: 1,
                                    height: 6,
                                    borderRadius: 999,
                                    bgcolor:
                                        i < stepIdx || (i === stepIdx && solved)
                                            ? SUCCESS_GREEN
                                            : i === stepIdx
                                              ? BRAND_BLUE
                                              : 'background.neutral',
                                }}
                            />
                        ))}
                    </Stack>
                    <IconButton
                        size="small"
                        onClick={onClose}
                        aria-label={pick('Close lesson', 'Cerrar lección', 'Fechar lição')}
                    >
                        <CloseRoundedIcon />
                    </IconButton>
                </Stack>
            </Box>

            <DialogContent sx={{ p: { xs: 2.5, sm: 3 }, bgcolor: 'background.neutral' }}>
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 440px) minmax(0, 1fr)' },
                        gap: 3,
                        alignItems: 'stretch',
                    }}
                >
                    {/* Playable Board */}
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <ChessBoard
                            position={position}
                            orientation={currentStep.playerColor}
                            interactive={!solved}
                            lastMove={lastMove}
                            hintSquares={showHint && !solved ? currentStep.highlightSquares : []}
                            hintArrow={hintArrow}
                            feedback={feedback}
                            boardTheme="walnut"
                            onMove={handleMove}
                        />
                    </Box>

                    {/* Coach Instruction & Feedback Card */}
                    <Paper
                        elevation={0}
                        sx={{
                            borderRadius: 3,
                            bgcolor: 'background.paper',
                            border: '1px solid var(--palette-divider)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            overflow: 'hidden',
                        }}
                    >
                        <Box sx={{ p: 2.75 }}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                mb={1.75}
                            >
                                <Chip
                                    size="small"
                                    label={pick(
                                        `Position ${stepIdx + 1} of ${lesson.steps.length}`,
                                        `Posición ${stepIdx + 1} de ${lesson.steps.length}`,
                                        `Posição ${stepIdx + 1} de ${lesson.steps.length}`
                                    )}
                                    sx={{
                                        fontWeight: 800,
                                        fontSize: '0.72rem',
                                        bgcolor: alpha(BRAND_BLUE, 0.09),
                                        color: BRAND_BLUE,
                                    }}
                                />
                                <Typography
                                    variant="caption"
                                    sx={{ fontWeight: 700, color: 'text.secondary' }}
                                >
                                    {currentStep.playerColor === 'w'
                                        ? pick('White to move', 'Turno de Blancas', 'Vez das Brancas')
                                        : pick('Black to move', 'Turno de Negras', 'Vez das Pretas')}
                                </Typography>
                            </Stack>

                            <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary', mb: 1 }}>
                                {tModal(currentStep.title)}
                            </Typography>
                            <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
                                {tModal(currentStep.instruction)}
                            </Typography>

                            {/* Feedback Callout */}
                            <Box
                                sx={{
                                    mt: 2.5,
                                    p: 2,
                                    borderRadius: 2.25,
                                    bgcolor: solved
                                        ? '#ecfdf5'
                                        : feedback === 'wrong'
                                          ? '#fff7ed'
                                          : showHint
                                            ? '#fefce8'
                                            : 'background.neutral',
                                    border: '1px solid',
                                    borderColor: solved
                                        ? '#a7f3d0'
                                        : feedback === 'wrong'
                                          ? '#fed7aa'
                                          : showHint
                                            ? '#fde68a'
                                            : 'divider',
                                }}
                            >
                                <Stack direction="row" alignItems="center" spacing={1} mb={0.6}>
                                    {solved ? (
                                        <CheckCircleRoundedIcon
                                            sx={{ fontSize: 18, color: SUCCESS_GREEN }}
                                        />
                                    ) : feedback === 'wrong' ? (
                                        <ErrorOutlineRoundedIcon
                                            sx={{ fontSize: 18, color: '#ea580c' }}
                                        />
                                    ) : showHint ? (
                                        <LightbulbOutlinedIcon
                                            sx={{ fontSize: 18, color: ACCENT_ORANGE }}
                                        />
                                    ) : (
                                        <InfoOutlinedIcon sx={{ fontSize: 18, color: BRAND_BLUE }} />
                                    )}
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 800,
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em',
                                            color: solved
                                                ? '#047857'
                                                : feedback === 'wrong'
                                                  ? '#c2410c'
                                                  : showHint
                                                    ? '#b45309'
                                                    : BRAND_BLUE,
                                        }}
                                    >
                                        {solved
                                            ? pick(
                                                  `Played ${currentStep.expectedSan} · Correct!`,
                                                  `Jugaste ${currentStep.expectedSan} · ¡Correcto!`,
                                                  `Jogou ${currentStep.expectedSan} · Correto!`
                                              )
                                            : feedback === 'wrong'
                                              ? pick(
                                                    'Try Another Move',
                                                    'Intenta otra jugada',
                                                    'Tente outro lance'
                                                )
                                              : showHint
                                                ? pick(
                                                      'Coach Hint',
                                                      'Pista del entrenador',
                                                      'Dica do treinador'
                                                  )
                                                : pick('Source', 'Fuente', 'Fonte')}
                                    </Typography>
                                </Stack>
                                <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.55 }}>
                                    {solved
                                        ? tModal(currentStep.explanation)
                                        : feedback === 'wrong'
                                          ? pick(
                                                'That move misses the key idea here. Try again or press Show Hint.',
                                                'Esa jugada no cumple la idea clave aquí. Inténtalo de nuevo o presiona Ver pista.',
                                                'Esse lance foge da ideia principal aqui. Tente novamente ou clique em Ver dica.'
                                            )
                                          : showHint
                                            ? tModal(currentStep.hint)
                                            : pick(
                                                  `${tModal(currentStep.sourceLabel)} — play the strongest move on the board.`,
                                                  `${tModal(currentStep.sourceLabel)} — haz la jugada más fuerte en el tablero.`,
                                                  `${tModal(currentStep.sourceLabel)} — faça o lance mais forte no tabuleiro.`
                                              )}
                                </Typography>
                            </Box>
                        </Box>

                        {/* Action Footer */}
                        <Box
                            sx={{
                                p: 2.25,
                                bgcolor: 'background.neutral',
                                borderTop: '1px solid var(--palette-divider)',
                            }}
                        >
                            <Stack spacing={1.25}>
                                <Stack direction="row" spacing={1}>
                                    <Button
                                        fullWidth
                                        size="small"
                                        variant="outlined"
                                        disabled={solved}
                                        startIcon={<LightbulbOutlinedIcon />}
                                        onClick={() => setShowHint((p) => !p)}
                                        sx={{
                                            py: 0.9,
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            bgcolor: 'background.paper',
                                            borderColor: 'divider',
                                            color: 'text.primary',
                                        }}
                                    >
                                        {showHint
                                            ? pick('Hide Hint', 'Ocultar pista', 'Ocultar dica')
                                            : pick('Show Hint', 'Ver pista', 'Ver dica')}
                                    </Button>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        startIcon={<RestartAltRoundedIcon />}
                                        onClick={() => loadStep(lesson, stepIdx)}
                                        sx={{
                                            px: 2,
                                            py: 0.9,
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            bgcolor: 'background.paper',
                                            borderColor: 'divider',
                                            color: 'text.secondary',
                                        }}
                                    >
                                        {pick('Reset', 'Reiniciar', 'Reiniciar')}
                                    </Button>
                                </Stack>

                                <Button
                                    fullWidth
                                    variant="contained"
                                    disabled={!solved}
                                    endIcon={solved ? <ArrowForwardRoundedIcon /> : undefined}
                                    onClick={handleNext}
                                    sx={{
                                        py: 1.15,
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        bgcolor: solved ? SUCCESS_GREEN : BRAND_BLUE,
                                        '&:hover': {
                                            bgcolor: solved ? '#047857' : '#124578',
                                        },
                                    }}
                                >
                                    {!solved
                                        ? pick(
                                              'Play the move to continue',
                                              'Haz la jugada para continuar',
                                              'Faça o lance para continuar'
                                          )
                                        : stepIdx + 1 < lesson.steps.length
                                          ? pick(
                                                `Next Position (${stepIdx + 2}/${lesson.steps.length})`,
                                                `Siguiente posición (${stepIdx + 2}/${lesson.steps.length})`,
                                                `Próxima posição (${stepIdx + 2}/${lesson.steps.length})`
                                            )
                                          : pick(
                                                `Complete Lesson (+${lesson.xpReward} Gems)`,
                                                `Completar lección (+${lesson.xpReward} Gemas)`,
                                                `Concluir lição (+${lesson.xpReward} Gemas)`
                                            )}
                                </Button>
                            </Stack>
                        </Box>
                    </Paper>
                </Box>
            </DialogContent>
        </Dialog>
    );
}
