import { memo, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';

import { MiniChessBoard } from 'src/components/chess-board';
import { darkenHex, lightenHex } from 'src/components/course-path';
import { PATH_CHEST_REWARD_GEMS } from 'src/components/gem';
import { MuleMentorMascot } from 'src/components/mentor/mule-mentor-mascot';
import {
    UNITS_PER_TIER,
    type MatePuzzle,
    PUZZLES_PER_UNIT,
    MATE_PUZZLE_TIERS,
    getMateUnitPuzzles,
} from 'src/utils/puzzles-data';

const SUCCESS_GREEN = '#10b981';
const GOLD_CHEST = '#f59e0b';
const GOLD_CHEST_DARK = '#b45309';
const BOSS_PURPLE = '#7c3aed';
const BOSS_PURPLE_DARK = '#5b21b6';

const TRAIL_CANVAS_W = 560;
const TRAIL_CENTER_X = TRAIL_CANVAS_W / 2;
const TRAIL_TOP_Y = 76;
const TRAIL_STEP_Y = 166;
const S_CURVE_OFFSETS = [0, -68, -96, -24, 72, 92];

const floatBounce = keyframes`
    0%, 100% { transform: translate(-50%, 0px); }
    50% { transform: translate(-50%, -6px); }
`;

const chestWiggle = keyframes`
    0%, 100% { transform: rotate(0deg) scale(1); }
    20% { transform: rotate(-6deg) scale(1.06); }
    40% { transform: rotate(6deg) scale(1.06); }
    60% { transform: rotate(-3deg) scale(1.03); }
    80% { transform: rotate(0deg) scale(1); }
`;

const ringPulse = keyframes`
    0%, 100% { transform: scale(1); opacity: 0.78; }
    50% { transform: scale(1.06); opacity: 1; }
`;

const dashMarch = keyframes`
    to { stroke-dashoffset: -28; }
`;

const subtleFloat = keyframes`
    0%, 100% { transform: translateY(0px) rotate(-3deg); }
    50% { transform: translateY(-5px) rotate(-1.5deg); }
`;

export type PuzzleNodeKind = 'lesson' | 'drill' | 'chest' | 'boss';
export type PuzzleNodeStatus = 'completed' | 'active' | 'available' | 'locked';

export interface PuzzlePathNode {
    id: string;
    kind: PuzzleNodeKind;
    status: PuzzleNodeStatus;
    title: string;
    shortLabel: string;
    subtitle: string;
    badge: string;
    puzzles: MatePuzzle[];
    solvedCount: number;
    gemReward: number;
    isBoss: boolean;
    accentColor: string;
    offsetX: number;
    ringProgress: number;
}

function buildSmoothCurvePath(points: Array<{ x: number; y: number }>): string {
    if (points.length < 2) return '';
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i += 1) {
        const p0 = points[i];
        const p1 = points[i + 1];
        const midY = (p0.y + p1.y) / 2;
        d += ` C ${p0.x} ${midY}, ${p1.x} ${midY}, ${p1.x} ${p1.y}`;
    }
    return d;
}

function ChessRookIcon({ color = 'currentColor', size = 28 }: { color?: string; size?: number }) {
    return (
        <Box component="svg" viewBox="0 0 24 24" sx={{ width: size, height: size, display: 'block' }}>
            <path
                fill={color}
                d="M5 20h14v-2H5v2zm1.5-3h11l-1-7.5h-9L6.5 17zM6 4v4.5l1.5 1h9l1.5-1V4h-2.5v2h-2V4h-3v2h-2V4H6z"
            />
        </Box>
    );
}

