import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ExtensionRoundedIcon from '@mui/icons-material/ExtensionRounded';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import QuizRoundedIcon from '@mui/icons-material/QuizRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';

import {
    ChessBoard,
    type BoardThemeKey,
} from 'src/components/chess-board';
import { MuleGemIcon } from 'src/components/gem';
import { DashboardContent } from 'src/layouts/dashboard';
import {
    parseFen,
    INITIAL_FEN,
    applyUciMove,
    type PieceColor,
    type ChessPosition,
} from 'src/utils/chess-engine';
import { playChessSound } from 'src/utils/chess-sounds';
import { translateTierMeta, translateOpeningName } from 'src/utils/chess-i18n';
import { useAppLanguage } from 'src/utils/i18n';
import type { OpeningTierMeta, OpeningLessonItem } from 'src/utils/opening-curriculum';
import { useTranslatedMap } from 'src/utils/use-translated-text';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';
const ERROR_RED = '#dc2626';
const QUIZ_AMBER = '#f59e0b';

export interface CmsTaskRunnerProps {
    openingName: string;
    color: PieceColor;
    tier: OpeningTierMeta;
    lesson: OpeningLessonItem;
    nextLesson: OpeningLessonItem | null;
    boardTheme: BoardThemeKey;
    alreadyCompleted?: boolean;
    onComplete: () => void;
    onBackToCourse: () => void;
    onNextLesson: () => void;
}

