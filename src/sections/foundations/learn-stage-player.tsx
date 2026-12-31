import { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';

import { getCurrentUser } from 'src/api';
import {
    ChessBoard,
    BOARD_THEMES,
    ChessSoundToggle,
    type BoardThemeKey,
} from 'src/components/chess-board';
import { MuleGemIcon } from 'src/components/gem';
import { MuleMentorMascot } from 'src/components/mentor/mule-mentor-mascot';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import {
    parseFen,
    isCheckmate,
    isStalemate,
    applyUciMove,
    isKingInCheck,
    coordsToSquare,
    squareToCoords,
    isSquareAttacked,
    applyStarModeMove,
    type ChessPosition,
    getStarModeLegalMoves,
} from 'src/utils/chess-engine';
import {
    translateLearnModule,
    translateBoardThemeLabel,
} from 'src/utils/chess-i18n';
import { useAppLanguage } from 'src/utils/i18n';
import { useTranslatedMap } from 'src/utils/use-translated-text';
import {
    LEARN_MODULES,
    type LearnStage,
    getStageMaxGems,
    loadLearnProgress,
    getLearnModuleById,
    saveLearnStageStars,
    type LearnProgressMap,
} from 'src/utils/learn-chess-data';
import { LearnModuleIcon } from './learn-module-icon';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const SUCCESS_GREEN = '#059669';
const BOARD_THEME_STORAGE_KEY = 'mule-chess:board-theme';
const BOARD_THEME_KEYS: BoardThemeKey[] = ['walnut', 'nordic', 'emerald'];

const popIn = keyframes`
    0% { opacity: 0; transform: translateY(5px) scale(0.98); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
`;

function loadBoardTheme(): BoardThemeKey {
    try {
        const saved = window.localStorage.getItem(BOARD_THEME_STORAGE_KEY);
        if (saved === 'nordic' || saved === 'walnut' || saved === 'emerald') return saved;
    } catch {
        // Ignore
    }
    return 'walnut';
}

type LearnStagePlayerProps = {
    moduleId: string;
};

export function LearnStagePlayer({ moduleId }: LearnStagePlayerProps) {
    const router = useRouter();
    const { lang, isEs, isPt, pick } = useAppLanguage();
    const user = getCurrentUser();
    const module = useMemo(() => getLearnModuleById(moduleId), [moduleId]);

    const [progress, setProgress] = useState<LearnProgressMap>(() => loadLearnProgress(user?.userId));
    const [stageIdx, setStageIdx] = useState(0);
    const [position, setPosition] = useState<ChessPosition | null>(null);
    const [remainingStars, setRemainingStars] = useState<string[]>([]);
    const [movesMade, setMovesMade] = useState(0);
    const [moveCursor, setMoveCursor] = useState(0);
    const [mistakes, setMistakes] = useState(0);
    const [usedHint, setUsedHint] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
    const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
    const [solvedStars, setSolvedStars] = useState<number | null>(null);
    const [waitingReply, setWaitingReply] = useState(false);
    const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(loadBoardTheme);

    const timerRef = useRef<number | null>(null);

    const clearTimer = () => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    };

    useEffect(() => () => clearTimer(), []);

    useEffect(() => {
        const refreshProgress = () => setProgress(loadLearnProgress(user?.userId));
        window.addEventListener('mule-gems-updated', refreshProgress);
        return () => window.removeEventListener('mule-gems-updated', refreshProgress);
    }, [user?.userId]);

    const initStage = useCallback((st: LearnStage, idx: number) => {
        clearTimer();
        setStageIdx(idx);
        setPosition(parseFen(st.fen));
        setRemainingStars(st.starSquares ? [...st.starSquares] : []);
        setMovesMade(0);
        setMoveCursor(0);
        setMistakes(0);
        setUsedHint(false);
        setShowHint(false);
        setLastMove(null);
        setFeedback('idle');
        setSolvedStars(null);
        setWaitingReply(false);
    }, []);

    useEffect(() => {
        if (!module || module.stages.length === 0) return;
        const saved = loadLearnProgress(user?.userId);
        setProgress(saved);
        const firstIncomplete = module.stages.findIndex((s) => !saved[s.id]);
        const startIdx = firstIncomplete >= 0 ? firstIncomplete : 0;
        initStage(module.stages[startIdx], startIdx);
    }, [module, user?.userId, initStage]);

    const currentStage = module?.stages[stageIdx] ?? null;

    const moduleStageTexts = useMemo(() => {
        if (!module) return [];
        const list: string[] = [];
        for (const st of module.stages) {
            list.push(st.title, st.prompt, st.hint, st.explanation);
        }
        return list;
    }, [module]);

    const tStage = useTranslatedMap(moduleStageTexts);

    const nextModule = useMemo(() => {
        if (!module) return null;
        const sameTab = LEARN_MODULES.filter((m) => m.tab === module.tab);
        const idx = sameTab.findIndex((m) => m.id === module.id);
        return idx >= 0 && idx + 1 < sameTab.length ? sameTab[idx + 1] : null;
    }, [module]);

    const completeStage = useCallback(
        (stage: LearnStage, starsEarned: number) => {
            const maxGems = getStageMaxGems(stage);
            const clamped = Math.min(maxGems, Math.max(1, starsEarned));
            setSolvedStars(clamped);
            setFeedback('correct');
            const updated = saveLearnStageStars(user?.userId, stage.id, clamped, maxGems);
            setProgress(updated);
        },
        [user?.userId]
    );

    const handleMove = (uci: string) => {
        if (!currentStage || !position || solvedStars !== null || waitingReply) return;

        // MODE 1: Lichess Star-Capture Gameplay
        if (currentStage.mode === 'stars') {
            const nextPos = applyStarModeMove(position, uci, remainingStars);
            if (!nextPos) return;

            const toSq = uci.slice(2, 4);
            const fromSq = uci.slice(0, 2);
            const nextMoves = movesMade + 1;
            const nextStars = remainingStars.filter((sq) => sq !== toSq);

            setPosition(nextPos);
            setLastMove({ from: fromSq, to: toSq });
            setMovesMade(nextMoves);
            setRemainingStars(nextStars);
            setShowHint(false);

            if (nextStars.length === 0) {
                // Award the exact number of gems collected on the board
                const collectedGems = getStageMaxGems(currentStage);
                completeStage(currentStage, collectedGems);
            }
            return;
        }

        // MODE 2: Puzzle / Checkmate / Tactical Mode
        const nextPos = applyUciMove(position, uci);
        if (!nextPos) return;

        const fromSq = uci.slice(0, 2);
        const toSq = uci.slice(2, 4);

        const triggerWrong = () => {
            setPosition(nextPos);
            setLastMove({ from: fromSq, to: toSq });
            setFeedback('wrong');
            setMistakes((m) => m + 1);
            const snap = position;
            clearTimer();
            timerRef.current = window.setTimeout(() => {
                setPosition(snap);
                setLastMove(null);
                setFeedback('idle');
            }, 650);
        };

        // Rule-based win conditions (Any Mate, Any Check, Any Escape, Any Stalemate, Any Safe Retreat)
        if (
            currentStage.acceptAnyMate ||
            currentStage.acceptAnyCheck ||
            currentStage.acceptAnyEscape ||
            currentStage.acceptAnyStalemate ||
            currentStage.acceptAnySafeMoveFrom
        ) {
            let isSafeRetreat = false;
            if (currentStage.acceptAnySafeMoveFrom) {
                const movedTargetPiece =
                    fromSq.toLowerCase() === currentStage.acceptAnySafeMoveFrom.toLowerCase();
                if (movedTargetPiece) {
                    const [destRank, destFile] = squareToCoords(toSq);
                    isSafeRetreat = !isSquareAttacked(
                        nextPos.board,
                        destRank,
                        destFile,
                        nextPos.turn
                    );
                }
            }

            const ok =
                (currentStage.acceptAnyMate && isCheckmate(nextPos)) ||
                (currentStage.acceptAnyCheck && isKingInCheck(nextPos, nextPos.turn)) ||
                (currentStage.acceptAnyStalemate && isStalemate(nextPos)) ||
                (currentStage.acceptAnyEscape && !isKingInCheck(nextPos, position.turn)) ||
                isSafeRetreat;

            if (!ok) {
                triggerWrong();
                return;
            }

            setPosition(nextPos);
            setLastMove({ from: fromSq, to: toSq });
            setShowHint(false);
            const earned = mistakes === 0 && !usedHint ? 3 : mistakes <= 1 ? 2 : 1;
            completeStage(currentStage, earned);
            return;
        }

        // Exact solution sequence
        const expected = currentStage.solutionMoves?.[moveCursor]?.trim().toLowerCase();
        if (!expected) return;

        if (uci.slice(0, 4).toLowerCase() !== expected.slice(0, 4).toLowerCase()) {
            triggerWrong();
            return;
        }

        setPosition(nextPos);
        setLastMove({ from: fromSq, to: toSq });
        setShowHint(false);

        const nextCursor = moveCursor + 1;
        if (!currentStage.solutionMoves || nextCursor >= currentStage.solutionMoves.length) {
            setMoveCursor(nextCursor);
            const earned = mistakes === 0 && !usedHint ? 3 : mistakes <= 1 ? 2 : 1;
            completeStage(currentStage, earned);
            return;
        }

        // Play automatic opponent reply
        setWaitingReply(true);
        setFeedback('idle');
        const replyUci = currentStage.solutionMoves[nextCursor]?.trim().toLowerCase();
        clearTimer();
        timerRef.current = window.setTimeout(() => {
            const afterReply = replyUci ? applyUciMove(nextPos, replyUci) : null;
            if (afterReply && replyUci) {
                setPosition(afterReply);
                setLastMove({ from: replyUci.slice(0, 2), to: replyUci.slice(2, 4) });
            }
            const afterCursor = nextCursor + 1;
            setMoveCursor(afterCursor);
            setWaitingReply(false);
            if (afterCursor >= (currentStage.solutionMoves?.length ?? 0)) {
                const earned = mistakes === 0 && !usedHint ? 3 : mistakes <= 1 ? 2 : 1;
                completeStage(currentStage, earned);
            }
        }, 420);
    };

    const handleNext = useCallback(() => {
        if (!module) return;
        if (stageIdx + 1 < module.stages.length) {
            initStage(module.stages[stageIdx + 1], stageIdx + 1);
        } else if (nextModule) {
            router.push(`/foundations/learn/${nextModule.id}`);
        } else {
            router.push(`/foundations?tab=${module.tab}`);
        }
    }, [module, stageIdx, initStage, nextModule, router]);

    const handleToggleHint = useCallback(() => {
        if (solvedStars !== null || waitingReply) return;
        setShowHint((prev) => {
            if (!prev) setUsedHint(true);
            return !prev;
        });
    }, [solvedStars, waitingReply]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!currentStage) return;
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
            const k = e.key.toLowerCase();
            if (k === 'h') handleToggleHint();
            if (k === 'r') initStage(currentStage, stageIdx);
            if (k === 'enter' && solvedStars !== null) handleNext();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [currentStage, stageIdx, solvedStars, handleToggleHint, initStage, handleNext]);

    const hintArrow = useMemo(() => {
        if (!showHint || solvedStars !== null || !currentStage || !position) return null;

        if (currentStage.mode === 'puzzle') {
            if (currentStage.solutionMoves?.[moveCursor]) {
                const u = currentStage.solutionMoves[moveCursor];
                return { from: u.slice(0, 2), to: u.slice(2, 4) };
            }
            if (currentStage.hintUci) {
                return {
                    from: currentStage.hintUci.slice(0, 2),
                    to: currentStage.hintUci.slice(2, 4),
                };
            }
            return null;
        }

        // Dynamic shortest-path arrow to a remaining gem in gem-collection mode
        if (remainingStars.length === 0) return null;
        const targetSet = new Set(remainingStars);

        // Collect all current player piece squares
        const pieceSquares: string[] = [];
        for (let r = 0; r < 8; r++) {
            for (let f = 0; f < 8; f++) {
                const p = position.board[r][f];
                if (p && p.color === position.turn) {
                    pieceSquares.push(coordsToSquare(r, f));
                }
            }
        }

        // 1. Direct 1-move gem capture
        for (const sq of pieceSquares) {
            const moves = getStarModeLegalMoves(position, sq, remainingStars);
            const direct = moves.find((m) => targetSet.has(m.to));
            if (direct) return { from: direct.from, to: direct.to };
        }

        // 2. Short BFS (up to depth 3) for multi-step path toward nearest gem
        const queue: Array<{ pos: ChessPosition; firstMove: { from: string; to: string }; depth: number }> = [];
        for (const sq of pieceSquares) {
            for (const m of getStarModeLegalMoves(position, sq, remainingStars)) {
                const next = applyStarModeMove(position, m.uci, remainingStars);
                if (next) {
                    queue.push({ pos: next, firstMove: { from: m.from, to: m.to }, depth: 1 });
                }
            }
        }

        let head = 0;
        while (head < queue.length && head < 180) {
            const node = queue[head++];
            if (node.depth >= 3) continue;
            for (let r = 0; r < 8; r++) {
                for (let f = 0; f < 8; f++) {
                    const p = node.pos.board[r][f];
                    if (!p || p.color !== node.pos.turn) continue;
                    const sq = coordsToSquare(r, f);
                    for (const m of getStarModeLegalMoves(node.pos, sq, remainingStars)) {
                        if (targetSet.has(m.to)) {
                            return node.firstMove;
                        }
                        if (node.depth + 1 < 3) {
                            const next = applyStarModeMove(node.pos, m.uci, remainingStars);
                            if (next) {
                                queue.push({
                                    pos: next,
                                    firstMove: node.firstMove,
                                    depth: node.depth + 1,
                                });
                            }
                        }
                    }
                }
            }
        }

        // Fallback to authored initial hint if available
        if (currentStage.hintUci && movesMade === 0) {
            return {
                from: currentStage.hintUci.slice(0, 2),
                to: currentStage.hintUci.slice(2, 4),
            };
        }
        return null;
    }, [showHint, solvedStars, currentStage, position, moveCursor, remainingStars, movesMade]);

    const handleBoardThemeChange = (next: BoardThemeKey) => {
        setBoardTheme(next);
        try {
            window.localStorage.setItem(BOARD_THEME_STORAGE_KEY, next);
        } catch {
            // Ignore
        }
    };

    if (!module || !currentStage || !position) {
        return (
            <DashboardContent maxWidth="lg" sx={{ py: 6 }}>
                <Alert severity="error">
                    {pick(
                        'Lesson module not found.',
                        'Módulo de lección no encontrado.',
                        'Módulo de lição não encontrado.'
                    )}
                </Alert>
            </DashboardContent>
        );
    }

    const localizedModule = translateLearnModule(module, lang);
    const localizedNextModule = nextModule ? translateLearnModule(nextModule, lang) : null;
    const accentColor = module.tab === 'practice' ? '#7c3aed' : BRAND_BLUE;

    return (
        <DashboardContent maxWidth="xl" sx={{ pt: { xs: 1.5, lg: 2.5 }, pb: 6 }}>
            <Box sx={{ maxWidth: 1220, mx: 'auto', width: '100%' }}>
                {/* Top Strip: Back + Breadcrumb + Board Theme Swatches */}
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
                        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
                            <Button
                                size="small"
                                startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 17 }} />}
                                onClick={() => router.push(`/foundations?tab=${module.tab}`)}
                                sx={{
                                    px: 1.5,
                                    py: 0.6,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    bgcolor: 'background.neutral',
                                    border: '1px solid var(--palette-divider)',
                                    color: 'text.secondary',
                                    flexShrink: 0,
                                    '&:hover': {
                                        bgcolor: alpha(BRAND_BLUE, 0.06),
                                        color: BRAND_BLUE,
                                    },
                                }}
                            >
                                {pick('Learn Chess', 'Aprender Ajedrez', 'Aprender Xadrez')}
                            </Button>

                            <Box sx={{ minWidth: 0 }}>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 800,
                                        color: accentColor,
                                        letterSpacing: '0.06em',
                                        textTransform: 'uppercase',
                                        display: 'block',
                                        lineHeight: 1.2,
                                    }}
                                >
                                    {module.tab === 'practice'
                                        ? pick('Practice', 'Práctica', 'Prática')
                                        : pick('Chess Basics', 'Fundamentos', 'Fundamentos')}{' '}
                                    · {localizedModule.category}
                                </Typography>
                                <Typography
                                    variant="subtitle2"
                                    noWrap
                                    sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.3 }}
                                >
                                    {localizedModule.title} — {tStage(currentStage.title)}
                                </Typography>
                            </Box>
                        </Stack>

                        <Stack direction="row" alignItems="center" spacing={1}>
                            <ChessSoundToggle />
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={0.5}
                                sx={{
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
                        </Stack>
                    </Stack>
                </Paper>

                {/* Main Two-Column Stage Arena (Chess.com board proportions) */}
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
                    {/* LEFT: Large Chess.com-style Board */}
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
                        <Box sx={{ width: '100%', maxWidth: 'min(660px, calc(100vh - 175px))' }}>
                            <ChessBoard
                                position={position}
                                orientation={currentStage.playerColor}
                                interactive={solvedStars === null && !waitingReply}
                                lastMove={lastMove}
                                hintArrow={hintArrow}
                                hintSquares={
                                    showHint && solvedStars === null && currentStage.mode === 'stars'
                                        ? remainingStars.slice(0, 1)
                                        : []
                                }
                                starSquares={currentStage.mode === 'stars' ? remainingStars : []}
                                starMode={currentStage.mode === 'stars'}
                                feedback={feedback}
                                boardTheme={boardTheme}
                                maxWidth="100%"
                                onMove={handleMove}
                            />
                        </Box>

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
                            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                {currentStage.mode === 'stars'
                                    ? pick(
                                          `Gems remaining: ${remainingStars.length}`,
                                          `Gemas restantes: ${remainingStars.length}`,
                                          `Gemas restantes: ${remainingStars.length}`
                                      )
                                    : currentStage.playerColor === 'w'
                                      ? pick('White to move', 'Juegan las Blancas', 'Vez das Brancas')
                                      : pick('Black to move', 'Juegan las Negras', 'Vez das Pretas')}
                            </Typography>
                            <Typography
                                variant="caption"
                                sx={{
                                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                    fontWeight: 600,
                                    color: 'text.secondary',
                                }}
                            >
                                {pick('H hint · R reset', 'H pista · R reiniciar', 'H dica · R reiniciar')}
                            </Typography>
                        </Stack>
                    </Box>

                    {/* RIGHT: Lichess-Inspired Module & Stage Stepper Card */}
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
                        {/* Module Header + Lichess Stage Star Strip */}
                        <Box>
                            <Box
                                sx={{
                                    p: 2.5,
                                    bgcolor: 'background.neutral',
                                    borderBottom: '1px solid var(--palette-divider)',
                                }}
                            >
                                <Stack direction="row" spacing={1.75} alignItems="center">
                                    <Box
                                        sx={{
                                            width: 48,
                                            height: 48,
                                            borderRadius: 2.25,
                                            bgcolor: accentColor,
                                            color: '#ffffff',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            boxShadow: `0 6px 16px ${alpha(accentColor, 0.28)}`,
                                            flexShrink: 0,
                                        }}
                                    >
                                        <LearnModuleIcon icon={module.icon} size={28} />
                                    </Box>
                                    <Box sx={{ minWidth: 0 }}>
                                        <Typography
                                            variant="h5"
                                            sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}
                                        >
                                            {localizedModule.title}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                            {localizedModule.subtitle}
                                        </Typography>
                                    </Box>
                                </Stack>
                            </Box>

                            {/* Horizontal Stage Number & 3-Star Strip (Just like Screenshot 3!) */}
                            <Box
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: `repeat(${module.stages.length}, 1fr)`,
                                    borderBottom: '1px solid var(--palette-divider)',
                                }}
                            >
                                {module.stages.map((st, idx) => {
                                    const isActive = idx === stageIdx;
                                    const stageMaxGems = getStageMaxGems(st);
                                    const earned = Math.min(progress[st.id] || 0, stageMaxGems);
                                    return (
                                        <Box
                                            key={st.id}
                                            component="button"
                                            type="button"
                                            onClick={() => initStage(st, idx)}
                                            sx={{
                                                py: 1.25,
                                                px: 0.5,
                                                border: 'none',
                                                borderRight:
                                                    idx < module.stages.length - 1
                                                        ? '1px solid #e5e9f0'
                                                        : 'none',
                                                cursor: 'pointer',
                                                bgcolor: isActive ? accentColor : 'background.paper',
                                                color: isActive ? '#ffffff' : 'text.secondary',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: 0.15,
                                                fontWeight: 800,
                                                fontSize: '0.825rem',
                                                transition: 'background-color 140ms ease',
                                                '&:hover': {
                                                    bgcolor: isActive ? accentColor : 'background.neutral',
                                                },
                                            }}
                                        >
                                            {earned > 0 && !isActive ? (
                                                stageMaxGems <= 3 ? (
                                                    <Stack direction="row" spacing={0.2}>
                                                        {Array.from(
                                                            { length: stageMaxGems },
                                                            (_, i) => i + 1
                                                        ).map((n) => (
                                                            <MuleGemIcon
                                                                key={n}
                                                                size={14}
                                                                dimmed={n > earned}
                                                            />
                                                        ))}
                                                    </Stack>
                                                ) : (
                                                    <Stack direction="row" alignItems="center" spacing={0.3}>
                                                        <MuleGemIcon size={14} />
                                                        <Typography
                                                            component="span"
                                                            sx={{ fontSize: '0.72rem', fontWeight: 800, color: '#0369a1' }}
                                                        >
                                                            {earned}
                                                        </Typography>
                                                    </Stack>
                                                )
                                            ) : (
                                                <span>{idx + 1}</span>
                                            )}
                                        </Box>
                                    );
                                })}
                            </Box>

                            {/* Prompt & Efficiency Counter */}
                            <Box sx={{ p: 3 }}>
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    mb={1.5}
                                >
                                    <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                        {tStage(currentStage.title)}
                                    </Typography>
                                    {currentStage.mode === 'stars' && (
                                        <Chip
                                            size="small"
                                            label={pick(
                                                `Moves: ${movesMade} / Par ${currentStage.parMoves || 1}`,
                                                `Jugadas: ${movesMade} / Par ${currentStage.parMoves || 1}`,
                                                `Lances: ${movesMade} / Par ${currentStage.parMoves || 1}`
                                            )}
                                            sx={{
                                                fontWeight: 800,
                                                fontSize: '0.72rem',
                                                bgcolor:
                                                    movesMade <= (currentStage.parMoves || 1)
                                                        ? alpha(BRAND_BLUE, 0.09)
                                                        : '#fff7ed',
                                                color:
                                                    movesMade <= (currentStage.parMoves || 1)
                                                        ? BRAND_BLUE
                                                        : ACCENT_ORANGE,
                                            }}
                                        />
                                    )}
                                </Stack>

                                <Typography sx={{ color: 'text.secondary', fontSize: '0.94rem', lineHeight: 1.6 }}>
                                    {tStage(currentStage.prompt)}
                                </Typography>

                                {/* Dynamic Mule Mentor Callout */}
                                <Box
                                    key={`${solvedStars}-${feedback}-${showHint}`}
                                    sx={{
                                        mt: 2.5,
                                        p: 1.75,
                                        borderRadius: 2.5,
                                        animation: `${popIn} 200ms ease`,
                                        bgcolor:
                                            solvedStars !== null
                                                ? '#ecfdf5'
                                                : feedback === 'wrong'
                                                  ? '#fff7ed'
                                                  : showHint
                                                    ? '#fefce8'
                                                    : '#f8fafc',
                                        border: '1px solid',
                                        borderColor:
                                            solvedStars !== null
                                                ? '#a7f3d0'
                                                : feedback === 'wrong'
                                                  ? '#fed7aa'
                                                  : showHint
                                                    ? '#fde68a'
                                                    : '#e5e9f0',
                                    }}
                                >
                                    <Stack direction="row" spacing={1.5} alignItems="flex-start">
                                        <MuleMentorMascot variant="avatar" width={52} height={68} />

                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            {solvedStars !== null ? (
                                                <Stack spacing={0.5}>
                                                    <Stack
                                                        direction="row"
                                                        alignItems="center"
                                                        justifyContent="space-between"
                                                    >
                                                        <Stack direction="row" alignItems="center" spacing={0.6}>
                                                            <CheckCircleRoundedIcon
                                                                sx={{ fontSize: 16, color: SUCCESS_GREEN }}
                                                            />
                                                            <Typography
                                                                variant="caption"
                                                                sx={{
                                                                    fontWeight: 800,
                                                                    color: '#047857',
                                                                    textTransform: 'uppercase',
                                                                    letterSpacing: '0.05em',
                                                                }}
                                                            >
                                                                {pick(
                                                                    'Mule Mentor · Stage Complete!',
                                                                    'Mule Mentor · ¡Etapa completada!',
                                                                    'Mule Mentor · Etapa concluída!'
                                                                )}
                                                            </Typography>
                                                        </Stack>
                                                        <Stack direction="row" spacing={0.25}>
                                                            {Array.from(
                                                                { length: getStageMaxGems(currentStage) },
                                                                (_, i) => i + 1
                                                            ).map((n) => (
                                                                <MuleGemIcon
                                                                    key={n}
                                                                    size={17}
                                                                    dimmed={n > solvedStars}
                                                                />
                                                            ))}
                                                        </Stack>
                                                    </Stack>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{ color: 'text.secondary', lineHeight: 1.55, display: 'block' }}
                                                    >
                                                        {tStage(currentStage.explanation)}
                                                    </Typography>
                                                </Stack>
                                            ) : feedback === 'wrong' ? (
                                                <Stack spacing={0.35}>
                                                    <Stack direction="row" alignItems="center" spacing={0.6}>
                                                        <ErrorOutlineRoundedIcon
                                                            sx={{ fontSize: 16, color: ACCENT_ORANGE }}
                                                        />
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                fontWeight: 800,
                                                                color: '#c2410c',
                                                                textTransform: 'uppercase',
                                                                letterSpacing: '0.05em',
                                                            }}
                                                        >
                                                            {pick(
                                                                'Mule Mentor · Try Again',
                                                                'Mule Mentor · Inténtalo de nuevo',
                                                                'Mule Mentor · Tente novamente'
                                                            )}
                                                        </Typography>
                                                    </Stack>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{ color: '#9a3412', lineHeight: 1.5, display: 'block' }}
                                                    >
                                                        {isPt ? (
                                                            <>
                                                                Quase! Observe bem a posição e tente
                                                                outro lance, ou clique em{' '}
                                                                <strong>Ver dica</strong>.
                                                            </>
                                                        ) : isEs ? (
                                                            <>
                                                                ¡Casi! Observa bien la posición e
                                                                intenta otra jugada, o pulsa{' '}
                                                                <strong>Ver pista</strong>.
                                                            </>
                                                        ) : (
                                                            <>
                                                                Not quite! Look closely at the
                                                                position and try another move, or
                                                                press <strong>Show Hint</strong>.
                                                            </>
                                                        )}
                                                    </Typography>
                                                </Stack>
                                            ) : showHint ? (
                                                <Stack spacing={0.35}>
                                                    <Stack direction="row" alignItems="center" spacing={0.6}>
                                                        <LightbulbOutlinedIcon
                                                            sx={{ fontSize: 16, color: '#d97706' }}
                                                        />
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                fontWeight: 800,
                                                                color: '#b45309',
                                                                textTransform: 'uppercase',
                                                                letterSpacing: '0.05em',
                                                            }}
                                                        >
                                                            {pick(
                                                                'Mule Mentor · Hint',
                                                                'Mule Mentor · Pista',
                                                                'Mule Mentor · Dica'
                                                            )}
                                                        </Typography>
                                                    </Stack>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{ color: '#92400e', lineHeight: 1.55, display: 'block' }}
                                                    >
                                                        {tStage(currentStage.hint)}
                                                    </Typography>
                                                </Stack>
                                            ) : (
                                                <Stack spacing={0.35}>
                                                    <Stack direction="row" alignItems="center" spacing={0.6}>
                                                        <InfoOutlinedIcon sx={{ fontSize: 15, color: BRAND_BLUE }} />
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                fontWeight: 800,
                                                                color: BRAND_BLUE,
                                                                textTransform: 'uppercase',
                                                                letterSpacing: '0.05em',
                                                            }}
                                                        >
                                                            Mule Mentor
                                                        </Typography>
                                                    </Stack>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{ color: 'text.secondary', lineHeight: 1.55, display: 'block' }}
                                                    >
                                                        {currentStage.mode === 'stars'
                                                            ? getStageMaxGems(currentStage) === 1
                                                                ? pick(
                                                                      'Collect the gem on the board to earn 1 Mule Gem!',
                                                                      '¡Recoge la gema del tablero para ganar 1 Gema Mule!',
                                                                      'Colete a gema no tabuleiro para ganhar 1 Gema Mule!'
                                                                  )
                                                                : pick(
                                                                      `Collect all ${getStageMaxGems(currentStage)} gems on the board to earn ${getStageMaxGems(currentStage)} Mule Gems! Try to finish within Par (${currentStage.parMoves || getStageMaxGems(currentStage)} moves).`,
                                                                      `¡Recoge las ${getStageMaxGems(currentStage)} gemas del tablero para ganar ${getStageMaxGems(currentStage)} Gemas Mule! Intenta lograrlo en el par (${currentStage.parMoves || getStageMaxGems(currentStage)} jugadas).`,
                                                                      `Colete todas as ${getStageMaxGems(currentStage)} gemas no tabuleiro para ganhar ${getStageMaxGems(currentStage)} Gemas Mule! Tente concluir dentro do Par (${currentStage.parMoves || getStageMaxGems(currentStage)} lances).`
                                                                  )
                                                            : pick(
                                                                  'Solve on your first try without a hint to earn all 3 Mule Gems.',
                                                                  'Resuélvelo en el primer intento sin pista para ganar las 3 Gemas Mule.',
                                                                  'Resolva na primeira tentativa sem dica para ganhar todas as 3 Gemas Mule.'
                                                              )}
                                                    </Typography>
                                                </Stack>
                                            )}
                                        </Box>
                                    </Stack>
                                </Box>
                            </Box>
                        </Box>

                        {/* Action Footer */}
                        <Box
                            sx={{
                                p: 2.5,
                                bgcolor: 'background.neutral',
                                borderTop: '1px solid var(--palette-divider)',
                            }}
                        >
                            <Stack spacing={1.25}>
                                <Stack direction="row" spacing={1.25}>
                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        disabled={solvedStars !== null || waitingReply}
                                        startIcon={<LightbulbOutlinedIcon />}
                                        onClick={handleToggleHint}
                                        sx={{
                                            py: 1,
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
                                        variant="outlined"
                                        startIcon={<RestartAltRoundedIcon />}
                                        onClick={() => initStage(currentStage, stageIdx)}
                                        sx={{
                                            px: 2.25,
                                            py: 1,
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            bgcolor: 'background.paper',
                                            borderColor: 'divider',
                                            color: 'text.secondary',
                                            flexShrink: 0,
                                        }}
                                    >
                                        {pick('Reset', 'Reiniciar', 'Reiniciar')}
                                    </Button>
                                </Stack>

                                <Button
                                    fullWidth
                                    size="large"
                                    variant="contained"
                                    disabled={solvedStars === null}
                                    endIcon={
                                        solvedStars !== null ? <ArrowForwardRoundedIcon /> : undefined
                                    }
                                    onClick={handleNext}
                                    sx={{
                                        py: 1.2,
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        bgcolor: solvedStars !== null ? SUCCESS_GREEN : accentColor,
                                        '&:hover': {
                                            bgcolor:
                                                solvedStars !== null ? '#047857' : '#124578',
                                        },
                                    }}
                                >
                                    {solvedStars === null
                                        ? currentStage.mode === 'stars'
                                            ? pick(
                                                  'Collect all gems to continue',
                                                  'Recoge todas las gemas para continuar',
                                                  'Colete todas as gemas para continuar'
                                              )
                                            : pick(
                                                  'Solve the position to continue',
                                                  'Resuelve la posición para continuar',
                                                  'Resolva a posição para continuar'
                                              )
                                        : stageIdx + 1 < module.stages.length
                                          ? pick(
                                                `Next Stage (${stageIdx + 2}/${module.stages.length})`,
                                                `Siguiente etapa (${stageIdx + 2}/${module.stages.length})`,
                                                `Próxima etapa (${stageIdx + 2}/${module.stages.length})`
                                            )
                                          : localizedNextModule
                                            ? pick(
                                                  `Next: ${localizedNextModule.title}`,
                                                  `Siguiente: ${localizedNextModule.title}`,
                                                  `Próximo: ${localizedNextModule.title}`
                                              )
                                            : pick(
                                                  'Back to Learn Chess',
                                                  'Volver a Aprender Ajedrez',
                                                  'Voltar para Aprender Xadrez'
                                              )}
                                </Button>
                            </Stack>
                        </Box>
                    </Paper>
                </Box>
            </Box>
        </DashboardContent>
    );
}