function TreasureChestGraphic({
    state,
    darkCanvas,
}: {
    state: 'locked' | 'ready' | 'opened';
    darkCanvas: boolean;
}) {
    const isLocked = state === 'locked';
    const isOpened = state === 'opened';
    const lidFill = isLocked ? (darkCanvas ? '#374c58' : '#cbd5e1') : '#f59e0b';
    const bodyFill = isLocked ? (darkCanvas ? '#2c3e49' : '#94a3b8') : '#d97706';
    const trimFill = isLocked ? (darkCanvas ? '#4a606d' : '#e2e8f0') : '#fde047';
    const lockFill = isLocked ? (darkCanvas ? '#1c2b33' : '#64748b') : '#ffffff';

    return (
        <Box
            component="svg"
            viewBox="0 0 68 58"
            sx={{
                width: 68,
                height: 58,
                display: 'block',
                overflow: 'visible',
                animation: state === 'ready' ? `${chestWiggle} 2.1s ease-in-out infinite` : 'none',
                filter:
                    state === 'ready'
                        ? 'drop-shadow(0 8px 16px rgba(245, 158, 11, 0.5))'
                        : 'drop-shadow(0 4px 8px rgba(15, 23, 42, 0.16))',
            }}
        >
            <ellipse cx="34" cy="52" rx="25" ry="5" fill="rgba(0,0,0,0.16)" />
            <rect x="8" y="24" width="52" height="26" rx="6" fill={bodyFill} />
            <rect x="12" y="24" width="6" height="26" fill={trimFill} opacity={isLocked ? 0.5 : 0.9} />
            <rect x="50" y="24" width="6" height="26" fill={trimFill} opacity={isLocked ? 0.5 : 0.9} />
            {isOpened ? (
                <>
                    <path
                        d="M8 22 C8 10, 14 6, 34 6 C54 6, 60 10, 60 22 Z"
                        fill="#b45309"
                        transform="translate(0, -6) rotate(-14 8 22)"
                    />
                    <polygon points="26,24 31,15 36,24" fill="#38bdf8" />
                    <polygon points="34,24 40,13 46,24" fill="#60a5fa" />
                    <polygon points="20,24 24,18 28,24" fill="#fde047" />
                </>
            ) : (
                <>
                    <path d="M8 25 C8 13, 14 9, 34 9 C54 9, 60 13, 60 25 Z" fill={lidFill} />
                    <rect x="8" y="22" width="52" height="5" rx="2" fill={trimFill} />
                    <rect x="28" y="20" width="12" height="13" rx="3" fill={trimFill} />
                    <circle cx="34" cy="26.5" r="2.5" fill={lockFill} />
                </>
            )}
            {state === 'ready' && (
                <>
                    <circle cx="9" cy="8" r="2.6" fill="#fde047" />
                    <circle cx="59" cy="10" r="3" fill="#fef08a" />
                    <circle cx="34" cy="2" r="2.2" fill="#ffffff" />
                </>
            )}
        </Box>
    );
}

export interface PuzzleUnitSectionProps {
    tierIdx: number;
    unitNumber: number; // 1..50
    solvedSet: Set<string>;
    claimedChests: Set<string>;
    selectedNodeId: string | null;
    showActiveCallout: boolean;
    darkMode: boolean;
    onSelectNode: (anchorEl: HTMLElement, node: PuzzlePathNode) => void;
    onClaimChest: (chestId: string) => void;
    onQuickStartUnit: (title: string, puzzles: MatePuzzle[]) => void;
}