export function CmsTaskRunner({
    openingName,
    color,
    tier,
    lesson,
    nextLesson,
    boardTheme,
    alreadyCompleted = false,
    onComplete,
    onBackToCourse,
    onNextLesson,
}: CmsTaskRunnerProps) {
    const { lang, pick } = useAppLanguage();
    const isQuiz = lesson.cmsTaskType === 'QUIZ' && Boolean(lesson.cmsQuiz);
    const puzzle = lesson.cmsPuzzle;
    const quiz = lesson.cmsQuiz;

    const translatableTexts = useMemo(() => {
        const list: Array<string | null | undefined> = [
            lesson.title,
            lesson.subtitle,
            nextLesson?.title,
        ];
        if (quiz) {
            list.push(quiz.question, quiz.explanation, ...quiz.options);
        }
        if (puzzle) {
            list.push(puzzle.instruction, puzzle.hint, puzzle.explanation);
        }
        return list;
    }, [lesson.title, lesson.subtitle, nextLesson?.title, quiz, puzzle]);

    const tCms = useTranslatedMap(translatableTexts);
    const localizedOpeningName = translateOpeningName(openingName, lang);
    const localizedTierName = translateTierMeta(tier, lang).name;

    const initialPos = useMemo<ChessPosition>(() => {
        const fen = isQuiz ? quiz?.fen || INITIAL_FEN : puzzle?.fen || INITIAL_FEN;
        try {
            return parseFen(fen);
        } catch {
            return parseFen(INITIAL_FEN);
        }
    }, [isQuiz, quiz?.fen, puzzle?.fen]);

    // Puzzle state
    const [puzzlePos, setPuzzlePos] = useState<ChessPosition>(initialPos);
    const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
    const [puzzleStatus, setPuzzleStatus] = useState<'idle' | 'wrong' | 'solved'>('idle');
    const [showHint, setShowHint] = useState(false);

    // Quiz state
    const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
    const [quizStatus, setQuizStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');

    const orientation: PieceColor = isQuiz ? color : initialPos.turn;

    const handlePuzzleMove = (uci: string) => {
        if (!puzzle || puzzleStatus === 'solved') return;
        const expected = puzzle.solutionUci.toLowerCase();
        if (uci.toLowerCase().slice(0, 4) === expected.slice(0, 4)) {
            const nextPos = applyUciMove(puzzlePos, expected);
            if (nextPos) {
                setPuzzlePos(nextPos);
                setLastMove({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
            }
            setPuzzleStatus('solved');
            playChessSound('complete');
            onComplete();
        } else {
            setPuzzleStatus('wrong');
            playChessSound('illegal');
        }
    };

    const handleResetPuzzle = () => {
        setPuzzlePos(initialPos);
        setLastMove(null);
        setPuzzleStatus('idle');
        setShowHint(false);
    };

    const handleSelectQuizOption = (idx: number) => {
        if (!quiz || quizStatus === 'correct') return;
        setSelectedOpt(idx);
        if (idx === quiz.correctOptionIndex) {
            setQuizStatus('correct');
            playChessSound('complete');
            onComplete();
        } else {
            setQuizStatus('wrong');
            playChessSound('illegal');
        }
    };

    const hintArrow =
        !isQuiz && showHint && puzzle && puzzleStatus !== 'solved' && puzzle.solutionUci.length >= 4
            ? {
                  from: puzzle.solutionUci.slice(0, 2),
                  to: puzzle.solutionUci.slice(2, 4),
              }
            : null;

    const completed = isQuiz ? quizStatus === 'correct' : puzzleStatus === 'solved';

    return (
        <DashboardContent maxWidth="xl" sx={{ pt: { xs: 1.5, lg: 2.5 }, pb: 6 }}>
            <Box sx={{ maxWidth: 1120, mx: 'auto', width: '100%' }}>
                {/* Top Bar */}
                <Paper
                    elevation={0}
                    sx={{
                        mb: 3,
                        px: { xs: 2, sm: 2.5 },
                        py: 1.5,
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        border: '1px solid var(--palette-divider)',
                    }}
                >
                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={1.5}
                        flexWrap="wrap"
                        useFlexGap
                    >
                        <Stack direction="row" alignItems="center" spacing={1.25} sx={{ minWidth: 0 }}>
                            <Button
                                size="small"
                                variant="outlined"
                                startIcon={<ArrowBackRoundedIcon fontSize="small" />}
                                onClick={onBackToCourse}
                                sx={{
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderColor: 'divider',
                                    color: 'text.primary',
                                }}
                            >
                                {pick('Course', 'Curso', 'Curso')}
                            </Button>
                            <Box sx={{ minWidth: 0 }}>
                                <Stack direction="row" spacing={0.75} alignItems="center">
                                    <Chip
                                        size="small"
                                        icon={
                                            isQuiz ? (
                                                <QuizRoundedIcon sx={{ fontSize: '14px !important' }} />
                                            ) : (
                                                <ExtensionRoundedIcon sx={{ fontSize: '14px !important' }} />
                                            )
                                        }
                                        label={
                                            isQuiz
                                                ? pick('Opening Quiz', 'Cuestionario', 'Quiz de abertura')
                                                : pick(
                                                      'Tactical Puzzle',
                                                      'Problema táctico',
                                                      'Problema tático'
                                                  )
                                        }
                                        sx={{
                                            height: 22,
                                            fontWeight: 800,
                                            fontSize: '0.68rem',
                                            bgcolor: alpha(isQuiz ? QUIZ_AMBER : SUCCESS_GREEN, 0.14),
                                            color: isQuiz ? QUIZ_AMBER : SUCCESS_GREEN,
                                        }}
                                    />
                                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                                        {localizedOpeningName} · {localizedTierName}
                                    </Typography>
                                </Stack>
                                <Typography
                                    variant="subtitle1"
                                    noWrap
                                    sx={{ fontWeight: 800, color: 'text.primary' }}
                                >
                                    {tCms(lesson.title)}
                                </Typography>
                            </Box>
                        </Stack>

                        {alreadyCompleted ? (
                            <Chip
                                size="small"
                                icon={
                                    <CheckCircleRoundedIcon
                                        sx={{ fontSize: '15px !important', color: `${SUCCESS_GREEN} !important` }}
                                    />
                                }
                                label={pick('Completed', 'Completado', 'Concluído')}
                                sx={{
                                    height: 28,
                                    fontWeight: 800,
                                    bgcolor: alpha(SUCCESS_GREEN, 0.12),
                                    color: SUCCESS_GREEN,
                                }}
                            />
                        ) : (
                            <Chip
                                size="small"
                                icon={<MuleGemIcon size={15} />}
                                label={`+${lesson.xpReward} ${pick('Gems', 'Gemas', 'Gemas')}`}
                                sx={{
                                    height: 28,
                                    fontWeight: 800,
                                    bgcolor: alpha(BRAND_BLUE, 0.1),
                                    color: BRAND_BLUE,
                                }}
                            />
                        )}
                    </Stack>
                </Paper>

                {/* Main Split Workspace */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 520px) minmax(0, 1fr)' },
                        gap: 3,
                        alignItems: 'start',
                    }}
                >
                    {/* Chess Board */}
                    <Card
                        sx={{
                            p: { xs: 1.5, sm: 2 },
                            borderRadius: 3,
                            bgcolor: 'background.paper',
                            border: '1px solid var(--palette-divider)',
                            boxShadow: 'none',
                        }}
                    >
                        <ChessBoard
                            position={isQuiz ? initialPos : puzzlePos}
                            orientation={orientation}
                            interactive={!isQuiz && puzzleStatus !== 'solved'}
                            onMove={handlePuzzleMove}
                            lastMove={lastMove}
                            hintArrow={hintArrow}
                            boardTheme={boardTheme}
                        />
                    </Card>

                    {/* Right Interactive Panel */}
                    <Card
                        sx={{
                            p: { xs: 2.25, sm: 3 },
                            borderRadius: 3,
                            bgcolor: 'background.paper',
                            border: '1px solid var(--palette-divider)',
                            boxShadow: 'none',
                        }}
                    >
                        {isQuiz && quiz ? (
                            <Stack spacing={2.25}>
                                <Box>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 800,
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.06em',
                                            color: QUIZ_AMBER,
                                        }}
                                    >
                                        {pick(
                                            'Knowledge Check',
                                            'Evaluación de conocimientos',
                                            'Teste de conhecimento'
                                        )}
                                    </Typography>
                                    <Typography
                                        variant="h6"
                                        sx={{ fontWeight: 800, color: 'text.primary', mt: 0.5 }}
                                    >
                                        {tCms(quiz.question)}
                                    </Typography>
                                </Box>

                                <Stack spacing={1.25}>
                                    {quiz.options.map((opt, idx) => {
                                        const isPicked = selectedOpt === idx;
                                        const isRight = idx === quiz.correctOptionIndex;
                                        const showRight = quizStatus === 'correct' && isRight;
                                        const showWrong = quizStatus === 'wrong' && isPicked && !isRight;

                                        return (
                                            <Box
                                                key={idx}
                                                onClick={() => handleSelectQuizOption(idx)}
                                                sx={{
                                                    p: 1.6,
                                                    borderRadius: 2.25,
                                                    cursor: quizStatus === 'correct' ? 'default' : 'pointer',
                                                    border: '1.5px solid',
                                                    borderColor: showRight
                                                        ? SUCCESS_GREEN
                                                        : showWrong
                                                          ? ERROR_RED
                                                          : 'divider',
                                                    bgcolor: showRight
                                                        ? alpha(SUCCESS_GREEN, 0.1)
                                                        : showWrong
                                                          ? alpha(ERROR_RED, 0.08)
                                                          : 'background.neutral',
                                                    transition: 'all 140ms ease',
                                                    '&:hover':
                                                        quizStatus === 'correct'
                                                            ? undefined
                                                            : {
                                                                  borderColor: alpha(BRAND_BLUE, 0.5),
                                                              },
                                                }}
                                            >
                                                <Stack direction="row" spacing={1.25} alignItems="center">
                                                    <Box
                                                        sx={{
                                                            width: 26,
                                                            height: 26,
                                                            borderRadius: 1.5,
                                                            flexShrink: 0,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            fontWeight: 800,
                                                            fontSize: '0.75rem',
                                                            bgcolor: showRight
                                                                ? SUCCESS_GREEN
                                                                : showWrong
                                                                  ? ERROR_RED
                                                                  : 'background.paper',
                                                            color:
                                                                showRight || showWrong
                                                                    ? '#ffffff'
                                                                    : 'text.secondary',
                                                        }}
                                                    >
                                                        {String.fromCharCode(65 + idx)}
                                                    </Box>
                                                    <Typography
                                                        variant="body2"
                                                        sx={{ fontWeight: 700, color: 'text.primary' }}
                                                    >
                                                        {tCms(opt)}
                                                    </Typography>
                                                </Stack>
                                            </Box>
                                        );
                                    })}
                                </Stack>

                                {quizStatus === 'wrong' && (
                                    <Typography variant="body2" sx={{ color: ERROR_RED, fontWeight: 700 }}>
                                        {pick(
                                            'Not quite — look closely at the position and try another answer.',
                                            'Casi — observa bien la posición e intenta otra respuesta.',
                                            'Quase lá — observe bem a posição e tente outra resposta.'
                                        )}
                                    </Typography>
                                )}

                                {quizStatus === 'correct' && (
                                    <Box
                                        sx={{
                                            p: 2,
                                            borderRadius: 2.5,
                                            bgcolor: alpha(SUCCESS_GREEN, 0.1),
                                            border: `1px solid ${alpha(SUCCESS_GREEN, 0.35)}`,
                                        }}
                                    >
                                        <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                                            <CheckCircleRoundedIcon sx={{ color: SUCCESS_GREEN, fontSize: 20 }} />
                                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: SUCCESS_GREEN }}>
                                                {pick('Correct!', '¡Correcto!', 'Correto!')}
                                            </Typography>
                                        </Stack>
                                        {quiz.explanation && (
                                            <Typography variant="body2" sx={{ color: 'text.primary' }}>
                                                {tCms(quiz.explanation)}
                                            </Typography>
                                        )}
                                    </Box>
                                )}
                            </Stack>
                        ) : puzzle ? (
                            <Stack spacing={2.25}>
                                <Box>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 800,
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.06em',
                                            color: SUCCESS_GREEN,
                                        }}
                                    >
                                        {initialPos.turn === 'w'
                                            ? pick(
                                                  'White to Move',
                                                  'Juegan las Blancas',
                                                  'Brancas jogam'
                                              )
                                            : pick(
                                                  'Black to Move',
                                                  'Juegan las Negras',
                                                  'Pretas jogam'
                                              )}
                                    </Typography>
                                    <Typography
                                        variant="h6"
                                        sx={{ fontWeight: 800, color: 'text.primary', mt: 0.5 }}
                                    >
                                        {puzzle.instruction
                                            ? tCms(puzzle.instruction)
                                            : pick(
                                                  'Find the best move in this opening position.',
                                                  'Encuentra la mejor jugada en esta posición.',
                                                  'Encontre o melhor lance nesta posição de abertura.'
                                              )}
                                    </Typography>
                                    {lesson.subtitle && (
                                        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                                            {tCms(lesson.subtitle)}
                                        </Typography>
                                    )}
                                </Box>

                                {puzzleStatus === 'wrong' && (
                                    <Box
                                        sx={{
                                            p: 1.5,
                                            borderRadius: 2,
                                            bgcolor: alpha(ERROR_RED, 0.08),
                                            border: `1px solid ${alpha(ERROR_RED, 0.3)}`,
                                        }}
                                    >
                                        <Typography variant="body2" sx={{ color: ERROR_RED, fontWeight: 700 }}>
                                            {pick(
                                                "That's not the strongest continuation — try again or use a hint!",
                                                'Esa no es la continuación más fuerte — ¡inténtalo de nuevo o usa una pista!',
                                                'Essa não é a continuação mais forte — tente novamente ou use uma dica!'
                                            )}
                                        </Typography>
                                    </Box>
                                )}

                                {showHint && puzzleStatus !== 'solved' && (
                                    <Box
                                        sx={{
                                            p: 1.5,
                                            borderRadius: 2,
                                            bgcolor: alpha(QUIZ_AMBER, 0.1),
                                            border: `1px solid ${alpha(QUIZ_AMBER, 0.35)}`,
                                        }}
                                    >
                                        <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 600 }}>
                                            <strong>{pick('Hint:', 'Pista:', 'Dica:')}</strong>{' '}
                                            {puzzle.hint
                                                ? tCms(puzzle.hint)
                                                : pick(
                                                      `Look at the highlighted arrow (${puzzle.solutionSan}).`,
                                                      `Mira la flecha resaltada (${puzzle.solutionSan}).`,
                                                      `Observe a seta destacada (${puzzle.solutionSan}).`
                                                  )}
                                        </Typography>
                                    </Box>
                                )}

                                {puzzleStatus === 'solved' && (
                                    <Box
                                        sx={{
                                            p: 2,
                                            borderRadius: 2.5,
                                            bgcolor: alpha(SUCCESS_GREEN, 0.1),
                                            border: `1px solid ${alpha(SUCCESS_GREEN, 0.35)}`,
                                        }}
                                    >
                                        <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                                            <CheckCircleRoundedIcon sx={{ color: SUCCESS_GREEN, fontSize: 20 }} />
                                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: SUCCESS_GREEN }}>
                                                {pick('Solved!', '¡Resuelto!', 'Resolvido!')} ({puzzle.solutionSan})
                                            </Typography>
                                        </Stack>
                                        {puzzle.explanation && (
                                            <Typography variant="body2" sx={{ color: 'text.primary' }}>
                                                {tCms(puzzle.explanation)}
                                            </Typography>
                                        )}
                                    </Box>
                                )}

                                <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
                                    {puzzleStatus !== 'solved' && (
                                        <Button
                                            variant="outlined"
                                            size="small"
                                            startIcon={<LightbulbOutlinedIcon fontSize="small" />}
                                            onClick={() => setShowHint((h) => !h)}
                                            sx={{
                                                borderRadius: 2,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                borderColor: 'divider',
                                                color: 'text.primary',
                                            }}
                                        >
                                            {showHint
                                                ? pick('Hide Hint', 'Ocultar pista', 'Ocultar dica')
                                                : pick('Show Hint', 'Ver pista', 'Ver dica')}
                                        </Button>
                                    )}
                                    <Button
                                        variant="outlined"
                                        size="small"
                                        startIcon={<RestartAltRoundedIcon fontSize="small" />}
                                        onClick={handleResetPuzzle}
                                        sx={{
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            borderColor: 'divider',
                                            color: 'text.secondary',
                                        }}
                                    >
                                        {pick('Reset', 'Reiniciar', 'Reiniciar')}
                                    </Button>
                                </Stack>
                            </Stack>
                        ) : null}

                        {completed && (
                            <Stack direction="row" spacing={1.25} sx={{ mt: 3 }}>
                                <Button
                                    fullWidth
                                    variant="contained"
                                    endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
                                    onClick={onNextLesson}
                                    sx={{
                                        py: 1.15,
                                        borderRadius: 2.25,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        bgcolor: BRAND_BLUE,
                                        boxShadow: 'none',
                                        '&:hover': { bgcolor: '#124578', boxShadow: 'none' },
                                    }}
                                >
                                    {nextLesson
                                        ? `${pick('Next:', 'Siguiente:', 'Próximo:')} ${tCms(nextLesson.title)}`
                                        : pick(
                                              'Next: Memory Review',
                                              'Siguiente: Repaso de memoria',
                                              'Próximo: Revisão de memória'
                                          )}
                                </Button>
                            </Stack>
                        )}
                    </Card>
                </Box>
            </Box>
        </DashboardContent>
    );
}
