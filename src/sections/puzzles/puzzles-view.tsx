import { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CalendarTodayRoundedIcon from '@mui/icons-material/CalendarTodayRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import ExtensionRoundedIcon from '@mui/icons-material/ExtensionRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

import { getCurrentUser, isUserProSubscribed } from 'src/api';
import {
    ChessBoard,
    BOARD_THEMES,
    ChessSoundToggle,
    type BoardThemeKey,
} from 'src/components/chess-board';
import { MuleMentorMascot } from 'src/components/mentor/mule-mentor-mascot';
import { ProSubscriptionDialog } from 'src/components/subscription/pro-subscription-dialog';
import { DashboardContent } from 'src/layouts/dashboard';
import {
    parseFen,
    applyUciMove,
    type ChessPosition,
} from 'src/utils/chess-engine';
import {
    PUZZLES_BANK,
    PUZZLE_THEMES,
    getDailyPuzzle,
    computeEloDelta,
    loadPuzzleState,
    savePuzzleState,
    type ChessPuzzle,
    type PuzzleTheme,
    getTodayDateString,
    type PuzzleDifficulty,
    type PuzzleProfileState,
    isDailyPuzzleSolvedToday,
} from 'src/utils/puzzles-data';

const BRAND_BLUE = '#175195';
const DEEP_NAVY = '#0f2847';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';
const FREE_DAILY_LIMIT = 10;

const BOARD_THEME_STORAGE_KEY = 'mule-chess:board-theme';
const BOARD_THEME_KEYS: BoardThemeKey[] = ['walnut', 'nordic', 'emerald'];

const popIn = keyframes`
    0% { opacity: 0; transform: translateY(5px) scale(0.985); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
`;

type PuzzleMode = 'rated' | 'daily' | 'themes';
type DifficultyFilter = 'all' | PuzzleDifficulty;

function loadBoardTheme(): BoardThemeKey {
    try {
        const saved = window.localStorage.getItem(BOARD_THEME_STORAGE_KEY);
        if (saved === 'nordic' || saved === 'walnut' || saved === 'emerald') return saved;
    } catch {
        // Ignore
    }
    return 'walnut';
}

function pickNextPuzzle(
    pool: ChessPuzzle[],
    targetRating: number,
    solvedIds: string[],
    excludeId?: string
): ChessPuzzle {
    const candidates = pool.filter((p) => p.id !== excludeId);
    const list = candidates.length > 0 ? candidates : pool;
    const unsolved = list.filter((p) => !solvedIds.includes(p.id));
    const preferred = unsolved.length > 0 ? unsolved : list;

    // Sort closest to player's current rating with slight variety
    const sorted = [...preferred].sort(
        (a, b) => Math.abs(a.rating - targetRating) - Math.abs(b.rating - targetRating)
    );
    const topSlice = sorted.slice(0, Math.min(4, sorted.length));
    return topSlice[Math.floor(Math.random() * topSlice.length)] ?? PUZZLES_BANK[0];
}

export function PuzzlesView() {
    const user = getCurrentUser();
    const [profile, setProfile] = useState<PuzzleProfileState>(() => loadPuzzleState(user?.userId));
    const [isPro, setIsPro] = useState<boolean>(() => isUserProSubscribed());
    const [upgradeOpen, setUpgradeOpen] = useState(false);
    const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(loadBoardTheme);

    const [mode, setMode] = useState<PuzzleMode>('rated');
    const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
    const [selectedTheme, setSelectedTheme] = useState<PuzzleTheme>('Checkmate');

    const dailyPuzzle = useMemo(() => getDailyPuzzle(), []);

    const filteredPool = useMemo(() => {
        if (mode === 'daily') return [dailyPuzzle];
        let base = PUZZLES_BANK;
        if (mode === 'themes') {
            base = base.filter((p) => p.themes.includes(selectedTheme));
        }
        if (difficulty !== 'all') {
            const diffFiltered = base.filter((p) => p.difficulty === difficulty);
            if (diffFiltered.length > 0) base = diffFiltered;
        }
        if (!isPro && difficulty === 'all' && mode === 'rated') {
            const freeFriendly = base.filter((p) => p.difficulty !== 'hard');
            if (freeFriendly.length > 0) return freeFriendly;
        }
        return base.length > 0 ? base : PUZZLES_BANK;
    }, [mode, dailyPuzzle, selectedTheme, difficulty, isPro]);

    const [currentPuzzle, setCurrentPuzzle] = useState<ChessPuzzle>(() =>
        pickNextPuzzle(PUZZLES_BANK, loadPuzzleState(user?.userId).rating, loadPuzzleState(user?.userId).solvedIds)
    );

    const [position, setPosition] = useState<ChessPosition>(() => parseFen(currentPuzzle.fen));
    const [moveCursor, setMoveCursor] = useState(0);
    const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
    const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
    const [status, setStatus] = useState<'playing' | 'solved' | 'revealed'>('playing');
    const [waitingReply, setWaitingReply] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const [hadMistake, setHadMistake] = useState(false);
    const [usedHint, setUsedHint] = useState(false);
    const [lastDelta, setLastDelta] = useState<number | null>(null);

    const timerRef = useRef<number | null>(null);

    const freeQuotaReached =
        !isPro && mode !== 'daily' && profile.solvedTodayCount >= FREE_DAILY_LIMIT;

    useEffect(() => {
        const sync = () => setIsPro(isUserProSubscribed());
        const syncProgress = () => setProfile(loadPuzzleState(user?.userId));
        window.addEventListener('current-user-updated', sync);
        window.addEventListener('mule-gems-updated', syncProgress);
        return () => {
            window.removeEventListener('current-user-updated', sync);
            window.removeEventListener('mule-gems-updated', syncProgress);
        };
    }, [user?.userId]);

    const loadPuzzle = useCallback((puzzle: ChessPuzzle) => {
        if (timerRef.current) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
        setCurrentPuzzle(puzzle);
        setPosition(parseFen(puzzle.fen));
        setMoveCursor(0);
        setLastMove(null);
        setFeedback('idle');
        setStatus('playing');
        setWaitingReply(false);
        setShowHint(false);
        setHadMistake(false);
        setUsedHint(false);
        setLastDelta(null);
    }, []);

    useEffect(
        () => () => {
            if (timerRef.current) window.clearTimeout(timerRef.current);
        },
        []
    );

    const handleModeChange = (nextMode: PuzzleMode) => {
        setMode(nextMode);
        if (nextMode === 'daily') {
            loadPuzzle(dailyPuzzle);
            return;
        }
        const nextPool =
            nextMode === 'themes'
                ? PUZZLES_BANK.filter((p) => p.themes.includes(selectedTheme))
                : PUZZLES_BANK;
        loadPuzzle(pickNextPuzzle(nextPool, profile.rating, profile.solvedIds));
    };

    const handleThemeSelect = (theme: PuzzleTheme) => {
        setSelectedTheme(theme);
        setMode('themes');
        const pool = PUZZLES_BANK.filter((p) => p.themes.includes(theme));
        loadPuzzle(pickNextPuzzle(pool, profile.rating, profile.solvedIds));
    };

    const handleDifficultySelect = (nextDiff: DifficultyFilter) => {
        if (nextDiff === 'hard' && !isPro) {
            setUpgradeOpen(true);
            return;
        }
        setDifficulty(nextDiff);
        const pool = PUZZLES_BANK.filter((p) => {
            if (mode === 'themes' && !p.themes.includes(selectedTheme)) return false;
            if (nextDiff !== 'all' && p.difficulty !== nextDiff) return false;
            return true;
        });
        loadPuzzle(
            pickNextPuzzle(pool.length > 0 ? pool : PUZZLES_BANK, profile.rating, profile.solvedIds)
        );
    };

    const recordAttempt = useCallback(
        (solvedCleanly: boolean, isDaily: boolean) => {
            const delta = computeEloDelta(profile.rating, currentPuzzle.rating, solvedCleanly);
            const nextRating = Math.max(400, profile.rating + delta);
            const nextStreak = solvedCleanly ? profile.currentStreak + 1 : 0;
            const nextSolvedIds =
                solvedCleanly && !profile.solvedIds.includes(currentPuzzle.id)
                    ? [...profile.solvedIds, currentPuzzle.id]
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
                    { puzzleId: currentPuzzle.id, solved: solvedCleanly, delta },
                ],
            };

            setProfile(nextState);
            setLastDelta(delta);
            savePuzzleState(user?.userId, nextState);
        },
        [profile, currentPuzzle, user?.userId]
    );

    const handleMove = (uci: string) => {
        if (status !== 'playing' || waitingReply || freeQuotaReached) return;

        const expected = currentPuzzle.moves[moveCursor]?.toLowerCase();
        if (!expected) return;

        const played = uci.toLowerCase();
        const isMatch =
            played === expected ||
            (expected.length === 4 && played.startsWith(expected)) ||
            (played.length === 4 && expected.startsWith(played));

        if (!isMatch) {
            if (!hadMistake) {
                setHadMistake(true);
            }
            setFeedback('wrong');
            if (timerRef.current) window.clearTimeout(timerRef.current);
            timerRef.current = window.setTimeout(() => setFeedback('idle'), 900);
            return;
        }

        const nextPos = applyUciMove(position, played);
        if (!nextPos) return;

        setPosition(nextPos);
        setLastMove({ from: played.slice(0, 2), to: played.slice(2, 4) });
        setShowHint(false);

        const nextIdx = moveCursor + 1;
        if (nextIdx >= currentPuzzle.moves.length) {
            // Puzzle solved!
            setFeedback('correct');
            setStatus('solved');
            const solvedCleanly = !hadMistake && !usedHint;
            recordAttempt(solvedCleanly, mode === 'daily');
            return;
        }

        // Play opponent's automatic reply after brief natural pause
        setWaitingReply(true);
        setFeedback('correct');
        const replyUci = currentPuzzle.moves[nextIdx];
        timerRef.current = window.setTimeout(() => {
            const afterReply = applyUciMove(nextPos, replyUci);
            if (afterReply) {
                setPosition(afterReply);
                setLastMove({ from: replyUci.slice(0, 2), to: replyUci.slice(2, 4) });
            }
            setMoveCursor(nextIdx + 1);
            setWaitingReply(false);
            setFeedback('idle');
        }, 380);
    };

    const handleRevealSolution = () => {
        if (status !== 'playing' || waitingReply) return;
        let pos = position;
        let last: { from: string; to: string } | null = lastMove;
        for (let i = moveCursor; i < currentPuzzle.moves.length; i++) {
            const u = currentPuzzle.moves[i];
            const next = applyUciMove(pos, u);
            if (!next) break;
            pos = next;
            last = { from: u.slice(0, 2), to: u.slice(2, 4) };
        }
        setPosition(pos);
        setLastMove(last);
        setShowHint(false);
        setStatus('revealed');
        recordAttempt(false, false);
    };

    const handleNextPuzzle = useCallback(() => {
        if (mode === 'daily') {
            setMode('rated');
            loadPuzzle(pickNextPuzzle(PUZZLES_BANK, profile.rating, profile.solvedIds, currentPuzzle.id));
            return;
        }
        loadPuzzle(pickNextPuzzle(filteredPool, profile.rating, profile.solvedIds, currentPuzzle.id));
    }, [mode, filteredPool, profile.rating, profile.solvedIds, currentPuzzle.id, loadPuzzle]);

    const handleToggleHint = useCallback(() => {
        if (status !== 'playing' || waitingReply) return;
        setShowHint((prev) => {
            if (!prev) setUsedHint(true);
            return !prev;
        });
    }, [status, waitingReply]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
            const k = e.key.toLowerCase();
            if (k === 'h') handleToggleHint();
            if (k === 'r') loadPuzzle(currentPuzzle);
            if (k === 'enter' && status !== 'playing') handleNextPuzzle();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [handleToggleHint, loadPuzzle, currentPuzzle, status, handleNextPuzzle]);

    const handleBoardThemeChange = (next: BoardThemeKey) => {
        setBoardTheme(next);
        try {
            window.localStorage.setItem(BOARD_THEME_STORAGE_KEY, next);
        } catch {
            // Ignore
        }
    };

    const hintArrow = useMemo(() => {
        if (!showHint || status !== 'playing') return null;
        const uci = currentPuzzle.moves[moveCursor];
        if (!uci) return null;
        return { from: uci.slice(0, 2), to: uci.slice(2, 4) };
    }, [showHint, status, currentPuzzle, moveCursor]);

    const totalPlayerMoves = Math.ceil(currentPuzzle.moves.length / 2);
    const currentPlayerStep = Math.floor(moveCursor / 2) + 1;
    const dailyDone = isDailyPuzzleSolvedToday(profile);

    return (
        <DashboardContent maxWidth="xl" sx={{ pb: 8 }}>
            <Box sx={{ maxWidth: 1220, mx: 'auto', width: '100%' }}>
                {/* Top Mode & Filter Control Bar */}
                <Paper
                    elevation={0}
                    sx={{
                        mb: 3,
                        p: { xs: 1.75, sm: 2 },
                        borderRadius: 3.5,
                        bgcolor: '#ffffff',
                        border: '1px solid #e5e9f0',
                        boxShadow: '0 4px 18px -8px rgba(15, 23, 42, 0.05)',
                    }}
                >
                    <Stack
                        direction={{ xs: 'column', md: 'row' }}
                        alignItems={{ xs: 'stretch', md: 'center' }}
                        justifyContent="space-between"
                        spacing={1.5}
                    >
                        {/* Mode Segmented Toggle */}
                        <Stack
                            direction="row"
                            spacing={0.5}
                            sx={{
                                p: 0.5,
                                borderRadius: 2.5,
                                bgcolor: '#f1f5f9',
                                border: '1px solid #e2e8f0',
                                alignSelf: { xs: 'stretch', md: 'flex-start' },
                            }}
                        >
                            {(
                                [
                                    {
                                        id: 'rated' as PuzzleMode,
                                        label: 'Rated Mix',
                                        icon: <ExtensionRoundedIcon sx={{ fontSize: 16 }} />,
                                    },
                                    {
                                        id: 'daily' as PuzzleMode,
                                        label: dailyDone ? 'Daily ✓' : 'Daily Puzzle',
                                        icon: <CalendarTodayRoundedIcon sx={{ fontSize: 15 }} />,
                                    },
                                    {
                                        id: 'themes' as PuzzleMode,
                                        label: 'By Theme',
                                        icon: <LightbulbOutlinedIcon sx={{ fontSize: 16 }} />,
                                    },
                                ]
                            ).map((tab) => {
                                const active = mode === tab.id;
                                return (
                                    <Box
                                        key={tab.id}
                                        component="button"
                                        type="button"
                                        onClick={() => handleModeChange(tab.id)}
                                        sx={{
                                            flex: { xs: 1, md: 'initial' },
                                            px: 1.75,
                                            py: 0.8,
                                            borderRadius: 2,
                                            border: 'none',
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: 0.75,
                                            bgcolor: active ? '#ffffff' : 'transparent',
                                            color: active ? BRAND_BLUE : '#64748b',
                                            fontWeight: active ? 800 : 600,
                                            fontSize: '0.82rem',
                                            boxShadow: active
                                                ? '0 2px 8px rgba(15, 23, 42, 0.08)'
                                                : 'none',
                                            transition: 'all 140ms ease',
                                        }}
                                    >
                                        {tab.icon}
                                        <span>{tab.label}</span>
                                    </Box>
                                );
                            })}
                        </Stack>

                        {/* Right: Difficulty Pills + Board Swatches */}
                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            spacing={1.25}
                            flexWrap="wrap"
                            useFlexGap
                        >
                            {mode !== 'daily' && (
                                <Stack direction="row" spacing={0.6} alignItems="center">
                                    {(
                                        [
                                            { id: 'all', label: 'All Levels' },
                                            { id: 'easy', label: 'Easy' },
                                            { id: 'medium', label: 'Medium' },
                                            { id: 'hard', label: 'Hard (1600+)' },
                                        ] as Array<{ id: DifficultyFilter; label: string }>
                                    ).map((item) => {
                                        const active = difficulty === item.id;
                                        const locked = item.id === 'hard' && !isPro;
                                        return (
                                            <Chip
                                                key={item.id}
                                                size="small"
                                                icon={
                                                    locked ? (
                                                        <LockRoundedIcon
                                                            sx={{
                                                                fontSize: '13px !important',
                                                                color: `${ACCENT_ORANGE} !important`,
                                                            }}
                                                        />
                                                    ) : undefined
                                                }
                                                label={item.label}
                                                onClick={() => handleDifficultySelect(item.id)}
                                                sx={{
                                                    fontWeight: 700,
                                                    fontSize: '0.72rem',
                                                    cursor: 'pointer',
                                                    bgcolor: active
                                                        ? BRAND_BLUE
                                                        : locked
                                                          ? '#fff7ed'
                                                          : '#f8fafc',
                                                    color: active
                                                        ? '#ffffff'
                                                        : locked
                                                          ? ACCENT_ORANGE
                                                          : '#475569',
                                                    border: '1px solid',
                                                    borderColor: active
                                                        ? BRAND_BLUE
                                                        : locked
                                                          ? '#fed7aa'
                                                          : '#e2e8f0',
                                                }}
                                            />
                                        );
                                    })}
                                </Stack>
                            )}

                            {/* Board Theme Swatches */}
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={0.5}
                                sx={{
                                    px: 0.75,
                                    py: 0.5,
                                    borderRadius: 999,
                                    bgcolor: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                }}
                            >
                                {BOARD_THEME_KEYS.map((key) => {
                                    const themeItem = BOARD_THEMES[key];
                                    const active = boardTheme === key;
                                    return (
                                        <Tooltip key={key} title={`${themeItem.label} board`} arrow>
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

                    {/* Theme Selector Pills (shown in By Theme mode) */}
                    {mode === 'themes' && (
                        <Stack
                            direction="row"
                            spacing={0.75}
                            flexWrap="wrap"
                            useFlexGap
                            sx={{ mt: 1.5, pt: 1.5, borderTop: '1px solid #f1f5f9' }}
                        >
                            {PUZZLE_THEMES.map((theme) => {
                                const active = selectedTheme === theme;
                                return (
                                    <Chip
                                        key={theme}
                                        size="small"
                                        label={theme}
                                        onClick={() => handleThemeSelect(theme)}
                                        sx={{
                                            fontWeight: 800,
                                            fontSize: '0.74rem',
                                            cursor: 'pointer',
                                            bgcolor: active ? DEEP_NAVY : '#f8fafc',
                                            color: active ? '#ffffff' : '#475569',
                                            border: '1px solid',
                                            borderColor: active ? DEEP_NAVY : '#e2e8f0',
                                        }}
                                    />
                                );
                            })}
                        </Stack>
                    )}
                </Paper>

                {/* Free Daily Quota Reached Gate (Daily Puzzle remains free!) */}
                {freeQuotaReached ? (
                    <Paper
                        elevation={0}
                        sx={{
                            maxWidth: 560,
                            mx: 'auto',
                            p: 4.5,
                            textAlign: 'center',
                            borderRadius: 3.5,
                            bgcolor: '#ffffff',
                            border: '1px solid #e5e9f0',
                            boxShadow: '0 8px 28px -8px rgba(15, 23, 42, 0.08)',
                        }}
                    >
                        <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', mb: 1 }}>
                            You Solved All {FREE_DAILY_LIMIT} Free Puzzles Today!
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#64748b', mb: 3, lineHeight: 1.6 }}>
                            Great tactical session — your Puzzle Rating is now{' '}
                            <strong>{profile.rating}</strong>. Upgrade to All-Access Pro for unlimited
                            rated puzzles, Hard 1600+ tactics, and all 10 mastery tiers across Openings,
                            Middlegame &amp; Endgame.
                        </Typography>
                        <Stack direction="row" spacing={1.5} justifyContent="center">
                            <Button
                                variant="outlined"
                                onClick={() => handleModeChange('daily')}
                                sx={{
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderColor: '#cbd5e1',
                                    color: '#334155',
                                }}
                            >
                                Try Daily Puzzle
                            </Button>
                            <Button
                                variant="contained"
                                startIcon={<LockOpenRoundedIcon />}
                                onClick={() => setUpgradeOpen(true)}
                                sx={{
                                    px: 2.5,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    bgcolor: ACCENT_ORANGE,
                                    '&:hover': { bgcolor: '#c2410c' },
                                }}
                            >
                                Unlock Unlimited Puzzles
                            </Button>
                        </Stack>
                    </Paper>
                ) : (
                    /* Main 2-Column Puzzle Trainer (Chess.com board proportions) */
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: '1fr',
                                md: 'minmax(0, 1.38fr) minmax(350px, 430px)',
                            },
                            gap: { xs: 3, md: 3.5 },
                            alignItems: 'start',
                        }}
                    >
                        {/* LEFT: Square Interactive Chessboard */}
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <Box sx={{ width: '100%', maxWidth: 'min(660px, calc(100vh - 185px))' }}>
                                <ChessBoard
                                    position={position}
                                    orientation={currentPuzzle.playerColor}
                                    interactive={status === 'playing' && !waitingReply}
                                    boardTheme={boardTheme}
                                    maxWidth="100%"
                                    lastMove={lastMove}
                                    hintArrow={hintArrow}
                                    feedback={feedback}
                                    onMove={handleMove}
                                />
                            </Box>

                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                sx={{
                                    width: '100%',
                                    maxWidth: 'min(660px, calc(100vh - 185px))',
                                    mt: 1.25,
                                    px: 0.5,
                                }}
                            >
                                <Stack direction="row" alignItems="center" spacing={0.85}>
                                    <ChessSoundToggle />
                                    <Box
                                        sx={{
                                            width: 12,
                                            height: 12,
                                            borderRadius: 0.5,
                                            bgcolor:
                                                currentPuzzle.playerColor === 'w'
                                                    ? '#ffffff'
                                                    : '#0f172a',
                                            border: '1.5px solid',
                                            borderColor:
                                                currentPuzzle.playerColor === 'w'
                                                    ? '#94a3b8'
                                                    : '#0f172a',
                                        }}
                                    />
                                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#334155' }}>
                                        {currentPuzzle.playerColor === 'w'
                                            ? 'White to move'
                                            : 'Black to move'}
                                        {totalPlayerMoves > 1 && status === 'playing'
                                            ? ` · Move ${Math.min(currentPlayerStep, totalPlayerMoves)} of ${totalPlayerMoves}`
                                            : ''}
                                    </Typography>
                                </Stack>

                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                        fontWeight: 600,
                                        color: '#64748b',
                                    }}
                                >
                                    H hint · R retry · Enter next
                                </Typography>
                            </Stack>
                        </Box>

                        {/* RIGHT: Rating Strip + Interactive Coach Card */}
                        <Stack spacing={2.25}>
                            {/* Compact Navy Puzzle Rating & Streak Strip */}
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2.25,
                                    borderRadius: 3.5,
                                    background: `linear-gradient(135deg, ${DEEP_NAVY} 0%, ${BRAND_BLUE} 100%)`,
                                    color: '#ffffff',
                                    boxShadow: '0 8px 24px -10px rgba(15, 23, 42, 0.25)',
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    spacing={1.5}
                                >
                                    <Box>
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 800,
                                                letterSpacing: '0.07em',
                                                textTransform: 'uppercase',
                                                color: alpha('#ffffff', 0.72),
                                                display: 'block',
                                            }}
                                        >
                                            Puzzle Rating
                                        </Typography>
                                        <Stack direction="row" alignItems="baseline" spacing={1}>
                                            <Typography
                                                variant="h4"
                                                sx={{ fontWeight: 900, lineHeight: 1.1, letterSpacing: '-0.02em' }}
                                            >
                                                {profile.rating}
                                            </Typography>
                                            {lastDelta !== null && (
                                                <Chip
                                                    size="small"
                                                    label={lastDelta >= 0 ? `+${lastDelta}` : `${lastDelta}`}
                                                    sx={{
                                                        height: 21,
                                                        fontWeight: 900,
                                                        fontSize: '0.72rem',
                                                        bgcolor:
                                                            lastDelta >= 0 ? SUCCESS_GREEN : LOSS_RED,
                                                        color: '#ffffff',
                                                    }}
                                                />
                                            )}
                                        </Stack>
                                    </Box>

                                    <Stack direction="row" spacing={1.5} alignItems="center">
                                        <Box sx={{ textAlign: 'right' }}>
                                            <Stack direction="row" alignItems="center" spacing={0.4} justifyContent="flex-end">
                                                <LocalFireDepartmentRoundedIcon
                                                    sx={{ fontSize: 18, color: '#fbbf24' }}
                                                />
                                                <Typography variant="subtitle1" sx={{ fontWeight: 900 }}>
                                                    {profile.currentStreak}
                                                </Typography>
                                            </Stack>
                                            <Typography
                                                variant="caption"
                                                sx={{ color: alpha('#ffffff', 0.7), fontSize: '0.68rem' }}
                                            >
                                                Streak (Best {profile.bestStreak})
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </Stack>

                                {/* Session History Dots + Daily Count */}
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    spacing={1}
                                    sx={{ mt: 1.5, pt: 1.25, borderTop: `1px solid ${alpha('#ffffff', 0.14)}` }}
                                >
                                    <Stack direction="row" spacing={0.6} alignItems="center">
                                        {profile.recentHistory.length === 0 ? (
                                            <Typography
                                                variant="caption"
                                                sx={{ color: alpha('#ffffff', 0.72), fontSize: '0.7rem' }}
                                            >
                                                Solve your first puzzle to start your streak
                                            </Typography>
                                        ) : (
                                            profile.recentHistory.slice(-8).map((entry, idx) => (
                                                <Box
                                                    key={`${entry.puzzleId}-${idx}`}
                                                    sx={{
                                                        width: 18,
                                                        height: 18,
                                                        borderRadius: '50%',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        bgcolor: entry.solved
                                                            ? SUCCESS_GREEN
                                                            : LOSS_RED,
                                                        color: '#ffffff',
                                                    }}
                                                >
                                                    {entry.solved ? (
                                                        <CheckRoundedIcon sx={{ fontSize: 12 }} />
                                                    ) : (
                                                        <CloseRoundedIcon sx={{ fontSize: 12 }} />
                                                    )}
                                                </Box>
                                            ))
                                        )}
                                    </Stack>

                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 700,
                                            color: alpha('#ffffff', 0.85),
                                            fontSize: '0.7rem',
                                        }}
                                    >
                                        {isPro
                                            ? `${profile.solvedTodayCount} solved today · PRO`
                                            : `${profile.solvedTodayCount}/${FREE_DAILY_LIMIT} free today`}
                                    </Typography>
                                </Stack>
                            </Paper>

                            {/* Puzzle Prompt & Mule Mentor Coach Panel */}
                            <Paper
                                elevation={0}
                                sx={{
                                    borderRadius: 3.5,
                                    bgcolor: '#ffffff',
                                    border: '1px solid #e5e9f0',
                                    boxShadow: '0 8px 28px -8px rgba(15, 23, 42, 0.08)',
                                    overflow: 'hidden',
                                }}
                            >
                                <Box sx={{ p: { xs: 2.25, sm: 2.75 } }}>
                                    {/* Puzzle Code + Rating + Theme Badges */}
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        spacing={1}
                                        mb={1.25}
                                    >
                                        <Stack direction="row" spacing={0.75} alignItems="center">
                                            <Chip
                                                size="small"
                                                label={`#${currentPuzzle.code}`}
                                                sx={{
                                                    height: 22,
                                                    fontWeight: 800,
                                                    fontSize: '0.7rem',
                                                    bgcolor: '#f1f5f9',
                                                    color: '#334155',
                                                }}
                                            />
                                            <Chip
                                                size="small"
                                                label={`Elo ${currentPuzzle.rating}`}
                                                sx={{
                                                    height: 22,
                                                    fontWeight: 800,
                                                    fontSize: '0.7rem',
                                                    bgcolor: alpha(BRAND_BLUE, 0.1),
                                                    color: BRAND_BLUE,
                                                }}
                                            />
                                        </Stack>

                                        <Chip
                                            size="small"
                                            label={currentPuzzle.difficulty.toUpperCase()}
                                            sx={{
                                                height: 21,
                                                fontWeight: 800,
                                                fontSize: '0.65rem',
                                                bgcolor:
                                                    currentPuzzle.difficulty === 'easy'
                                                        ? '#ecfdf5'
                                                        : currentPuzzle.difficulty === 'medium'
                                                          ? '#fef3c7'
                                                          : '#fef2f2',
                                                color:
                                                    currentPuzzle.difficulty === 'easy'
                                                        ? SUCCESS_GREEN
                                                        : currentPuzzle.difficulty === 'medium'
                                                          ? '#b45309'
                                                          : LOSS_RED,
                                            }}
                                        />
                                    </Stack>

                                    <Typography
                                        variant="h6"
                                        sx={{ fontWeight: 800, color: '#0f172a', mb: 0.75 }}
                                    >
                                        {mode === 'daily'
                                            ? `Daily Puzzle: ${currentPuzzle.title}`
                                            : currentPuzzle.title}
                                    </Typography>

                                    <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap mb={2}>
                                        {currentPuzzle.themes.map((t) => (
                                            <Chip
                                                key={t}
                                                size="small"
                                                label={t}
                                                sx={{
                                                    height: 21,
                                                    fontSize: '0.68rem',
                                                    fontWeight: 700,
                                                    bgcolor: '#f8fafc',
                                                    color: '#475569',
                                                    border: '1px solid #e2e8f0',
                                                }}
                                            />
                                        ))}
                                    </Stack>

                                    {/* Dynamic Mule Mentor Callout */}
                                    <Box
                                        key={`${currentPuzzle.id}-${status}-${feedback}-${showHint}-${waitingReply}`}
                                        sx={{
                                            p: 1.85,
                                            borderRadius: 2.5,
                                            animation: `${popIn} 200ms ease`,
                                            bgcolor:
                                                status === 'solved'
                                                    ? '#ecfdf5'
                                                    : status === 'revealed'
                                                      ? '#f1f5f9'
                                                      : feedback === 'wrong'
                                                        ? '#fff7ed'
                                                        : showHint
                                                          ? '#fefce8'
                                                          : '#f8fafc',
                                            border: '1px solid',
                                            borderColor:
                                                status === 'solved'
                                                    ? '#a7f3d0'
                                                    : status === 'revealed'
                                                      ? '#cbd5e1'
                                                      : feedback === 'wrong'
                                                        ? '#fed7aa'
                                                        : showHint
                                                          ? '#fde68a'
                                                          : '#e5e9f0',
                                        }}
                                    >
                                        <Stack direction="row" spacing={1.4} alignItems="flex-start">
                                            <MuleMentorMascot variant="avatar" width={54} height={72} />
                                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    spacing={0.65}
                                                    mb={0.4}
                                                >
                                                    {status === 'solved' ? (
                                                        <CheckCircleRoundedIcon
                                                            sx={{ fontSize: 16, color: SUCCESS_GREEN }}
                                                        />
                                                    ) : feedback === 'wrong' ? (
                                                        <ErrorOutlineRoundedIcon
                                                            sx={{ fontSize: 16, color: ACCENT_ORANGE }}
                                                        />
                                                    ) : showHint ? (
                                                        <LightbulbOutlinedIcon
                                                            sx={{ fontSize: 16, color: AMBER_XP }}
                                                        />
                                                    ) : (
                                                        <InfoOutlinedIcon
                                                            sx={{ fontSize: 15, color: BRAND_BLUE }}
                                                        />
                                                    )}
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            fontWeight: 800,
                                                            textTransform: 'uppercase',
                                                            letterSpacing: '0.06em',
                                                            color:
                                                                status === 'solved'
                                                                    ? '#047857'
                                                                    : feedback === 'wrong'
                                                                      ? '#c2410c'
                                                                      : showHint
                                                                        ? '#b45309'
                                                                        : BRAND_BLUE,
                                                        }}
                                                    >
                                                        {status === 'solved'
                                                            ? 'Mule Mentor · Brilliant!'
                                                            : status === 'revealed'
                                                              ? 'Mule Mentor · Solution'
                                                              : waitingReply
                                                                ? 'Mule Mentor · Good Move!'
                                                                : feedback === 'wrong'
                                                                  ? 'Mule Mentor · Try Again'
                                                                  : showHint
                                                                    ? 'Mule Mentor · Hint'
                                                                    : 'Mule Mentor'}
                                                    </Typography>
                                                </Stack>

                                                <Typography
                                                    variant="body2"
                                                    sx={{
                                                        color: '#334155',
                                                        lineHeight: 1.55,
                                                        fontSize: '0.84rem',
                                                    }}
                                                >
                                                    {status === 'solved' || status === 'revealed'
                                                        ? currentPuzzle.explanation
                                                        : waitingReply
                                                          ? 'Nice find! Watch the opponent’s reply and finish the combination.'
                                                          : feedback === 'wrong'
                                                            ? 'Not quite — scan all Checks, Captures, and Threats before moving!'
                                                            : showHint
                                                              ? currentPuzzle.hint
                                                              : `Find the strongest move for ${currentPuzzle.playerColor === 'w' ? 'White' : 'Black'}. Solve cleanly without hints to gain maximum Elo!`}
                                                </Typography>
                                            </Box>
                                        </Stack>
                                    </Box>
                                </Box>

                                {/* Docked Action Footer */}
                                <Box
                                    sx={{
                                        p: 2.25,
                                        bgcolor: '#f8fafc',
                                        borderTop: '1px solid #e5e9f0',
                                    }}
                                >
                                    <Stack spacing={1.15}>
                                        <Stack direction="row" spacing={1}>
                                            <Button
                                                fullWidth
                                                size="small"
                                                variant="outlined"
                                                disabled={status !== 'playing' || waitingReply}
                                                startIcon={<LightbulbOutlinedIcon sx={{ fontSize: 17 }} />}
                                                onClick={handleToggleHint}
                                                sx={{
                                                    py: 0.9,
                                                    borderRadius: 2,
                                                    textTransform: 'none',
                                                    fontWeight: 700,
                                                    bgcolor: '#ffffff',
                                                    borderColor: '#cbd5e1',
                                                    color: '#0f172a',
                                                }}
                                            >
                                                {showHint ? 'Hide Hint' : 'Hint'}
                                            </Button>

                                            <Button
                                                size="small"
                                                variant="outlined"
                                                disabled={status !== 'playing' || waitingReply}
                                                startIcon={<VisibilityOutlinedIcon sx={{ fontSize: 17 }} />}
                                                onClick={handleRevealSolution}
                                                sx={{
                                                    px: 1.6,
                                                    py: 0.9,
                                                    borderRadius: 2,
                                                    textTransform: 'none',
                                                    fontWeight: 700,
                                                    bgcolor: '#ffffff',
                                                    borderColor: '#cbd5e1',
                                                    color: '#475569',
                                                    flexShrink: 0,
                                                }}
                                            >
                                                Solution
                                            </Button>

                                            <Button
                                                size="small"
                                                variant="outlined"
                                                startIcon={<RestartAltRoundedIcon sx={{ fontSize: 17 }} />}
                                                onClick={() => loadPuzzle(currentPuzzle)}
                                                sx={{
                                                    px: 1.5,
                                                    py: 0.9,
                                                    borderRadius: 2,
                                                    textTransform: 'none',
                                                    fontWeight: 700,
                                                    bgcolor: '#ffffff',
                                                    borderColor: '#cbd5e1',
                                                    color: '#475569',
                                                    flexShrink: 0,
                                                }}
                                            >
                                                Retry
                                            </Button>
                                        </Stack>

                                        <Button
                                            fullWidth
                                            size="large"
                                            variant="contained"
                                            endIcon={<ArrowForwardRoundedIcon />}
                                            onClick={handleNextPuzzle}
                                            sx={{
                                                py: 1.15,
                                                borderRadius: 2,
                                                textTransform: 'none',
                                                fontWeight: 800,
                                                bgcolor:
                                                    status === 'solved' ? SUCCESS_GREEN : BRAND_BLUE,
                                                '&:hover': {
                                                    bgcolor:
                                                        status === 'solved' ? '#047857' : '#124578',
                                                },
                                            }}
                                        >
                                            {status === 'playing'
                                                ? 'Skip to Next Puzzle'
                                                : 'Next Puzzle'}
                                        </Button>
                                    </Stack>
                                </Box>
                            </Paper>
                        </Stack>
                    </Box>
                )}
            </Box>

            <ProSubscriptionDialog
                open={upgradeOpen}
                onClose={() => setUpgradeOpen(false)}
                highlightTierName="Unlimited Puzzles"
                openingName="Tactical Puzzles"
                onUpgraded={() => setIsPro(true)}
            />
        </DashboardContent>
    );
}
