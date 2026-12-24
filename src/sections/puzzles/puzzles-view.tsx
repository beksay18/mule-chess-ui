import { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Popover from '@mui/material/Popover';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CalendarTodayRoundedIcon from '@mui/icons-material/CalendarTodayRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

import { toast } from 'react-toastify';
import { getCurrentUser } from 'src/api';
import {
    ChessBoard,
    BOARD_THEMES,
    MiniChessBoard,
    ChessSoundToggle,
    type BoardThemeKey,
} from 'src/components/chess-board';
import { darkenHex } from 'src/components/course-path';
import {
    claimPathChest,
    claimDailyQuestReward,
    loadClaimedPathChests,
    PATH_CHEST_REWARD_GEMS,
    loadClaimedDailyQuests,
} from 'src/components/gem';
import { MuleMentorMascot } from 'src/components/mentor/mule-mentor-mascot';
import { DashboardContent } from 'src/layouts/dashboard';
import { useAppDarkMode } from 'src/utils/app-theme-mode';
import {
    parseFen,
    isCheckmate,
    applyUciMove,
    type ChessPosition,
} from 'src/utils/chess-engine';
import { playChessSound, playComboChime } from 'src/utils/chess-sounds';
import {
    UNITS_PER_TIER,
    type MatePuzzle,
    computeEloDelta,
    loadPuzzleState,
    savePuzzleState,
    PUZZLES_PER_TIER,
    PUZZLES_PER_UNIT,
    MATE_PUZZLE_TIERS,
    getDailyMatePuzzle,
    getMateUnitPuzzles,
    getTodayDateString,
    countSolvedByMateDepth,
    type PuzzleProfileState,
    isDailyPuzzleSolvedToday,
    getMatePuzzleByGlobalIndex,
} from 'src/utils/puzzles-data';

import { PuzzleUnitSection, type PuzzlePathNode } from './puzzle-unit-section';

const SUCCESS_GREEN = '#10b981';
const DUO_GREEN = '#58cc02';
const DUO_GREEN_DARK = '#46a302';
const GOLD_CHEST = '#f59e0b';
const GOLD_CHEST_DARK = '#b45309';
const LOSS_RED = '#ef4444';
const BOSS_PURPLE = '#7c3aed';
const BOSS_PURPLE_DARK = '#5b21b6';

const BOARD_THEME_STORAGE_KEY = 'mule-chess:board-theme';
const BOARD_THEME_KEYS: BoardThemeKey[] = ['walnut', 'nordic', 'emerald'];
const TOTAL_PUZZLE_UNITS = MATE_PUZZLE_TIERS.length * UNITS_PER_TIER;
const INITIAL_VISIBLE_UNITS = 4;
const LOAD_MORE_UNITS_STEP = 3;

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

type QuickPlayMode = 'continue' | 'daily' | 'blitz';

export function PuzzlesView() {
    const user = getCurrentUser();
    const { darkMode } = useAppDarkMode();

    const [profile, setProfile] = useState<PuzzleProfileState>(() => loadPuzzleState(user?.userId));
    const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(loadBoardTheme);
    const [claimedChests, setClaimedChests] = useState<Set<string>>(() =>
        loadClaimedPathChests(user?.userId)
    );
    const [claimedQuests, setClaimedQuests] = useState<Record<string, number>>(() =>
        loadClaimedDailyQuests(user?.userId)
    );

    // Duolingo Continuous Roadmap State (10 Tiers × 50 Units × 10 Puzzles = 5,000 Mates)
    const [tierIdx, setTierIdx] = useState(0);
    const [visibleUnitCount, setVisibleUnitCount] = useState(INITIAL_VISIBLE_UNITS);
    const [quickPlay, setQuickPlay] = useState<QuickPlayMode>('continue');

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
            setClaimedChests(loadClaimedPathChests(user?.userId));
            setClaimedQuests(loadClaimedDailyQuests(user?.userId));
        };
        window.addEventListener('mule-gems-updated', syncAll);
        return () => {
            window.removeEventListener('mule-gems-updated', syncAll);
        };
    }, [user?.userId]);

    const solvedSet = useMemo(() => new Set(profile.solvedIds), [profile.solvedIds]);
    const currentTier = MATE_PUZZLE_TIERS[tierIdx] ?? MATE_PUZZLE_TIERS[0];

    const startGlobalUnit = tierIdx * UNITS_PER_TIER;
    const maxUnitsFromStart = TOTAL_PUZZLE_UNITS - startGlobalUnit;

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

    const visibleUnits = useMemo(() => {
        const count = Math.min(visibleUnitCount, maxUnitsFromStart);
        return Array.from({ length: count }, (_, idx) => {
            const globalUnitIdx = startGlobalUnit + idx;
            return {
                globalUnitIdx,
                uTierIdx: Math.floor(globalUnitIdx / UNITS_PER_TIER),
                uNumber: (globalUnitIdx % UNITS_PER_TIER) + 1,
            };
        });
    }, [startGlobalUnit, visibleUnitCount, maxUnitsFromStart]);

    // Show the bouncing START/DRILL callout only on the first incomplete visible unit
    const activeGlobalUnitIdx = useMemo(() => {
        for (const u of visibleUnits) {
            const puzzles = getMateUnitPuzzles(u.uTierIdx, u.uNumber);
            const solvedInUnit = puzzles.filter((p) => solvedSet.has(p.id)).length;
            if (solvedInUnit < PUZZLES_PER_UNIT) {
                return u.globalUnitIdx;
            }
        }
        return visibleUnits[0]?.globalUnitIdx ?? startGlobalUnit;
    }, [visibleUnits, solvedSet, startGlobalUnit]);

    const dailyPuzzle = useMemo(() => getDailyMatePuzzle(), []);
    const dailySolved = isDailyPuzzleSolvedToday(profile);

    const depthCounts = useMemo(() => countSolvedByMateDepth(solvedSet), [solvedSet]);
    const totalMateSolved = useMemo(
        () =>
            depthCounts[1] +
            depthCounts[2] +
            depthCounts[3] +
            depthCounts[4] +
            depthCounts[5],
        [depthCounts]
    );

    const handleClosePopover = useCallback(() => {
        setPopoverAnchorEl(null);
        setSelectedNode(null);
    }, []);

    const handleSelectNode = useCallback((anchorEl: HTMLElement, node: PuzzlePathNode) => {
        setPopoverAnchorEl(anchorEl);
        setSelectedNode(node);
    }, []);

    const handleClaimChest = useCallback(
        (chestId: string) => {
            const { claimed, newlyClaimed } = claimPathChest(user?.userId, chestId);
            setClaimedChests(claimed);
            if (newlyClaimed) {
                playChessSound('complete');
                toast.success(`Treasure Chest opened! +${PATH_CHEST_REWARD_GEMS} Mule Gems!`);
            }
        },
        [user?.userId]
    );

    const handleClaimQuest = (questKey: string, reward: number, title: string) => {
        const { claimed, newlyClaimed } = claimDailyQuestReward(user?.userId, questKey, reward);
        setClaimedQuests(claimed);
        if (newlyClaimed) {
            playChessSound('complete');
            toast.success(`Quest "${title}" claimed! +${reward} Mule Gems!`);
        }
    };

    // Launch a puzzle session (stepping stone, Daily Mate, or Blitz!)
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

    const handleQuickStartUnit = useCallback(
        (title: string, puzzles: MatePuzzle[]) => {
            startPuzzleSession({ title, puzzles });
        },
        [startPuzzleSession]
    );

    const handleQuickPlayAction = () => {
        if (quickPlay === 'daily') {
            startPuzzleSession({
                title: `Daily Mate Challenge · Mate in ${dailyPuzzle.mateIn}`,
                puzzles: [dailyPuzzle],
                isDaily: true,
            });
            return;
        }
        if (quickPlay === 'blitz') {
            const blitz: MatePuzzle[] = [];
            const used = new Set<number>();
            while (blitz.length < 5) {
                const randOffset = Math.floor(Math.random() * PUZZLES_PER_TIER);
                if (used.has(randOffset)) continue;
                used.add(randOffset);
                blitz.push(getMatePuzzleByGlobalIndex(currentTier.startIndex + randOffset));
            }
            startPuzzleSession({
                title: `${currentTier.name} 5-Mate Blitz`,
                puzzles: blitz,
                isBoss: true,
            });
            return;
        }
        // Continue Path -> launch the first incomplete 2-puzzle step in the current tier
        for (let u = 1; u <= UNITS_PER_TIER; u += 1) {
            const puzzles = getMateUnitPuzzles(tierIdx, u);
            const firstUnsolvedIdx = puzzles.findIndex((p) => !solvedSet.has(p.id));
            if (firstUnsolvedIdx >= 0) {
                const groupStart = Math.floor(firstUnsolvedIdx / 2) * 2;
                const slice = puzzles.slice(groupStart, groupStart + 2);
                const isBoss = groupStart === 8;
                startPuzzleSession({
                    title: isBoss
                        ? `${currentTier.name} Unit ${u} Boss Sprint`
                        : `${currentTier.name} Unit ${u} · Mate in ${currentTier.mateIn}`,
                    puzzles: slice,
                    isBoss,
                });
                return;
            }
        }
        const fallback = getMateUnitPuzzles(tierIdx, 1).slice(0, 2);
        startPuzzleSession({
            title: `${currentTier.name} Unit 1 · Mate in ${currentTier.mateIn}`,
            puzzles: fallback,
        });
    };

    const activePuzzle = session ? (session.puzzles[session.index] ?? null) : null;

    const recordAttempt = useCallback(
        (puzzle: MatePuzzle, solvedCleanly: boolean, isDaily: boolean) => {
            const delta = computeEloDelta(profile.rating, puzzle.rating, solvedCleanly);
            const nextRating = Math.max(400, profile.rating + delta);
            const nextStreak = solvedCleanly ? profile.currentStreak + 1 : 0;
            const nextSolvedIds =
                solvedCleanly && !profile.solvedIds.includes(puzzle.id)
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
                solvedTodayCount: solvedCleanly
                    ? profile.solvedTodayCount + 1
                    : profile.solvedTodayCount,
                dailySolvedDate:
                    isDaily && solvedCleanly ? getTodayDateString() : profile.dailySolvedDate,
                recentHistory: [
                    ...profile.recentHistory.slice(-11),
                    { puzzleId: puzzle.id, solved: solvedCleanly, delta },
                ],
            };
            setProfile(nextState);
            setLastDelta(delta);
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
                recordAttempt(activePuzzle, clean, session.isDaily);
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

    const handleShowSolution = () => {
        if (!activePuzzle || !position || puzzleStatus !== 'playing') return;
        const expected = activePuzzle.moves[moveCursor];
        if (!expected) return;
        const after = applyUciMove(position, expected);
        if (after) {
            setPosition(after);
            setLastMove({ from: expected.slice(0, 2), to: expected.slice(2, 4) });
        }
        setPuzzleStatus('revealed');
        setHadMistake(true);
        if (session) {
            recordAttempt(activePuzzle, false, session.isDaily);
        }
    };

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
                setShowHint(true);
                setUsedHint(true);
            } else if (k === 'r') {
                handleRetryPuzzle();
            } else if (k === 'enter' && (puzzleStatus === 'solved' || puzzleStatus === 'revealed')) {
                handleAdvanceSession();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [session, activePuzzle, puzzleStatus, handleRetryPuzzle, handleAdvanceSession]);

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
        const activeTier = MATE_PUZZLE_TIERS[activePuzzle.tierIdx] ?? currentTier;
        const accentDark = darkenHex(activeTier.accent, 0.28);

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
                                Path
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
                                label={`MATE IN ${activePuzzle.mateIn}`}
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
                                        ? 'SHIELDS BROKEN'
                                        : `MATE IN ${activePuzzle.mateIn} CONQUERED!`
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
                                    ? 'So close! Run it back?'
                                    : `${session.title} Complete!`}
                            </Typography>
                            <Typography variant="body2" sx={{ color: textSecondary, mb: 3 }}>
                                {session.sessionFailed
                                    ? 'Every missed mate sharpens your pattern vision. Reset your shields and crush it!'
                                    : `You solved ${session.cleanSolves}/${session.puzzles.length} cleanly. Total mastery: ${totalMateSolved.toLocaleString()} / 5,000 checkmates!`}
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
                                        PUZZLE ELO
                                    </Typography>
                                    <Typography variant="h6" sx={{ fontWeight: 900, color: textPrimary }}>
                                        {profile.rating}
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
                                        STREAK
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
                                        Retry Boss Sprint
                                    </Button>
                                )}
                                <Button
                                    fullWidth
                                    size="large"
                                    variant="contained"
                                    onClick={() => setSession(null)}
                                    sx={{
                                        py: 1.25,
                                        borderRadius: 2.75,
                                        fontWeight: 900,
                                        textTransform: 'uppercase',
                                        bgcolor: DUO_GREEN,
                                        boxShadow: `0 4px 0 ${DUO_GREEN_DARK}`,
                                        '&:hover': { bgcolor: '#61d800' },
                                    }}
                                >
                                    Continue Path →
                                </Button>
                            </Stack>
                        </Paper>
                    ) : (
                        /* Two-Column Board + Duolingo Coaching Panel */
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: {
                                    xs: '1fr',
                                    md: 'minmax(0, 1.35fr) minmax(330px, 410px)',
                                },
                                gap: { xs: 3, md: 3.5 },
                                alignItems: 'start',
                            }}
                        >
                            {/* LEFT: ChessBoard */}
                            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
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
                                            {activePuzzle.playerColor === 'w' ? '⬜ White' : '⬛ Black'}{' '}
                                            to mate in {movesRemaining}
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
                                        H hint · R retry · Enter next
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
                                            label={`#${activePuzzle.number} / 5,000`}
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
                                            label={`Elo ${activePuzzle.rating}`}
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
                                    {activePuzzle.title}
                                </Typography>

                                <Stack direction="row" spacing={0.75} mb={2.25} flexWrap="wrap" useFlexGap>
                                    <Chip
                                        size="small"
                                        label={activePuzzle.motif}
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
                                        label={`Puzzle ${session.index + 1} of ${session.puzzles.length}`}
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
                                                        ? `Checkmate! ${lastDelta !== null ? `(${lastDelta >= 0 ? `+${lastDelta}` : lastDelta} Elo)` : ''}`
                                                        : puzzleStatus === 'revealed'
                                                          ? 'Solution Shown'
                                                          : feedback === 'wrong'
                                                            ? 'Not quite — try another forcing check!'
                                                            : showHint
                                                              ? 'Mentor Hint'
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
                                                    ? activePuzzle.explanation
                                                    : showHint
                                                      ? activePuzzle.hint
                                                      : `Find the forced checkmate in ${activePuzzle.mateIn} for ${activePuzzle.playerColor === 'w' ? 'White' : 'Black'}!`}
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </Box>

                                {/* Action Buttons */}
                                <Stack spacing={1.25}>
                                    {puzzleStatus === 'solved' || puzzleStatus === 'revealed' ? (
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
                                                ? 'Finish Step'
                                                : 'Next Checkmate'}
                                        </Button>
                                    ) : (
                                        <Stack direction="row" spacing={1}>
                                            <Button
                                                fullWidth
                                                variant="outlined"
                                                startIcon={<LightbulbOutlinedIcon />}
                                                onClick={() => {
                                                    setShowHint(true);
                                                    setUsedHint(true);
                                                }}
                                                sx={{
                                                    py: 1,
                                                    borderRadius: 2.25,
                                                    textTransform: 'none',
                                                    fontWeight: 800,
                                                    borderColor: cardBorder,
                                                    color: textPrimary,
                                                }}
                                            >
                                                Hint
                                            </Button>
                                            <Button
                                                fullWidth
                                                variant="outlined"
                                                startIcon={<VisibilityOutlinedIcon />}
                                                onClick={handleShowSolution}
                                                sx={{
                                                    py: 1,
                                                    borderRadius: 2.25,
                                                    textTransform: 'none',
                                                    fontWeight: 800,
                                                    borderColor: cardBorder,
                                                    color: textPrimary,
                                                }}
                                            >
                                                Solution
                                            </Button>
                                            <Button
                                                variant="outlined"
                                                onClick={handleRetryPuzzle}
                                                aria-label="Retry puzzle"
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
                                    )}

                                    {puzzleStatus === 'playing' && (
                                        <Button
                                            fullWidth
                                            size="medium"
                                            variant="contained"
                                            onClick={handleAdvanceSession}
                                            sx={{
                                                py: 1.1,
                                                borderRadius: 2.5,
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.04em',
                                                fontWeight: 900,
                                                fontSize: '0.76rem',
                                                bgcolor: activeTier.accent,
                                                boxShadow: `0 4px 0 ${accentDark}`,
                                                '&:hover': {
                                                    bgcolor: activeTier.accent,
                                                    filter: 'brightness(1.06)',
                                                },
                                            }}
                                        >
                                            Skip Puzzle →
                                        </Button>
                                    )}
                                </Stack>
                            </Paper>
                        </Box>
                    )}
                </Box>
            </DashboardContent>
        );
    }

    // =========================================================================
    // VIEW 1: DUOLINGO 5,000-PUZZLE CHECKMATE ROADMAP (Easy Mate-in-1 -> Legend Mate-in-5)
    // =========================================================================
    const puzzleQuests = [
        {
            key: `pq:${getTodayDateString()}:solve3`,
            title: 'Checkmate Warm-Up',
            subtitle: 'Solve 3 checkmates today',
            current: Math.min(3, profile.solvedTodayCount),
            target: 3,
            reward: 15,
            accent: currentTier.accent,
        },
        {
            key: `pq:${getTodayDateString()}:streak5`,
            title: 'Hot Hand Streak',
            subtitle: 'Reach a 5-puzzle streak',
            current: Math.min(5, profile.bestStreak),
            target: 5,
            reward: 25,
            accent: GOLD_CHEST,
        },
        {
            key: `pq:${getTodayDateString()}:solve10`,
            title: 'Checkmate Marathon',
            subtitle: 'Solve 10 checkmates today',
            current: Math.min(10, profile.solvedTodayCount),
            target: 10,
            reward: 40,
            accent: BOSS_PURPLE,
        },
    ];

    const selectedAccent = selectedNode
        ? selectedNode.status === 'locked'
            ? textSecondary
            : selectedNode.kind === 'boss' && selectedNode.status === 'completed'
              ? SUCCESS_GREEN
              : selectedNode.status === 'completed'
                ? GOLD_CHEST
                : selectedNode.accentColor
        : currentTier.accent;

    const selectedChestState: 'locked' | 'ready' | 'opened' =
        selectedNode?.status === 'completed'
            ? 'opened'
            : selectedNode?.status === 'active' || selectedNode?.status === 'available'
              ? 'ready'
              : 'locked';

    return (
        <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
            <Box sx={{ maxWidth: 1120, mx: 'auto', width: '100%' }}>
                {/* Main Two-Column Duolingo Puzzles Layout */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 320px' },
                        gap: { xs: 3, lg: 3.5 },
                        alignItems: 'start',
                    }}
                >
                    {/* LEFT: All Puzzle Units Displayed Continuously (Zero Hidden Next Unit) */}
                    <Stack spacing={3}>
                        {visibleUnits.map((unit) => (
                            <PuzzleUnitSection
                                key={unit.globalUnitIdx}
                                tierIdx={unit.uTierIdx}
                                unitNumber={unit.uNumber}
                                solvedSet={solvedSet}
                                claimedChests={claimedChests}
                                selectedNodeId={selectedNode?.id ?? null}
                                showActiveCallout={unit.globalUnitIdx === activeGlobalUnitIdx}
                                darkMode={darkMode}
                                onSelectNode={handleSelectNode}
                                onClaimChest={handleClaimChest}
                                onQuickStartUnit={handleQuickStartUnit}
                            />
                        ))}
                        {visibleUnitCount < maxUnitsFromStart && (
                            <Box ref={loadMoreRef} sx={{ height: 1 }} />
                        )}
                    </Stack>

                    {/* RIGHT STICKY SIDEBAR: Quick Play + 5,000 Mate Mastery + Quests */}
                    <Stack spacing={2.25} sx={{ position: { lg: 'sticky' }, top: { lg: 84 } }}>
                        {/* 1. Quick Play Arcade Card */}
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
                                alignItems="center"
                                justifyContent="space-between"
                                mb={1.75}
                            >
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 900,
                                        letterSpacing: '0.07em',
                                        textTransform: 'uppercase',
                                        color: textPrimary,
                                        fontSize: '0.76rem',
                                    }}
                                >
                                    Checkmate Arena
                                </Typography>
                                <Chip
                                    size="small"
                                    label="5,000 MATES"
                                    sx={{
                                        height: 20,
                                        fontSize: '0.62rem',
                                        fontWeight: 900,
                                        bgcolor: alpha(currentTier.accent, 0.14),
                                        color: currentTier.accent,
                                    }}
                                />
                            </Stack>

                            <Box
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(3, 1fr)',
                                    gap: 1,
                                    mb: 2,
                                }}
                            >
                                {(
                                    [
                                        {
                                            key: 'continue' as QuickPlayMode,
                                            label: 'Path',
                                            badge: `M${currentTier.mateIn}`,
                                            accent: currentTier.accent,
                                            icon: <PlayArrowRoundedIcon sx={{ fontSize: 22 }} />,
                                        },
                                        {
                                            key: 'daily' as QuickPlayMode,
                                            label: 'Daily',
                                            badge: dailySolved ? 'DONE' : `M${dailyPuzzle.mateIn}`,
                                            accent: '#f97316',
                                            icon: <CalendarTodayRoundedIcon sx={{ fontSize: 19 }} />,
                                        },
                                        {
                                            key: 'blitz' as QuickPlayMode,
                                            label: 'Blitz',
                                            badge: '5x',
                                            accent: BOSS_PURPLE,
                                            icon: <BoltRoundedIcon sx={{ fontSize: 22 }} />,
                                        },
                                    ] as const
                                ).map((opt) => {
                                    const active = quickPlay === opt.key;
                                    return (
                                        <Box
                                            key={opt.key}
                                            component="button"
                                            type="button"
                                            onClick={() => setQuickPlay(opt.key)}
                                            sx={{
                                                p: 1.15,
                                                borderRadius: 2.5,
                                                cursor: 'pointer',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                gap: 0.65,
                                                bgcolor: active
                                                    ? alpha(opt.accent, darkMode ? 0.16 : 0.08)
                                                    : subtleBg,
                                                border: active
                                                    ? `2px solid ${opt.accent}`
                                                    : `1.5px solid ${cardBorder}`,
                                            }}
                                        >
                                            <Box
                                                sx={{
                                                    width: 38,
                                                    height: 38,
                                                    borderRadius: '50%',
                                                    bgcolor: alpha(opt.accent, 0.16),
                                                    color: opt.accent,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                }}
                                            >
                                                {opt.icon}
                                            </Box>
                                            <Typography
                                                variant="caption"
                                                sx={{
                                                    fontWeight: 800,
                                                    color: active ? opt.accent : textPrimary,
                                                }}
                                            >
                                                {opt.label}
                                            </Typography>
                                            <Typography
                                                variant="caption"
                                                sx={{
                                                    fontSize: '0.58rem',
                                                    fontWeight: 900,
                                                    px: 0.65,
                                                    py: 0.1,
                                                    borderRadius: 999,
                                                    bgcolor: active ? opt.accent : cardBorder,
                                                    color: active ? '#ffffff' : textSecondary,
                                                }}
                                            >
                                                {opt.badge}
                                            </Typography>
                                        </Box>
                                    );
                                })}
                            </Box>

                            <Button
                                fullWidth
                                size="large"
                                variant="contained"
                                onClick={handleQuickPlayAction}
                                sx={{
                                    py: 1.25,
                                    borderRadius: 2.75,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.04em',
                                    fontWeight: 900,
                                    fontSize: '0.78rem',
                                    bgcolor: DUO_GREEN,
                                    color: '#ffffff',
                                    boxShadow: `0 4px 0 ${DUO_GREEN_DARK}`,
                                    '&:hover': { bgcolor: '#61d800' },
                                    '&:active': { transform: 'translateY(3px)', boxShadow: 'none' },
                                }}
                            >
                                {quickPlay === 'daily'
                                    ? `Play Daily Mate in ${dailyPuzzle.mateIn}`
                                    : quickPlay === 'blitz'
                                      ? `Start 5-Mate Blitz (${currentTier.name})`
                                      : `Continue Mate in ${currentTier.mateIn} →`}
                            </Button>
                        </Paper>

                        {/* 3. 5,000-Checkmate Grand Mastery Tracker */}
                        <Paper
                            elevation={0}
                            sx={{
                                p: 2.25,
                                borderRadius: 3.5,
                                bgcolor: cardBg,
                                border: `1.5px solid ${cardBorder}`,
                            }}
                        >
                            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.25}>
                                <Typography variant="subtitle2" sx={{ fontWeight: 900, color: textPrimary }}>
                                    5,000 Mate Roadmap
                                </Typography>
                                <Typography variant="caption" sx={{ fontWeight: 900, color: currentTier.accent }}>
                                    {totalMateSolved.toLocaleString()} / 5,000
                                </Typography>
                            </Stack>

                            <Stack spacing={1.1}>
                                {([1, 2, 3, 4, 5] as const).map((depth) => {
                                    const count = depthCounts[depth];
                                    const pct = Math.min(100, Math.round((count / 1000) * 100));
                                    const barColor = MATE_PUZZLE_TIERS[(depth - 1) * 2].accent;
                                    const label =
                                        depth === 1
                                            ? 'Mate in 1 (Easy–Beg)'
                                            : depth === 2
                                              ? 'Mate in 2 (Nov–App)'
                                              : depth === 3
                                                ? 'Mate in 3 (Adp–Grad)'
                                                : depth === 4
                                                  ? 'Mate in 4 (Exp–Mst)'
                                                  : 'Mate in 5 (GM–Legend)';
                                    return (
                                        <Box
                                            key={depth}
                                            onClick={() => {
                                                setTierIdx((depth - 1) * 2);
                                                setVisibleUnitCount(INITIAL_VISIBLE_UNITS);
                                                handleClosePopover();
                                                window.scrollTo({ top: 0, behavior: 'smooth' });
                                            }}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    setTierIdx((depth - 1) * 2);
                                                    setVisibleUnitCount(INITIAL_VISIBLE_UNITS);
                                                    handleClosePopover();
                                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                                }
                                            }}
                                            sx={{
                                                cursor: 'pointer',
                                                p: 0.5,
                                                mx: -0.5,
                                                borderRadius: 1.5,
                                                transition: 'background-color 140ms ease',
                                                '&:hover': {
                                                    bgcolor: subtleBg,
                                                },
                                            }}
                                        >
                                            <Stack direction="row" justifyContent="space-between" mb={0.35}>
                                                <Typography
                                                    variant="caption"
                                                    sx={{ fontWeight: 800, color: textPrimary, fontSize: '0.7rem' }}
                                                >
                                                    {label}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    sx={{ fontWeight: 800, color: textSecondary, fontSize: '0.68rem' }}
                                                >
                                                    {count}/1,000
                                                </Typography>
                                            </Stack>
                                            <LinearProgress
                                                variant="determinate"
                                                value={pct}
                                                sx={{
                                                    height: 6,
                                                    borderRadius: 999,
                                                    bgcolor: darkMode ? '#243642' : '#eef2f7',
                                                    '& .MuiLinearProgress-bar': {
                                                        borderRadius: 999,
                                                        bgcolor: barColor,
                                                    },
                                                }}
                                            />
                                        </Box>
                                    );
                                })}
                            </Stack>
                        </Paper>

                        {/* 4. Claimable Puzzle Quests */}
                        <Paper
                            elevation={0}
                            sx={{
                                p: 2.25,
                                borderRadius: 3.5,
                                bgcolor: cardBg,
                                border: `1.5px solid ${cardBorder}`,
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{
                                    display: 'block',
                                    fontWeight: 900,
                                    letterSpacing: '0.06em',
                                    textTransform: 'uppercase',
                                    color: textSecondary,
                                    mb: 1.5,
                                }}
                            >
                                Daily Puzzle Quests
                            </Typography>
                            <Stack spacing={1.25}>
                                {puzzleQuests.map((q) => {
                                    const isClaimed = Boolean(claimedQuests[q.key]);
                                    const isReady = q.current >= q.target && !isClaimed;
                                    const pct = Math.round((q.current / q.target) * 100);
                                    return (
                                        <Box
                                            key={q.key}
                                            sx={{
                                                p: 1.25,
                                                borderRadius: 2.25,
                                                bgcolor: isReady
                                                    ? alpha(GOLD_CHEST, darkMode ? 0.14 : 0.08)
                                                    : subtleBg,
                                                border: `1.5px solid ${
                                                    isReady ? alpha(GOLD_CHEST, 0.55) : cardBorder
                                                }`,
                                            }}
                                        >
                                            <Stack
                                                direction="row"
                                                alignItems="center"
                                                justifyContent="space-between"
                                                spacing={1}
                                                mb={0.75}
                                            >
                                                <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
                                                    <Box
                                                        sx={{
                                                            width: 28,
                                                            height: 28,
                                                            borderRadius: 1.5,
                                                            bgcolor: alpha(q.accent, 0.16),
                                                            color: q.accent,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        <EmojiEventsRoundedIcon sx={{ fontSize: 16 }} />
                                                    </Box>
                                                    <Box sx={{ minWidth: 0 }}>
                                                        <Typography
                                                            variant="caption"
                                                            noWrap
                                                            sx={{
                                                                display: 'block',
                                                                fontWeight: 900,
                                                                color: textPrimary,
                                                                lineHeight: 1.15,
                                                            }}
                                                        >
                                                            {q.title}
                                                        </Typography>
                                                        <Typography
                                                            variant="caption"
                                                            noWrap
                                                            sx={{
                                                                display: 'block',
                                                                color: textSecondary,
                                                                fontSize: '0.66rem',
                                                            }}
                                                        >
                                                            {q.subtitle}
                                                        </Typography>
                                                    </Box>
                                                </Stack>

                                                {isClaimed ? (
                                                    <Chip
                                                        size="small"
                                                        label="Done"
                                                        sx={{
                                                            height: 22,
                                                            fontSize: '0.64rem',
                                                            fontWeight: 900,
                                                            bgcolor: alpha(SUCCESS_GREEN, 0.14),
                                                            color: SUCCESS_GREEN,
                                                        }}
                                                    />
                                                ) : isReady ? (
                                                    <Button
                                                        size="small"
                                                        variant="contained"
                                                        onClick={() =>
                                                            handleClaimQuest(q.key, q.reward, q.title)
                                                        }
                                                        sx={{
                                                            minWidth: 0,
                                                            px: 1.25,
                                                            py: 0.35,
                                                            borderRadius: 1.75,
                                                            fontWeight: 900,
                                                            fontSize: '0.64rem',
                                                            bgcolor: GOLD_CHEST,
                                                            boxShadow: `0 2.5px 0 ${GOLD_CHEST_DARK}`,
                                                        }}
                                                    >
                                                        +{q.reward}
                                                    </Button>
                                                ) : (
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 900,
                                                            color: textSecondary,
                                                            fontSize: '0.7rem',
                                                        }}
                                                    >
                                                        {q.current}/{q.target}
                                                    </Typography>
                                                )}
                                            </Stack>
                                            <LinearProgress
                                                variant="determinate"
                                                value={pct}
                                                sx={{
                                                    height: 6,
                                                    borderRadius: 999,
                                                    bgcolor: darkMode ? '#243642' : '#e2e8f0',
                                                    '& .MuiLinearProgress-bar': {
                                                        borderRadius: 999,
                                                        bgcolor: isClaimed ? SUCCESS_GREEN : q.accent,
                                                    },
                                                }}
                                            />
                                        </Box>
                                    );
                                })}
                            </Stack>
                        </Paper>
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
                                        label={selectedNode.badge}
                                        sx={{
                                            height: 20,
                                            fontSize: '0.62rem',
                                            fontWeight: 900,
                                            textTransform: 'uppercase',
                                            bgcolor: alpha(selectedAccent, 0.16),
                                            color: selectedAccent,
                                        }}
                                    />
                                    {selectedNode.kind !== 'chest' && (
                                        <Typography
                                            variant="caption"
                                            sx={{ fontWeight: 800, color: textSecondary }}
                                        >
                                            {selectedNode.solvedCount}/{selectedNode.puzzles.length} solved
                                        </Typography>
                                    )}
                                </Stack>
                                <Typography
                                    variant="subtitle2"
                                    sx={{ fontWeight: 900, color: textPrimary, lineHeight: 1.25 }}
                                >
                                    {selectedNode.title}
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
                                    {selectedNode.subtitle}
                                </Typography>
                            </Box>
                        </Stack>

                        <Button
                            fullWidth
                            size="medium"
                            variant="contained"
                            disabled={selectedNode.kind === 'chest' && selectedChestState !== 'ready'}
                            endIcon={
                                selectedNode.kind !== 'chest' ? (
                                    <PlayArrowRoundedIcon sx={{ fontSize: 18 }} />
                                ) : undefined
                            }
                            onClick={() => {
                                if (selectedNode.kind === 'chest') {
                                    handleClaimChest(selectedNode.id);
                                    handleClosePopover();
                                    return;
                                }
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
                                bgcolor:
                                    selectedNode.kind === 'chest' ? GOLD_CHEST : selectedAccent,
                                color: '#ffffff',
                                boxShadow: `0 4px 0 ${
                                    selectedNode.kind === 'chest'
                                        ? GOLD_CHEST_DARK
                                        : darkenHex(selectedAccent, 0.28)
                                }`,
                                '&:hover': { filter: 'brightness(1.06)' },
                                '&:active': { transform: 'translateY(3px)', boxShadow: 'none' },
                            }}
                        >
                            {selectedNode.kind === 'chest'
                                ? selectedChestState === 'opened'
                                    ? 'Chest Opened'
                                    : selectedChestState === 'ready'
                                      ? `Open Chest · +${PATH_CHEST_REWARD_GEMS} Gems`
                                      : 'Solve First 4 Mates'
                                : selectedNode.status === 'completed'
                                  ? 'Practice Again'
                                  : selectedNode.isBoss
                                    ? `Play Boss Sprint · +${selectedNode.gemReward} Gems`
                                    : `Start · +${selectedNode.gemReward} Gems`}
                        </Button>
                    </>
                )}
            </Popover>
        </DashboardContent>
    );
}
