import { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Popover from '@mui/material/Popover';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';

import { toast } from 'react-toastify';
import { getCurrentUser } from 'src/api';
import {
    fetchPuzzleLeaderboard,
    type PuzzleLeaderboardResponse,
} from 'src/api/course-progress';
import { getPlayerPuzzleCmsConfig } from 'src/api/puzzle-cms';
import {
    ChessBoard,
    BOARD_THEMES,
    MiniChessBoard,
    ChessSoundToggle,
    type BoardThemeKey,
} from 'src/components/chess-board';
import { darkenHex } from 'src/components/course-path';
import {
    MuleGemIcon,
    addSpentGems,
    BuyGemsDialog,
    getPlayerGemTotals,
} from 'src/components/gem';
import { MuleMentorMascot } from 'src/components/mentor/mule-mentor-mascot';
import { DashboardContent } from 'src/layouts/dashboard';
import { useAppDarkMode } from 'src/utils/app-theme-mode';
import { useAppLanguage } from 'src/utils/i18n';
import { useTranslatedMap } from 'src/utils/use-translated-text';
import {
    parseFen,
    isCheckmate,
    applyUciMove,
    type ChessPosition,
} from 'src/utils/chess-engine';
import { playChessSound, playComboChime } from 'src/utils/chess-sounds';
import {
    type MatePuzzle,
    computeEloDelta,
    loadPuzzleState,
    savePuzzleState,
    PUZZLES_PER_UNIT,
    MATE_PUZZLE_TIERS,
    getTodayDateString,
    applyPuzzleCmsConfig,
    getCustomPuzzleUnits,
    type PuzzleProfileState,
    getEffectiveMateTierMeta,
    getEffectiveHintCostGems,
    getTotalCustomPuzzleCount,
    getCustomPuzzleByGlobalIndex,
} from 'src/utils/puzzles-data';

import { PuzzleUnitSection, type PuzzlePathNode } from './puzzle-unit-section';

const SUCCESS_GREEN = '#10b981';
const DUO_GREEN = '#58cc02';
const DUO_GREEN_DARK = '#46a302';
const GOLD_CHEST = '#f59e0b';
const LOSS_RED = '#ef4444';
const BOSS_PURPLE = '#7c3aed';
const BOSS_PURPLE_DARK = '#5b21b6';
const PUZZLE_HINT_COST_GEMS = 20;

const BOARD_THEME_STORAGE_KEY = 'mule-chess:board-theme';
const BOARD_THEME_KEYS: BoardThemeKey[] = ['walnut', 'nordic', 'emerald'];
const INITIAL_VISIBLE_UNITS = 6;
const LOAD_MORE_UNITS_STEP = 4;

function loadBoardTheme(): BoardThemeKey {
    try {
        const saved = window.localStorage.getItem(BOARD_THEME_STORAGE_KEY);
        if (saved === 'nordic' || saved === 'walnut' || saved === 'emerald') return saved;
    } catch {
        // Ignore
    }
    return 'emerald';
}

interface ActiveSession {
    title: string;
    puzzles: MatePuzzle[];
    index: number;
    isBoss: boolean;
    isDaily: boolean;
    heartsLeft: number;
    maxHearts: number;
    cleanSolves: number;
    sessionCombo: number;
    sessionFinished: boolean;
    sessionFailed: boolean;
}

export function PuzzlesView() {
    const user = getCurrentUser();
    const { darkMode } = useAppDarkMode();
    const { isEs, isPt, pick } = useAppLanguage();

    const [profile, setProfile] = useState<PuzzleProfileState>(() => loadPuzzleState(user?.userId));
    const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(loadBoardTheme);
    const [walletGems, setWalletGems] = useState<number>(
        () => getPlayerGemTotals(user?.userId).totalGems
    );
    const [buyGemsOpen, setBuyGemsOpen] = useState(false);
    const [leaderboard, setLeaderboard] = useState<PuzzleLeaderboardResponse | null>(null);
    const [leaderboardLoading, setLeaderboardLoading] = useState(true);
    const [cmsVersion, setCmsVersion] = useState(0);
    const [cmsLoaded, setCmsLoaded] = useState(false);

    useEffect(() => {
        let cancelled = false;
        getPlayerPuzzleCmsConfig()
            .then((res) => {
                if (cancelled) return;
                applyPuzzleCmsConfig(res);
                setCmsVersion((v) => v + 1);
            })
            .catch(() => {
                if (!cancelled) {
                    applyPuzzleCmsConfig(null);
                    setCmsVersion((v) => v + 1);
                }
            })
            .finally(() => {
                if (!cancelled) setCmsLoaded(true);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // Duolingo Continuous Roadmap State (10 Tiers × 100 Units × 5 Puzzles = 5,000 Mates)
    const tierIdx = 0;
    const [visibleUnitCount, setVisibleUnitCount] = useState(INITIAL_VISIBLE_UNITS);

    // Floating node popover (shared across all visible units)
    const [popoverAnchorEl, setPopoverAnchorEl] = useState<HTMLElement | null>(null);
    const [selectedNode, setSelectedNode] = useState<PuzzlePathNode | null>(null);

    // Infinite scroll sentinel for continuous unit rendering
    const loadMoreRef = useRef<HTMLDivElement | null>(null);

    // Active Interactive Puzzle Session (null = showing Duolingo Path)
    const [session, setSession] = useState<ActiveSession | null>(null);
    const [position, setPosition] = useState<ChessPosition | null>(null);
    const [moveCursor, setMoveCursor] = useState(0);
    const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
    const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
    const [puzzleStatus, setPuzzleStatus] = useState<'playing' | 'solved' | 'revealed'>('playing');
    const [waitingReply, setWaitingReply] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const [hadMistake, setHadMistake] = useState(false);
    const [usedHint, setUsedHint] = useState(false);
    const [lastDelta, setLastDelta] = useState<number | null>(null);

    const timerRef = useRef<number | null>(null);

    const clearTimer = useCallback(() => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    useEffect(() => () => clearTimer(), [clearTimer]);

    useEffect(() => {
        const syncAll = () => {
            setProfile(loadPuzzleState(user?.userId));
            setWalletGems(getPlayerGemTotals(user?.userId).totalGems);
        };
        window.addEventListener('mule-gems-updated', syncAll);
        return () => {
            window.removeEventListener('mule-gems-updated', syncAll);
        };
    }, [user?.userId]);

    const solvedSet = useMemo(() => new Set(profile.solvedIds), [profile.solvedIds]);
    const currentTier = MATE_PUZZLE_TIERS[tierIdx] ?? MATE_PUZZLE_TIERS[0];

    const allCustomUnits = useMemo(
        () => getCustomPuzzleUnits(),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [cmsVersion]
    );
    const totalCustomPuzzles = useMemo(
        () => getTotalCustomPuzzleCount(),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [cmsVersion]
    );

    const maxUnitsFromStart = allCustomUnits.length;

    // Automatically append more units continuously as the user scrolls down
    useEffect(() => {
        if (session) return undefined;
        const sentinel = loadMoreRef.current;
        if (!sentinel || visibleUnitCount >= maxUnitsFromStart) return undefined;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setVisibleUnitCount((prev) =>
                        Math.min(maxUnitsFromStart, prev + LOAD_MORE_UNITS_STEP)
                    );
                }
            },
            { rootMargin: '900px' }
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [session, visibleUnitCount, maxUnitsFromStart]);

    const visibleUnits = useMemo(
        () => allCustomUnits.slice(0, visibleUnitCount),
        [allCustomUnits, visibleUnitCount]
    );

    // Show the bouncing START/DRILL callout only on the first incomplete visible unit
    const activeGlobalUnitIdx = useMemo(() => {
        for (const u of visibleUnits) {
            const solvedInUnit = u.puzzles.filter((p) => solvedSet.has(p.id)).length;
            if (solvedInUnit < u.puzzles.length) {
                return u.globalUnitIdx;
            }
        }
        return visibleUnits[0]?.globalUnitIdx ?? 0;
    }, [visibleUnits, solvedSet]);

    const totalPuzzlePoints = solvedSet.size;

    // Fetch live Top 10 Puzzle Solvers + current user's rank (refreshes whenever user solves a puzzle)
    useEffect(() => {
        let cancelled = false;
        const timer = window.setTimeout(() => {
            fetchPuzzleLeaderboard()
                .then((data) => {
                    if (!cancelled) {
                        setLeaderboard(data);
                        setLeaderboardLoading(false);
                    }
                })
                .catch(() => {
                    if (!cancelled) {
                        setLeaderboardLoading(false);
                    }
                });
        }, 250);
        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [totalPuzzlePoints]);

    const handleClosePopover = useCallback(() => {
        setPopoverAnchorEl(null);
        setSelectedNode(null);
    }, []);

    const handleSelectNode = useCallback((anchorEl: HTMLElement, node: PuzzlePathNode) => {
        setPopoverAnchorEl(anchorEl);
        setSelectedNode(node);
    }, []);

    // Launch a puzzle session (stepping stone)
    const loadPuzzleAtIndex = useCallback(
        (puzzle: MatePuzzle) => {
            clearTimer();
            setPosition(parseFen(puzzle.fen));
            setMoveCursor(0);
            setLastMove(null);
            setFeedback('idle');
            setPuzzleStatus('playing');
            setWaitingReply(false);
            setShowHint(false);
            setHadMistake(false);
            setUsedHint(false);
            setLastDelta(null);
        },
        [clearTimer]
    );

    const startPuzzleSession = useCallback(
        (params: {
            title: string;
            puzzles: MatePuzzle[];
            isBoss?: boolean;
            isDaily?: boolean;
        }) => {
            if (params.puzzles.length === 0) return;
            handleClosePopover();
            const firstPuzzle = params.puzzles[0];
            setSession({
                title: params.title,
                puzzles: params.puzzles,
                index: 0,
                isBoss: Boolean(params.isBoss),
                isDaily: Boolean(params.isDaily),
                heartsLeft: 3,
                maxHearts: 3,
                cleanSolves: 0,
                sessionCombo: 0,
                sessionFinished: false,
                sessionFailed: false,
            });
            loadPuzzleAtIndex(firstPuzzle);
        },
        [handleClosePopover, loadPuzzleAtIndex]
    );

    const activePuzzle = session ? (session.puzzles[session.index] ?? null) : null;

    const puzzleTexts = useMemo(() => {
        const list: string[] = [];
        if (activePuzzle) {
            list.push(
                activePuzzle.title,
                activePuzzle.motif,
                activePuzzle.hint,
                activePuzzle.explanation
            );
        }
        if (selectedNode) {
            list.push(selectedNode.title, selectedNode.subtitle, selectedNode.badge);
        }
        return list;
    }, [activePuzzle, selectedNode]);
    const tPuzzle = useTranslatedMap(puzzleTexts);

    const recordAttempt = useCallback(
        (puzzle: MatePuzzle, solved: boolean, solvedCleanly: boolean, isDaily: boolean) => {
            const delta = computeEloDelta(profile.rating, puzzle.rating, solvedCleanly);
            const nextRating = Math.max(400, profile.rating + delta);
            const nextStreak = solvedCleanly ? profile.currentStreak + 1 : 0;
            const isNewlySolved = solved && !profile.solvedIds.includes(puzzle.id);
            const pointsEarned = isNewlySolved ? 1 : 0;
            const nextSolvedIds = isNewlySolved
                ? [...profile.solvedIds, puzzle.id]
                : profile.solvedIds;

            const nextState: PuzzleProfileState = {
                ...profile,
                rating: nextRating,
                peakRating: Math.max(profile.peakRating, nextRating),
                currentStreak: nextStreak,
                bestStreak: Math.max(profile.bestStreak, nextStreak),
                solvedIds: nextSolvedIds,
                solvedTodayDate: getTodayDateString(),
                solvedTodayCount: solved ? profile.solvedTodayCount + 1 : profile.solvedTodayCount,
                dailySolvedDate:
                    isDaily && solved ? getTodayDateString() : profile.dailySolvedDate,
                recentHistory: [
                    ...profile.recentHistory.slice(-11),
                    { puzzleId: puzzle.id, solved, delta: pointsEarned },
                ],
            };
            setProfile(nextState);
            setLastDelta(pointsEarned);
            savePuzzleState(user?.userId, nextState);
        },
        [profile, user?.userId]
    );

    const handleAdvanceSession = useCallback(() => {
        if (!session) return;
        const nextIdx = session.index + 1;
        if (nextIdx >= session.puzzles.length) {
            playChessSound(session.isBoss ? 'boss_victory' : 'complete');
            setSession((prev) => (prev ? { ...prev, sessionFinished: true } : null));
            return;
        }
        const nextPuzzle = session.puzzles[nextIdx];
        setSession((prev) => (prev ? { ...prev, index: nextIdx } : null));
        loadPuzzleAtIndex(nextPuzzle);
    }, [session, loadPuzzleAtIndex]);

    const handleBoardMove = useCallback(
        (uci: string) => {
            if (
                !session ||
                !activePuzzle ||
                !position ||
                puzzleStatus !== 'playing' ||
                waitingReply ||
                session.sessionFinished ||
                session.sessionFailed
            ) {
                return;
            }

            const expectedUci = activePuzzle.moves[moveCursor];
            if (!expectedUci) return;

            const isFinalMove = moveCursor === activePuzzle.moves.length - 1;
            const nextPos = applyUciMove(position, uci);
            if (!nextPos) return;

            // Accept exact expected move OR any legal checkmate on the final mating move!
            const matchesExpected = uci.slice(0, 4).toLowerCase() === expectedUci.slice(0, 4).toLowerCase();
            const isAltFinalMate = isFinalMove && isCheckmate(nextPos);

            if (!matchesExpected && !isAltFinalMate) {
                playChessSound('illegal');
                setFeedback('wrong');
                setHadMistake(true);

                if (session.isBoss) {
                    setSession((prev) => {
                        if (!prev) return null;
                        const nextHearts = Math.max(0, prev.heartsLeft - 1);
                        return {
                            ...prev,
                            heartsLeft: nextHearts,
                            sessionCombo: 0,
                            sessionFailed: nextHearts === 0,
                        };
                    });
                } else {
                    setSession((prev) => (prev ? { ...prev, sessionCombo: 0 } : null));
                }

                clearTimer();
                timerRef.current = window.setTimeout(() => {
                    setFeedback('idle');
                }, 650);
                return;
            }

            // Correct move!
            setPosition(nextPos);
            setLastMove({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
            setFeedback('correct');
            setShowHint(false);

            const nextCursor = moveCursor + 1;
            if (nextCursor >= activePuzzle.moves.length || isCheckmate(nextPos)) {
                const clean = !hadMistake && !usedHint;
                setPuzzleStatus('solved');
                setSession((prev) => {
                    if (!prev) return null;
                    const nextCombo = clean ? prev.sessionCombo + 1 : 0;
                    if (clean) playComboChime(nextCombo);
                    else playChessSound('complete');
                    return {
                        ...prev,
                        cleanSolves: prev.cleanSolves + (clean ? 1 : 0),
                        sessionCombo: nextCombo,
                    };
                });
                recordAttempt(activePuzzle, true, clean, session.isDaily);
                return;
            }

            // Auto-play forced opponent reply
            setMoveCursor(nextCursor);
            setWaitingReply(true);
            clearTimer();
            timerRef.current = window.setTimeout(() => {
                const oppUci = activePuzzle.moves[nextCursor];
                const afterOpp = applyUciMove(nextPos, oppUci);
                if (afterOpp) {
                    setPosition(afterOpp);
                    setLastMove({ from: oppUci.slice(0, 2), to: oppUci.slice(2, 4) });
                    playChessSound('move');
                }
                setMoveCursor(nextCursor + 1);
                setFeedback('idle');
                setWaitingReply(false);
            }, 380);
        },
        [
            session,
            activePuzzle,
            position,
            puzzleStatus,
            waitingReply,
            moveCursor,
            hadMistake,
            usedHint,
            clearTimer,
            recordAttempt,
        ]
    );

    const activeHintCostGems = activePuzzle
        ? getEffectiveHintCostGems(activePuzzle.tierIdx)
        : PUZZLE_HINT_COST_GEMS;

    const handleBuyHint = useCallback(() => {
        if (!activePuzzle || puzzleStatus !== 'playing' || showHint) return;
        const currentGems = getPlayerGemTotals(user?.userId).totalGems;
        if (currentGems < activeHintCostGems) {
            toast.info(
                pick(
                    `You need ${activeHintCostGems} Mule Gems for a hint. Complete lessons or top up to earn Gems!`,
                    `Necesitas ${activeHintCostGems} Gemas Mule para una pista. ¡Completa lecciones o recarga gemas!`,
                    `Você precisa de ${activeHintCostGems} Gemas Mule para uma dica. Conclua lições ou recarregue para ganhar Gemas!`
                )
            );
            setBuyGemsOpen(true);
            return;
        }
        if (activeHintCostGems > 0) {
            addSpentGems(user?.userId, activeHintCostGems);
            setWalletGems(getPlayerGemTotals(user?.userId).totalGems);
        }
        setShowHint(true);
        setUsedHint(true);
        toast.info(
            activeHintCostGems > 0
                ? pick(
                      `Hint unlocked (-${activeHintCostGems} Mule Gems)`,
                      `Pista desbloqueada (-${activeHintCostGems} Gemas Mule)`,
                      `Dica desbloqueada (-${activeHintCostGems} Gemas Mule)`
                  )
                : pick('Hint unlocked!', '¡Pista desbloqueada!', 'Dica desbloqueada!')
        );
    }, [activePuzzle, puzzleStatus, showHint, user?.userId, activeHintCostGems, pick]);

    const handleRetryPuzzle = useCallback(() => {
        if (!activePuzzle) return;
        loadPuzzleAtIndex(activePuzzle);
    }, [activePuzzle, loadPuzzleAtIndex]);

    const handleBoardThemeChange = (next: BoardThemeKey) => {
        setBoardTheme(next);
        try {
            window.localStorage.setItem(BOARD_THEME_STORAGE_KEY, next);
        } catch {
            // Ignore
        }
    };

    // Keyboard shortcuts while playing a puzzle
    useEffect(() => {
        if (!session || !activePuzzle) return undefined;
        const onKey = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
            const k = e.key.toLowerCase();
            if (k === 'h' && puzzleStatus === 'playing') {
                handleBuyHint();
            } else if (k === 'r') {
                handleRetryPuzzle();
            } else if (k === 'enter' && puzzleStatus === 'solved') {
                handleAdvanceSession();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [session, activePuzzle, puzzleStatus, handleBuyHint, handleRetryPuzzle, handleAdvanceSession]);

    // Theme tokens
    const cardBg = darkMode ? '#1a2b34' : '#ffffff';
    const cardBorder = darkMode ? '#2b3f4b' : '#e5e9f0';
    const subtleBg = darkMode ? '#132028' : '#f8fafc';
    const textPrimary = darkMode ? '#f8fafc' : '#0f172a';
    const textSecondary = darkMode ? '#94a3b8' : '#64748b';

    // =========================================================================
    // VIEW 2: DUOLINGO INTERACTIVE CHECKMATE PLAYER
    // =========================================================================
    if (session && activePuzzle && position) {
        const expectedMove = activePuzzle.moves[moveCursor] ?? '';
        const hintArrow =
            showHint && expectedMove.length >= 4
                ? { from: expectedMove.slice(0, 2), to: expectedMove.slice(2, 4) }
                : null;
        const sessionPct = session.sessionFinished
            ? 100
            : Math.round(
                  ((session.index + (puzzleStatus !== 'playing' ? 1 : 0)) /
                      Math.max(1, session.puzzles.length)) *
                      100
              );
        const movesRemaining = Math.max(
            1,
            Math.ceil((activePuzzle.moves.length - moveCursor) / 2)
        );
        const activeTier = getEffectiveMateTierMeta(activePuzzle.tierIdx);

        return (
            <DashboardContent maxWidth="xl" sx={{ pt: { xs: 1.5, lg: 2.5 }, pb: 6 }}>
                <Box sx={{ maxWidth: 1180, mx: 'auto', width: '100%' }}>
                    {/* Duolingo Top Session Progress Bar */}
                    <Paper
                        elevation={0}
                        sx={{
                            mb: 3,
                            px: { xs: 2, sm: 2.75 },
                            py: 1.6,
                            borderRadius: 3.5,
                            bgcolor: cardBg,
                            border: `1.5px solid ${cardBorder}`,
                            boxShadow: darkMode
                                ? '0 8px 24px rgba(0, 0, 0, 0.35)'
                                : '0 4px 18px -8px rgba(15, 23, 42, 0.06)',
                        }}
                    >
                        <Stack direction="row" alignItems="center" spacing={2}>
                            <Button
                                size="small"
                                startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 17 }} />}
                                onClick={() => {
                                    clearTimer();
                                    setSession(null);
                                }}
                                sx={{
                                    px: 1.5,
                                    py: 0.65,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    bgcolor: subtleBg,
                                    border: `1px solid ${cardBorder}`,
                                    color: textPrimary,
                                    flexShrink: 0,
                                }}
                            >
                                {pick('Path', 'Ruta', 'Trilha')}
                            </Button>

                            {/* Green Duolingo Progress Bar */}
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                <LinearProgress
                                    variant="determinate"
                                    value={sessionPct}
                                    sx={{
                                        height: 12,
                                        borderRadius: 999,
                                        bgcolor: darkMode ? '#243642' : '#e2e8f0',
                                        '& .MuiLinearProgress-bar': {
                                            borderRadius: 999,
                                            bgcolor: session.sessionFailed
                                                ? LOSS_RED
                                                : DUO_GREEN,
                                        },
                                    }}
                                />
                            </Box>

                            <Chip
                                size="small"
                                label={pick(
                                    `MATE IN ${activePuzzle.mateIn}`,
                                    `MATE EN ${activePuzzle.mateIn}`,
                                    `MATE EM ${activePuzzle.mateIn}`
                                )}
                                sx={{
                                    height: 26,
                                    fontWeight: 900,
                                    fontSize: '0.72rem',
                                    letterSpacing: '0.05em',
                                    bgcolor: alpha(activeTier.accent, 0.16),
                                    color: activeTier.accent,
                                    flexShrink: 0,
                                }}
                            />

                            {session.isBoss && (
                                <Stack direction="row" alignItems="center" spacing={0.25} sx={{ flexShrink: 0 }}>
                                    {Array.from({ length: session.maxHearts }).map((_, idx) =>
                                        idx < session.heartsLeft ? (
                                            <FavoriteRoundedIcon
                                                key={idx}
                                                sx={{ fontSize: 20, color: LOSS_RED }}
                                            />
                                        ) : (
                                            <FavoriteBorderRoundedIcon
                                                key={idx}
                                                sx={{ fontSize: 20, color: textSecondary }}
                                            />
                                        )
                                    )}
                                </Stack>
                            )}

                            {/* Compact Board Theme Swatches */}
                            <Stack direction="row" spacing={0.6} sx={{ display: { xs: 'none', sm: 'flex' } }}>
                                {BOARD_THEME_KEYS.map((key) => {
                                    const th = BOARD_THEMES[key];
                                    const active = boardTheme === key;
                                    return (
                                        <Box
                                            key={key}
                                            component="button"
                                            type="button"
                                            onClick={() => handleBoardThemeChange(key)}
                                            aria-label={`${th.label} board`}
                                            sx={{
                                                width: 22,
                                                height: 22,
                                                borderRadius: '50%',
                                                p: 0,
                                                cursor: 'pointer',
                                                bgcolor: th.dark,
                                                border: active
                                                    ? `2.5px solid ${activeTier.accent}`
                                                    : `1.5px solid ${cardBorder}`,
                                            }}
                                        />
                                    );
                                })}
                            </Stack>
                        </Stack>
                    </Paper>

                    {/* Victory / Boss Failed Completion Screen */}
                    {session.sessionFinished || session.sessionFailed ? (
                        <Paper
                            elevation={0}
                            sx={{
                                maxWidth: 560,
                                mx: 'auto',
                                p: { xs: 3, sm: 4.5 },
                                borderRadius: 4,
                                bgcolor: cardBg,
                                border: `2px solid ${
                                    session.sessionFailed
                                        ? alpha(LOSS_RED, 0.45)
                                        : alpha(DUO_GREEN, 0.5)
                                }`,
                                textAlign: 'center',
                                boxShadow: darkMode
                                    ? '0 18px 42px rgba(0, 0, 0, 0.5)'
                                    : '0 18px 40px -12px rgba(15, 23, 42, 0.14)',
                            }}
                        >
                            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1.5 }}>
                                <MuleMentorMascot
                                    variant="full"
                                    width={116}
                                    height={150}
                                    greetKey={session.sessionFinished ? 'win' : 'fail'}
                                />
                            </Box>
                            <Chip
                                size="small"
                                label={
                                    session.sessionFailed
                                        ? pick('SHIELDS BROKEN', 'ESCUDOS ROTOS', 'ESCUDOS QUEBRADOS')
                                        : pick(
                                              `MATE IN ${activePuzzle.mateIn} CONQUERED!`,
                                              `¡MATE EN ${activePuzzle.mateIn} SUPERADO!`,
                                              `MATE EM ${activePuzzle.mateIn} CONQUISTADO!`
                                          )
                                }
                                sx={{
                                    mb: 1.25,
                                    fontWeight: 900,
                                    letterSpacing: '0.06em',
                                    bgcolor: session.sessionFailed
                                        ? alpha(LOSS_RED, 0.14)
                                        : alpha(DUO_GREEN, 0.16),
                                    color: session.sessionFailed ? LOSS_RED : DUO_GREEN_DARK,
                                }}
                            />
                            <Typography
                                variant="h4"
                                sx={{ fontWeight: 900, color: textPrimary, mb: 0.75 }}
                            >
                                {session.sessionFailed
                                    ? pick(
                                          'So close! Run it back?',
                                          '¡Muy cerca! ¿Intentar de nuevo?',
                                          'Tão perto! Tentar novamente?'
                                      )
                                    : pick(
                                          `${session.title} Complete!`,
                                          `¡${session.title} completado!`,
                                          `${session.title} concluído!`
                                      )}
                            </Typography>
                            <Typography variant="body2" sx={{ color: textSecondary, mb: 3 }}>
                                {session.sessionFailed
                                    ? pick(
                                          'Every missed mate sharpens your pattern vision. Reset your shields and crush it!',
                                          'Cada mate fallado afina tu visión táctica. ¡Reinicia tus escudos y supéralo!',
                                          'Cada mate perdido afia sua visão tática. Reinicie seus escudos e vença!'
                                      )
                                    : pick(
                                          `You solved ${session.cleanSolves}/${session.puzzles.length} cleanly. Total mastery: ${totalPuzzlePoints.toLocaleString()} / ${totalCustomPuzzles.toLocaleString()} puzzles!`,
                                          `Resolviste ${session.cleanSolves}/${session.puzzles.length} sin errores. Dominio total: ${totalPuzzlePoints.toLocaleString()} / ${totalCustomPuzzles.toLocaleString()} problemas.`,
                                          `Você resolveu ${session.cleanSolves}/${session.puzzles.length} sem erros. Domínio total: ${totalPuzzlePoints.toLocaleString()} / ${totalCustomPuzzles.toLocaleString()} problemas!`
                                      )}
                            </Typography>

                            <Stack direction="row" justifyContent="center" spacing={1.5} mb={3}>
                                <Paper
                                    elevation={0}
                                    sx={{
                                        px: 2.25,
                                        py: 1.25,
                                        borderRadius: 2.5,
                                        bgcolor: subtleBg,
                                        border: `1px solid ${cardBorder}`,
                                    }}
                                >
                                    <Typography variant="caption" sx={{ color: textSecondary, fontWeight: 800 }}>
                                        {pick('PUZZLE POINTS', 'PUNTOS TÁCTICOS', 'PONTOS TÁTICOS')}
                                    </Typography>
                                    <Typography variant="h6" sx={{ fontWeight: 900, color: textPrimary }}>
                                        {totalPuzzlePoints.toLocaleString()}
                                    </Typography>
                                </Paper>
                                <Paper
                                    elevation={0}
                                    sx={{
                                        px: 2.25,
                                        py: 1.25,
                                        borderRadius: 2.5,
                                        bgcolor: subtleBg,
                                        border: `1px solid ${cardBorder}`,
                                    }}
                                >
                                    <Typography variant="caption" sx={{ color: textSecondary, fontWeight: 800 }}>
                                        {pick('STREAK', 'RACHA', 'SEQUÊNCIA')}
                                    </Typography>
                                    <Typography variant="h6" sx={{ fontWeight: 900, color: '#f97316' }}>
                                        🔥 {profile.currentStreak}
                                    </Typography>
                                </Paper>
                            </Stack>

                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                                {session.sessionFailed && (
                                    <Button
                                        fullWidth
                                        size="large"
                                        variant="contained"
                                        startIcon={<RestartAltRoundedIcon />}
                                        onClick={() =>
                                            startPuzzleSession({
                                                title: session.title,
                                                puzzles: session.puzzles,
                                                isBoss: session.isBoss,
                                                isDaily: session.isDaily,
                                            })
                                        }
                                        sx={{
                                            py: 1.25,
                                            borderRadius: 2.75,
                                            fontWeight: 900,
                                            textTransform: 'uppercase',
                                            bgcolor: BOSS_PURPLE,
                                            boxShadow: `0 4px 0 ${BOSS_PURPLE_DARK}`,
                                        }}
                                    >
                                        {pick(
                                            'Retry Boss Sprint',
                                            'Reintentar desafío jefe',
                                            'Tentar Duelo Chefe novamente'
                                        )}
                                    </Button>
                                )}
                                <Button
                                    fullWidth
                                    size="large"
                                    variant="outlined"
                                    onClick={() => setSession(null)}
                                    sx={{
                                        py: 1.25,
                                        borderRadius: 2.75,
                                        fontWeight: 900,
                                        textTransform: 'uppercase',
                                        borderColor: cardBorder,
                                        color: textPrimary,
                                    }}
                                >
                                    {pick('Back to Path', 'Volver a la ruta', 'Voltar à trilha')}
                                </Button>
                                {!session.sessionFailed &&
                                    !session.isDaily &&
                                    activePuzzle.globalIndex + 1 < totalCustomPuzzles && (
                                        <Button
                                            fullWidth
                                            size="large"
                                            variant="contained"
                                            onClick={() => {
                                                const nextP = getCustomPuzzleByGlobalIndex(
                                                    activePuzzle.globalIndex + 1
                                                );
                                                if (!nextP) return;
                                                const nextIsBoss =
                                                    (nextP.globalIndex + 1) % PUZZLES_PER_UNIT === 0;
                                                startPuzzleSession({
                                                    title: `#${nextP.number} ${nextP.title}`,
                                                    puzzles: [nextP],
                                                    isBoss: nextIsBoss,
                                                });
                                            }}
                                            sx={{
                                                py: 1.25,
                                                borderRadius: 2.75,
                                                fontWeight: 900,
                                                textTransform: 'uppercase',
                                                bgcolor: DUO_GREEN,
                                                color: '#ffffff',
                                                boxShadow: `0 4px 0 ${DUO_GREEN_DARK}`,
                                                '&:hover': { bgcolor: '#61d800' },
                                            }}
                                        >
                                            {pick(
                                                `Next Puzzle (#${activePuzzle.number + 1}) →`,
                                                `Siguiente problema (#${activePuzzle.number + 1}) →`,
                                                `Próximo problema (#${activePuzzle.number + 1}) →`
                                            )}
                                        </Button>
                                    )}
                            </Stack>
                        </Paper>
                    ) : (
                        /* Two-Column Board + Duolingo Coaching Panel */
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: {
                                    xs: '1fr',
                                    md: 'minmax(0, 1.25fr) minmax(300px, 380px)',
                                    xl: 'minmax(0, 1.35fr) minmax(340px, 410px)',
                                },
                                gap: { xs: 2.5, md: 3 },
                                alignItems: 'start',
                            }}
                        >
                            {/* LEFT: ChessBoard */}
                            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
                                <Box sx={{ width: '100%', maxWidth: 'min(620px, calc(100vh - 185px))' }}>
                                    <ChessBoard
                                        position={position}
                                        orientation={activePuzzle.playerColor}
                                        interactive={puzzleStatus === 'playing' && !waitingReply}
                                        boardTheme={boardTheme}
                                        maxWidth="100%"
                                        lastMove={lastMove}
                                        hintArrow={hintArrow}
                                        feedback={feedback}
                                        onMove={handleBoardMove}
                                    />
                                </Box>

                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    sx={{
                                        width: '100%',
                                        maxWidth: 'min(620px, calc(100vh - 185px))',
                                        mt: 1.25,
                                        px: 0.5,
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" spacing={1}>
                                        <ChessSoundToggle />
                                        <Typography
                                            variant="caption"
                                            sx={{ fontWeight: 800, color: textPrimary }}
                                        >
                                            {activePuzzle.playerColor === 'w'
                                                ? pick('⬜ White', '⬜ Blancas', '⬜ Brancas')
                                                : pick('⬛ Black', '⬛ Negras', '⬛ Pretas')}{' '}
                                            {pick(
                                                `to mate in ${movesRemaining}`,
                                                `dan mate en ${movesRemaining}`,
                                                `dão mate em ${movesRemaining}`
                                            )}
                                        </Typography>
                                    </Stack>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontFamily:
                                                'ui-monospace, SFMono-Regular, Menlo, monospace',
                                            fontWeight: 700,
                                            color: textSecondary,
                                        }}
                                    >
                                        {pick(
                                            'H hint · R retry · Enter next',
                                            'H pista · R reintentar · Enter siguiente',
                                            'H dica · R tentar novamente · Enter próximo'
                                        )}
                                    </Typography>
                                </Stack>
                            </Box>

                            {/* RIGHT: Duolingo Puzzle Coaching Panel */}
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2.75,
                                    borderRadius: 3.5,
                                    bgcolor: cardBg,
                                    border: `1.5px solid ${cardBorder}`,
                                    boxShadow: darkMode
                                        ? '0 12px 30px rgba(0, 0, 0, 0.4)'
                                        : '0 8px 26px -10px rgba(15, 23, 42, 0.08)',
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    spacing={1}
                                    mb={1.25}
                                >
                                    <Stack direction="row" alignItems="center" spacing={0.75}>
                                        <Chip
                                            size="small"
                                            label={`#${activePuzzle.number} / ${totalCustomPuzzles.toLocaleString()}`}
                                            sx={{
                                                height: 22,
                                                fontWeight: 900,
                                                fontSize: '0.68rem',
                                                fontFamily:
                                                    'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                bgcolor: subtleBg,
                                                color: textPrimary,
                                                border: `1px solid ${cardBorder}`,
                                            }}
                                        />
                                        <Chip
                                            size="small"
                                            label={
                                                solvedSet.has(activePuzzle.id)
                                                    ? pick('1 Puzzle Pt', '1 Pt Táctica', '1 Pt Tática')
                                                    : pick('+1 Puzzle Pt', '+1 Pt Táctica', '+1 Pt Tática')
                                            }
                                            sx={{
                                                height: 22,
                                                fontWeight: 800,
                                                fontSize: '0.68rem',
                                                bgcolor: alpha(activeTier.accent, 0.14),
                                                color: activeTier.accent,
                                            }}
                                        />
                                    </Stack>

                                    {session.sessionCombo >= 2 && (
                                        <Chip
                                            size="small"
                                            icon={
                                                <BoltRoundedIcon
                                                    sx={{
                                                        fontSize: '14px !important',
                                                        color: '#ffffff !important',
                                                    }}
                                                />
                                            }
                                            label={`${session.sessionCombo} Combo`}
                                            sx={{
                                                height: 22,
                                                fontWeight: 900,
                                                fontSize: '0.66rem',
                                                bgcolor: '#f97316',
                                                color: '#ffffff',
                                            }}
                                        />
                                    )}
                                </Stack>

                                <Typography
                                    variant="h6"
                                    sx={{ fontWeight: 900, color: textPrimary, mb: 0.5 }}
                                >
                                    {tPuzzle(activePuzzle.title)}
                                </Typography>

                                <Stack direction="row" spacing={0.75} mb={2.25} flexWrap="wrap" useFlexGap>
                                    <Chip
                                        size="small"
                                        label={tPuzzle(activePuzzle.motif)}
                                        sx={{
                                            height: 22,
                                            fontWeight: 800,
                                            fontSize: '0.68rem',
                                            bgcolor: subtleBg,
                                            color: textSecondary,
                                            border: `1px solid ${cardBorder}`,
                                        }}
                                    />
                                    <Chip
                                        size="small"
                                        label={pick(
                                            `Puzzle ${session.index + 1} of ${session.puzzles.length}`,
                                            `Problema ${session.index + 1} de ${session.puzzles.length}`,
                                            `Problema ${session.index + 1} de ${session.puzzles.length}`
                                        )}
                                        sx={{
                                            height: 22,
                                            fontWeight: 800,
                                            fontSize: '0.68rem',
                                            bgcolor: subtleBg,
                                            color: textSecondary,
                                        }}
                                    />
                                </Stack>

                                {/* Mule Mentor Coaching Card */}
                                <Box
                                    sx={{
                                        p: 2,
                                        mb: 2.25,
                                        borderRadius: 3,
                                        bgcolor:
                                            puzzleStatus === 'solved'
                                                ? alpha(SUCCESS_GREEN, darkMode ? 0.14 : 0.08)
                                                : feedback === 'wrong'
                                                  ? alpha(LOSS_RED, darkMode ? 0.14 : 0.07)
                                                  : subtleBg,
                                        border: `1.5px solid ${
                                            puzzleStatus === 'solved'
                                                ? alpha(SUCCESS_GREEN, 0.45)
                                                : feedback === 'wrong'
                                                  ? alpha(LOSS_RED, 0.45)
                                                  : cardBorder
                                        }`,
                                    }}
                                >
                                    <Stack direction="row" spacing={1.5} alignItems="center">
                                        <MuleMentorMascot
                                            variant="avatar"
                                            width={46}
                                            height={58}
                                            facing="right"
                                            greetKey={`${activePuzzle.id}-${puzzleStatus}-${feedback}`}
                                        />
                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Stack direction="row" alignItems="center" spacing={0.6} mb={0.3}>
                                                {puzzleStatus === 'solved' ? (
                                                    <CheckCircleRoundedIcon
                                                        sx={{ fontSize: 16, color: SUCCESS_GREEN }}
                                                    />
                                                ) : feedback === 'wrong' ? (
                                                    <ErrorOutlineRoundedIcon
                                                        sx={{ fontSize: 16, color: LOSS_RED }}
                                                    />
                                                ) : null}
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        fontWeight: 900,
                                                        textTransform: 'uppercase',
                                                        letterSpacing: '0.06em',
                                                        color:
                                                            puzzleStatus === 'solved'
                                                                ? SUCCESS_GREEN
                                                                : feedback === 'wrong'
                                                                  ? LOSS_RED
                                                                  : activeTier.accent,
                                                    }}
                                                >
                                                    {puzzleStatus === 'solved'
                                                        ? lastDelta && lastDelta > 0
                                                            ? pick(
                                                                  'Checkmate! (+1 Puzzle Point)',
                                                                  '¡Jaque mate! (+1 punto táctico)',
                                                                  'Xeque-mate! (+1 ponto tático)'
                                                              )
                                                            : pick(
                                                                  'Checkmate! (Point Already Earned)',
                                                                  '¡Jaque mate! (Punto ya obtenido)',
                                                                  'Xeque-mate! (Ponto já obtido)'
                                                              )
                                                        : puzzleStatus === 'revealed'
                                                          ? pick(
                                                                'Solution Shown',
                                                                'Solución mostrada',
                                                                'Solução exibida'
                                                            )
                                                          : feedback === 'wrong'
                                                            ? pick(
                                                                  'Not quite — try another forcing check!',
                                                                  'Casi — ¡prueba otro jaque forzado!',
                                                                  'Quase — tente outro xeque forçado!'
                                                              )
                                                            : showHint
                                                              ? pick(
                                                                    'Mentor Hint',
                                                                    'Pista del Mentor',
                                                                    'Dica do Mentor'
                                                                )
                                                              : 'Mule Mentor'}
                                                </Typography>
                                            </Stack>
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    color: textPrimary,
                                                    fontWeight: 600,
                                                    lineHeight: 1.48,
                                                    fontSize: '0.84rem',
                                                }}
                                            >
                                                {puzzleStatus === 'solved' || puzzleStatus === 'revealed'
                                                    ? tPuzzle(activePuzzle.explanation)
                                                    : showHint
                                                      ? tPuzzle(activePuzzle.hint)
                                                      : isPt
                                                        ? `Encontre o xeque-mate forçado em ${activePuzzle.mateIn} com as ${activePuzzle.playerColor === 'w' ? 'Brancas' : 'Pretas'}!`
                                                        : isEs
                                                          ? `¡Encuentra el jaque mate forzado en ${activePuzzle.mateIn} con ${activePuzzle.playerColor === 'w' ? 'Blancas' : 'Negras'}!`
                                                          : `Find the forced checkmate in ${activePuzzle.mateIn} for ${activePuzzle.playerColor === 'w' ? 'White' : 'Black'}!`}
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </Box>

                                {/* Action Buttons */}
                                <Stack spacing={1.25}>
                                    {puzzleStatus === 'solved' ? (
                                        <Button
                                            fullWidth
                                            size="large"
                                            variant="contained"
                                            endIcon={<ArrowForwardRoundedIcon />}
                                            onClick={handleAdvanceSession}
                                            sx={{
                                                py: 1.35,
                                                borderRadius: 2.75,
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.04em',
                                                fontWeight: 900,
                                                bgcolor: DUO_GREEN,
                                                color: '#ffffff',
                                                boxShadow: `0 4px 0 ${DUO_GREEN_DARK}`,
                                                '&:hover': { bgcolor: '#61d800' },
                                                '&:active': {
                                                    transform: 'translateY(3px)',
                                                    boxShadow: 'none',
                                                },
                                            }}
                                        >
                                            {session.index + 1 >= session.puzzles.length
                                                ? pick('Continue', 'Continuar', 'Continuar')
                                                : pick(
                                                      'Next Checkmate',
                                                      'Siguiente jaque mate',
                                                      'Próximo xeque-mate'
                                                  )}
                                        </Button>
                                    ) : (
                                        <>
                                            <Stack direction="row" spacing={1}>
                                                <Button
                                                    fullWidth
                                                    variant="outlined"
                                                    disabled={showHint}
                                                    startIcon={<LightbulbOutlinedIcon />}
                                                    onClick={handleBuyHint}
                                                    sx={{
                                                        py: 1.05,
                                                        borderRadius: 2.25,
                                                        textTransform: 'none',
                                                        fontWeight: 800,
                                                        borderColor: showHint
                                                            ? alpha(SUCCESS_GREEN, 0.45)
                                                            : alpha(GOLD_CHEST, 0.55),
                                                        bgcolor: showHint
                                                            ? alpha(SUCCESS_GREEN, 0.08)
                                                            : alpha(GOLD_CHEST, darkMode ? 0.1 : 0.06),
                                                        color: textPrimary,
                                                        '&:hover': {
                                                            borderColor: GOLD_CHEST,
                                                            bgcolor: alpha(GOLD_CHEST, 0.14),
                                                        },
                                                    }}
                                                >
                                                    {showHint ? (
                                                        pick('Hint Active', 'Pista activa', 'Dica ativa')
                                                    ) : (
                                                        <Stack
                                                            direction="row"
                                                            alignItems="center"
                                                            spacing={0.6}
                                                        >
                                                            <span>
                                                                {pick('Hint', 'Pista', 'Dica')} ·{' '}
                                                                {activeHintCostGems}
                                                            </span>
                                                            <MuleGemIcon size={16} />
                                                        </Stack>
                                                    )}
                                                </Button>
                                                <Button
                                                    variant="outlined"
                                                    onClick={handleRetryPuzzle}
                                                    aria-label={pick(
                                                        'Retry puzzle',
                                                        'Reintentar problema',
                                                        'Tentar problema novamente'
                                                    )}
                                                    sx={{
                                                        minWidth: 44,
                                                        px: 1.25,
                                                        borderRadius: 2.25,
                                                        borderColor: cardBorder,
                                                        color: textPrimary,
                                                    }}
                                                >
                                                    <RestartAltRoundedIcon />
                                                </Button>
                                            </Stack>
                                            <Typography
                                                variant="caption"
                                                sx={{
                                                    display: 'block',
                                                    textAlign: 'center',
                                                    color: textSecondary,
                                                    fontWeight: 600,
                                                    fontSize: '0.72rem',
                                                }}
                                            >
                                                {pick(
                                                    `Stuck? Get a hint for ${activeHintCostGems} Mule Gems · You have ${walletGems.toLocaleString()} Gems`,
                                                    `¿Atascado? Obtén una pista por ${activeHintCostGems} Gemas Mule · Tienes ${walletGems.toLocaleString()} Gemas`,
                                                    `Travou? Pegue uma dica por ${activeHintCostGems} Gemas Mule · Você tem ${walletGems.toLocaleString()} Gemas`
                                                )}
                                            </Typography>
                                        </>
                                    )}
                                </Stack>
                            </Paper>
                        </Box>
                    )}
                </Box>
                <BuyGemsDialog
                    open={buyGemsOpen}
                    currentGems={walletGems}
                    onClose={() => setBuyGemsOpen(false)}
                    onPurchased={() =>
                        setWalletGems(getPlayerGemTotals(user?.userId).totalGems)
                    }
                />
            </DashboardContent>
        );
    }

    // =========================================================================
    // VIEW 1: DUOLINGO 5,000-PUZZLE CHECKMATE ROADMAP (Easy Mate-in-1 -> Legend Mate-in-5)
    // =========================================================================
    const selectedAccent = selectedNode
        ? selectedNode.status === 'locked'
            ? textSecondary
            : selectedNode.kind === 'boss' && selectedNode.status === 'completed'
              ? SUCCESS_GREEN
              : selectedNode.status === 'completed'
                ? GOLD_CHEST
                : selectedNode.accentColor
        : currentTier.accent;

    return (
        <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
            <Box sx={{ maxWidth: 1120, mx: 'auto', width: '100%' }}>
                {/* Main Two-Column Duolingo Puzzles Layout */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: '1fr',
                            lg: 'minmax(0, 1fr) 280px',
                            xl: 'minmax(0, 1fr) 310px',
                        },
                        gap: { xs: 3, lg: 3 },
                        alignItems: 'start',
                    }}
                >
                    {/* LEFT: Strictly Manager CMS Custom Puzzles */}
                    <Stack spacing={3} sx={{ minWidth: 0 }}>
                        {!cmsLoaded ? (
                            <Paper
                                elevation={0}
                                sx={{
                                    py: 10,
                                    px: 3,
                                    borderRadius: 4,
                                    bgcolor: cardBg,
                                    border: `1.5px solid ${cardBorder}`,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: 1.5,
                                }}
                            >
                                <CircularProgress size={28} sx={{ color: DUO_GREEN }} />
                                <Typography variant="body2" sx={{ color: textSecondary, fontWeight: 600 }}>
                                    {pick('Loading puzzles…', 'Cargando problemas…', 'Carregando problemas…')}
                                </Typography>
                            </Paper>
                        ) : visibleUnits.length === 0 ? (
                            <Paper
                                elevation={0}
                                sx={{
                                    py: 8,
                                    px: 3,
                                    textAlign: 'center',
                                    borderRadius: 4,
                                    bgcolor: cardBg,
                                    border: `1.5px solid ${cardBorder}`,
                                }}
                            >
                                <Typography
                                    variant="subtitle1"
                                    sx={{ fontWeight: 800, color: textPrimary }}
                                >
                                    {pick(
                                        'No custom puzzles added yet',
                                        'Aún no se han añadido problemas',
                                        'Nenhum problema personalizado adicionado ainda'
                                    )}
                                </Typography>
                                <Typography
                                    variant="body2"
                                    sx={{ color: textSecondary, mt: 0.75 }}
                                >
                                    {pick(
                                        'Puzzles configured by your coach or manager will appear here automatically.',
                                        'Los problemas configurados por tu entrenador o administrador aparecerán aquí automáticamente.',
                                        'Os problemas configurados pelo seu treinador ou administrador aparecerão aqui automaticamente.'
                                    )}
                                </Typography>
                            </Paper>
                        ) : (
                            <>
                                {visibleUnits.map((unit) => (
                                    <PuzzleUnitSection
                                        key={unit.globalUnitIdx}
                                        tierIdx={unit.tierIdx}
                                        unitNumber={unit.unitNumber}
                                        totalUnitsInTier={unit.totalUnitsInTier}
                                        totalCustomPuzzles={totalCustomPuzzles}
                                        puzzles={unit.puzzles}
                                        solvedSet={solvedSet}
                                        selectedNodeId={selectedNode?.id ?? null}
                                        showActiveCallout={unit.globalUnitIdx === activeGlobalUnitIdx}
                                        darkMode={darkMode}
                                        cmsVersion={cmsVersion}
                                        onSelectNode={handleSelectNode}
                                    />
                                ))}
                                {visibleUnitCount < maxUnitsFromStart && (
                                    <Box ref={loadMoreRef} sx={{ height: 1 }} />
                                )}
                            </>
                        )}
                    </Stack>

                    {/* RIGHT STICKY SIDEBAR: Top 10 Puzzle Solvers Leaderboard + Your Position */}
                    <Stack spacing={2.25} sx={{ position: { lg: 'sticky' }, top: { lg: 24 }, minWidth: 0 }}>
                        {(() => {
                            const firstName = user?.person?.firstName || '';
                            const lastName = user?.person?.lastName || '';
                            const fallbackName =
                                `${firstName} ${lastName}`.trim() ||
                                user?.person?.chessComUsername ||
                                user?.username?.split('@')[0] ||
                                pick('You', 'Tú', 'Você');
                            const fallbackInitials =
                                `${firstName[0] || ''}${lastName[0] || ''}`.toUpperCase() ||
                                fallbackName.slice(0, 2).toUpperCase();

                            const fallbackMe = {
                                rank: 1,
                                userId: user?.userId ?? 0,
                                displayName: fallbackName,
                                initials: fallbackInitials,
                                handle: user?.person?.chessComUsername ?? null,
                                solvedCount: totalPuzzlePoints,
                                puzzlePoints: totalPuzzlePoints,
                                rating: profile.rating,
                                bestStreak: profile.bestStreak,
                                isCurrentUser: true,
                            };

                            const topSolvers =
                                leaderboard && leaderboard.topSolvers.length > 0
                                    ? leaderboard.topSolvers.map((entry) => {
                                          const basePoints =
                                              entry.puzzlePoints ?? entry.solvedCount;
                                          if (!entry.isCurrentUser) {
                                              return {
                                                  ...entry,
                                                  solvedCount: basePoints,
                                                  puzzlePoints: basePoints,
                                              };
                                          }
                                          const livePoints = Math.max(
                                              basePoints,
                                              totalPuzzlePoints
                                          );
                                          return {
                                              ...entry,
                                              solvedCount: livePoints,
                                              puzzlePoints: livePoints,
                                              rating: profile.rating,
                                          };
                                      })
                                    : [fallbackMe];

                            const myRank = leaderboard?.myRank
                                ? (() => {
                                      const livePoints = Math.max(
                                          leaderboard.myRank.puzzlePoints ??
                                              leaderboard.myRank.solvedCount,
                                          totalPuzzlePoints
                                      );
                                      return {
                                          ...leaderboard.myRank,
                                          solvedCount: livePoints,
                                          puzzlePoints: livePoints,
                                          rating: profile.rating,
                                      };
                                  })()
                                : fallbackMe;

                            const totalRanked = Math.max(
                                leaderboard?.totalRankedPlayers ?? topSolvers.length,
                                topSolvers.length
                            );
                            const isInTopTen = topSolvers.some((e) => e.isCurrentUser);

                            const rankBadgeStyle = (rank: number) => {
                                if (rank === 1) {
                                    return {
                                        bgcolor: alpha('#f59e0b', darkMode ? 0.22 : 0.16),
                                        color: '#d97706',
                                        border: `1.5px solid ${alpha('#f59e0b', 0.45)}`,
                                    };
                                }
                                if (rank === 2) {
                                    return {
                                        bgcolor: alpha('#94a3b8', darkMode ? 0.22 : 0.18),
                                        color: darkMode ? '#cbd5e1' : '#475569',
                                        border: `1.5px solid ${alpha('#94a3b8', 0.45)}`,
                                    };
                                }
                                if (rank === 3) {
                                    return {
                                        bgcolor: alpha('#ea580c', darkMode ? 0.2 : 0.14),
                                        color: '#ea580c',
                                        border: `1.5px solid ${alpha('#ea580c', 0.4)}`,
                                    };
                                }
                                return {
                                    bgcolor: subtleBg,
                                    color: textSecondary,
                                    border: `1px solid ${cardBorder}`,
                                };
                            };

                            return (
                                <Paper
                                    elevation={0}
                                    sx={{
                                        p: 2.25,
                                        borderRadius: 3.5,
                                        bgcolor: cardBg,
                                        border: `1.5px solid ${cardBorder}`,
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        justifyContent="space-between"
                                        alignItems="center"
                                        spacing={1}
                                        mb={1.5}
                                    >
                                        <Stack direction="row" alignItems="center" spacing={0.85}>
                                            <EmojiEventsRoundedIcon
                                                sx={{ fontSize: 19, color: GOLD_CHEST }}
                                            />
                                            <Typography
                                                variant="subtitle2"
                                                sx={{ fontWeight: 900, color: textPrimary }}
                                            >
                                                {pick('Top 10 Solvers', 'Top 10 Jugadores', 'Top 10 Jogadores')}
                                            </Typography>
                                        </Stack>
                                        <Chip
                                            size="small"
                                            label={pick(
                                                `Your Rank #${myRank.rank}`,
                                                `Tu puesto #${myRank.rank}`,
                                                `Sua posição #${myRank.rank}`
                                            )}
                                            sx={{
                                                height: 22,
                                                fontSize: '0.66rem',
                                                fontWeight: 900,
                                                bgcolor: alpha(DUO_GREEN, darkMode ? 0.18 : 0.14),
                                                color: darkMode ? '#86efac' : DUO_GREEN_DARK,
                                                border: `1px solid ${alpha(DUO_GREEN, 0.35)}`,
                                            }}
                                        />
                                    </Stack>

                                    {leaderboardLoading && !leaderboard ? (
                                        <Stack alignItems="center" py={4}>
                                            <CircularProgress size={22} />
                                        </Stack>
                                    ) : (
                                        <Stack spacing={0.85}>
                                            {topSolvers.map((entry) => {
                                                const badgeSx = rankBadgeStyle(entry.rank);
                                                return (
                                                    <Box
                                                        key={entry.userId || entry.rank}
                                                        sx={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: 1,
                                                            px: 1.15,
                                                            py: 0.85,
                                                            borderRadius: 2.25,
                                                            bgcolor: entry.isCurrentUser
                                                                ? alpha(
                                                                      DUO_GREEN,
                                                                      darkMode ? 0.14 : 0.08
                                                                  )
                                                                : subtleBg,
                                                            border: entry.isCurrentUser
                                                                ? `1.5px solid ${alpha(DUO_GREEN, 0.45)}`
                                                                : `1px solid ${cardBorder}`,
                                                        }}
                                                    >
                                                        <Box
                                                            sx={{
                                                                width: 24,
                                                                height: 24,
                                                                borderRadius: '50%',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                fontWeight: 900,
                                                                fontSize: '0.68rem',
                                                                flexShrink: 0,
                                                                ...badgeSx,
                                                            }}
                                                        >
                                                            {entry.rank}
                                                        </Box>

                                                        <Avatar
                                                            sx={{
                                                                width: 28,
                                                                height: 28,
                                                                fontSize: '0.66rem',
                                                                fontWeight: 800,
                                                                flexShrink: 0,
                                                                bgcolor: entry.isCurrentUser
                                                                    ? DUO_GREEN_DARK
                                                                    : '#175195',
                                                                color: '#ffffff',
                                                            }}
                                                        >
                                                            {entry.initials}
                                                        </Avatar>

                                                        <Box sx={{ minWidth: 0, flex: 1 }}>
                                                            <Stack
                                                                direction="row"
                                                                alignItems="center"
                                                                spacing={0.5}
                                                                sx={{ minWidth: 0 }}
                                                            >
                                                                <Typography
                                                                    variant="caption"
                                                                    noWrap
                                                                    sx={{
                                                                        fontWeight: 800,
                                                                        fontSize: '0.74rem',
                                                                        color: textPrimary,
                                                                        lineHeight: 1.2,
                                                                    }}
                                                                >
                                                                    {entry.displayName}
                                                                </Typography>
                                                                {entry.isCurrentUser && (
                                                                    <Box
                                                                        component="span"
                                                                        sx={{
                                                                            px: 0.55,
                                                                            py: '1px',
                                                                            borderRadius: 999,
                                                                            bgcolor: DUO_GREEN,
                                                                            color: '#ffffff',
                                                                            fontSize: '0.56rem',
                                                                            fontWeight: 900,
                                                                            textTransform:
                                                                                'uppercase',
                                                                            flexShrink: 0,
                                                                        }}
                                                                    >
                                                                        {pick('You', 'Tú', 'Você')}
                                                                    </Box>
                                                                )}
                                                            </Stack>
                                                            <Typography
                                                                variant="caption"
                                                                noWrap
                                                                sx={{
                                                                    display: 'block',
                                                                    fontSize: '0.64rem',
                                                                    fontWeight: 600,
                                                                    color: textSecondary,
                                                                    lineHeight: 1.15,
                                                                }}
                                                            >
                                                                {(entry.puzzlePoints ?? entry.solvedCount).toLocaleString()}{' '}
                                                                {(entry.puzzlePoints ?? entry.solvedCount) === 1
                                                                    ? pick(
                                                                          'Puzzle Point',
                                                                          'Punto táctico',
                                                                          'Ponto tático'
                                                                      )
                                                                    : pick(
                                                                          'Puzzle Points',
                                                                          'Puntos tácticos',
                                                                          'Pontos táticos'
                                                                      )}
                                                            </Typography>
                                                        </Box>

                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                fontWeight: 900,
                                                                fontSize: '0.74rem',
                                                                color:
                                                                    entry.rank <= 3
                                                                        ? GOLD_CHEST
                                                                        : textPrimary,
                                                                fontVariantNumeric: 'tabular-nums',
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            {(entry.puzzlePoints ?? entry.solvedCount).toLocaleString()}{' '}
                                                            {(entry.puzzlePoints ?? entry.solvedCount) === 1
                                                                ? 'pt'
                                                                : 'pts'}
                                                        </Typography>
                                                    </Box>
                                                );
                                            })}
                                        </Stack>
                                    )}

                                    {/* Always display your exact position footer */}
                                    <Divider sx={{ my: 1.5, borderColor: cardBorder }} />
                                    <Box
                                        sx={{
                                            px: 1.25,
                                            py: 1,
                                            borderRadius: 2.25,
                                            bgcolor: alpha(DUO_GREEN, darkMode ? 0.14 : 0.08),
                                            border: `1.5px solid ${alpha(DUO_GREEN, 0.35)}`,
                                        }}
                                    >
                                        <Stack
                                            direction="row"
                                            alignItems="center"
                                            justifyContent="space-between"
                                            spacing={1}
                                        >
                                            <Box sx={{ minWidth: 0 }}>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        display: 'block',
                                                        fontWeight: 900,
                                                        fontSize: '0.64rem',
                                                        letterSpacing: '0.06em',
                                                        textTransform: 'uppercase',
                                                        color: darkMode ? '#86efac' : DUO_GREEN_DARK,
                                                    }}
                                                >
                                                    {pick('Your Position', 'Tu posición', 'Sua posição')}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    noWrap
                                                    sx={{
                                                        display: 'block',
                                                        fontWeight: 800,
                                                        fontSize: '0.76rem',
                                                        color: textPrimary,
                                                    }}
                                                >
                                                    #{myRank.rank} {pick('of', 'de', 'de')}{' '}
                                                    {totalRanked.toLocaleString()}{' '}
                                                    {totalRanked === 1
                                                        ? pick('solver', 'jugador', 'jogador')
                                                        : pick('solvers', 'jugadores', 'jogadores')}
                                                    {!isInTopTen ? ` · ${myRank.displayName}` : ''}
                                                </Typography>
                                            </Box>
                                            <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        display: 'block',
                                                        fontWeight: 900,
                                                        fontSize: '0.8rem',
                                                        color: textPrimary,
                                                        fontVariantNumeric: 'tabular-nums',
                                                    }}
                                                >
                                                    {(myRank.puzzlePoints ?? myRank.solvedCount).toLocaleString()}{' '}
                                                    {(myRank.puzzlePoints ?? myRank.solvedCount) === 1
                                                        ? 'pt'
                                                        : 'pts'}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        display: 'block',
                                                        fontSize: '0.64rem',
                                                        fontWeight: 700,
                                                        color: textSecondary,
                                                    }}
                                                >
                                                    {myRank.solvedCount.toLocaleString()}{' '}
                                                    {myRank.solvedCount === 1
                                                        ? pick(
                                                              'puzzle solved',
                                                              'problema resuelto',
                                                              'problema resolvido'
                                                          )
                                                        : pick(
                                                              'puzzles solved',
                                                              'problemas resueltos',
                                                              'problemas resolvidos'
                                                          )}
                                                </Typography>
                                            </Box>
                                        </Stack>
                                    </Box>
                                </Paper>
                            );
                        })()}
                    </Stack>
                </Box>
            </Box>

            {/* Floating Duolingo Popover Card for Path Nodes */}
            <Popover
                open={Boolean(popoverAnchorEl && selectedNode)}
                anchorEl={popoverAnchorEl}
                onClose={handleClosePopover}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                transformOrigin={{ vertical: 'top', horizontal: 'center' }}
                PaperProps={{
                    sx: {
                        mt: 1.5,
                        p: 2.25,
                        width: 350,
                        maxWidth: 'calc(100vw - 32px)',
                        borderRadius: 3.5,
                        bgcolor: cardBg,
                        border: `2px solid ${
                            selectedNode ? alpha(selectedAccent, 0.55) : cardBorder
                        }`,
                        boxShadow: darkMode
                            ? '0 18px 40px rgba(0, 0, 0, 0.55)'
                            : '0 18px 36px -10px rgba(15, 23, 42, 0.2)',
                    },
                }}
            >
                {selectedNode && (
                    <>
                        <Stack direction="row" spacing={1.75} alignItems="center" mb={1.75}>
                            {selectedNode.puzzles[0] && (
                                <Box
                                    sx={{
                                        flexShrink: 0,
                                        borderRadius: 2,
                                        overflow: 'hidden',
                                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.18)',
                                    }}
                                >
                                    <MiniChessBoard
                                        fen={selectedNode.puzzles[0].fen}
                                        orientation={selectedNode.puzzles[0].playerColor}
                                        boardTheme="emerald"
                                        size={76}
                                        borderRadius={1.5}
                                    />
                                </Box>
                            )}
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Stack direction="row" spacing={0.65} mb={0.4} alignItems="center">
                                    <Chip
                                        size="small"
                                        label={tPuzzle(selectedNode.badge)}
                                        sx={{
                                            height: 20,
                                            fontSize: '0.62rem',
                                            fontWeight: 900,
                                            textTransform: 'uppercase',
                                            bgcolor: alpha(selectedAccent, 0.16),
                                            color: selectedAccent,
                                        }}
                                    />
                                    <Typography
                                        variant="caption"
                                        sx={{ fontWeight: 800, color: textSecondary }}
                                    >
                                        {selectedNode.status === 'locked'
                                            ? pick('Locked', 'Bloqueado', 'Bloqueado')
                                            : selectedNode.solvedCount >= 1
                                              ? pick('Completed', 'Completado', 'Concluído')
                                              : pick('Ready', 'Listo', 'Pronto')}
                                    </Typography>
                                </Stack>
                                <Typography
                                    variant="subtitle2"
                                    sx={{ fontWeight: 900, color: textPrimary, lineHeight: 1.25 }}
                                >
                                    {tPuzzle(selectedNode.title)}
                                </Typography>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        display: 'block',
                                        color: textSecondary,
                                        mt: 0.35,
                                        lineHeight: 1.4,
                                        fontWeight: 600,
                                    }}
                                >
                                    {tPuzzle(selectedNode.subtitle)}
                                </Typography>
                            </Box>
                        </Stack>

                        <Button
                            fullWidth
                            size="medium"
                            variant="contained"
                            disabled={selectedNode.status === 'locked'}
                            startIcon={
                                selectedNode.status === 'locked' ? (
                                    <LockRoundedIcon sx={{ fontSize: 16 }} />
                                ) : undefined
                            }
                            endIcon={
                                selectedNode.status !== 'locked' ? (
                                    <PlayArrowRoundedIcon sx={{ fontSize: 18 }} />
                                ) : undefined
                            }
                            onClick={() => {
                                if (selectedNode.status === 'locked') return;
                                startPuzzleSession({
                                    title: selectedNode.title,
                                    puzzles: selectedNode.puzzles,
                                    isBoss: selectedNode.isBoss,
                                });
                            }}
                            sx={{
                                py: 1.1,
                                borderRadius: 2.5,
                                textTransform: 'uppercase',
                                letterSpacing: '0.04em',
                                fontWeight: 900,
                                fontSize: '0.76rem',
                                bgcolor: selectedAccent,
                                color: '#ffffff',
                                boxShadow:
                                    selectedNode.status === 'locked'
                                        ? 'none'
                                        : `0 4px 0 ${darkenHex(selectedAccent, 0.28)}`,
                                '&:hover': { filter: 'brightness(1.06)' },
                                '&:active': { transform: 'translateY(3px)', boxShadow: 'none' },
                            }}
                        >
                            {selectedNode.status === 'locked'
                                ? pick(
                                      `Complete #${selectedNode.prevPuzzleNumber ?? 1} First`,
                                      `Completa #${selectedNode.prevPuzzleNumber ?? 1} primero`,
                                      `Conclua #${selectedNode.prevPuzzleNumber ?? 1} primeiro`
                                  )
                                : selectedNode.status === 'completed'
                                  ? pick('Practice Again', 'Practicar de nuevo', 'Praticar novamente')
                                  : selectedNode.isBoss
                                    ? pick('Play Boss Mate', 'Jugar mate jefe', 'Jogar Mate Chefe')
                                    : pick('Start Puzzle', 'Iniciar problema', 'Iniciar problema')}
                        </Button>
                    </>
                )}
            </Popover>
        </DashboardContent>
    );
}