export const PuzzleUnitSection = memo(function PuzzleUnitSection({
    tierIdx,
    unitNumber,
    solvedSet,
    claimedChests,
    selectedNodeId,
    showActiveCallout,
    darkMode,
    onSelectNode,
    onClaimChest,
    onQuickStartUnit,
}: PuzzleUnitSectionProps) {
    const [mentorTipCycle, setMentorTipCycle] = useState(0);
    const tier = MATE_PUZZLE_TIERS[tierIdx] ?? MATE_PUZZLE_TIERS[0];

    const unitPuzzles = useMemo(
        () => getMateUnitPuzzles(tierIdx, unitNumber),
        [tierIdx, unitNumber]
    );

    const unitSolvedCount = useMemo(
        () => unitPuzzles.filter((p) => solvedSet.has(p.id)).length,
        [unitPuzzles, solvedSet]
    );

    const pathNodes: PuzzlePathNode[] = useMemo(() => {
        const groups: Array<{
            slug: string;
            kind: Exclude<PuzzleNodeKind, 'chest'>;
            title: string;
            shortLabel: string;
            badge: string;
            slice: [number, number];
            gemReward: number;
            isBoss: boolean;
        }> = [
            {
                slug: 'step-1',
                kind: 'lesson',
                title: `Warm-Up Mate in ${tier.mateIn}`,
                shortLabel: `#${unitPuzzles[0]?.number}–#${unitPuzzles[1]?.number}`,
                badge: `Mate in ${tier.mateIn}`,
                slice: [0, 2],
                gemReward: 15,
                isBoss: false,
            },
            {
                slug: 'step-2',
                kind: 'drill',
                title: `Pattern Drill · Mate in ${tier.mateIn}`,
                shortLabel: `#${unitPuzzles[2]?.number}–#${unitPuzzles[3]?.number}`,
                badge: 'Pattern Drill',
                slice: [2, 4],
                gemReward: 20,
                isBoss: false,
            },
            {
                slug: 'step-3',
                kind: 'lesson',
                title: `Tactical Strike · Mate in ${tier.mateIn}`,
                shortLabel: `#${unitPuzzles[4]?.number}–#${unitPuzzles[5]?.number}`,
                badge: `Mate in ${tier.mateIn}`,
                slice: [4, 6],
                gemReward: 20,
                isBoss: false,
            },
            {
                slug: 'step-4',
                kind: 'drill',
                title: `Calculation Drill · Mate in ${tier.mateIn}`,
                shortLabel: `#${unitPuzzles[6]?.number}–#${unitPuzzles[7]?.number}`,
                badge: 'Sharp Drill',
                slice: [6, 8],
                gemReward: 25,
                isBoss: false,
            },
            {
                slug: 'boss',
                kind: 'boss',
                title: `${tier.name} Unit ${unitNumber} Boss Sprint`,
                shortLabel: 'Boss Sprint',
                badge: '3-Heart Boss',
                slice: [8, 10],
                gemReward: 35,
                isBoss: true,
            },
        ];

        const nodes: PuzzlePathNode[] = [];
        let foundActive = false;

        const firstFourDone = unitPuzzles.slice(0, 4).filter((p) => solvedSet.has(p.id)).length;
        const chestId = `puzzles:${tier.id}:u${unitNumber}:chest`;
        const chestClaimed = claimedChests.has(chestId);
        const chestReady = firstFourDone >= 4;

        groups.forEach((g, idx) => {
            if (idx === 2) {
                let chestStatus: PuzzleNodeStatus = 'locked';
                if (chestClaimed) {
                    chestStatus = 'completed';
                } else if (chestReady) {
                    chestStatus = !foundActive ? 'active' : 'available';
                    if (!foundActive) foundActive = true;
                }
                const offsetIdx = nodes.length;
                const rawOffset = S_CURVE_OFFSETS[offsetIdx % S_CURVE_OFFSETS.length];
                nodes.push({
                    id: chestId,
                    kind: 'chest',
                    status: chestStatus,
                    title: `${tier.name} Unit ${unitNumber} Gem Chest`,
                    shortLabel: chestClaimed ? 'Opened' : `+${PATH_CHEST_REWARD_GEMS} Gems`,
                    subtitle: chestClaimed
                        ? `Opened! You claimed +${PATH_CHEST_REWARD_GEMS} Mule Gems.`
                        : chestReady
                          ? `Milestone unlocked! Tap to grab +${PATH_CHEST_REWARD_GEMS} Mule Gems.`
                          : `Solve the first 4 puzzles in Unit ${unitNumber} to unlock this chest.`,
                    badge: chestClaimed ? 'Claimed' : 'Unit Reward',
                    puzzles: [],
                    solvedCount: chestClaimed ? 1 : 0,
                    gemReward: PATH_CHEST_REWARD_GEMS,
                    isBoss: false,
                    accentColor: GOLD_CHEST,
                    offsetX: (tierIdx + unitNumber) % 2 === 1 ? -rawOffset : rawOffset,
                    ringProgress: chestClaimed ? 1 : firstFourDone / 4,
                });
            }

            const slicePuzzles = unitPuzzles.slice(g.slice[0], g.slice[1]);
            const solvedInNode = slicePuzzles.filter((p) => solvedSet.has(p.id)).length;
            const isDone = slicePuzzles.length > 0 && solvedInNode >= slicePuzzles.length;

            let status: PuzzleNodeStatus;
            if (isDone) {
                status = 'completed';
            } else if (!foundActive) {
                status = 'active';
                foundActive = true;
            } else {
                status = 'available';
            }

            const offsetIdx = nodes.length;
            const rawOffset = S_CURVE_OFFSETS[offsetIdx % S_CURVE_OFFSETS.length];
            const primaryMotif = slicePuzzles[0]?.motif ?? 'Checkmate';

            nodes.push({
                id: `puzzles:${tier.id}:u${unitNumber}:${g.slug}`,
                kind: g.kind,
                status,
                title: g.title,
                shortLabel: g.shortLabel,
                subtitle: `${slicePuzzles.length} forced Mate-in-${tier.mateIn} puzzles · ${primaryMotif}`,
                badge: g.badge,
                puzzles: slicePuzzles,
                solvedCount: solvedInNode,
                gemReward: g.gemReward,
                isBoss: g.isBoss,
                accentColor: g.isBoss ? BOSS_PURPLE : tier.accent,
                offsetX: (tierIdx + unitNumber) % 2 === 1 ? -rawOffset : rawOffset,
                ringProgress:
                    slicePuzzles.length > 0 ? Math.max(0.2, solvedInNode / slicePuzzles.length) : 0,
            });
        });

        return nodes;
    }, [tier, unitNumber, unitPuzzles, solvedSet, claimedChests, tierIdx]);

    const nodePoints = useMemo(
        () =>
            pathNodes.map((node, idx) => ({
                x: TRAIL_CENTER_X + node.offsetX,
                y: TRAIL_TOP_Y + idx * TRAIL_STEP_Y,
            })),
        [pathNodes]
    );

    const fullRoadPath = useMemo(() => buildSmoothCurvePath(nodePoints), [nodePoints]);
    const activeNodeIdx = useMemo(() => {
        const idx = pathNodes.findIndex((n) => n.status === 'active');
        if (idx >= 0) return idx;
        let lastDone = -1;
        pathNodes.forEach((n, i) => {
            if (n.status === 'completed') lastDone = i;
        });
        return lastDone;
    }, [pathNodes]);

    const completedRoadPath = useMemo(
        () => (activeNodeIdx > 0 ? buildSmoothCurvePath(nodePoints.slice(0, activeNodeIdx + 1)) : ''),
        [nodePoints, activeNodeIdx]
    );
    const activeSegmentPath = useMemo(
        () =>
            activeNodeIdx >= 0 && activeNodeIdx < nodePoints.length - 1
                ? buildSmoothCurvePath([nodePoints[activeNodeIdx], nodePoints[activeNodeIdx + 1]])
                : '',
        [nodePoints, activeNodeIdx]
    );

    const trailTotalHeight = TRAIL_TOP_Y + Math.max(0, pathNodes.length - 1) * TRAIL_STEP_Y + 94;

    const surfaceBg = darkMode ? '#131f24' : '#ffffff';
    const cardBg = darkMode ? '#1a2b34' : '#ffffff';
    const cardBorder = darkMode ? '#2b3f4b' : '#e5e9f0';
    const textPrimary = darkMode ? '#f8fafc' : '#0f172a';
    const textSecondary = darkMode ? '#94a3b8' : '#64748b';
    const lockedNodeBg = darkMode ? '#2d3f4a' : '#e2e8f0';
    const lockedNodeBevel = darkMode ? '#1e2c35' : '#cbd5e1';
    const lockedNodeIcon = darkMode ? '#566b78' : '#94a3b8';
    const bannerDark = darkenHex(tier.accent, 0.25);

    const mentorQuip = (() => {
        if (mentorTipCycle > 0) {
            const tips = [
                {
                    headline: 'Always Check Checks!',
                    body: 'Every puzzle ends in checkmate — scan forcing checks and sacrifices first!',
                },
                {
                    headline: 'Cut Off Escape Squares',
                    body: 'Count which squares the enemy king can flee to before sacrificing.',
                },
                {
                    headline: 'Climb to Legend!',
                    body: 'Keep scrolling down — all 5,000 mates from M1 to M5 await!',
                },
            ];
            return tips[(mentorTipCycle - 1) % tips.length];
        }
        if (unitSolvedCount >= PUZZLES_PER_UNIT) {
            return {
                headline: `Unit ${unitNumber} mastered!`,
                body: `10/10 checkmates crushed! Scroll down for the next unit!`,
            };
        }
        return {
            headline: `Mate in ${tier.mateIn} · Unit ${unitNumber}`,
            body: `Solve ${PUZZLES_PER_UNIT - unitSolvedCount} forced checkmates in this unit!`,
        };
    })();

    const getNodePalette = (node: PuzzlePathNode) => {
        if (node.status === 'locked') {
            return {
                bg: lockedNodeBg,
                bevel: lockedNodeBevel,
                icon: lockedNodeIcon,
                accentColor: textSecondary,
            };
        }
        if (node.kind === 'boss') {
            const bg = node.status === 'completed' ? SUCCESS_GREEN : BOSS_PURPLE;
            return {
                bg,
                bevel: node.status === 'completed' ? '#047857' : BOSS_PURPLE_DARK,
                icon: '#ffffff',
                accentColor: bg,
            };
        }
        if (node.status === 'completed') {
            return {
                bg: GOLD_CHEST,
                bevel: GOLD_CHEST_DARK,
                icon: '#ffffff',
                accentColor: GOLD_CHEST,
            };
        }
        if (node.status === 'active') {
            return {
                bg: tier.accent,
                bevel: darkenHex(tier.accent, 0.28),
                icon: '#ffffff',
                accentColor: tier.accent,
            };
        }
        return {
            bg: darkMode ? '#243a47' : '#ffffff',
            bevel: darkMode ? '#16252e' : '#cbd5e1',
            icon: darkMode ? lightenHex(tier.accent, 0.22) : tier.accent,
            accentColor: tier.accent,
            ringBorder: darkMode ? '#365162' : alpha(tier.accent, 0.32),
        };
    };

    return (
        <Paper
            elevation={0}
            sx={{
                borderRadius: 4,
                overflow: 'hidden',
                bgcolor: surfaceBg,
                border: `1.5px solid ${cardBorder}`,
                boxShadow: darkMode
                    ? '0 14px 36px -12px rgba(0, 0, 0, 0.55)'
                    : '0 8px 28px -10px rgba(15, 23, 42, 0.08)',
            }}
        >
            {/* 3D Unit Header Banner */}
            <Box
                sx={{
                    position: 'relative',
                    overflow: 'hidden',
                    m: { xs: 1.5, sm: 2.25 },
                    mb: 0,
                    px: { xs: 2.25, sm: 3 },
                    py: 2.25,
                    borderRadius: 3.25,
                    background: `linear-gradient(135deg, ${tier.accent} 0%, ${darkenHex(tier.accent, 0.15)} 100%)`,
                    boxShadow: `0 5px 0 ${bannerDark}`,
                    color: '#ffffff',
                }}
            >
                <Box
                    aria-hidden="true"
                    sx={{
                        position: 'absolute',
                        top: -10,
                        right: -10,
                        width: 132,
                        height: 132,
                        opacity: 0.09,
                        pointerEvents: 'none',
                        backgroundImage:
                            'linear-gradient(45deg, #ffffff 25%, transparent 25%), linear-gradient(-45deg, #ffffff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ffffff 75%), linear-gradient(-45deg, transparent 75%, #ffffff 75%)',
                        backgroundSize: '24px 24px',
                        backgroundPosition: '0 0, 0 12px, 12px -12px, -12px 0',
                    }}
                />

                <Box sx={{ position: 'relative', zIndex: 1 }}>
                    <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
                        <Typography
                            variant="caption"
                            sx={{
                                fontWeight: 900,
                                letterSpacing: '0.09em',
                                textTransform: 'uppercase',
                                color: alpha('#ffffff', 0.9),
                            }}
                        >
                            {tier.name} · Unit {unitNumber} of {UNITS_PER_TIER} · Mate in {tier.mateIn}
                        </Typography>
                        <Chip
                            size="small"
                            label={`${unitSolvedCount}/${PUZZLES_PER_UNIT} DONE`}
                            sx={{
                                height: 20,
                                fontSize: '0.62rem',
                                fontWeight: 900,
                                bgcolor: alpha('#000000', 0.2),
                                color: '#ffffff',
                            }}
                        />
                    </Stack>

                    <Typography variant="h5" sx={{ fontWeight: 900, color: '#ffffff', mt: 0.35 }}>
                        {tier.tagline}
                    </Typography>

                    <Typography
                        variant="caption"
                        sx={{
                            color: alpha('#ffffff', 0.88),
                            display: 'block',
                            mt: 0.3,
                            fontWeight: 600,
                        }}
                    >
                        Puzzles #{unitPuzzles[0]?.number}–#{unitPuzzles[unitPuzzles.length - 1]?.number}{' '}
                        of 5,000 · {tier.description}
                    </Typography>
                </Box>
            </Box>

            {/* Winding S-Curve Trail Canvas */}
            <Box
                sx={{
                    position: 'relative',
                    px: { xs: 1.5, sm: 3 },
                    pt: 2.5,
                    pb: 3,
                    overflow: 'hidden',
                    backgroundImage: darkMode
                        ? `radial-gradient(circle at 22% 28%, ${alpha(tier.accent, 0.11)} 0%, transparent 45%), radial-gradient(circle at 78% 72%, ${alpha(BOSS_PURPLE, 0.11)} 0%, transparent 48%)`
                        : `radial-gradient(circle at 22% 26%, ${alpha(tier.accent, 0.07)} 0%, transparent 46%), radial-gradient(circle at 78% 74%, ${alpha(BOSS_PURPLE, 0.06)} 0%, transparent 48%)`,
                }}
            >
                <Typography
                    aria-hidden="true"
                    sx={{
                        position: 'absolute',
                        top: 28,
                        left: 26,
                        fontSize: '4.8rem',
                        lineHeight: 1,
                        color: darkMode ? alpha('#ffffff', 0.03) : alpha('#0f172a', 0.035),
                        userSelect: 'none',
                        pointerEvents: 'none',
                        transform: 'rotate(-14deg)',
                    }}
                >
                    ♞
                </Typography>
                <Typography
                    aria-hidden="true"
                    sx={{
                        position: 'absolute',
                        bottom: 90,
                        right: 32,
                        fontSize: '5.2rem',
                        lineHeight: 1,
                        color: darkMode ? alpha('#ffffff', 0.03) : alpha('#0f172a', 0.035),
                        userSelect: 'none',
                        pointerEvents: 'none',
                        transform: 'rotate(12deg)',
                    }}
                >
                    ♛
                </Typography>

                <Box
                    sx={{
                        position: 'relative',
                        width: '100%',
                        maxWidth: TRAIL_CANVAS_W,
                        height: trailTotalHeight,
                        mx: 'auto',
                    }}
                >
                    <Box
                        component="svg"
                        viewBox={`0 0 ${TRAIL_CANVAS_W} ${trailTotalHeight}`}
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        sx={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            pointerEvents: 'none',
                            overflow: 'visible',
                            zIndex: 1,
                        }}
                    >
                        <defs>
                            <linearGradient
                                id={`pz-trail-${tier.id}-${unitNumber}`}
                                x1="0%"
                                y1="0%"
                                x2="0%"
                                y2="100%"
                            >
                                <stop offset="0%" stopColor={GOLD_CHEST} />
                                <stop offset="100%" stopColor={tier.accent} />
                            </linearGradient>
                        </defs>
                        <path
                            d={fullRoadPath}
                            fill="none"
                            stroke={darkMode ? '#1d2f3a' : '#f1f5f9'}
                            strokeWidth={24}
                            strokeLinecap="round"
                        />
                        <path
                            d={fullRoadPath}
                            fill="none"
                            stroke={darkMode ? '#2e4452' : '#cbd5e1'}
                            strokeWidth={5}
                            strokeLinecap="round"
                            strokeDasharray="8 12"
                        />
                        {completedRoadPath && (
                            <path
                                d={completedRoadPath}
                                fill="none"
                                stroke={`url(#pz-trail-${tier.id}-${unitNumber})`}
                                strokeWidth={10}
                                strokeLinecap="round"
                                opacity={0.92}
                            />
                        )}
                        {activeSegmentPath && (
                            <Box
                                component="path"
                                d={activeSegmentPath}
                                fill="none"
                                stroke={alpha(tier.accent, 0.75)}
                                strokeWidth={4.5}
                                strokeLinecap="round"
                                strokeDasharray="6 10"
                                sx={{ animation: `${dashMarch} 1.4s linear infinite` }}
                            />
                        )}
                    </Box>

                    {/* Mule Mentor Companion */}
                    <Box
                        onClick={() => setMentorTipCycle((c) => c + 1)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setMentorTipCycle((c) => c + 1);
                            }
                        }}
                        sx={{
                            display: { xs: 'none', sm: 'flex' },
                            flexDirection: 'column',
                            alignItems: 'center',
                            position: 'absolute',
                            top: 132,
                            ...((tierIdx + unitNumber) % 2 === 0 ? { right: 8 } : { left: 8 }),
                            width: 176,
                            zIndex: 2,
                            cursor: 'pointer',
                        }}
                    >
                        <Box
                            sx={{
                                position: 'relative',
                                px: 1.5,
                                py: 1.15,
                                mb: 1.15,
                                borderRadius: 2.75,
                                bgcolor: cardBg,
                                border: `1.5px solid ${cardBorder}`,
                                boxShadow: darkMode
                                    ? '0 8px 20px rgba(0, 0, 0, 0.35)'
                                    : '0 8px 20px -8px rgba(15, 23, 42, 0.12)',
                                '&::after': {
                                    content: '""',
                                    position: 'absolute',
                                    bottom: -6,
                                    left: '50%',
                                    transform: 'translateX(-50%) rotate(45deg)',
                                    width: 11,
                                    height: 11,
                                    bgcolor: cardBg,
                                    borderRight: `1.5px solid ${cardBorder}`,
                                    borderBottom: `1.5px solid ${cardBorder}`,
                                },
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{
                                    display: 'block',
                                    fontWeight: 900,
                                    color: tier.accent,
                                    fontSize: '0.72rem',
                                    mb: 0.2,
                                }}
                            >
                                {mentorQuip.headline}
                            </Typography>
                            <Typography
                                variant="caption"
                                sx={{
                                    display: 'block',
                                    color: darkMode ? '#cbd5e1' : '#475569',
                                    lineHeight: 1.38,
                                    fontSize: '0.7rem',
                                    fontWeight: 600,
                                }}
                            >
                                {mentorQuip.body}
                            </Typography>
                        </Box>
                        <MuleMentorMascot
                            variant="full"
                            width={102}
                            height={132}
                            facing={(tierIdx + unitNumber) % 2 === 0 ? 'left' : 'right'}
                            greetKey={`${tierIdx}-${unitNumber}-${mentorTipCycle}`}
                        />
                        <Box
                            sx={{
                                mt: -1.1,
                                width: 82,
                                height: 14,
                                borderRadius: '50%',
                                bgcolor: darkMode
                                    ? alpha('#000000', 0.35)
                                    : alpha(tier.accent, 0.14),
                            }}
                        />
                    </Box>

                    {/* Floating Unit Signature Board Medallion */}
                    {unitPuzzles[0] && (
                        <Tooltip title="Tap to solve this checkmate!" arrow>
                            <Box
                                onClick={() =>
                                    onQuickStartUnit(
                                        `${tier.name} Unit ${unitNumber} · Mate in ${tier.mateIn}`,
                                        unitPuzzles.slice(0, 2)
                                    )
                                }
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        onQuickStartUnit(
                                            `${tier.name} Unit ${unitNumber} · Mate in ${tier.mateIn}`,
                                            unitPuzzles.slice(0, 2)
                                        );
                                    }
                                }}
                                sx={{
                                    display: { xs: 'none', sm: 'flex' },
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    position: 'absolute',
                                    top: TRAIL_TOP_Y + 3.55 * TRAIL_STEP_Y,
                                    ...((tierIdx + unitNumber) % 2 === 0
                                        ? { left: 16 }
                                        : { right: 16 }),
                                    zIndex: 2,
                                    cursor: 'pointer',
                                    animation: `${subtleFloat} 5.2s ease-in-out infinite`,
                                }}
                            >
                                <Box
                                    sx={{
                                        p: 1,
                                        borderRadius: 3,
                                        bgcolor: cardBg,
                                        border: `2px solid ${alpha(BOSS_PURPLE, darkMode ? 0.45 : 0.25)}`,
                                        boxShadow: darkMode
                                            ? '0 12px 26px rgba(0, 0, 0, 0.45)'
                                            : '0 12px 26px -10px rgba(124, 58, 237, 0.24)',
                                    }}
                                >
                                    <MiniChessBoard
                                        fen={unitPuzzles[0].fen}
                                        orientation={unitPuzzles[0].playerColor}
                                        boardTheme="emerald"
                                        size={92}
                                        borderRadius={1.5}
                                    />
                                </Box>
                                <Chip
                                    size="small"
                                    label={`Mate in ${tier.mateIn}`}
                                    sx={{
                                        mt: -1.1,
                                        height: 21,
                                        fontSize: '0.63rem',
                                        fontWeight: 900,
                                        bgcolor: BOSS_PURPLE,
                                        color: '#ffffff',
                                        boxShadow: `0 3px 0 ${BOSS_PURPLE_DARK}`,
                                    }}
                                />
                            </Box>
                        </Tooltip>
                    )}

                    {/* Stepping Stones */}
                    {pathNodes.map((node, idx) => {
                        const pt = nodePoints[idx];
                        const leftPct = (pt.x / TRAIL_CANVAS_W) * 100;
                        const palette = getNodePalette(node);
                        const isActive = node.status === 'active';
                        const isCompleted = node.status === 'completed';
                        const isChest = node.kind === 'chest';
                        const chestState: 'locked' | 'ready' | 'opened' = isCompleted
                            ? 'opened'
                            : node.status === 'active' || node.status === 'available'
                              ? 'ready'
                              : 'locked';

                        const circumference = 2 * Math.PI * 44;
                        const strokeOffset =
                            circumference * (1 - Math.max(0.22, node.ringProgress));

                        return (
                            <Box
                                key={node.id}
                                sx={{
                                    position: 'absolute',
                                    left: `${leftPct}%`,
                                    top: pt.y,
                                    transform: 'translate(-50%, -50%)',
                                    zIndex: isActive ? 5 : 3,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                }}
                            >
                                {showActiveCallout && isActive && selectedNodeId !== node.id && (
                                    <Box
                                        sx={{
                                            position: 'absolute',
                                            top: isChest ? -40 : -36,
                                            left: '50%',
                                            zIndex: 6,
                                            px: 1.65,
                                            py: 0.55,
                                            borderRadius: 2.25,
                                            bgcolor: cardBg,
                                            border: `2px solid ${
                                                isChest
                                                    ? GOLD_CHEST
                                                    : alpha(palette.accentColor, 0.45)
                                            }`,
                                            boxShadow: darkMode
                                                ? '0 6px 16px rgba(0, 0, 0, 0.4)'
                                                : '0 6px 16px rgba(15, 23, 42, 0.12)',
                                            animation: `${floatBounce} 1.85s ease-in-out infinite`,
                                            whiteSpace: 'nowrap',
                                            pointerEvents: 'none',
                                            '&::after': {
                                                content: '""',
                                                position: 'absolute',
                                                bottom: -6,
                                                left: '50%',
                                                transform: 'translateX(-50%) rotate(45deg)',
                                                width: 10,
                                                height: 10,
                                                bgcolor: cardBg,
                                                borderRight: `2px solid ${
                                                    isChest
                                                        ? GOLD_CHEST
                                                        : alpha(palette.accentColor, 0.45)
                                                }`,
                                                borderBottom: `2px solid ${
                                                    isChest
                                                        ? GOLD_CHEST
                                                        : alpha(palette.accentColor, 0.45)
                                                }`,
                                            },
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 900,
                                                fontSize: '0.7rem',
                                                letterSpacing: '0.07em',
                                                color: isChest ? GOLD_CHEST : palette.accentColor,
                                            }}
                                        >
                                            {isChest
                                                ? 'OPEN CHEST'
                                                : node.isBoss
                                                  ? 'BOSS SPRINT'
                                                  : node.kind === 'drill'
                                                    ? 'DRILL'
                                                    : 'START'}
                                        </Typography>
                                    </Box>
                                )}

                                {isChest ? (
                                    <Box
                                        component="button"
                                        type="button"
                                        onClick={(e) => {
                                            if (chestState === 'ready') {
                                                onClaimChest(node.id);
                                            }
                                            onSelectNode(e.currentTarget, node);
                                        }}
                                        aria-label={node.title}
                                        sx={{
                                            position: 'relative',
                                            border: 'none',
                                            background: 'transparent',
                                            p: 0.75,
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            borderRadius: 3,
                                            transition: 'transform 140ms ease',
                                            '&:hover': { transform: 'scale(1.08)' },
                                        }}
                                    >
                                        <TreasureChestGraphic
                                            state={chestState}
                                            darkCanvas={darkMode}
                                        />
                                        {chestState === 'opened' && (
                                            <Box
                                                sx={{
                                                    position: 'absolute',
                                                    bottom: 2,
                                                    right: 2,
                                                    width: 22,
                                                    height: 22,
                                                    borderRadius: '50%',
                                                    bgcolor: SUCCESS_GREEN,
                                                    color: '#ffffff',
                                                    border: `2px solid ${surfaceBg}`,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                }}
                                            >
                                                <CheckRoundedIcon sx={{ fontSize: 13 }} />
                                            </Box>
                                        )}
                                    </Box>
                                ) : (
                                    <Box
                                        sx={{
                                            position: 'relative',
                                            width: 96,
                                            height: 92,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        {isActive && (
                                            <Box
                                                component="svg"
                                                viewBox="0 0 96 96"
                                                sx={{
                                                    position: 'absolute',
                                                    inset: 0,
                                                    width: '100%',
                                                    height: '100%',
                                                    transform: 'rotate(-90deg)',
                                                    animation: `${ringPulse} 2.4s ease-in-out infinite`,
                                                    pointerEvents: 'none',
                                                }}
                                            >
                                                <circle
                                                    cx="48"
                                                    cy="48"
                                                    r="44"
                                                    fill="none"
                                                    stroke={darkMode ? '#243642' : '#e2e8f0'}
                                                    strokeWidth="6"
                                                />
                                                <circle
                                                    cx="48"
                                                    cy="48"
                                                    r="44"
                                                    fill="none"
                                                    stroke={palette.bg}
                                                    strokeWidth="6"
                                                    strokeLinecap="round"
                                                    strokeDasharray={circumference}
                                                    strokeDashoffset={strokeOffset}
                                                />
                                            </Box>
                                        )}

                                        <Box
                                            component="button"
                                            type="button"
                                            onClick={(e) => onSelectNode(e.currentTarget, node)}
                                            aria-label={node.title}
                                            sx={{
                                                position: 'relative',
                                                width: 74,
                                                height: 66,
                                                borderRadius: '50%',
                                                border: palette.ringBorder
                                                    ? `2px solid ${palette.ringBorder}`
                                                    : 'none',
                                                p: 0,
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                bgcolor: palette.bg,
                                                color: palette.icon,
                                                boxShadow: `0 7px 0 ${palette.bevel}, 0 12px 22px -6px ${alpha(
                                                    palette.bevel,
                                                    isActive ? 0.55 : 0.28
                                                )}`,
                                                transition:
                                                    'transform 110ms ease, box-shadow 110ms ease, filter 140ms ease',
                                                '&::before': {
                                                    content: '""',
                                                    position: 'absolute',
                                                    top: 7,
                                                    left: 14,
                                                    width: 24,
                                                    height: 10,
                                                    borderRadius: 999,
                                                    bgcolor: alpha(
                                                        '#ffffff',
                                                        isActive || isCompleted ? 0.25 : 0.14
                                                    ),
                                                    transform: 'rotate(-16deg)',
                                                    pointerEvents: 'none',
                                                },
                                                '&:hover': {
                                                    filter: 'brightness(1.05)',
                                                    transform: 'translateY(-1px)',
                                                },
                                                '&:active': {
                                                    transform: 'translateY(5px)',
                                                    boxShadow: `0 2px 0 ${palette.bevel}`,
                                                },
                                            }}
                                        >
                                            {node.kind === 'boss' ? (
                                                <ChessRookIcon size={30} />
                                            ) : node.kind === 'drill' ? (
                                                <FitnessCenterRoundedIcon sx={{ fontSize: 30 }} />
                                            ) : (
                                                <StarRoundedIcon sx={{ fontSize: 34 }} />
                                            )}

                                            {isCompleted && (
                                                <Box
                                                    sx={{
                                                        position: 'absolute',
                                                        bottom: -2,
                                                        right: -2,
                                                        width: 24,
                                                        height: 24,
                                                        borderRadius: '50%',
                                                        bgcolor: node.isBoss
                                                            ? BOSS_PURPLE
                                                            : SUCCESS_GREEN,
                                                        color: '#ffffff',
                                                        border: `2.5px solid ${surfaceBg}`,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                    }}
                                                >
                                                    <CheckRoundedIcon sx={{ fontSize: 14 }} />
                                                </Box>
                                            )}

                                            {node.status === 'locked' && (
                                                <Box
                                                    sx={{
                                                        position: 'absolute',
                                                        bottom: -2,
                                                        right: -2,
                                                        width: 22,
                                                        height: 22,
                                                        borderRadius: '50%',
                                                        bgcolor: '#64748b',
                                                        color: '#ffffff',
                                                        border: `2px solid ${surfaceBg}`,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                    }}
                                                >
                                                    <LockRoundedIcon sx={{ fontSize: 11 }} />
                                                </Box>
                                            )}
                                        </Box>
                                    </Box>
                                )}

                                <Box
                                    sx={{
                                        position: 'absolute',
                                        top: isChest ? 62 : 88,
                                        px: 1.15,
                                        py: 0.25,
                                        borderRadius: 999,
                                        bgcolor: darkMode
                                            ? alpha('#131f24', 0.88)
                                            : alpha('#ffffff', 0.92),
                                        border: `1px solid ${
                                            isActive
                                                ? alpha(palette.accentColor, 0.35)
                                                : cardBorder
                                        }`,
                                        whiteSpace: 'nowrap',
                                        pointerEvents: 'none',
                                    }}
                                >
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: isActive ? 900 : 700,
                                            fontSize: '0.69rem',
                                            color:
                                                node.status === 'locked'
                                                    ? textSecondary
                                                    : textPrimary,
                                        }}
                                    >
                                        {node.shortLabel}
                                    </Typography>
                                </Box>
                            </Box>
                        );
                    })}
                </Box>
            </Box>
        </Paper>
    );
});
