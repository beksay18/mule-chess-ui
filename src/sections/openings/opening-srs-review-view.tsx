import { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';

import { getCurrentUser } from 'src/api';
import type { CourseType } from 'src/api/course-progress';
import {
    type SrsCardDto,
    submitSrsReview,
    fetchDueSrsCards,
} from 'src/api/srs';
import {
    ChessBoard,
    type BoardArrow,
    ChessSoundToggle,
    type BoardThemeKey,
} from 'src/components/chess-board';
import { markMemoryReviewCompleted } from 'src/components/gem';
import { ComboFlowPill } from 'src/components/lesson';
import { MuleMentorMascot } from 'src/components/mentor/mule-mentor-mascot';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import {
    parseFen,
    applyUciMove,
    type PieceColor,
} from 'src/utils/chess-engine';
import { playChessSound, playComboChime } from 'src/utils/chess-sounds';
import { translateSide, translateOpeningName } from 'src/utils/chess-i18n';
import { isFlowStateActive } from 'src/utils/combo-xp';
import { useAppLanguage, type AppLanguage } from 'src/utils/i18n';
import {
    compareTrainingMove,
    type TrainingMoveComparison,
} from 'src/utils/opening-explanations';
import { useTranslatedMap } from 'src/utils/use-translated-text';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';
const BOARD_THEME_STORAGE_KEY = 'mule-chess:board-theme';

function loadBoardTheme(): BoardThemeKey {
    try {
        const saved = window.localStorage.getItem(BOARD_THEME_STORAGE_KEY);
        if (saved === 'nordic' || saved === 'walnut' || saved === 'emerald') return saved;
    } catch {
        // Ignore
    }
    return 'walnut';
}

function previewNextIntervalLabel(card: SrsCardDto, quality: number, lang: AppLanguage): string {
    if (quality < 3) {
        return lang === 'pt' ? '1d (De novo)' : lang === 'es' ? '1d (Otra vez)' : '1d (Again)';
    }
    const reps = card.repetitions || 0;
    const ef = card.easeFactor || 2.5;
    if (reps === 0) return quality === 5 ? '4d' : '1d';
    if (reps === 1) return quality === 5 ? '8d' : '6d';
    const modifier = quality === 5 ? 1.2 : quality === 3 ? 0.8 : 1.0;
    const days = Math.min(180, Math.max(1, Math.round((card.intervalDays || 1) * ef * modifier)));
    return `${days}d`;
}

export function OpeningSrsReviewView() {
    const router = useRouter();
    const { lang, pick } = useAppLanguage();
    const user = getCurrentUser();
    const [searchParams] = useSearchParams();
    const filterColor = searchParams.get('color') as PieceColor | null;
    const filterTopic = searchParams.get('topic') || undefined;
    const filterCourseType = searchParams.get('courseType') as CourseType | null;
    const filterTier = searchParams.get('tier') || undefined;

    const courseReturnPath = useMemo(() => {
        if (!filterTopic || (filterColor !== 'w' && filterColor !== 'b')) {
            return '/openings';
        }
        const encodedTopic = encodeURIComponent(filterTopic);
        const tierSuffix = filterTier ? `?tier=${encodeURIComponent(filterTier)}` : '';
        if (filterCourseType === 'middlegame') {
            return `/middlegame/${filterColor}/${encodedTopic}${tierSuffix}`;
        }
        if (filterCourseType === 'endgame') {
            return `/endgame/${filterColor}/${encodedTopic}${tierSuffix}`;
        }
        return `/openings/${filterColor}/${encodedTopic}${tierSuffix}`;
    }, [filterCourseType, filterColor, filterTopic, filterTier]);

    const persistReviewCompletion = useCallback(() => {
        if (!filterTopic || (filterColor !== 'w' && filterColor !== 'b')) return;
        const resolvedType: CourseType =
            filterCourseType === 'middlegame' || filterCourseType === 'endgame'
                ? filterCourseType
                : 'opening';
        const coursePrefix = `${resolvedType}:${filterColor}:${filterTopic}`;
        const keys = [`${coursePrefix}:srs-review`];
        if (filterTier) {
            keys.push(`${coursePrefix}:${filterTier}:srs-review`);
        }
        markMemoryReviewCompleted(user?.userId, keys);
    }, [user?.userId, filterCourseType, filterColor, filterTopic, filterTier]);

    const [boardTheme] = useState<BoardThemeKey>(loadBoardTheme);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [queue, setQueue] = useState<SrsCardDto[]>([]);
    const [initialCount, setInitialCount] = useState(0);
    const [clearedCardIds, setClearedCardIds] = useState<Set<number>>(() => new Set());
    const [firstAttemptClean, setFirstAttemptClean] = useState<Map<number, boolean>>(
        () => new Map()
    );
    const [comboStreak, setComboStreak] = useState(0);
    const [peakCombo, setPeakCombo] = useState(0);

    // Current card interaction state
    const [wrongAttempts, setWrongAttempts] = useState(0);
    const [hintShown, setHintShown] = useState(false);
    const [comparison, setComparison] = useState<TrainingMoveComparison | null>(null);
    const [solved, setSolved] = useState(false);
    const [revealed, setRevealed] = useState(false);
    const [suggestedQuality, setSuggestedQuality] = useState<number>(4);
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');

    const cardStartRef = useRef<number>(Date.now());

    const loadDueQueue = useCallback(() => {
        setLoading(true);
        setError(null);
        fetchDueSrsCards({
            limit: 25,
            color: filterColor === 'w' || filterColor === 'b' ? filterColor : undefined,
            topicKey: filterTopic?.trim().toLowerCase(),
            courseType:
                filterCourseType === 'opening' ||
                filterCourseType === 'middlegame' ||
                filterCourseType === 'endgame'
                    ? filterCourseType
                    : undefined,
        })
            .then((res) => {
                setQueue(res.cards);
                setInitialCount(res.cards.length);
                setClearedCardIds(new Set());
                setFirstAttemptClean(new Map());
                setComboStreak(0);
                setPeakCombo(0);
                cardStartRef.current = Date.now();
                if (res.cards.length === 0) {
                    persistReviewCompletion();
                }
            })
            .catch(() => {
                setError(
                    pick(
                        'Could not load your due review cards. Please try again.',
                        'No se pudieron cargar tus tarjetas de repaso. Inténtalo de nuevo.',
                        'Não foi possível carregar seus cartões de revisão. Tente novamente.'
                    )
                );
            })
            .finally(() => setLoading(false));
    }, [filterColor, filterTopic, filterCourseType, persistReviewCompletion, pick]);

    useEffect(() => {
        loadDueQueue();
    }, [loadDueQueue]);

    useEffect(() => {
        if (!loading && !error && queue.length === 0) {
            persistReviewCompletion();
        }
    }, [loading, error, queue.length, persistReviewCompletion]);

    const currentCard = queue[0] ?? null;

    const cardTranslatableTexts = useMemo(() => {
        const list: Array<string | null | undefined> = [];
        for (const c of queue.slice(0, 12)) {
            list.push(c.lessonTitle, c.hint, c.explanation);
        }
        return list;
    }, [queue]);
    const tCard = useTranslatedMap(cardTranslatableTexts);
    const localizedFilterTopic = filterTopic ? translateOpeningName(filterTopic, lang) : undefined;

    const resetCardState = useCallback(() => {
        setWrongAttempts(0);
        setHintShown(false);
        setComparison(null);
        setSolved(false);
        setRevealed(false);
        setSuggestedQuality(4);
        setFeedback('idle');
        cardStartRef.current = Date.now();
    }, []);

    const beforePos = useMemo(
        () => (currentCard ? parseFen(currentCard.beforeFen) : null),
        [currentCard]
    );

    const solvedPos = useMemo(() => {
        if (!currentCard || !beforePos || !solved) return null;
        return applyUciMove(beforePos, currentCard.expectedUci) ?? beforePos;
    }, [currentCard, beforePos, solved]);

    const handleMove = (uci: string) => {
        if (!currentCard || !beforePos || solved || submitting) return;
        const nextPos = applyUciMove(beforePos, uci);
        if (!nextPos) return;

        const played = uci.slice(0, 4).toLowerCase();
        const expected = currentCard.expectedUci.slice(0, 4).toLowerCase();

        if (played === expected) {
            const elapsedMs = Date.now() - cardStartRef.current;
            const clean = wrongAttempts === 0 && !hintShown;
            const autoQuality = clean ? (elapsedMs <= 5500 ? 5 : 4) : 3;

            setSuggestedQuality(autoQuality);
            setSolved(true);
            setComparison(null);
            setFeedback('correct');

            setFirstAttemptClean((prev) => {
                if (prev.has(currentCard.id)) return prev;
                const next = new Map(prev);
                next.set(currentCard.id, clean);
                return next;
            });

            if (clean) {
                setComboStreak((prev) => {
                    const next = prev + 1;
                    setPeakCombo((peak) => Math.max(peak, next));
                    playComboChime(next);
                    return next;
                });
            } else {
                setComboStreak(0);
            }
            return;
        }

        const comp = compareTrainingMove({
            position: beforePos,
            playedUci: uci,
            recommendedUci: currentCard.expectedUci,
            recommendedSan: currentCard.expectedSan,
        });
        playChessSound('illegal');
        setWrongAttempts((w) => w + 1);
        setComparison(comp);
        setFeedback('wrong');
        setComboStreak(0);
    };

    const handleReveal = () => {
        if (!currentCard || solved) return;
        setFirstAttemptClean((prev) => {
            if (prev.has(currentCard.id)) return prev;
            const next = new Map(prev);
            next.set(currentCard.id, false);
            return next;
        });
        setRevealed(true);
        setSolved(true);
        setSuggestedQuality(1);
        setComparison(null);
        setFeedback('idle');
        setComboStreak(0);
    };

    const handleRateAndAdvance = useCallback(
        async (quality: number) => {
            if (!currentCard || submitting) return;
            setSubmitting(true);
            const elapsedMs = Date.now() - cardStartRef.current;
            try {
                await submitSrsReview({
                    cardId: currentCard.id,
                    quality,
                    responseTimeMs: elapsedMs,
                });
            } catch {
                // Continue gracefully even if network drops momentarily
            } finally {
                setSubmitting(false);
            }

            if (quality >= 3) {
                setClearedCardIds((prev) => {
                    const next = new Set(prev);
                    next.add(currentCard.id);
                    return next;
                });
            }
            setQueue((prev) => {
                const [head, ...rest] = prev;
                if (quality < 3 && head) {
                    // Re-queue failed card at end of current drill so user masters it before leaving
                    return [...rest, { ...head, repetitions: 0, intervalDays: 1 }];
                }
                if (rest.length === 0) {
                    playChessSound('complete');
                }
                return rest;
            });
            resetCardState();
        },
        [currentCard, submitting, resetCardState]
    );

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!currentCard || !solved || submitting) return;
            if (e.key === 'Enter' || e.key === 'ArrowRight') {
                e.preventDefault();
                void handleRateAndAdvance(suggestedQuality);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [currentCard, solved, submitting, suggestedQuality, handleRateAndAdvance]);

    const boardArrows: BoardArrow[] = useMemo(() => {
        if (!currentCard) return [];
        if (solved) {
            return [
                {
                    from: currentCard.expectedUci.slice(0, 2),
                    to: currentCard.expectedUci.slice(2, 4),
                    color: 'green',
                },
            ];
        }
        if (comparison) {
            return [
                {
                    from: comparison.playedFrom,
                    to: comparison.playedTo,
                    color: comparison.quality === 'mistake' ? 'red' : 'orange',
                },
            ];
        }
        return [];
    }, [currentCard, solved, comparison]);

    const hintSquares = useMemo(() => {
        if (!currentCard || solved) return [];
        if (hintShown || wrongAttempts >= 2) {
            return [currentCard.expectedUci.slice(0, 2)];
        }
        return [];
    }, [currentCard, solved, hintShown, wrongAttempts]);

    const hintArrow = useMemo(() => {
        if (!currentCard || solved) return null;
        if (wrongAttempts >= 3) {
            return {
                from: currentCard.expectedUci.slice(0, 2),
                to: currentCard.expectedUci.slice(2, 4),
            };
        }
        return null;
    }, [currentCard, solved, wrongAttempts]);

    const lastMove = useMemo(() => {
        if (!currentCard) return null;
        if (solved) {
            return {
                from: currentCard.expectedUci.slice(0, 2),
                to: currentCard.expectedUci.slice(2, 4),
            };
        }
        if (currentCard.prevMoveFrom && currentCard.prevMoveTo) {
            return { from: currentCard.prevMoveFrom, to: currentCard.prevMoveTo };
        }
        return null;
    }, [currentCard, solved]);

    const reviewedCount = clearedCardIds.size;
    const cleanCount = useMemo(() => {
        let count = 0;
        firstAttemptClean.forEach((wasClean) => {
            if (wasClean) count += 1;
        });
        return count;
    }, [firstAttemptClean]);

    const progressPct =
        initialCount > 0
            ? Math.min(100, Math.round((clearedCardIds.size / initialCount) * 100))
            : 100;

    return (
        <DashboardContent maxWidth="xl" sx={{ pt: { xs: 1.5, lg: 2.5 }, pb: 6 }}>
            <Box sx={{ maxWidth: 1180, mx: 'auto', width: '100%' }}>
                {/* Header Bar */}
                <Paper
                    elevation={0}
                    sx={{
                        mb: 3,
                        px: { xs: 2, sm: 2.5 },
                        py: 1.4,
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        border: '1px solid var(--palette-divider)',
                        boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)',
                    }}
                >
                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
                        <Stack direction="row" alignItems="center" spacing={1.5}>
                            <Button
                                size="small"
                                startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 17 }} />}
                                onClick={() => router.push(courseReturnPath)}
                                sx={{
                                    px: 1.5,
                                    py: 0.6,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    bgcolor: 'background.neutral',
                                    border: '1px solid var(--palette-divider)',
                                    color: 'text.secondary',
                                }}
                            >
                                {localizedFilterTopic || pick('Openings', 'Aperturas', 'Aberturas')}
                            </Button>
                            <Box>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 800,
                                        color: ACCENT_ORANGE,
                                        letterSpacing: '0.06em',
                                        textTransform: 'uppercase',
                                    }}
                                >
                                    {pick(
                                        'Spaced Repetition · Active Recall',
                                        'Repetición Espaciada · Recuerdo Activo',
                                        'Repetição Espaciada · Recordação Ativa'
                                    )}
                                </Typography>
                                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                    {localizedFilterTopic
                                        ? pick(
                                              `${localizedFilterTopic} Review Deck`,
                                              `Mazo de repaso · ${localizedFilterTopic}`,
                                              `Baralho de revisão · ${localizedFilterTopic}`
                                          )
                                        : pick(
                                              'Daily Opening Review Queue',
                                              'Cola diaria de repaso de aperturas',
                                              'Fila diária de revisão de aberturas'
                                          )}
                                </Typography>
                            </Box>
                        </Stack>

                        <Stack direction="row" alignItems="center" spacing={1}>
                            <ComboFlowPill
                                comboStreak={comboStreak}
                                inFlowState={isFlowStateActive(comboStreak)}
                            />
                            <ChessSoundToggle />
                        </Stack>
                    </Stack>
                </Paper>

                {loading ? (
                    <Box sx={{ py: 12, textAlign: 'center' }}>
                        <CircularProgress sx={{ color: BRAND_BLUE, mb: 2 }} />
                        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            {pick(
                                'Loading your due opening positions…',
                                'Cargando tus posiciones pendientes…',
                                'Carregando suas posições pendentes…'
                            )}
                        </Typography>
                    </Box>
                ) : error ? (
                    <Alert
                        severity="error"
                        sx={{ borderRadius: 2.5 }}
                        action={
                            <Button size="small" color="inherit" onClick={loadDueQueue}>
                                {pick('Retry', 'Reintentar', 'Tentar novamente')}
                            </Button>
                        }
                    >
                        {error}
                    </Alert>
                ) : !currentCard || !beforePos ? (
                    /* Empty / Session Complete State */
                    <Paper
                        elevation={0}
                        sx={{
                            maxWidth: 560,
                            mx: 'auto',
                            p: { xs: 3.5, sm: 4.5 },
                            textAlign: 'center',
                            borderRadius: 3.5,
                            bgcolor: 'background.paper',
                            border: '1px solid var(--palette-divider)',
                            boxShadow: '0 10px 30px -10px rgba(15, 23, 42, 0.08)',
                        }}
                    >
                        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                            <MuleMentorMascot variant="full" width={72} greetKey="completed" />
                        </Box>
                        <Chip
                            size="small"
                            icon={
                                <EmojiEventsRoundedIcon
                                    sx={{ fontSize: '15px !important', color: `${SUCCESS_GREEN} !important` }}
                                />
                            }
                            label={
                                reviewedCount > 0
                                    ? pick(
                                          'Review Session Complete!',
                                          '¡Sesión de repaso completada!',
                                          'Sessão de revisão concluída!'
                                      )
                                    : pick('All Caught Up!', '¡Todo al día!', 'Tudo em dia!')
                            }
                            sx={{
                                mb: 1.5,
                                fontWeight: 800,
                                bgcolor: alpha(SUCCESS_GREEN, 0.12),
                                color: '#047857',
                            }}
                        />
                        <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', mb: 1 }}>
                            {reviewedCount > 0
                                ? pick(
                                      `You sharpened ${reviewedCount} opening ${reviewedCount === 1 ? 'position' : 'positions'}`,
                                      `Perfeccionaste ${reviewedCount} ${reviewedCount === 1 ? 'posición' : 'posiciones'} de apertura`,
                                      `Você afiou ${reviewedCount} ${reviewedCount === 1 ? 'posição' : 'posições'} de abertura`
                                  )
                                : pick(
                                      'No positions due right now',
                                      'No hay posiciones pendientes ahora',
                                      'Nenhuma posição pendente agora'
                                  )}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3, lineHeight: 1.6 }}>
                            {reviewedCount > 0
                                ? pick(
                                      'Every position is now scheduled for its next optimal SM-2 review interval, and today’s training streak is locked in.',
                                      'Cada posición quedó programada para su próximo intervalo óptimo de repaso y tu racha de hoy está asegurada.',
                                      'Cada posição foi agendada para seu próximo intervalo ideal de revisão SM-2 e sua sequência de treino de hoje está garantida.'
                                  )
                                : pick(
                                      'Complete opening lessons or miss a move in Training to automatically grow your personal Spaced Repetition deck.',
                                      'Completa lecciones o falla una jugada en Entrenamiento para ampliar automáticamente tu mazo de repetición espaciada.',
                                      'Conclua lições de abertura ou erre um lance no Treino para expandir automaticamente seu baralho pessoal de Repetição Espaciada.'
                                  )}
                        </Typography>

                        {reviewedCount > 0 && (
                            <Stack
                                direction="row"
                                justifyContent="center"
                                spacing={1.5}
                                flexWrap="wrap"
                                useFlexGap
                                sx={{ mb: 3 }}
                            >
                                <Chip
                                    label={pick(
                                        `${Math.round((cleanCount / Math.max(1, reviewedCount)) * 100)}% First-Try Accuracy`,
                                        `${Math.round((cleanCount / Math.max(1, reviewedCount)) * 100)}% aciertos al primer intento`,
                                        `${Math.round((cleanCount / Math.max(1, reviewedCount)) * 100)}% de acertos na 1ª tentativa`
                                    )}
                                    sx={{ fontWeight: 800, bgcolor: '#e0f2fe', color: '#0369a1' }}
                                />
                                {peakCombo >= 2 && (
                                    <Chip
                                        label={pick(
                                            `Peak Combo ×${peakCombo}`,
                                            `Mejor combo ×${peakCombo}`,
                                            `Maior combo ×${peakCombo}`
                                        )}
                                        sx={{ fontWeight: 800, bgcolor: '#ffedd5', color: '#c2410c' }}
                                    />
                                )}
                            </Stack>
                        )}

                        <Stack direction="row" spacing={1.5} justifyContent="center">
                            <Button
                                variant="outlined"
                                onClick={() => router.push('/dashboard')}
                                sx={{
                                    borderRadius: 2.25,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderColor: 'divider',
                                    color: 'text.secondary',
                                }}
                            >
                                {pick('Dashboard', 'Panel', 'Painel')}
                            </Button>
                            <Button
                                variant="contained"
                                onClick={() => router.push(courseReturnPath)}
                                sx={{
                                    px: 2.5,
                                    borderRadius: 2.25,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    bgcolor: ACCENT_ORANGE,
                                    '&:hover': { bgcolor: '#c2410c' },
                                }}
                            >
                                {filterTopic
                                    ? pick('Back to Course', 'Volver al curso', 'Voltar ao curso')
                                    : pick(
                                          'Train More Openings',
                                          'Entrenar más aperturas',
                                          'Treinar mais aberturas'
                                      )}
                            </Button>
                        </Stack>
                    </Paper>
                ) : (
                    /* Active SRS Drill Workspace */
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
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
                            <Box sx={{ width: '100%', maxWidth: 'min(640px, calc(100vh - 185px))' }}>
                                <ChessBoard
                                    position={solved && solvedPos ? solvedPos : beforePos}
                                    orientation={currentCard.color}
                                    interactive={!solved}
                                    boardTheme={boardTheme}
                                    maxWidth="100%"
                                    lastMove={lastMove}
                                    arrows={boardArrows}
                                    hintSquares={hintSquares}
                                    hintArrow={hintArrow}
                                    feedback={feedback}
                                    onMove={handleMove}
                                />
                            </Box>
                        </Box>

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
                                height: { md: 'min(680px, calc(100vh - 140px))' },
                                minHeight: { md: 520 },
                            }}
                        >
                            {/* Top Progress Bar */}
                            <Box sx={{ px: 3, pt: 2.25, pb: 1.75, borderBottom: '1px solid var(--palette-divider)' }}>
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    mb={1.2}
                                >
                                    <Chip
                                        size="small"
                                        icon={<ReplayRoundedIcon sx={{ fontSize: 15 }} />}
                                        label={pick(
                                            `${queue.length} Remaining · ${currentCard.topicName}`,
                                            `${queue.length} restantes · ${translateOpeningName(currentCard.topicName, lang)}`,
                                            `${queue.length} restantes · ${translateOpeningName(currentCard.topicName, lang)}`
                                        )}
                                        sx={{
                                            fontWeight: 800,
                                            fontSize: '0.73rem',
                                            bgcolor: alpha(ACCENT_ORANGE, 0.1),
                                            color: ACCENT_ORANGE,
                                            '& .MuiChip-icon': { color: ACCENT_ORANGE },
                                        }}
                                    />
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                        {translateSide(currentCard.color, lang)}
                                    </Typography>
                                </Stack>
                                <LinearProgress
                                    variant="determinate"
                                    value={progressPct}
                                    sx={{
                                        height: 8,
                                        borderRadius: 999,
                                        bgcolor: 'background.neutral',
                                        '& .MuiLinearProgress-bar': {
                                            borderRadius: 999,
                                            bgcolor: ACCENT_ORANGE,
                                        },
                                    }}
                                />
                            </Box>

                            {/* Card Body */}
                            <Box
                                sx={{
                                    p: 3,
                                    flex: 1,
                                    minHeight: 0,
                                    overflowY: 'auto',
                                    display: 'flex',
                                    flexDirection: 'column',
                                }}
                            >
                                <Stack direction="row" spacing={0.75} alignItems="center" mb={1.5} flexWrap="wrap">
                                    {currentCard.lessonTitle && (
                                        <Chip
                                            size="small"
                                            label={tCard(currentCard.lessonTitle)}
                                            sx={{
                                                height: 22,
                                                fontSize: '0.7rem',
                                                fontWeight: 700,
                                                bgcolor: 'background.neutral',
                                                color: 'text.secondary',
                                            }}
                                        />
                                    )}
                                    {currentCard.lapses > 0 && (
                                        <Chip
                                            size="small"
                                            label={pick(
                                                `Missed ${currentCard.lapses}×`,
                                                `Fallada ${currentCard.lapses}×`,
                                                `Errou ${currentCard.lapses}×`
                                            )}
                                            sx={{
                                                height: 22,
                                                fontSize: '0.7rem',
                                                fontWeight: 800,
                                                bgcolor: alpha(LOSS_RED, 0.1),
                                                color: LOSS_RED,
                                            }}
                                        />
                                    )}
                                </Stack>

                                {!solved ? (
                                    <>
                                        <Typography
                                            variant="h6"
                                            sx={{ fontWeight: 800, color: 'text.primary', mb: 0.75 }}
                                        >
                                            {currentCard.prevMoveSan
                                                ? pick(
                                                      `Opponent played ${currentCard.prevMoveSan}. Find your move!`,
                                                      `El rival jugó ${currentCard.prevMoveSan}. ¡Encuentra tu jugada!`,
                                                      `O adversário jogou ${currentCard.prevMoveSan}. Encontre seu lance!`
                                                  )
                                                : pick(
                                                      `Find ${currentCard.color === 'w' ? 'White' : 'Black'}’s exact book move`,
                                                      `Encuentra la jugada exacta de libro con ${translateSide(currentCard.color, lang)}`,
                                                      `Encontre o lance exato de teoria das ${translateSide(currentCard.color, lang)}`
                                                  )}
                                        </Typography>
                                        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                                            {pick(
                                                "Play the move directly on the board. First-try recall extends this card's interval automatically.",
                                                'Haz la jugada directamente en el tablero. Acertar al primer intento amplía el intervalo de esta tarjeta automáticamente.',
                                                'Faça o lance diretamente no tabuleiro. Acertar de primeira amplia automaticamente o intervalo deste cartão.'
                                            )}
                                        </Typography>

                                        {comparison && (
                                            <Box
                                                sx={{
                                                    p: 1.6,
                                                    borderRadius: 2.25,
                                                    bgcolor: alpha(LOSS_RED, 0.06),
                                                    border: `1px solid ${alpha(LOSS_RED, 0.25)}`,
                                                    mb: 1.75,
                                                }}
                                            >
                                                <Stack direction="row" spacing={1} alignItems="flex-start">
                                                    <WarningAmberRoundedIcon
                                                        sx={{ fontSize: 18, color: LOSS_RED, mt: 0.15 }}
                                                    />
                                                    <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 600 }}>
                                                        <strong>{comparison.playedSan}</strong> (
                                                        {comparison.yourEval}){' '}
                                                        {pick(
                                                            'misses the line. Try again!',
                                                            'se sale de la línea. ¡Inténtalo de nuevo!',
                                                            'sai da linha. Tente novamente!'
                                                        )}
                                                    </Typography>
                                                </Stack>
                                            </Box>
                                        )}

                                        {(hintShown || wrongAttempts > 0) && currentCard.hint && (
                                            <Box
                                                sx={{
                                                    p: 1.6,
                                                    borderRadius: 2.25,
                                                    bgcolor: alpha(AMBER_XP, 0.08),
                                                    border: `1px solid ${alpha(AMBER_XP, 0.3)}`,
                                                    mb: 1.5,
                                                }}
                                            >
                                                <Stack direction="row" spacing={0.9} alignItems="flex-start">
                                                    <LightbulbOutlinedIcon
                                                        sx={{ fontSize: 18, color: AMBER_XP, mt: 0.15 }}
                                                    />
                                                    <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                                                        {tCard(currentCard.hint)}
                                                    </Typography>
                                                </Stack>
                                            </Box>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <Box
                                            sx={{
                                                p: 2,
                                                borderRadius: 2.5,
                                                bgcolor: revealed
                                                    ? alpha(AMBER_XP, 0.08)
                                                    : alpha(SUCCESS_GREEN, 0.08),
                                                border: `1px solid ${
                                                    revealed
                                                        ? alpha(AMBER_XP, 0.3)
                                                        : alpha(SUCCESS_GREEN, 0.3)
                                                }`,
                                                mb: 2,
                                            }}
                                        >
                                            <Stack direction="row" spacing={0.85} alignItems="center" mb={0.6}>
                                                <CheckCircleRoundedIcon
                                                    sx={{
                                                        fontSize: 18,
                                                        color: revealed ? AMBER_XP : SUCCESS_GREEN,
                                                    }}
                                                />
                                                <Typography
                                                    variant="subtitle2"
                                                    sx={{
                                                        fontWeight: 800,
                                                        color: revealed ? '#b45309' : SUCCESS_GREEN,
                                                    }}
                                                >
                                                    {revealed
                                                        ? `${pick('Answer:', 'Respuesta:', 'Resposta:')} ${currentCard.expectedSan}`
                                                        : `${pick('Correct!', '¡Correcto!', 'Correto!')} ${currentCard.expectedSan}`}
                                                </Typography>
                                            </Stack>
                                            {currentCard.explanation && (
                                                <Typography
                                                    variant="body2"
                                                    sx={{ color: 'text.secondary', lineHeight: 1.6 }}
                                                >
                                                    {tCard(currentCard.explanation)}
                                                </Typography>
                                            )}
                                        </Box>

                                        <Typography
                                            variant="caption"
                                            sx={{
                                                display: 'block',
                                                fontWeight: 800,
                                                color: 'text.secondary',
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.05em',
                                                mb: 1,
                                            }}
                                        >
                                            {pick(
                                                'How confident did that feel? (SM-2 Interval)',
                                                '¿Qué tan seguro te sentiste? (Intervalo SM-2)',
                                                'Qual foi seu nível de confiança? (Intervalo SM-2)'
                                            )}
                                        </Typography>
                                        <Box
                                            sx={{
                                                display: 'grid',
                                                gridTemplateColumns: 'repeat(4, 1fr)',
                                                gap: 0.85,
                                            }}
                                        >
                                            {[
                                                {
                                                    q: 1,
                                                    label: pick('Again', 'Otra vez', 'De novo'),
                                                    color: LOSS_RED,
                                                },
                                                {
                                                    q: 3,
                                                    label: pick('Hard', 'Difícil', 'Difícil'),
                                                    color: AMBER_XP,
                                                },
                                                {
                                                    q: 4,
                                                    label: pick('Good', 'Bien', 'Bom'),
                                                    color: BRAND_BLUE,
                                                },
                                                {
                                                    q: 5,
                                                    label: pick('Easy', 'Fácil', 'Fácil'),
                                                    color: SUCCESS_GREEN,
                                                },
                                            ].map((opt) => {
                                                const isSuggested = suggestedQuality === opt.q;
                                                return (
                                                    <Button
                                                        key={opt.q}
                                                        disabled={submitting}
                                                        variant={isSuggested ? 'contained' : 'outlined'}
                                                        onClick={() => void handleRateAndAdvance(opt.q)}
                                                        sx={{
                                                            py: 1,
                                                            px: 0.75,
                                                            borderRadius: 2,
                                                            textTransform: 'none',
                                                            flexDirection: 'column',
                                                            lineHeight: 1.2,
                                                            bgcolor: isSuggested ? opt.color : 'background.paper',
                                                            borderColor: isSuggested
                                                                ? opt.color
                                                                : alpha(opt.color, 0.35),
                                                            color: isSuggested ? '#ffffff' : opt.color,
                                                            '&:hover': {
                                                                bgcolor: isSuggested
                                                                    ? opt.color
                                                                    : alpha(opt.color, 0.08),
                                                                borderColor: opt.color,
                                                            },
                                                        }}
                                                    >
                                                        <Typography
                                                            variant="caption"
                                                            sx={{ fontWeight: 800, color: 'inherit' }}
                                                        >
                                                            {opt.label}
                                                        </Typography>
                                                        <Typography
                                                            sx={{
                                                                fontSize: '0.66rem',
                                                                fontWeight: 700,
                                                                opacity: 0.9,
                                                                color: 'inherit',
                                                            }}
                                                        >
                                                            {previewNextIntervalLabel(
                                                                currentCard,
                                                                opt.q,
                                                                lang
                                                            )}
                                                        </Typography>
                                                    </Button>
                                                );
                                            })}
                                        </Box>
                                    </>
                                )}
                            </Box>

                            {/* Footer */}
                            <Box
                                sx={{
                                    px: 3,
                                    py: 2,
                                    borderTop: '1px solid var(--palette-divider)',
                                    bgcolor: '#fafbfd',
                                }}
                            >
                                {!solved ? (
                                    <Stack direction="row" spacing={1.25}>
                                        <Button
                                            fullWidth
                                            variant="outlined"
                                            startIcon={<LightbulbOutlinedIcon />}
                                            onClick={() => setHintShown(true)}
                                            sx={{
                                                height: 44,
                                                borderRadius: 2.25,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                borderColor: 'divider',
                                                color: 'text.secondary',
                                            }}
                                        >
                                            {pick('Hint', 'Pista', 'Dica')}
                                        </Button>
                                        <Button
                                            fullWidth
                                            variant="outlined"
                                            startIcon={<VisibilityRoundedIcon />}
                                            onClick={handleReveal}
                                            sx={{
                                                height: 44,
                                                borderRadius: 2.25,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                borderColor: alpha(ACCENT_ORANGE, 0.4),
                                                color: ACCENT_ORANGE,
                                            }}
                                        >
                                            {pick('Show Answer', 'Ver respuesta', 'Ver resposta')}
                                        </Button>
                                    </Stack>
                                ) : (
                                    <Button
                                        fullWidth
                                        variant="contained"
                                        disabled={submitting}
                                        endIcon={<ArrowForwardRoundedIcon />}
                                        onClick={() => void handleRateAndAdvance(suggestedQuality)}
                                        sx={{
                                            height: 46,
                                            borderRadius: 2.25,
                                            textTransform: 'none',
                                            fontWeight: 800,
                                            bgcolor: ACCENT_ORANGE,
                                            '&:hover': { bgcolor: '#c2410c' },
                                        }}
                                    >
                                        {pick(
                                            'Next Card (Enter)',
                                            'Siguiente tarjeta (Enter)',
                                            'Próximo cartão (Enter)'
                                        )}
                                    </Button>
                                )}
                            </Box>
                        </Paper>
                    </Box>
                )}
            </Box>
        </DashboardContent>
    );
}
