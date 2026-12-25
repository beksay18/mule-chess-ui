import { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';

import { getCurrentUser } from 'src/api';
import { useRouter } from 'src/routes/hooks';
import type { WeaknessInsight, PlayerAnalysisSummary } from 'src/utils/chess-analysis';

import { MuleMentorMascot } from './mule-mentor-mascot';

const BRAND_BLUE = '#175195';
const DEEP_NAVY = '#0f2847';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';

const fadeSlide = keyframes`
    0% { opacity: 0; transform: translateY(4px); }
    100% { opacity: 1; transform: translateY(0); }
`;

// Auto-rotate weaker sides every 10 seconds
const WEAKNESS_ROTATE_MS = 10000;

function buildActionPlan(insight: WeaknessInsight): {
    steps: string[];
    ctaLabel: string;
    ctaPath: string;
} {
    // Check if insight belongs to a specific opening from its id ("weak-white-French Defense")
    if (insight.id.startsWith('weak-white-') || insight.id.startsWith('weak-black-')) {
        const color = insight.id.startsWith('weak-white-') ? 'w' : 'b';
        const openingName = insight.id.replace(/^weak-(white|black)-/, '');
        const colorWord = color === 'w' ? 'White' : 'Black';
        return {
            steps: [
                `Open your ${openingName} (${colorWord}) course and run the Starter lessons built from your recent games.`,
                `Review the Weak Lines tab to spot the exact move where you lost the initiative.`,
                `Play 2 focused games applying the corrected first 6 moves.`,
            ],
            ctaLabel: `Train ${openingName} (${colorWord})`,
            ctaPath: `/openings/${color}/${encodeURIComponent(openingName)}`,
        };
    }

    if (insight.category === 'phase') {
        if (insight.id.includes('Short')) {
            return {
                steps: [
                    'Slow down on moves 5–15 and scan for hanging pieces, forks, and pins before every move.',
                    'Castle early to avoid quick king-safety disasters.',
                    'Complete The Fork & The Pin drills in Learn Chess Practice.',
                ],
                ctaLabel: 'Practice Tactics Now',
                ctaPath: '/foundations?tab=practice',
            };
        }
        if (insight.id.includes('Endgame')) {
            return {
                steps: [
                    'Activate your king immediately once queens leave the board.',
                    'Push passed pawns with king support instead of trading blindly.',
                    'Drill Rook & Pawn Endgames in the Endgame section.',
                ],
                ctaLabel: 'Train Endgames',
                ctaPath: '/endgame',
            };
        }
        return {
            steps: [
                'Before every middlegame move, check all Checks, Captures, and Threats (CCT).',
                'Improve your least-active piece toward the center.',
                'Drill your weakest Middlegame themes in the Middlegame section.',
            ],
            ctaLabel: 'Train Middlegame',
            ctaPath: '/middlegame',
        };
    }

    if (insight.category === 'clock') {
        return {
            steps: [
                'Switch to a time control with increment (like 10+5 or 5+3) to avoid flagging winning positions.',
                'Memorize the first 6 moves of your top openings so you save clock time early.',
                'Review your last timeout loss to see which move drained your clock.',
            ],
            ctaLabel: 'Sharpen Top Openings',
            ctaPath: '/openings?color=w',
        };
    }

    if (insight.category === 'color') {
        const targetColor = insight.actionTab === 'openings-b' ? 'b' : 'w';
        const colorWord = targetColor === 'w' ? 'White' : 'Black';
        return {
            steps: [
                `Inspect your ${colorWord} Openings sorted by "Weakest First" to find the biggest rating leak.`,
                `Pick one reliable ${colorWord} response and drill its Starter & Beginner positions.`,
                `Track your ${colorWord} win rate over your next 10 Chess.com games.`,
            ],
            ctaLabel: `Fix ${colorWord} Openings`,
            ctaPath: `/openings?color=${targetColor}`,
        };
    }

    return {
        steps: [
            'Review your weakest opening line and tighten your first 6 moves.',
            'Warm up with 3 tactical drills in Practice before rated games.',
            'Review your most recent loss to spot one repeatable takeaway.',
        ],
        ctaLabel: insight.actionTab === 'foundations' ? 'Go to Learn Chess' : 'Explore Openings',
        ctaPath: insight.actionTab === 'foundations' ? '/foundations?tab=practice' : '/openings',
    };
}

type MuleMentorCardProps = {
    analysis: PlayerAnalysisSummary;
};

export function MuleMentorCard({ analysis }: MuleMentorCardProps) {
    const router = useRouter();
    const user = getCurrentUser();
    const firstName = user?.person?.firstName?.trim() || 'Player';

    const [selectedIdx, setSelectedIdx] = useState(0);
    const [timerNonce, setTimerNonce] = useState(0);

    const weaknesses = analysis.weaknesses;
    const totalWeaknesses = weaknesses.length;
    const safeSelectedIdx = Math.min(selectedIdx, Math.max(0, totalWeaknesses - 1));
    const activeInsight = weaknesses[safeSelectedIdx];

    // Automatically switch to the next weaker side every 10 seconds
    useEffect(() => {
        if (totalWeaknesses <= 1) return undefined;
        const id = window.setInterval(() => {
            setSelectedIdx((prev) => (prev + 1) % totalWeaknesses);
        }, WEAKNESS_ROTATE_MS);
        return () => window.clearInterval(id);
    }, [totalWeaknesses, timerNonce]);

    const handleSelectWeakness = (idx: number) => {
        setSelectedIdx(idx);
        setTimerNonce((n) => n + 1);
    };

    if (!activeInsight) return null;

    const actionPlan = buildActionPlan(activeInsight);
    const isHigh = activeInsight.severity === 'high';
    const isMedium = activeInsight.severity === 'medium';
    const severityColor = isHigh ? LOSS_RED : isMedium ? ACCENT_ORANGE : BRAND_BLUE;
    const severityBg = isHigh ? '#fef2f2' : isMedium ? '#fff7ed' : '#eff6ff';
    const severityBorder = isHigh ? '#fecaca' : isMedium ? '#fed7aa' : '#bfdbfe';

    return (
        <Paper
            elevation={0}
            sx={{
                borderRadius: 3.5,
                overflow: 'hidden',
                bgcolor: 'background.paper',
                border: '1px solid var(--palette-divider)',
                boxShadow: '0 8px 28px -10px rgba(15, 23, 42, 0.08)',
            }}
        >
            {/* Top Mentor Hero Band */}
            <Box
                sx={{
                    background: `linear-gradient(135deg, ${DEEP_NAVY} 0%, ${BRAND_BLUE} 100%)`,
                    px: { xs: 2.25, sm: 3 },
                    pt: { xs: 2.5, sm: 3 },
                    pb: { xs: 2.5, sm: 2.75 },
                    color: '#ffffff',
                    position: 'relative',
                    overflow: 'hidden',
                }}
            >
                {/* Subtle Checkerboard Watermark */}
                <Box
                    aria-hidden="true"
                    sx={{
                        position: 'absolute',
                        inset: 0,
                        opacity: 0.07,
                        backgroundImage:
                            'linear-gradient(45deg, #ffffff 25%, transparent 25%), linear-gradient(-45deg, #ffffff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ffffff 75%), linear-gradient(-45deg, transparent 75%, #ffffff 75%)',
                        backgroundSize: '30px 30px',
                        backgroundPosition: '0 0, 0 15px, 15px -15px, -15px 0',
                        maskImage:
                            'radial-gradient(circle at 92% 20%, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 55%)',
                        WebkitMaskImage:
                            'radial-gradient(circle at 92% 20%, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 55%)',
                        pointerEvents: 'none',
                    }}
                />

                <Box
                    sx={{
                        position: 'relative',
                        zIndex: 1,
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: '156px minmax(0, 1fr)' },
                        gap: { xs: 2, sm: 2.75 },
                        alignItems: 'center',
                    }}
                >
                    {/* Mascot Figure (Faces Right, Uses Wooden Stick to Present Active Weakness, No Circle Background) */}
                    <Stack alignItems="center" spacing={0.75}>
                        <MuleMentorMascot
                            variant="full"
                            facing="right"
                            pointStep={safeSelectedIdx}
                            greetKey={`${activeInsight.id}-${timerNonce}`}
                            width={{ xs: 132, sm: 162 }}
                            height={{ xs: 172, sm: 212 }}
                        />
                        <Chip
                            size="small"
                            label="Mule Chess Mentor"
                            sx={{
                                height: 22,
                                fontSize: '0.68rem',
                                fontWeight: 800,
                                letterSpacing: '0.03em',
                                bgcolor: alpha('#ffffff', 0.16),
                                color: '#fef3c7',
                                border: `1px solid ${alpha('#fbbf24', 0.35)}`,
                            }}
                        />
                    </Stack>

                    {/* Mentor Speech Bubble */}
                    <Box
                        key={activeInsight.id}
                        sx={{
                            position: 'relative',
                            minWidth: 0,
                            p: { xs: 2, sm: 2.5 },
                            borderRadius: 3,
                            bgcolor: 'background.paper',
                            color: 'text.primary',
                            boxShadow: '0 14px 32px -12px rgba(0, 0, 0, 0.3)',
                            animation: `${fadeSlide} 200ms ease`,
                            // Speech tail on desktop
                            '&::before': {
                                content: '""',
                                display: { xs: 'none', sm: 'block' },
                                position: 'absolute',
                                left: -8,
                                top: 38,
                                width: 16,
                                height: 16,
                                bgcolor: 'background.paper',
                                transform: 'rotate(45deg)',
                                borderRadius: '2px',
                            },
                        }}
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            spacing={1}
                            flexWrap="wrap"
                            useFlexGap
                            mb={1}
                        >
                            <Typography
                                variant="caption"
                                sx={{ fontWeight: 800, color: BRAND_BLUE }}
                            >
                                Hey {firstName}, here&apos;s what I spotted in your last{' '}
                                {analysis.totalGames} games:
                            </Typography>

                            <Chip
                                size="small"
                                icon={
                                    isHigh ? (
                                        <TrendingDownRoundedIcon
                                            sx={{
                                                fontSize: '14px !important',
                                                color: `${severityColor} !important`,
                                            }}
                                        />
                                    ) : (
                                        <WarningAmberRoundedIcon
                                            sx={{
                                                fontSize: '14px !important',
                                                color: `${severityColor} !important`,
                                            }}
                                        />
                                    )
                                }
                                label={activeInsight.metricLabel}
                                sx={{
                                    height: 22,
                                    fontWeight: 800,
                                    fontSize: '0.68rem',
                                    bgcolor: severityBg,
                                    color: severityColor,
                                    border: `1px solid ${severityBorder}`,
                                }}
                            />
                        </Stack>

                        <Typography
                            variant="h6"
                            sx={{
                                fontWeight: 800,
                                color: 'text.primary',
                                lineHeight: 1.25,
                                mb: 0.6,
                            }}
                        >
                            {activeInsight.title}
                        </Typography>

                        <Typography
                            variant="body2"
                            sx={{ color: 'text.secondary', lineHeight: 1.55, mb: 1.75 }}
                        >
                            &ldquo;{activeInsight.summary} {activeInsight.recommendation}&rdquo;
                        </Typography>

                        {/* Actionable Step-by-Step Mentor Advice (all steps visible immediately) */}
                        <Box
                            sx={{
                                p: 1.5,
                                borderRadius: 2,
                                bgcolor: 'background.neutral',
                                border: '1px solid var(--palette-divider)',
                                mb: 1.75,
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{
                                    fontWeight: 800,
                                    color: 'text.secondary',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.06em',
                                    display: 'block',
                                    mb: 0.85,
                                }}
                            >
                                What You Should Do
                            </Typography>
                            <Stack spacing={0.7}>
                                {actionPlan.steps.map((step, i) => (
                                    <Stack
                                        key={i}
                                        direction="row"
                                        spacing={0.85}
                                        alignItems="flex-start"
                                    >
                                        <CheckCircleOutlineRoundedIcon
                                            sx={{
                                                fontSize: 16,
                                                color: SUCCESS_GREEN,
                                                mt: '2px',
                                                flexShrink: 0,
                                            }}
                                        />
                                        <Typography
                                            variant="caption"
                                            sx={{ color: 'text.secondary', lineHeight: 1.45, fontWeight: 500 }}
                                        >
                                            {step}
                                        </Typography>
                                    </Stack>
                                ))}
                            </Stack>
                        </Box>

                        <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            alignItems={{ xs: 'stretch', sm: 'center' }}
                            justifyContent="space-between"
                            spacing={1.25}
                        >
                            <Button
                                variant="contained"
                                size="small"
                                endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
                                onClick={() => router.push(actionPlan.ctaPath)}
                                sx={{
                                    px: 2.25,
                                    py: 0.85,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    bgcolor: ACCENT_ORANGE,
                                    boxShadow: `0 6px 14px -4px ${alpha(ACCENT_ORANGE, 0.4)}`,
                                    '&:hover': { bgcolor: '#c2410c' },
                                }}
                            >
                                {actionPlan.ctaLabel}
                            </Button>

                            {weaknesses.length > 1 && (
                                <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600 }}>
                                    Focus {safeSelectedIdx + 1} of {weaknesses.length}
                                </Typography>
                            )}
                        </Stack>
                    </Box>
                </Box>

                {/* Switchable Weaker Sides Selector Strip (Auto-switches every 10 seconds) */}
                {weaknesses.length > 1 && (
                    <Stack
                        direction="row"
                        spacing={1}
                        flexWrap="wrap"
                        useFlexGap
                        sx={{ position: 'relative', zIndex: 1, mt: 2.25 }}
                    >
                        {weaknesses.map((item, idx) => {
                            const active = idx === safeSelectedIdx;
                            return (
                                <Box
                                    key={item.id}
                                    component="button"
                                    type="button"
                                    onClick={() => handleSelectWeakness(idx)}
                                    sx={{
                                        position: 'relative',
                                        overflow: 'hidden',
                                        px: 1.5,
                                        py: 0.65,
                                        borderRadius: 2,
                                        border: '1px solid',
                                        borderColor: active
                                            ? '#fbbf24'
                                            : alpha('#ffffff', 0.18),
                                        bgcolor: active
                                            ? alpha('#ffffff', 0.18)
                                            : alpha('#ffffff', 0.07),
                                        color: '#ffffff',
                                        fontWeight: active ? 800 : 600,
                                        fontSize: '0.75rem',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 0.75,
                                        transition: 'all 140ms ease',
                                        '&:hover': { bgcolor: alpha('#ffffff', 0.18) },
                                    }}
                                >
                                    <Box
                                        component="span"
                                        sx={{
                                            width: 18,
                                            height: 18,
                                            borderRadius: '50%',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '0.68rem',
                                            fontWeight: 800,
                                            bgcolor: active ? '#fbbf24' : alpha('#ffffff', 0.18),
                                            color: active ? 'text.primary' : '#ffffff',
                                        }}
                                    >
                                        {idx + 1}
                                    </Box>
                                    <span>{item.title}</span>
                                </Box>
                            );
                        })}
                    </Stack>
                )}
            </Box>

            {/* Compact Summary Metrics & Game Phase Breakdown */}
            <Box sx={{ px: { xs: 2.25, sm: 3 }, py: 2.25 }}>
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(5, 1fr)' },
                        gap: 1.25,
                        mb: 2.25,
                    }}
                >
                    {[
                        {
                            label: 'Win Rate',
                            val: `${analysis.winRate}%`,
                            sub: `${analysis.wins}W · ${analysis.draws}D · ${analysis.losses}L`,
                        },
                        {
                            label: 'As White',
                            val: `${analysis.whiteStats.winRate}%`,
                            sub: `${analysis.whiteStats.games} games`,
                        },
                        {
                            label: 'As Black',
                            val: `${analysis.blackStats.winRate}%`,
                            sub: `${analysis.blackStats.games} games`,
                        },
                        {
                            label: 'Timeouts',
                            val: `${analysis.timeoutLossRate}%`,
                            sub: `${analysis.timeoutLosses} flagged`,
                        },
                        {
                            label: 'Avg Accuracy',
                            val:
                                analysis.avgAccuracy !== null
                                    ? `${analysis.avgAccuracy}%`
                                    : 'N/A',
                            sub: analysis.avgAccuracy !== null ? 'reviewed' : 'no reviews',
                        },
                    ].map((stat) => (
                        <Box
                            key={stat.label}
                            sx={{
                                px: 1.5,
                                py: 1.1,
                                borderRadius: 2,
                                bgcolor: 'background.neutral',
                                border: '1px solid var(--palette-divider)',
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{ color: 'text.secondary', fontWeight: 700, display: 'block' }}
                            >
                                {stat.label}
                            </Typography>
                            <Typography
                                variant="subtitle1"
                                sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}
                            >
                                {stat.val}
                            </Typography>
                            <Typography
                                variant="caption"
                                sx={{ color: '#94a3b8', fontSize: '0.68rem' }}
                            >
                                {stat.sub}
                            </Typography>
                        </Box>
                    ))}
                </Box>

                {/* Phase Bars */}
                <Box
                    sx={{
                        pt: 1.75,
                        borderTop: '1px solid var(--palette-divider)',
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
                        gap: 2,
                    }}
                >
                    {analysis.phaseBreakdown.map((phase) => (
                        <Box key={phase.label}>
                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="baseline"
                                mb={0.5}
                            >
                                <Typography
                                    variant="caption"
                                    sx={{ fontWeight: 700, color: 'text.secondary' }}
                                >
                                    {phase.label}{' '}
                                    <Box component="span" sx={{ color: '#94a3b8' }}>
                                        ({phase.rangeLabel})
                                    </Box>
                                </Typography>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 800,
                                        color:
                                            phase.games === 0
                                                ? '#94a3b8'
                                                : phase.winRate >= 52
                                                  ? SUCCESS_GREEN
                                                  : phase.winRate < 45
                                                    ? LOSS_RED
                                                    : AMBER_XP,
                                    }}
                                >
                                    {phase.games > 0 ? `${phase.winRate}%` : '—'}
                                </Typography>
                            </Stack>
                            <LinearProgress
                                variant="determinate"
                                value={phase.games > 0 ? phase.winRate : 0}
                                sx={{
                                    height: 6,
                                    borderRadius: 999,
                                    bgcolor: 'background.neutral',
                                    '& .MuiLinearProgress-bar': {
                                        borderRadius: 999,
                                        bgcolor:
                                            phase.winRate >= 52
                                                ? SUCCESS_GREEN
                                                : phase.winRate < 45
                                                  ? LOSS_RED
                                                  : AMBER_XP,
                                    },
                                }}
                            />
                        </Box>
                    ))}
                </Box>
            </Box>
        </Paper>
    );
}
