import { useRef, useMemo, useState, Fragment, useEffect, useCallback } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';

import {
    getFoundationLesson,
    completeFoundationLesson,
    type FoundationRoadmapResponse,
    type FoundationLessonDetailResponse,
} from 'src/api/foundations';
import {
    ChessBoard,
    BOARD_THEMES,
    ChessSoundToggle,
    type BoardThemeKey,
} from 'src/components/chess-board';
import { MuleGemIcon } from 'src/components/gem';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import { parseFen, applyUciMove, type ChessPosition } from 'src/utils/chess-engine';
import { translateBoardThemeLabel } from 'src/utils/chess-i18n';
import { useAppLanguage, type AppLanguage } from 'src/utils/i18n';
import { useTranslatedMap } from 'src/utils/use-translated-text';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#d97706';
const SUCCESS_GREEN = '#059669';
const BOARD_THEME_STORAGE_KEY = 'mule-chess:board-theme';
const BOARD_THEME_KEYS: BoardThemeKey[] = ['nordic', 'walnut', 'emerald'];

const popInAnimation = keyframes`
    0% { opacity: 0; transform: translateY(6px) scale(0.985); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
`;

function loadSavedBoardTheme(): BoardThemeKey {
    try {
        const saved = window.localStorage.getItem(BOARD_THEME_STORAGE_KEY);
        if (saved && (saved === 'nordic' || saved === 'walnut' || saved === 'emerald')) {
            return saved;
        }
    } catch {
        // Ignore storage restrictions
    }
    return 'nordic';
}

function renderTextWithSquareChips(text: string) {
    const parts = text.split(/(\b[a-h][1-8]\b)/g);
    return parts.map((part, idx) => {
        if (/^[a-h][1-8]$/.test(part)) {
            return (
                <Box
                    key={`${part}-${idx}`}
                    component="span"
                    sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        px: 0.75,
                        py: '1px',
                        mx: '1px',
                        borderRadius: 1,
                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                        fontSize: '0.82em',
                        fontWeight: 700,
                        bgcolor: 'background.neutral',
                        border: '1px solid #d6dfeb',
                        color: 'text.primary',
                        lineHeight: 1.4,
                        verticalAlign: 'baseline',
                    }}
                >
                    {part}
                </Box>
            );
        }
        return <Fragment key={idx}>{part}</Fragment>;
    });
}

function formatLessonTypeLabel(
    type: FoundationLessonDetailResponse['lessonType'],
    lang: AppLanguage
): string {
    if (type === 'DRILL') return lang === 'pt' ? 'Prática' : lang === 'es' ? 'Práctica' : 'Drill';
    if (type === 'MASTERY')
        return lang === 'pt' ? 'Maestria' : lang === 'es' ? 'Maestría' : 'Mastery';
    return lang === 'pt' ? 'Lição' : lang === 'es' ? 'Lección' : 'Lesson';
}

type LessonPlayerViewProps = {
    lessonId: number;
};

