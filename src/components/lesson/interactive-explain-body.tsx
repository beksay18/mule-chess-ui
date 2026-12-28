import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import PsychologyOutlinedIcon from '@mui/icons-material/PsychologyOutlined';
import TouchAppRoundedIcon from '@mui/icons-material/TouchAppRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';

import type { PieceColor } from 'src/utils/chess-engine';
import type { ExplainInteractionMode } from 'src/utils/combo-xp';
import type {
    WalkthroughStep,
    TrainingMoveComparison,
    PositionAnalysisResult,
} from 'src/utils/opening-explanations';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const PLAN_GREEN = '#46c61c';
const LOSS_RED = '#dc2626';

export interface ComboBadgeProps {
    comboStreak: number;
    inFlowState: boolean;
}

export function ComboFlowPill({
    comboStreak,
    inFlowState,
}: ComboBadgeProps) {
    if (comboStreak < 2) return null;

    return (
        <Chip
            size="small"
            icon={
                <BoltRoundedIcon
                    sx={{
                        fontSize: '15px !important',
                        color: `${inFlowState ? '#ffffff' : AMBER_XP} !important`,
                    }}
                />
            }
            label={inFlowState ? `Flow State · ${comboStreak}` : `${comboStreak} Streak`}
            sx={{
                height: 24,
                fontWeight: 800,
                fontSize: '0.7rem',
                bgcolor: inFlowState ? ACCENT_ORANGE : alpha(AMBER_XP, 0.14),
                color: inFlowState ? '#ffffff' : '#b45309',
                border: inFlowState
                    ? `1px solid ${ACCENT_ORANGE}`
                    : `1px solid ${alpha(AMBER_XP, 0.32)}`,
                boxShadow: inFlowState
                    ? `0 4px 12px -2px ${alpha(ACCENT_ORANGE, 0.45)}`
                    : 'none',
            }}
        />
    );
}

export interface InteractiveExplainModeSwitchProps {
    value: ExplainInteractionMode;
    onChange: (next: ExplainInteractionMode) => void;
}

export function InteractiveExplainModeSwitch({
    value,
    onChange,
}: InteractiveExplainModeSwitchProps) {
    return (
        <Stack
            direction="row"
            spacing={0.35}
            sx={{
                p: 0.3,
                borderRadius: 999,
                bgcolor: 'background.neutral',
                border: '1px solid var(--palette-divider)',
            }}
        >
            <Box
                component="button"
                type="button"
                onClick={() => onChange('interactive')}
                sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.45,
                    px: 1.1,
                    py: 0.35,
                    border: 'none',
                    borderRadius: 999,
                    cursor: 'pointer',
                    fontSize: '0.71rem',
                    fontWeight: 800,
                    bgcolor: value === 'interactive' ? 'background.paper' : 'transparent',
                    color: value === 'interactive' ? ACCENT_ORANGE : 'text.secondary',
                    boxShadow:
                        value === 'interactive' ? '0 1px 3px rgba(15, 23, 42, 0.08)' : 'none',
                }}
            >
                <TouchAppRoundedIcon sx={{ fontSize: 13 }} />
                Play Move
            </Box>
            <Box
                component="button"
                type="button"
                onClick={() => onChange('read')}
                sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.45,
                    px: 1.1,
                    py: 0.35,
                    border: 'none',
                    borderRadius: 999,
                    cursor: 'pointer',
                    fontSize: '0.71rem',
                    fontWeight: 800,
                    bgcolor: value === 'read' ? 'background.paper' : 'transparent',
                    color: value === 'read' ? BRAND_BLUE : 'text.secondary',
                    boxShadow: value === 'read' ? '0 1px 3px rgba(15, 23, 42, 0.08)' : 'none',
                }}
            >
                <AutoStoriesOutlinedIcon sx={{ fontSize: 13 }} />
                Read
            </Box>
        </Stack>
    );
}

export interface InteractiveExplainPromptCardProps {
    color: PieceColor;
    step: WalkthroughStep;
    wrongAttempts: number;
    lastWrongComparison: TrainingMoveComparison | null;
    onRevealMove: () => void;
}

