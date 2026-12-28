import { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import type { BoardArrow } from 'src/components/chess-board';
import {
    parseFen,
    applyUciMove,
    type ChessPosition,
} from 'src/utils/chess-engine';
import { playChessSound, playComboChime } from 'src/utils/chess-sounds';
import {
    isFlowStateActive,
    loadExplainInteractionMode,
    saveExplainInteractionMode,
    type ExplainInteractionMode,
} from 'src/utils/combo-xp';
import {
    compareTrainingMove,
    type WalkthroughStep,
    analyzePositionTopLines,
    type PositionAnalysisResult,
    type TrainingMoveComparison,
} from 'src/utils/opening-explanations';

const OPPONENT_AUTO_REPLY_MS = 650;

function normalizeFenPositionKey(fen: string): string {
    return fen.trim().split(/\s+/).slice(0, 4).join(' ');
}

export interface SolvedMoveRecap {
    step: WalkthroughStep;
    inFlowState: boolean;
}

export interface UseInteractiveExplainOptions {
    lessonKey: string;
    walkthrough: WalkthroughStep[];
    explainIdx: number;
    isExplainMode: boolean;
    onAdvanceExplainIdx?: (nextIdx: number) => void;
    onMissedStep?: (step: WalkthroughStep) => void;
}

export interface UseInteractiveExplainResult {
    explainInteractionMode: ExplainInteractionMode;
    setExplainInteractionMode: (next: ExplainInteractionMode) => void;
    isAwaitingExplainMove: boolean;
    canPlayNextMoveDirectly: boolean;
    isBoardInteractiveInExplain: boolean;
    isOpponentAutoReplying: boolean;
    isExplainStepSolved: boolean;
    nextPlayableStep: WalkthroughStep | null;
    lastSolvedRecap: SolvedMoveRecap | null;
    explainFeedback: 'idle' | 'correct' | 'wrong';
    wrongAttempts: number;
    lastWrongComparison: TrainingMoveComparison | null;
    showEngineTruth: boolean;
    setShowEngineTruth: (next: boolean) => void;
    explainEngineAnalysis: PositionAnalysisResult | null;
    comboStreak: number;
    peakCombo: number;
    inFlowState: boolean;
    explainMissedPlies: Set<number>;
    explainBoardPosition: ChessPosition | null;
    explainBoardLastMove: { from: string; to: string } | null;
    explainBoardArrows: BoardArrow[];
    explainHintSquares: string[];
    explainHintArrow: { from: string; to: string } | null;
    handleExplainMove: (uci: string) => void;
    revealExplainMove: () => void;
    registerTrainingHit: (cleanFirstTry: boolean) => void;
    registerTrainingMiss: () => void;
    resetSessionStats: () => void;
}

export function useInteractiveExplain({
    lessonKey,
    walkthrough,
    explainIdx,
    isExplainMode,
    onAdvanceExplainIdx,
    onMissedStep,
}: UseInteractiveExplainOptions): UseInteractiveExplainResult {
    const [explainInteractionMode, setExplainInteractionModeState] =
        useState<ExplainInteractionMode>(loadExplainInteractionMode);
    const [solvedIndices, setSolvedIndices] = useState<Set<number>>(() => new Set());
    const [wrongAttempts, setWrongAttempts] = useState(0);
    const [lastWrongComparison, setLastWrongComparison] = useState<TrainingMoveComparison | null>(
        null
    );
    const [explainFeedback, setExplainFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
    const [showEngineTruth, setShowEngineTruth] = useState(false);
    const [isOpponentAutoReplying, setIsOpponentAutoReplying] = useState(false);
    const [lastSolvedRecap, setLastSolvedRecap] = useState<SolvedMoveRecap | null>(null);

    // Flow / Combo streak state shared across Explanations + Training + Boss
    const [comboStreak, setComboStreak] = useState(0);
    const [peakCombo, setPeakCombo] = useState(0);
    const [explainMissedPlies, setExplainMissedPlies] = useState<Set<number>>(() => new Set());

    const autoReplyTimerRef = useRef<number | null>(null);
    const skipResetIdxRef = useRef<number | null>(null);
    const comboStreakRef = useRef(0);

    const clearAutoReplyTimer = useCallback(() => {
        if (autoReplyTimerRef.current !== null) {
            window.clearTimeout(autoReplyTimerRef.current);
            autoReplyTimerRef.current = null;
        }
        setIsOpponentAutoReplying(false);
    }, []);

    useEffect(() => () => clearAutoReplyTimer(), [clearAutoReplyTimer]);

    const setExplainInteractionMode = useCallback(
        (next: ExplainInteractionMode) => {
            clearAutoReplyTimer();
            setExplainInteractionModeState(next);
            saveExplainInteractionMode(next);
            setWrongAttempts(0);
            setLastWrongComparison(null);
            setExplainFeedback('idle');
            setLastSolvedRecap(null);
        },
        [clearAutoReplyTimer]
    );

    // Reset per-lesson state whenever lesson changes
    useEffect(() => {
        clearAutoReplyTimer();
        setSolvedIndices(new Set());
        setWrongAttempts(0);
        setLastWrongComparison(null);
        setExplainFeedback('idle');
        setShowEngineTruth(false);
        setComboStreak(0);
        comboStreakRef.current = 0;
        setPeakCombo(0);
        setLastSolvedRecap(null);
        setExplainMissedPlies(new Set());
    }, [lessonKey, clearAutoReplyTimer]);

    // Reset per-step prompt state whenever the user navigates to another explain step manually
    useEffect(() => {
        if (skipResetIdxRef.current === explainIdx) {
            skipResetIdxRef.current = null;
            return;
        }
        clearAutoReplyTimer();
        setWrongAttempts(0);
        setLastWrongComparison(null);
        setExplainFeedback('idle');
        if (!isExplainMode) {
            setLastSolvedRecap(null);
        }
    }, [explainIdx, isExplainMode, clearAutoReplyTimer]);

    const currentStep = walkthrough[explainIdx] ?? null;
    const prevStep = explainIdx > 0 ? walkthrough[explainIdx - 1] : null;
    const nextStep = explainIdx + 1 < walkthrough.length ? walkthrough[explainIdx + 1] : null;

    const isExplainStepSolved = Boolean(
        !currentStep ||
            currentStep.isPlanStep ||
            !currentStep.isPlayerMove ||
            explainInteractionMode === 'read' ||
            solvedIndices.has(explainIdx)
    );

    const isAwaitingExplainMove = Boolean(
        isExplainMode &&
            currentStep &&
            !currentStep.isPlanStep &&
            currentStep.isPlayerMove &&
            explainInteractionMode === 'interactive' &&
            !solvedIndices.has(explainIdx)
    );

    // Allow continuous play: when sitting on an opponent reply (or solved move) and the next step
    // is an unsolved player move from the exact same board position, let the user play directly!
    const canPlayNextMoveDirectly = Boolean(
        isExplainMode &&
            explainInteractionMode === 'interactive' &&
            !isAwaitingExplainMove &&
            !isOpponentAutoReplying &&
            currentStep &&
            !currentStep.isPlanStep &&
            nextStep &&
            !nextStep.isPlanStep &&
            nextStep.isPlayerMove &&
            !solvedIndices.has(explainIdx + 1) &&
            normalizeFenPositionKey(currentStep.afterFen) ===
                normalizeFenPositionKey(nextStep.beforeFen)
    );

    const isBoardInteractiveInExplain = isAwaitingExplainMove || canPlayNextMoveDirectly;

    const nextPlayableStep = canPlayNextMoveDirectly ? nextStep : null;

    const awardComboHit = useCallback((cleanFirstTry: boolean) => {
        if (cleanFirstTry) {
            const next = comboStreakRef.current + 1;
            comboStreakRef.current = next;
            setComboStreak(next);
            setPeakCombo((peak) => Math.max(peak, next));
            playComboChime(next);
            return { nextStreak: next };
        }
        comboStreakRef.current = 0;
        setComboStreak(0);
        return { nextStreak: 0 };
    }, []);

    const registerTrainingHit = useCallback(
        (cleanFirstTry: boolean) => {
            awardComboHit(cleanFirstTry);
        },
        [awardComboHit]
    );

    const registerTrainingMiss = useCallback(() => {
        comboStreakRef.current = 0;
        setComboStreak(0);
    }, []);

    const resetSessionStats = useCallback(() => {
        comboStreakRef.current = 0;
        setComboStreak(0);
    }, []);

    const scheduleOpponentReplyIfApplicable = useCallback(
        (solvedIdx: number) => {
            clearAutoReplyTimer();
            const followingIdx = solvedIdx + 1;
            const followingStep = walkthrough[followingIdx];
            if (
                explainInteractionMode === 'interactive' &&
                onAdvanceExplainIdx &&
                followingStep &&
                !followingStep.isPlanStep &&
                !followingStep.isPlayerMove
            ) {
                setIsOpponentAutoReplying(true);
                autoReplyTimerRef.current = window.setTimeout(() => {
                    autoReplyTimerRef.current = null;
                    setIsOpponentAutoReplying(false);
                    setExplainFeedback('idle');
                    skipResetIdxRef.current = followingIdx;
                    onAdvanceExplainIdx(followingIdx);
                }, OPPONENT_AUTO_REPLY_MS);
            }
        },
        [clearAutoReplyTimer, explainInteractionMode, onAdvanceExplainIdx, walkthrough]
    );

    const handleExplainMove = useCallback(
        (uci: string) => {
            if (!isBoardInteractiveInExplain) return;

            const targetIdx = isAwaitingExplainMove ? explainIdx : explainIdx + 1;
            const targetStep = walkthrough[targetIdx];
            if (!targetStep || targetStep.isPlanStep || !targetStep.isPlayerMove) return;

            const beforePos = parseFen(targetStep.beforeFen);
            const nextPos = applyUciMove(beforePos, uci);
            if (!nextPos) return;

            const played = uci.slice(0, 4).toLowerCase();
            const expected = targetStep.uci.slice(0, 4).toLowerCase();
            const isJumpingAhead = targetIdx !== explainIdx;

            if (played === expected) {
                const wasClean = isJumpingAhead ? true : wrongAttempts === 0;
                setSolvedIndices((prev) => {
                    const next = new Set(prev);
                    next.add(targetIdx);
                    return next;
                });
                setWrongAttempts(0);
                setLastWrongComparison(null);
                setExplainFeedback('correct');

                const { nextStreak } = awardComboHit(wasClean);
                setLastSolvedRecap({
                    step: targetStep,
                    inFlowState: isFlowStateActive(nextStreak),
                });

                if (isJumpingAhead && onAdvanceExplainIdx) {
                    skipResetIdxRef.current = targetIdx;
                    onAdvanceExplainIdx(targetIdx);
                }

                // Auto-play the opponent's reply so the learner can keep playing uninterrupted!
                scheduleOpponentReplyIfApplicable(targetIdx);
                return;
            }

            // Wrong move -> evaluate why it fails, reset combo, and show progressive hint on targetStep
            const comparison = compareTrainingMove({
                position: beforePos,
                playedUci: uci,
                recommendedUci: targetStep.uci,
                recommendedSan: targetStep.san,
                recommendedEval: targetStep.evaluation,
            });
            playChessSound('illegal');
            setWrongAttempts((prev) => (isJumpingAhead ? 1 : prev + 1));
            setLastWrongComparison(comparison);
            setExplainFeedback('wrong');
            comboStreakRef.current = 0;
            setComboStreak(0);
            setLastSolvedRecap(null);
            setExplainMissedPlies((prev) => {
                const next = new Set(prev);
                next.add(targetStep.plyIndex);
                return next;
            });
            onMissedStep?.(targetStep);

            if (isJumpingAhead && onAdvanceExplainIdx) {
                skipResetIdxRef.current = targetIdx;
                onAdvanceExplainIdx(targetIdx);
            }
        },
        [
            isBoardInteractiveInExplain,
            isAwaitingExplainMove,
            explainIdx,
            walkthrough,
            wrongAttempts,
            awardComboHit,
            onAdvanceExplainIdx,
            scheduleOpponentReplyIfApplicable,
            onMissedStep,
        ]
    );

    const revealExplainMove = useCallback(() => {
        if (!currentStep) return;
        setSolvedIndices((prev) => {
            const next = new Set(prev);
            next.add(explainIdx);
            return next;
        });
        setLastWrongComparison(null);
        setExplainFeedback('idle');
        comboStreakRef.current = 0;
        setComboStreak(0);
        setLastSolvedRecap(null);
        setExplainMissedPlies((prev) => {
            const next = new Set(prev);
            next.add(currentStep.plyIndex);
            return next;
        });
        onMissedStep?.(currentStep);
        scheduleOpponentReplyIfApplicable(explainIdx);
    }, [currentStep, explainIdx, onMissedStep, scheduleOpponentReplyIfApplicable]);

    const explainBoardPosition = useMemo(() => {
        if (!currentStep) return null;
        return parseFen(isAwaitingExplainMove ? currentStep.beforeFen : currentStep.afterFen);
    }, [currentStep, isAwaitingExplainMove]);

    const explainBoardLastMove = useMemo(() => {
        if (!currentStep || currentStep.isPlanStep) return null;
        if (isAwaitingExplainMove) {
            if (prevStep && !prevStep.isPlanStep && prevStep.from && prevStep.to) {
                return { from: prevStep.from, to: prevStep.to };
            }
            return null;
        }
        if (!currentStep.from || !currentStep.to) return null;
        return { from: currentStep.from, to: currentStep.to };
    }, [currentStep, prevStep, isAwaitingExplainMove]);

    const explainEngineAnalysis = useMemo<PositionAnalysisResult | null>(() => {
        if (!isExplainMode || !showEngineTruth || !currentStep || !isExplainStepSolved) {
            return null;
        }
        const pos = parseFen(currentStep.isPlanStep ? currentStep.afterFen : currentStep.beforeFen);
        const upcomingSans = walkthrough
            .slice(explainIdx + 1, explainIdx + 7)
            .filter((w) => !w.isPlanStep)
            .map((w) => w.san);

        return analyzePositionTopLines({
            position: pos,
            recommendedUci: currentStep.isPlanStep ? undefined : currentStep.uci,
            recommendedSan: currentStep.isPlanStep ? undefined : currentStep.san,
            recommendedEval: currentStep.evaluation,
            upcomingSans,
        });
    }, [isExplainMode, showEngineTruth, currentStep, isExplainStepSolved, walkthrough, explainIdx]);

    const explainBoardArrows = useMemo<BoardArrow[]>(() => {
        if (!currentStep) return [];
        if (isAwaitingExplainMove) {
            const arrows: BoardArrow[] = [];
            if (lastWrongComparison) {
                arrows.push({
                    from: lastWrongComparison.playedFrom,
                    to: lastWrongComparison.playedTo,
                    color: 'red',
                });
            }
            if (currentStep.from && currentStep.to) {
                arrows.push({
                    from: currentStep.from,
                    to: currentStep.to,
                    color: 'green',
                });
            }
            return arrows;
        }
        if (showEngineTruth && explainEngineAnalysis) {
            return explainEngineAnalysis.lines.slice(0, 3).map((line, i) => ({
                from: line.from,
                to: line.to,
                color: i === 0 ? 'green' : 'blue',
            }));
        }
        if (canPlayNextMoveDirectly && nextPlayableStep?.from && nextPlayableStep?.to) {
            const contextArrows: BoardArrow[] = currentStep.arrows
                .filter(
                    (a) => !(a.from === nextPlayableStep.from && a.to === nextPlayableStep.to)
                )
                .map((a) => ({
                    ...a,
                    color: a.color === 'green' ? 'orange' : a.color,
                }));
            return [
                ...contextArrows,
                {
                    from: nextPlayableStep.from,
                    to: nextPlayableStep.to,
                    color: 'green',
                },
            ];
        }
        return currentStep.arrows;
    }, [
        currentStep,
        isAwaitingExplainMove,
        lastWrongComparison,
        showEngineTruth,
        explainEngineAnalysis,
        canPlayNextMoveDirectly,
        nextPlayableStep,
    ]);

    const explainHintSquares = useMemo<string[]>(() => {
        if (!isAwaitingExplainMove || !currentStep) return [];
        if (wrongAttempts >= 2 && currentStep.from) {
            return [currentStep.from];
        }
        return [];
    }, [isAwaitingExplainMove, currentStep, wrongAttempts]);

    const explainHintArrow = useMemo(() => null, []);

    return {
        explainInteractionMode,
        setExplainInteractionMode,
        isAwaitingExplainMove,
        canPlayNextMoveDirectly,
        isBoardInteractiveInExplain,
        isOpponentAutoReplying,
        isExplainStepSolved,
        nextPlayableStep,
        lastSolvedRecap,
        explainFeedback,
        wrongAttempts,
        lastWrongComparison,
        showEngineTruth,
        setShowEngineTruth,
        explainEngineAnalysis,
        comboStreak,
        peakCombo,
        inFlowState: isFlowStateActive(comboStreak),
        explainMissedPlies,
        explainBoardPosition,
        explainBoardLastMove,
        explainBoardArrows,
        explainHintSquares,
        explainHintArrow,
        handleExplainMove,
        revealExplainMove,
        registerTrainingHit,
        registerTrainingMiss,
        resetSessionStats,
    };
}