export function LessonPlayerView({ lessonId }: LessonPlayerViewProps) {
    const router = useRouter();
    const { lang, pick } = useAppLanguage();

    const [lesson, setLesson] = useState<FoundationLessonDetailResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [stepIndex, setStepIndex] = useState(0);
    const [moveCursor, setMoveCursor] = useState(0);
    const [position, setPosition] = useState<ChessPosition | null>(null);
    const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
    const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
    const [stepSolved, setStepSolved] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const [waitingReply, setWaitingReply] = useState(false);

    const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(loadSavedBoardTheme);
    const [completing, setCompleting] = useState(false);
    const [finished, setFinished] = useState(false);
    const [updatedRoadmap, setUpdatedRoadmap] = useState<FoundationRoadmapResponse | null>(null);

    const timerRef = useRef<number | null>(null);

    const clearTimer = () => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    };

    useEffect(() => () => clearTimer(), []);

    const handleBoardThemeChange = (nextTheme: BoardThemeKey) => {
        setBoardTheme(nextTheme);
        try {
            window.localStorage.setItem(BOARD_THEME_STORAGE_KEY, nextTheme);
        } catch {
            // Ignore storage restrictions
        }
    };

    const initStep = useCallback((detail: FoundationLessonDetailResponse, idx: number) => {
        clearTimer();
        const step = detail.steps[idx];
        if (!step) return;
        setStepIndex(idx);
        setMoveCursor(0);
        setPosition(parseFen(step.fen));
        setLastMove(null);
        setSelectedSquare(null);
        setFeedback('idle');
        setStepSolved(false);
        setShowHint(false);
        setWaitingReply(false);
    }, []);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        setFinished(false);
        setUpdatedRoadmap(null);
        setLesson(null);

        getFoundationLesson(lessonId)
            .then((data) => {
                if (cancelled) return;
                setLesson(data);
                if (data.steps.length > 0) {
                    initStep(data, 0);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setError(
                        pick(
                            'Could not load this lesson. Please go back and try again.',
                            'No se pudo cargar esta lección. Vuelve atrás e inténtalo de nuevo.',
                            'Não foi possível carregar esta lição. Volte e tente novamente.'
                        )
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
            clearTimer();
        };
    }, [lessonId, initStep, pick]);

    const currentStep = useMemo(() => {
        if (!lesson || !lesson.steps[stepIndex]) return null;
        return lesson.steps[stepIndex];
    }, [lesson, stepIndex]);

    const translatableLessonTexts = useMemo(() => {
        if (!lesson) return [];
        const list: Array<string | null | undefined> = [lesson.title];
        for (const step of lesson.steps) {
            list.push(step.title, step.instruction, step.hint, step.explanation);
        }
        return list;
    }, [lesson]);
    const tLesson = useTranslatedMap(translatableLessonTexts);

    const hintArrow = useMemo(() => {
        if (!showHint || stepSolved || waitingReply || !currentStep) return null;
        const expected = currentStep.solutionMoves[moveCursor]?.trim().toLowerCase();
        if (!expected || expected.length < 4) return null;
        return {
            from: expected.slice(0, 2),
            to: expected.slice(2, 4),
        };
    }, [showHint, stepSolved, waitingReply, currentStep, moveCursor]);

    const handlePlayerMove = (uci: string) => {
        if (!currentStep || !position || stepSolved || waitingReply) return;

        const expected = currentStep.solutionMoves[moveCursor]?.trim().toLowerCase();
        if (!expected) return;

        const nextPos = applyUciMove(position, uci);
        if (!nextPos) return;

        const normalizedMove = uci.slice(0, 4).toLowerCase();
        const normalizedExpected = expected.slice(0, 4).toLowerCase();

        if (normalizedMove !== normalizedExpected) {
            setPosition(nextPos);
            setLastMove({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
            setFeedback('wrong');

            const snapshotPosition = position;
            clearTimer();
            timerRef.current = window.setTimeout(() => {
                setPosition(snapshotPosition);
                setLastMove(null);
                setFeedback('idle');
            }, 680);
            return;
        }

        setPosition(nextPos);
        setLastMove({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
        setShowHint(false);

        const nextCursor = moveCursor + 1;
        if (nextCursor >= currentStep.solutionMoves.length) {
            setMoveCursor(nextCursor);
            setFeedback('correct');
            setStepSolved(true);
            return;
        }

        setWaitingReply(true);
        setFeedback('idle');
        const replyUci = currentStep.solutionMoves[nextCursor]?.trim().toLowerCase();

        clearTimer();
        timerRef.current = window.setTimeout(() => {
            const afterReply = replyUci ? applyUciMove(nextPos, replyUci) : null;
            if (afterReply && replyUci) {
                setPosition(afterReply);
                setLastMove({ from: replyUci.slice(0, 2), to: replyUci.slice(2, 4) });
            }
            const afterReplyCursor = nextCursor + 1;
            setMoveCursor(afterReplyCursor);
            setWaitingReply(false);
            if (afterReplyCursor >= currentStep.solutionMoves.length) {
                setFeedback('correct');
                setStepSolved(true);
            }
        }, 450);
    };

    const handleNext = useCallback(async () => {
        if (!lesson || completing) return;
        const nextIdx = stepIndex + 1;
        if (nextIdx < lesson.steps.length) {
            initStep(lesson, nextIdx);
            return;
        }

        setCompleting(true);
        try {
            const roadmap = await completeFoundationLesson(lesson.id);
            setUpdatedRoadmap(roadmap);
            setFinished(true);
        } catch {
            setError(
                pick(
                    'Could not save your lesson completion. Please try again.',
                    'No se pudo guardar el progreso de tu lección. Inténtalo de nuevo.',
                    'Não foi possível salvar a conclusão da lição. Tente novamente.'
                )
            );
        } finally {
            setCompleting(false);
        }
    }, [lesson, completing, stepIndex, initStep, pick]);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (loading || finished || !lesson || !currentStep) return;
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

            const key = e.key.toLowerCase();
            if (key === 'h' && !stepSolved && !waitingReply) {
                setShowHint((prev) => !prev);
            } else if (key === 'r' && !waitingReply) {
                initStep(lesson, stepIndex);
            } else if (key === 'enter' && stepSolved && !completing) {
                void handleNext();
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [loading, finished, lesson, currentStep, stepSolved, waitingReply, completing, stepIndex, initStep, handleNext]);

    const playerMovesTotal = currentStep
        ? Math.ceil(currentStep.solutionMoves.length / 2)
        : 1;
    const playerMoveNumber = Math.min(Math.floor(moveCursor / 2) + 1, playerMovesTotal);

    const calloutState = useMemo(() => {
        if (stepSolved && currentStep) {
            return {
                key: 'solved',
                bg: '#ecfdf5',
                border: '#a7f3d0',
                iconBg: SUCCESS_GREEN,
                iconColor: '#ffffff',
                headingColor: '#047857',
                heading: pick('Brilliant Move!', '¡Jugada brillante!', 'Lance brilhante!'),
                body: currentStep.explanation
                    ? tLesson(currentStep.explanation)
                    : pick(
                          'Great job executing the exact move.',
                          'Excelente trabajo ejecutando la jugada exacta.',
                          'Ótimo trabalho executando o lance exato.'
                      ),
                icon: <CheckCircleRoundedIcon sx={{ fontSize: 17 }} />,
            };
        }
        if (feedback === 'wrong') {
            return {
                key: 'wrong',
                bg: 'rgba(234, 88, 12, 0.14)',
                border: 'rgba(234, 88, 12, 0.35)',
                iconBg: '#ea580c',
                iconColor: '#ffffff',
                headingColor: '#ea580c',
                heading: pick('Not Quite', 'Casi', 'Quase lá'),
                body: pick(
                    'Look closely at the position and try another move, or press H for a hint.',
                    'Observa bien la posición e intenta otra jugada, o presiona H para una pista.',
                    'Observe bem a posição e tente outro lance, ou pressione H para uma dica.'
                ),
                icon: <ErrorOutlineRoundedIcon sx={{ fontSize: 17 }} />,
            };
        }
        if (waitingReply) {
            return {
                key: 'waiting',
                bg: alpha(BRAND_BLUE, 0.1),
                border: alpha(BRAND_BLUE, 0.25),
                iconBg: BRAND_BLUE,
                iconColor: '#ffffff',
                headingColor: '#38bdf8',
                heading: pick('Great Move!', '¡Gran jugada!', 'Ótimo lance!'),
                body: pick(
                    "Watching your opponent's response…",
                    'Observando la respuesta del rival…',
                    'Aguardando a resposta do adversário…'
                ),
                icon: <InfoOutlinedIcon sx={{ fontSize: 17 }} />,
            };
        }
        if (showHint && currentStep) {
            return {
                key: 'hint',
                bg: 'rgba(245, 158, 11, 0.14)',
                border: 'rgba(245, 158, 11, 0.35)',
                iconBg: ACCENT_ORANGE,
                iconColor: '#ffffff',
                headingColor: '#f59e0b',
                heading: pick('Coach Hint', 'Pista del entrenador', 'Dica do treinador'),
                body: currentStep.hint
                    ? tLesson(currentStep.hint)
                    : pick(
                          'Follow the arrow highlighted on the board.',
                          'Sigue la flecha resaltada en el tablero.',
                          'Siga a seta destacada no tabuleiro.'
                      ),
                icon: <LightbulbOutlinedIcon sx={{ fontSize: 17 }} />,
            };
        }
        return {
            key: `idle-${selectedSquare ? 'sel' : 'none'}`,
            bg: 'background.neutral',
            border: 'var(--palette-divider)',
            iconBg: alpha(BRAND_BLUE, 0.14),
            iconColor: '#38bdf8',
            headingColor: '#38bdf8',
            heading:
                playerMovesTotal > 1
                    ? pick(
                          `Sequence · Move ${playerMoveNumber} of ${playerMovesTotal}`,
                          `Secuencia · Jugada ${playerMoveNumber} de ${playerMovesTotal}`,
                          `Sequência · Lance ${playerMoveNumber} de ${playerMovesTotal}`
                      )
                    : pick('How to Play', 'Cómo jugar', 'Como jogar'),
            body: selectedSquare
                ? pick(
                      `Square ${selectedSquare} selected — click or drop onto one of the highlighted target squares.`,
                      `Casilla ${selectedSquare} seleccionada — haz clic o suelta en una de las casillas resaltadas.`,
                      `Casa ${selectedSquare} selecionada — clique ou solte em uma das casas destacadas.`
                  )
                : pick(
                      'Click or drag a piece to inspect its legal squares. Press H anytime for a visual hint.',
                      'Haz clic o arrastra una pieza para ver sus casillas legales. Presiona H en cualquier momento para ver una pista visual.',
                      'Clique ou arraste uma peça para ver suas casas legais. Pressione H a qualquer momento para ver uma dica visual.'
                  ),
            icon: <InfoOutlinedIcon sx={{ fontSize: 17 }} />,
        };
    }, [
        stepSolved,
        currentStep,
        feedback,
        waitingReply,
        showHint,
        selectedSquare,
        playerMovesTotal,
        playerMoveNumber,
        pick,
        tLesson,
    ]);

    return (
        <DashboardContent maxWidth="xl" sx={{ pt: { xs: 1.5, lg: 2.5 }, pb: 6 }}>
            <Box sx={{ maxWidth: 1220, mx: 'auto', width: '100%' }}>
                {/* Unified Lesson Top Bar */}
                <Paper
                    elevation={0}
                    sx={{
                        mb: { xs: 2.5, md: 3.5 },
                        px: { xs: 2, sm: 2.5 },
                        py: 1.5,
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        border: '1px solid var(--palette-divider)',
                        boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)',
                    }}
                >
                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={2}
                    >
                        {/* Left: Back Button + Section / Lesson Breadcrumb */}
                        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
                            <Button
                                size="small"
                                startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 17 }} />}
                                onClick={() => router.push('/foundations')}
                                sx={{
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    fontSize: '0.8125rem',
                                    color: 'text.secondary',
                                    bgcolor: 'background.neutral',
                                    border: '1px solid var(--palette-divider)',
                                    px: 1.5,
                                    py: 0.65,
                                    borderRadius: 2,
                                    flexShrink: 0,
                                    '&:hover': {
                                        bgcolor: alpha(BRAND_BLUE, 0.06),
                                        borderColor: alpha(BRAND_BLUE, 0.25),
                                        color: BRAND_BLUE,
                                    },
                                }}
                            >
                                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                                    {pick('Learn Chess', 'Aprender Ajedrez', 'Aprender Xadrez')}
                                </Box>
                            </Button>

                            {lesson && (
                                <Box sx={{ minWidth: 0 }}>
                                    <Stack direction="row" alignItems="center" spacing={0.75}>
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 600,
                                                color: 'text.secondary',
                                                lineHeight: 1.2,
                                                whiteSpace: 'nowrap',
                                            }}
                                        >
                                            {pick(
                                                `Section ${lesson.sectionNumber}`,
                                                `Sección ${lesson.sectionNumber}`,
                                                `Seção ${lesson.sectionNumber}`
                                            )}
                                        </Typography>
                                        <Box
                                            component="span"
                                            sx={{
                                                width: 3,
                                                height: 3,
                                                borderRadius: '50%',
                                                bgcolor: 'background.neutral',
                                            }}
                                        />
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 700,
                                                color: BRAND_BLUE,
                                                lineHeight: 1.2,
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.04em',
                                                fontSize: '0.6875rem',
                                            }}
                                        >
                                            {formatLessonTypeLabel(lesson.lessonType, lang)}
                                        </Typography>
                                    </Stack>
                                    <Typography
                                        variant="subtitle2"
                                        noWrap
                                        sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.3 }}
                                    >
                                        {tLesson(lesson.title)}
                                    </Typography>
                                </Box>
                            )}
                        </Stack>

                        {/* Center: Unified Segmented Progress Stepper (Desktop) */}
                        {lesson && !finished && (
                            <Stack
                                direction="row"
                                spacing={0.75}
                                sx={{
                                    display: { xs: 'none', md: 'flex' },
                                    width: 210,
                                    flexShrink: 0,
                                }}
                                aria-label="Lesson progress"
                            >
                                {lesson.steps.map((step, idx) => {
                                    const isDone = idx < stepIndex || (idx === stepIndex && stepSolved);
                                    const isActive = idx === stepIndex;
                                    return (
                                        <Box
                                            key={step.id}
                                            sx={{
                                                flex: 1,
                                                height: 7,
                                                borderRadius: 999,
                                                bgcolor: isDone
                                                    ? SUCCESS_GREEN
                                                    : isActive
                                                      ? BRAND_BLUE
                                                      : 'background.neutral',
                                                transition: 'background-color 0.25s ease',
                                            }}
                                        />
                                    );
                                })}
                            </Stack>
                        )}

                        {/* Right: Board Theme Swatches + XP Pill */}
                        <Stack direction="row" alignItems="center" spacing={1.25} sx={{ flexShrink: 0 }}>
                            {!finished && (
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={0.5}
                                    sx={{
                                        display: { xs: 'none', sm: 'flex' },
                                        px: 0.75,
                                        py: 0.5,
                                        borderRadius: 999,
                                        bgcolor: 'background.neutral',
                                        border: '1px solid var(--palette-divider)',
                                    }}
                                >
                                    {BOARD_THEME_KEYS.map((key) => {
                                        const themeItem = BOARD_THEMES[key];
                                        const active = boardTheme === key;
                                        return (
                                            <Tooltip
                                                key={key}
                                                title={pick(
                                                    `${themeItem.label} board`,
                                                    `Tablero ${translateBoardThemeLabel(themeItem.label, lang)}`,
                                                    `Tabuleiro ${translateBoardThemeLabel(themeItem.label, lang)}`
                                                )}
                                                arrow
                                            >
                                                <Box
                                                    component="button"
                                                    type="button"
                                                    onClick={() => handleBoardThemeChange(key)}
                                                    aria-label={`${themeItem.label} board theme`}
                                                    sx={{
                                                        width: 18,
                                                        height: 18,
                                                        borderRadius: '50%',
                                                        border: active
                                                            ? '2px solid #0f172a'
                                                            : '2px solid transparent',
                                                        p: '2px',
                                                        bgcolor: 'transparent',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        transition: 'transform 120ms ease, border-color 120ms ease',
                                                        '&:hover': { transform: 'scale(1.12)' },
                                                    }}
                                                >
                                                    <Box
                                                        sx={{
                                                            width: '100%',
                                                            height: '100%',
                                                            borderRadius: '50%',
                                                            bgcolor: themeItem.swatch,
                                                        }}
                                                    />
                                                </Box>
                                            </Tooltip>
                                        );
                                    })}
                                </Stack>
                            )}

                            {lesson && (
                                <Chip
                                    icon={<MuleGemIcon size={16} sx={{ ml: 0.75 }} />}
                                    label={`+${lesson.xpReward} ${pick('Gems', 'Gemas', 'Gemas')}`}
                                    size="small"
                                    sx={{
                                        fontWeight: 800,
                                        fontSize: '0.75rem',
                                        height: 28,
                                        bgcolor: '#e0f2fe',
                                        color: '#0369a1',
                                        border: '1px solid #bae6fd',
                                        '& .MuiChip-label': { pl: 0.5, pr: 1.25 },
                                    }}
                                />
                            )}
                        </Stack>
                    </Stack>

                    {/* Mobile Segmented Progress Bar */}
                    {lesson && !finished && (
                        <Stack
                            direction="row"
                            spacing={0.75}
                            sx={{
                                display: { xs: 'flex', md: 'none' },
                                mt: 1.5,
                                pt: 1.25,
                                borderTop: '1px solid var(--palette-divider)',
                            }}
                        >
                            {lesson.steps.map((step, idx) => {
                                const isDone = idx < stepIndex || (idx === stepIndex && stepSolved);
                                const isActive = idx === stepIndex;
                                return (
                                    <Box
                                        key={step.id}
                                        sx={{
                                            flex: 1,
                                            height: 6,
                                            borderRadius: 999,
                                            bgcolor: isDone
                                                ? SUCCESS_GREEN
                                                : isActive
                                                  ? BRAND_BLUE
                                                  : 'background.neutral',
                                            transition: 'background-color 0.25s ease',
                                        }}
                                    />
                                );
                            })}
                        </Stack>
                    )}
                </Paper>

                {loading && (
                    <Box sx={{ py: 14, display: 'flex', justifyContent: 'center' }}>
                        <CircularProgress sx={{ color: BRAND_BLUE }} />
                    </Box>
                )}

                {!loading && error && (
                    <Alert severity="error" sx={{ borderRadius: 2.5 }}>
                        {error}
                    </Alert>
                )}

                {/* Lesson Completed Celebration View */}
                {!loading && !error && finished && lesson && (
                    <Paper
                        elevation={0}
                        sx={{
                            maxWidth: 540,
                            mx: 'auto',
                            p: { xs: 4, sm: 5 },
                            textAlign: 'center',
                            borderRadius: 4,
                            bgcolor: 'background.paper',
                            border: '1px solid var(--palette-divider)',
                            boxShadow: '0 16px 40px -12px rgba(15, 23, 42, 0.1)',
                            animation: `${popInAnimation} 280ms cubic-bezier(0.22, 1, 0.36, 1)`,
                        }}
                    >
                        <Box
                            sx={{
                                width: 84,
                                height: 84,
                                borderRadius: '50%',
                                mx: 'auto',
                                mb: 2.5,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                bgcolor: 'rgba(16, 185, 129, 0.14)',
                                border: '1px solid #a7f3d0',
                                boxShadow: `0 0 0 8px ${alpha(SUCCESS_GREEN, 0.08)}`,
                                color: SUCCESS_GREEN,
                            }}
                        >
                            <EmojiEventsRoundedIcon sx={{ fontSize: 44 }} />
                        </Box>

                        <Typography
                            variant="overline"
                            sx={{ fontWeight: 800, color: SUCCESS_GREEN, letterSpacing: '0.08em' }}
                        >
                            {pick(
                                `Section ${lesson.sectionNumber} · Completed`,
                                `Sección ${lesson.sectionNumber} · Completada`,
                                `Seção ${lesson.sectionNumber} · Concluída`
                            )}
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary', mt: 0.5, mb: 1 }}>
                            {pick('Lesson Complete!', '¡Lección completada!', 'Lição concluída!')}
                        </Typography>
                        <Typography sx={{ color: 'text.secondary', mb: 3.5, fontSize: '0.95rem' }}>
                            {pick('You mastered ', 'Has dominado ', 'Você dominou ')}
                            <strong style={{ color: 'var(--palette-text-primary)' }}>
                                {tLesson(lesson.title)}
                            </strong>
                            .
                        </Typography>

                        <Stack direction="row" spacing={1.5} justifyContent="center" mb={4}>
                            <Box
                                sx={{
                                    flex: 1,
                                    maxWidth: 180,
                                    py: 1.5,
                                    px: 2,
                                    borderRadius: 2.5,
                                    bgcolor: 'rgba(14, 165, 233, 0.14)',
                                    border: '1px solid #bae6fd',
                                }}
                            >
                                <Stack direction="row" alignItems="center" justifyContent="center" spacing={0.65}>
                                    <MuleGemIcon size={20} />
                                    <Typography variant="h6" sx={{ fontWeight: 800, color: '#0369a1' }}>
                                        +{lesson.xpReward} {pick('Gems', 'Gemas', 'Gemas')}
                                    </Typography>
                                </Stack>
                                <Typography variant="caption" sx={{ color: '#0c4a6e', fontWeight: 600 }}>
                                    {pick('Mule Gems Earned', 'Mule Gems ganadas', 'Mule Gems ganhas')}
                                </Typography>
                            </Box>

                            {updatedRoadmap && (
                                <Box
                                    sx={{
                                        flex: 1,
                                        maxWidth: 180,
                                        py: 1.5,
                                        px: 2,
                                        borderRadius: 2.5,
                                        bgcolor: 'rgba(234, 88, 12, 0.12)',
                                        border: '1px solid #fed7aa',
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" justifyContent="center" spacing={0.5}>
                                        <LocalFireDepartmentRoundedIcon sx={{ fontSize: 18, color: '#ea580c' }} />
                                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#c2410c' }}>
                                            {updatedRoadmap.currentStreak}{' '}
                                            {updatedRoadmap.currentStreak === 1
                                                ? pick('Day', 'Día', 'Dia')
                                                : pick('Days', 'Días', 'Dias')}
                                        </Typography>
                                    </Stack>
                                    <Typography variant="caption" sx={{ color: '#9a3412', fontWeight: 600 }}>
                                        {pick('Current Streak', 'Racha actual', 'Sequência atual')}
                                    </Typography>
                                </Box>
                            )}
                        </Stack>

                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center">
                            {updatedRoadmap?.activeLessonId && (
                                <Button
                                    variant="contained"
                                    size="large"
                                    endIcon={<ArrowForwardRoundedIcon />}
                                    onClick={() =>
                                        router.push(`/foundations/lessons/${updatedRoadmap.activeLessonId}`)
                                    }
                                    sx={{
                                        px: 3.5,
                                        py: 1.25,
                                        borderRadius: 2.5,
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        bgcolor: BRAND_BLUE,
                                        boxShadow: `0 6px 18px ${alpha(BRAND_BLUE, 0.28)}`,
                                        '&:hover': { bgcolor: '#124578' },
                                    }}
                                >
                                    {pick('Next Lesson', 'Siguiente lección', 'Próxima lição')}
                                </Button>
                            )}
                            <Button
                                variant={updatedRoadmap?.activeLessonId ? 'outlined' : 'contained'}
                                size="large"
                                onClick={() => router.push('/foundations')}
                                sx={{
                                    px: 3,
                                    py: 1.25,
                                    borderRadius: 2.5,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    ...(updatedRoadmap?.activeLessonId
                                        ? {
                                              borderColor: 'divider',
                                              color: 'text.secondary',
                                              '&:hover': { bgcolor: 'background.neutral', borderColor: '#94a3b8' },
                                          }
                                        : { bgcolor: BRAND_BLUE, '&:hover': { bgcolor: '#124578' } }),
                                }}
                            >
                                {pick(
                                    'Back to Learn Chess',
                                    'Volver a Aprender Ajedrez',
                                    'Voltar para Aprender Xadrez'
                                )}
                            </Button>
                        </Stack>
                    </Paper>
                )}

                {/* Main Two-Column Lesson Stage (Chess.com board proportions) */}
                {!loading && !error && !finished && lesson && currentStep && position && (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: '1fr',
                                md: 'minmax(0, 1.25fr) minmax(300px, 380px)',
                                xl: 'minmax(0, 1.38fr) minmax(350px, 430px)',
                            },
                            gap: { xs: 2.5, md: 3 },
                            alignItems: 'stretch',
                        }}
                    >
                        {/* LEFT COLUMN: Large Chess.com-style Board + Subtle Footer Strip */}
                        <Box
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                minWidth: 0,
                            }}
                        >
                            <Box sx={{ width: '100%', maxWidth: 'min(660px, calc(100vh - 175px))' }}>
                                <ChessBoard
                                    position={position}
                                    orientation={currentStep.playerColor}
                                    interactive={!stepSolved && !waitingReply}
                                    lastMove={lastMove}
                                    hintSquares={showHint && !stepSolved ? currentStep.highlightSquares : []}
                                    hintArrow={hintArrow}
                                    feedback={feedback}
                                    boardTheme={boardTheme}
                                    maxWidth="100%"
                                    onMove={handlePlayerMove}
                                    onSelectionChange={setSelectedSquare}
                                />
                            </Box>

                            {/* Board Meta Strip */}
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                sx={{
                                    width: '100%',
                                    maxWidth: 'min(660px, calc(100vh - 175px))',
                                    mt: 1.5,
                                    px: 0.75,
                                }}
                            >
                                <Stack direction="row" alignItems="center" spacing={0.75}>
                                    <ChessSoundToggle />
                                    <Box
                                        sx={{
                                            width: 10,
                                            height: 10,
                                            borderRadius: '50%',
                                            bgcolor:
                                                currentStep.playerColor === 'w' ? 'background.paper' : 'text.primary',
                                            border: '1.5px solid #475569',
                                        }}
                                    />
                                    <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                                        {currentStep.playerColor === 'w'
                                            ? pick(
                                                  'White perspective',
                                                  'Perspectiva de Blancas',
                                                  'Perspectiva das Brancas'
                                              )
                                            : pick(
                                                  'Black perspective',
                                                  'Perspectiva de Negras',
                                                  'Perspectiva das Pretas'
                                              )}
                                    </Typography>
                                </Stack>

                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontFamily:
                                            'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                                        fontWeight: 600,
                                        color: stepSolved ? SUCCESS_GREEN : 'text.secondary',
                                    }}
                                >
                                    {lastMove
                                        ? `${lastMove.from} → ${lastMove.to}${stepSolved ? ' ✓' : ''}`
                                        : pick('H hint · R reset', 'H pista · R reiniciar', 'H dica · R reiniciar')}
                                </Typography>
                            </Stack>
                        </Box>

                        {/* RIGHT COLUMN: Full-Height Balanced Coach Panel */}
                        <Paper
                            elevation={0}
                            sx={{
                                borderRadius: 3.5,
                                bgcolor: 'background.paper',
                                border: '1px solid var(--palette-divider)',
                                boxShadow: '0 8px 28px -8px rgba(15, 23, 42, 0.08)',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                overflow: 'hidden',
                            }}
                        >
                            {/* Zone 1: Exercise Prompt */}
                            <Box sx={{ p: { xs: 2.5, sm: 3.25 }, pb: 2 }}>
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    spacing={1}
                                    sx={{ mb: 2.25 }}
                                >
                                    <Chip
                                        size="small"
                                        label={pick(
                                            `Exercise ${stepIndex + 1} of ${lesson.steps.length}`,
                                            `Ejercicio ${stepIndex + 1} de ${lesson.steps.length}`,
                                            `Exercício ${stepIndex + 1} de ${lesson.steps.length}`
                                        )}
                                        sx={{
                                            fontWeight: 800,
                                            fontSize: '0.75rem',
                                            bgcolor: alpha(BRAND_BLUE, 0.09),
                                            color: BRAND_BLUE,
                                        }}
                                    />

                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={0.75}
                                        sx={{
                                            px: 1.25,
                                            py: 0.45,
                                            borderRadius: 999,
                                            bgcolor: 'background.neutral',
                                            border: '1px solid var(--palette-divider)',
                                        }}
                                    >
                                        <Box
                                            sx={{
                                                width: 10,
                                                height: 10,
                                                borderRadius: '50%',
                                                bgcolor:
                                                    currentStep.playerColor === 'w'
                                                        ? '#ffffff'
                                                        : '#1e293b',
                                                border: '1.5px solid #475569',
                                            }}
                                        />
                                        <Typography
                                            variant="caption"
                                            sx={{ fontWeight: 700, color: 'text.secondary', lineHeight: 1 }}
                                        >
                                            {currentStep.playerColor === 'w'
                                                ? pick('White to move', 'Turno de Blancas', 'Vez das Brancas')
                                                : pick('Black to move', 'Turno de Negras', 'Vez das Pretas')}
                                        </Typography>
                                    </Stack>
                                </Stack>

                                <Typography
                                    variant="h4"
                                    sx={{
                                        fontWeight: 800,
                                        color: 'text.primary',
                                        letterSpacing: '-0.02em',
                                        lineHeight: 1.25,
                                        mb: 1.25,
                                    }}
                                >
                                    {tLesson(currentStep.title)}
                                </Typography>

                                <Typography
                                    sx={{
                                        color: 'text.secondary',
                                        fontSize: '0.9625rem',
                                        lineHeight: 1.65,
                                    }}
                                >
                                    {renderTextWithSquareChips(tLesson(currentStep.instruction))}
                                </Typography>
                            </Box>

                            {/* Zone 2: Dynamic Coach Callout / Feedback Card */}
                            <Box
                                sx={{
                                    px: { xs: 2.5, sm: 3.25 },
                                    py: 1.5,
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                }}
                            >
                                <Box
                                    key={calloutState.key}
                                    sx={{
                                        p: 2.25,
                                        borderRadius: 2.5,
                                        bgcolor: calloutState.bg,
                                        border: `1px solid ${calloutState.border}`,
                                        animation: `${popInAnimation} 220ms cubic-bezier(0.22, 1, 0.36, 1)`,
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ mb: 1 }}>
                                        <Box
                                            sx={{
                                                width: 28,
                                                height: 28,
                                                borderRadius: 1.5,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                bgcolor: calloutState.iconBg,
                                                color: calloutState.iconColor,
                                                flexShrink: 0,
                                            }}
                                        >
                                            {calloutState.icon}
                                        </Box>
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 800,
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.06em',
                                                color: calloutState.headingColor,
                                            }}
                                        >
                                            {calloutState.heading}
                                        </Typography>
                                    </Stack>

                                    <Typography
                                        variant="body2"
                                        sx={{
                                            color: 'text.secondary',
                                            lineHeight: 1.6,
                                            fontSize: '0.875rem',
                                        }}
                                    >
                                        {renderTextWithSquareChips(calloutState.body)}
                                    </Typography>
                                </Box>
                            </Box>

                            {/* Zone 3: Docked Action Footer */}
                            <Box
                                sx={{
                                    p: { xs: 2.5, sm: 3 },
                                    pt: 2.25,
                                    mt: 1,
                                    bgcolor: 'background.neutral',
                                    borderTop: '1px solid var(--palette-divider)',
                                }}
                            >
                                <Stack spacing={1.25}>
                                    <Stack direction="row" spacing={1.25}>
                                        <Button
                                            fullWidth
                                            variant="outlined"
                                            disabled={stepSolved || waitingReply}
                                            startIcon={
                                                <LightbulbOutlinedIcon
                                                    sx={{
                                                        color: showHint ? ACCENT_ORANGE : BRAND_BLUE,
                                                    }}
                                                />
                                            }
                                            onClick={() => setShowHint((prev) => !prev)}
                                            sx={{
                                                py: 1,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                fontSize: '0.85rem',
                                                borderRadius: 2,
                                                bgcolor: showHint ? '#fefce8' : 'background.paper',
                                                color: showHint ? '#b45309' : 'text.primary',
                                                borderColor: showHint ? '#f59e0b' : 'divider',
                                                '&:hover': {
                                                    bgcolor: showHint
                                                        ? '#fef3c7'
                                                        : alpha(BRAND_BLUE, 0.04),
                                                    borderColor: showHint ? '#d97706' : BRAND_BLUE,
                                                },
                                            }}
                                        >
                                            {showHint
                                                ? pick('Hide Hint', 'Ocultar pista', 'Ocultar dica')
                                                : pick('Show Hint', 'Ver pista', 'Ver dica')}
                                        </Button>

                                        <Button
                                            variant="outlined"
                                            disabled={waitingReply}
                                            startIcon={<RestartAltRoundedIcon />}
                                            onClick={() => initStep(lesson, stepIndex)}
                                            sx={{
                                                px: 2.25,
                                                py: 1,
                                                flexShrink: 0,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                fontSize: '0.85rem',
                                                borderRadius: 2,
                                                bgcolor: 'background.paper',
                                                color: 'text.secondary',
                                                borderColor: 'divider',
                                                '&:hover': {
                                                    bgcolor: 'background.neutral',
                                                    borderColor: '#94a3b8',
                                                    color: 'text.primary',
                                                },
                                            }}
                                        >
                                            {pick('Reset', 'Reiniciar', 'Reiniciar')}
                                        </Button>
                                    </Stack>

                                    <Button
                                        fullWidth
                                        variant="contained"
                                        size="large"
                                        disabled={!stepSolved || completing}
                                        endIcon={stepSolved ? <ArrowForwardRoundedIcon /> : undefined}
                                        onClick={handleNext}
                                        sx={{
                                            py: 1.2,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.925rem',
                                            borderRadius: 2,
                                            bgcolor: stepSolved ? SUCCESS_GREEN : BRAND_BLUE,
                                            boxShadow: stepSolved
                                                ? `0 6px 18px ${alpha(SUCCESS_GREEN, 0.28)}`
                                                : 'none',
                                            '&:hover': {
                                                bgcolor: stepSolved ? '#047857' : '#124578',
                                            },
                                            '&.Mui-disabled': {
                                                bgcolor: alpha(BRAND_BLUE, 0.14),
                                                color: alpha(BRAND_BLUE, 0.55),
                                            },
                                        }}
                                    >
                                        {completing
                                            ? pick('Saving progress…', 'Guardando progreso…', 'Salvando progresso…')
                                            : !stepSolved
                                              ? pick(
                                                    'Play the move to continue',
                                                    'Haz la jugada para continuar',
                                                    'Faça o lance para continuar'
                                                )
                                              : stepIndex + 1 < lesson.steps.length
                                                ? pick(
                                                      `Continue to Exercise ${stepIndex + 2}`,
                                                      `Continuar al ejercicio ${stepIndex + 2}`,
                                                      `Continuar para o exercício ${stepIndex + 2}`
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
                )}
            </Box>
        </DashboardContent>
    );
}