export function InteractiveExplainPromptCard({
    color,
    step,
    wrongAttempts,
    lastWrongComparison,
    onRevealMove,
}: InteractiveExplainPromptCardProps) {
    const sideLabel = color === 'w' ? 'White' : 'Black';
    const moveNotation = `${step.moveNumber}${step.moverColor === 'w' ? '.' : '...'} ${step.san}`;

    return (
        <Box sx={{ mb: 2.5 }}>
            <Box
                sx={{
                    p: 2,
                    borderRadius: 2.5,
                    bgcolor: alpha(SUCCESS_GREEN, 0.06),
                    border: `1.5px solid ${alpha(SUCCESS_GREEN, 0.3)}`,
                    mb: 1.5,
                }}
            >
                <Stack direction="row" spacing={1} alignItems="center" mb={0.75}>
                    <TouchAppRoundedIcon sx={{ fontSize: 18, color: SUCCESS_GREEN }} />
                    <Typography
                        variant="caption"
                        sx={{
                            fontWeight: 800,
                            color: SUCCESS_GREEN,
                            letterSpacing: '0.05em',
                            textTransform: 'uppercase',
                        }}
                    >
                        Guided Move · Move {step.moveNumber}
                    </Typography>
                </Stack>
                <Typography
                    sx={{
                        color: 'text.primary',
                        fontSize: '1.08rem',
                        fontWeight: 800,
                        lineHeight: 1.45,
                        mb: 0.5,
                    }}
                >
                    Play the move indicated by the green arrow
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.5 }}>
                    Play {sideLabel}&apos;s move (
                    <Box
                        component="span"
                        sx={{
                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                            fontWeight: 800,
                            color: 'text.primary',
                        }}
                    >
                        {moveNotation}
                    </Box>
                    ) on the board to unlock the explanation and build your combo streak.
                </Typography>
            </Box>

            {lastWrongComparison && (
                <Box
                    sx={{
                        p: 1.6,
                        borderRadius: 2.25,
                        bgcolor:
                            lastWrongComparison.quality === 'mistake'
                                ? alpha(LOSS_RED, 0.06)
                                : alpha(AMBER_XP, 0.08),
                        border: `1px solid ${
                            lastWrongComparison.quality === 'mistake'
                                ? alpha(LOSS_RED, 0.28)
                                : alpha(AMBER_XP, 0.34)
                        }`,
                        mb: 1.5,
                    }}
                >
                    <Stack direction="row" spacing={0.9} alignItems="flex-start">
                        <WarningAmberRoundedIcon
                            sx={{
                                fontSize: 18,
                                color:
                                    lastWrongComparison.quality === 'mistake'
                                        ? LOSS_RED
                                        : AMBER_XP,
                                mt: 0.15,
                                flexShrink: 0,
                            }}
                        />
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                            <Typography
                                variant="body2"
                                sx={{ fontWeight: 700, color: 'text.primary', lineHeight: 1.45 }}
                            >
                                <Box
                                    component="span"
                                    sx={{
                                        fontFamily:
                                            'ui-monospace, SFMono-Regular, Menlo, monospace',
                                        color:
                                            lastWrongComparison.quality === 'mistake'
                                                ? LOSS_RED
                                                : '#b45309',
                                    }}
                                >
                                    {lastWrongComparison.playedSan}
                                </Box>{' '}
                                {lastWrongComparison.quality === 'good'
                                    ? `is playable (${lastWrongComparison.yourEval}), but there is a stronger plan move (${lastWrongComparison.engineEval}).`
                                    : lastWrongComparison.quality === 'mistake'
                                      ? `gives up the initiative (${lastWrongComparison.yourEval} vs ${lastWrongComparison.engineEval}). Try again!`
                                      : `is slightly inaccurate (${lastWrongComparison.yourEval} vs ${lastWrongComparison.engineEval}). Look for a sharper move.`}
                            </Typography>
                            <Typography
                                variant="caption"
                                sx={{
                                    display: 'block',
                                    color: 'text.secondary',
                                    mt: 0.6,
                                    fontWeight: 600,
                                }}
                            >
                                Hint: {step.hint}
                                {wrongAttempts >= 2 &&
                                    ` (Look at the piece on ${step.from.toUpperCase()}.)`}
                            </Typography>
                        </Box>
                    </Stack>
                </Box>
            )}

            <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                    {wrongAttempts === 0
                        ? 'Drag or tap the piece shown by the green arrow'
                        : wrongAttempts === 1
                          ? 'Follow the green arrow on the board — try again!'
                          : 'Piece highlighted — follow the green arrow'}
                </Typography>
                <Button
                    size="small"
                    startIcon={<PlayArrowRoundedIcon sx={{ fontSize: 16 }} />}
                    onClick={onRevealMove}
                    sx={{
                        textTransform: 'none',
                        fontWeight: 700,
                        fontSize: '0.76rem',
                        color: 'text.secondary',
                        '&:hover': { color: ACCENT_ORANGE },
                    }}
                >
                    Play for me
                </Button>
            </Stack>
        </Box>
    );
}

export interface HumanVsEngineToggleProps {
    step: WalkthroughStep;
    showEngineTruth: boolean;
    onToggle: (next: boolean) => void;
    engineAnalysis: PositionAnalysisResult | null;
    justSolved?: boolean;
    inFlowState?: boolean;
    isOpponentAutoReplying?: boolean;
    nextPlayableStep?: WalkthroughStep | null;
    lastSolvedRecap?: { step: WalkthroughStep; inFlowState: boolean } | null;
}

export function HumanVsEngineSection({
    step,
    showEngineTruth,
    onToggle,
    engineAnalysis,
    justSolved,
    inFlowState,
    isOpponentAutoReplying,
    nextPlayableStep,
    lastSolvedRecap,
}: HumanVsEngineToggleProps) {
    const showSolvedRecapBanner = Boolean(
        (justSolved && step.isPlayerMove) ||
            (!step.isPlayerMove && !step.isPlanStep && lastSolvedRecap)
    );
    const recapStep = justSolved && step.isPlayerMove ? step : lastSolvedRecap?.step;
    const recapFlow = justSolved && step.isPlayerMove ? inFlowState : lastSolvedRecap?.inFlowState;

    return (
        <Box sx={{ mb: 2 }}>
            {showSolvedRecapBanner && recapStep && (
                <Box
                    sx={{
                        px: 1.4,
                        py: 0.75,
                        mb: 1.25,
                        borderRadius: 2,
                        bgcolor: alpha(SUCCESS_GREEN, 0.09),
                        border: `1px solid ${alpha(SUCCESS_GREEN, 0.28)}`,
                    }}
                >
                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                        <Stack direction="row" spacing={0.7} alignItems="center" sx={{ minWidth: 0 }}>
                            <CheckCircleRoundedIcon sx={{ fontSize: 16, color: SUCCESS_GREEN, flexShrink: 0 }} />
                            <Typography
                                variant="caption"
                                noWrap
                                sx={{ fontWeight: 800, color: SUCCESS_GREEN }}
                            >
                                Spot on! {recapStep.moveNumber}
                                {recapStep.moverColor === 'w' ? '.' : '...'} {recapStep.san}
                                {isOpponentAutoReplying ? ' · Opponent replying…' : ''}
                            </Typography>
                        </Stack>
                        {recapFlow && (
                            <Chip
                                size="small"
                                label="Flow State!"
                                sx={{
                                    height: 20,
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    bgcolor: ACCENT_ORANGE,
                                    color: '#ffffff',
                                    flexShrink: 0,
                                }}
                            />
                        )}
                    </Stack>
                </Box>
            )}

            {!step.isPlanStep && (
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ mb: 1.25 }}
                >
                    <Stack
                        direction="row"
                        spacing={0.4}
                        sx={{
                            p: 0.3,
                            borderRadius: 1.75,
                            bgcolor: 'background.neutral',
                            border: '1px solid var(--palette-divider)',
                        }}
                    >
                        <Box
                            component="button"
                            type="button"
                            onClick={() => onToggle(false)}
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.45,
                                px: 1.1,
                                py: 0.35,
                                border: 'none',
                                borderRadius: 1.35,
                                cursor: 'pointer',
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                bgcolor: !showEngineTruth ? 'background.paper' : 'transparent',
                                color: !showEngineTruth ? 'text.primary' : 'text.secondary',
                                boxShadow: !showEngineTruth
                                    ? '0 1px 3px rgba(15, 23, 42, 0.08)'
                                    : 'none',
                            }}
                        >
                            <LightbulbOutlinedIcon sx={{ fontSize: 14 }} />
                            Human Plan
                        </Box>
                        <Box
                            component="button"
                            type="button"
                            onClick={() => onToggle(true)}
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.45,
                                px: 1.1,
                                py: 0.35,
                                border: 'none',
                                borderRadius: 1.35,
                                cursor: 'pointer',
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                bgcolor: showEngineTruth ? 'background.paper' : 'transparent',
                                color: showEngineTruth ? BRAND_BLUE : 'text.secondary',
                                boxShadow: showEngineTruth
                                    ? '0 1px 3px rgba(15, 23, 42, 0.08)'
                                    : 'none',
                            }}
                        >
                            <PsychologyOutlinedIcon sx={{ fontSize: 14 }} />
                            Engine Truth
                        </Box>
                    </Stack>
                </Stack>
            )}

            {step.isPlanStep ? (
                <Box
                    sx={{
                        px: 2.5,
                        py: step.planHeading ? 2 : 2.25,
                        borderRadius: 2.5,
                        bgcolor: PLAN_GREEN,
                        color: '#ffffff',
                        boxShadow: `0 8px 22px -6px ${alpha(PLAN_GREEN, 0.5)}`,
                        textAlign: step.planHeading ? 'center' : 'left',
                    }}
                >
                    <Typography
                        sx={{
                            color: '#ffffff',
                            fontSize: step.planHeading ? '1.2rem' : '1.04rem',
                            fontWeight: step.planHeading ? 800 : 600,
                            lineHeight: 1.65,
                        }}
                    >
                        {step.explanation}
                    </Typography>
                </Box>
            ) : showEngineTruth && engineAnalysis ? (
                <Box
                    sx={{
                        p: 1.75,
                        borderRadius: 2.25,
                        bgcolor: 'background.neutral',
                        border: '1px solid var(--palette-divider)',
                    }}
                >
                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        mb={0.9}
                    >
                        <Typography
                            variant="subtitle2"
                            sx={{
                                fontWeight: 800,
                                color: 'text.primary',
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                            }}
                        >
                            {engineAnalysis.evalText}
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                            {engineAnalysis.verdict}
                        </Typography>
                    </Stack>

                    <Box
                        sx={{
                            position: 'relative',
                            height: 8,
                            borderRadius: 999,
                            bgcolor: '#1e293b',
                            overflow: 'hidden',
                            border: '1px solid var(--palette-divider)',
                            mb: 1.5,
                        }}
                    >
                        <Box
                            sx={{
                                width: `${engineAnalysis.whiteBarPct}%`,
                                height: '100%',
                                bgcolor: 'background.neutral',
                                transition: 'width 0.25s ease',
                            }}
                        />
                    </Box>

                    <Stack spacing={0.75}>
                        {engineAnalysis.lines.slice(0, 3).map((line, i) => (
                            <Stack
                                key={`${line.rank}-${line.uci}`}
                                direction="row"
                                alignItems="center"
                                spacing={1}
                                sx={{
                                    px: 1.1,
                                    py: 0.7,
                                    borderRadius: 1.5,
                                    bgcolor: i === 0 ? alpha('#22c55e', 0.08) : 'background.paper',
                                    border: '1px solid',
                                    borderColor: i === 0 ? alpha('#22c55e', 0.35) : 'divider',
                                }}
                            >
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 800,
                                        color: i === 0 ? '#15803d' : 'text.secondary',
                                        width: 14,
                                    }}
                                >
                                    {line.rank}.
                                </Typography>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 800,
                                        color: 'text.primary',
                                        fontFamily:
                                            'ui-monospace, SFMono-Regular, Menlo, monospace',
                                        minWidth: 40,
                                    }}
                                >
                                    {line.san}
                                </Typography>
                                <Typography
                                    variant="caption"
                                    noWrap
                                    sx={{
                                        color: 'text.secondary',
                                        fontFamily:
                                            'ui-monospace, SFMono-Regular, Menlo, monospace',
                                        flex: 1,
                                    }}
                                >
                                    {line.pv}
                                </Typography>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 800,
                                        color: i === 0 ? '#15803d' : 'text.secondary',
                                        fontFamily:
                                            'ui-monospace, SFMono-Regular, Menlo, monospace',
                                    }}
                                >
                                    {line.evalText}
                                </Typography>
                            </Stack>
                        ))}
                    </Stack>
                </Box>
            ) : (
                <Typography
                    sx={{
                        color: 'text.primary',
                        fontSize: '1.08rem',
                        fontWeight: 500,
                        lineHeight: 1.72,
                    }}
                >
                    {step.explanation}
                </Typography>
            )}

            {nextPlayableStep && !isOpponentAutoReplying && (
                <Stack
                    direction="row"
                    spacing={0.85}
                    alignItems="center"
                    sx={{
                        mt: 1.6,
                        px: 1.4,
                        py: 0.85,
                        borderRadius: 2,
                        bgcolor: alpha(SUCCESS_GREEN, 0.08),
                        border: `1px dashed ${alpha(SUCCESS_GREEN, 0.45)}`,
                    }}
                >
                    <TouchAppRoundedIcon sx={{ fontSize: 16, color: SUCCESS_GREEN, flexShrink: 0 }} />
                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#065f46' }}>
                        Your turn — play the move indicated by the green arrow (
                        {nextPlayableStep.moveNumber}
                        {nextPlayableStep.moverColor === 'w' ? '.' : '...'} {nextPlayableStep.san})
                        to keep going!
                    </Typography>
                </Stack>
            )}
        </Box>
    );
}
