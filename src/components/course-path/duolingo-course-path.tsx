import { useMemo, useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Popover from '@mui/material/Popover';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ExtensionRoundedIcon from '@mui/icons-material/ExtensionRounded';
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import QuizRoundedIcon from '@mui/icons-material/QuizRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';

import { MiniChessBoard } from 'src/components/chess-board';
import { MuleGemIcon, TierLockBanner, type TierUnlockState } from 'src/components/gem';
import type { PieceColor } from 'src/utils/chess-engine';
import { translateTierMeta } from 'src/utils/chess-i18n';
import { playChessSound } from 'src/utils/chess-sounds';
import { useAppLanguage, type AppLanguage } from 'src/utils/i18n';
import { useTranslatedMap } from 'src/utils/use-translated-text';
import type { OpeningTierMeta, OpeningLessonItem } from 'src/utils/opening-curriculum';
import {
    darkenHex,
    lightenHex,
    getUnitTargetElo,
    type DuolingoPathNode,
    buildDuolingoUnitNodes,
} from './duolingo-path-utils';

const SUCCESS_GREEN = '#10b981';
const GOLD_CHEST = '#f59e0b';
const GOLD_CHEST_DARK = '#b45309';
const BOSS_PURPLE = '#7c3aed';
const BOSS_PURPLE_DARK = '#5b21b6';

// Deterministic SVG trail canvas dimensions (keeps nodes & winding road pixel-locked)
const TRAIL_CANVAS_W = 560;
const TRAIL_CENTER_X = TRAIL_CANVAS_W / 2;
const TRAIL_TOP_Y = 76;
const TRAIL_STEP_Y = 166;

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
    0%, 100% { transform: rotate(-90deg) scale(1); opacity: 0.88; }
    50% { transform: rotate(-90deg) scale(1.035); opacity: 1; }
`;

const dashMarch = keyframes`
    to { stroke-dashoffset: -28; }
`;

function ChessRookIcon({ color = 'currentColor', size = 28 }: { color?: string; size?: number }) {
    return (
        <Box
            component="svg"
            viewBox="0 0 24 24"
            sx={{ width: size, height: size, display: 'block' }}
        >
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

/**
 * Builds a smooth cubic-Bezier SVG path connecting an ordered list of (x, y) node centers.
 */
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

/**
 * Shortens long opening titles cleanly so path labels stay airy, scannable, and clutter-free.
 */
function formatCompactNodeLabel(
    node: DuolingoPathNode,
    chestOpened: boolean,
    lang: AppLanguage
): string {
    if (node.type === 'chest') {
        if (chestOpened) {
            if (lang === 'pt') return 'Baú aberto';
            if (lang === 'es') return 'Cofre abierto';
            return 'Chest Opened';
        }
        return `+${node.gemReward} ${lang === 'en' ? 'Gems' : 'Gemas'}`;
    }
    if (node.type === 'review') {
        if (lang === 'pt') return 'Revisão de memória';
        if (lang === 'es') return 'Repaso de memoria';
        return 'Memory Review';
    }
    // Strip verbose prefixes like "Against 2...Nc6: " to keep labels crisp on the trail
    const trimmed = node.title.replace(/^Against\s+[^:]+:\s*/i, '').trim();
    return trimmed.length > 26 ? `${trimmed.slice(0, 24)}…` : trimmed;
}

export interface DuolingoCoursePathProps {
    courseKey: string;
    topicName: string;
    color: PieceColor;
    tier: OpeningTierMeta;
    tierIdx: number;
    lessons: OpeningLessonItem[];
    completedIds: Set<string>;
    bossDefeatedIds: Set<string>;
    claimedChests: Set<string>;
    currentUnlock: TierUnlockState;
    walletGems: number;
    srsDueCount: number;
    srsTotalCount?: number;
    completedMemoryReviews?: Set<string>;
    claimedLessonIds?: Set<string>;
    supportsBossBattle: boolean;
    darkCanvas: boolean;
    onStartLesson: (lesson: OpeningLessonItem, mode?: 'explain' | 'training' | 'boss') => void;
    onClaimChest: (chestId: string) => void;
    onOpenSrsReview: (tierId?: string) => void;
    onUpgradePro: () => void;
    onGoToPreviousTier: () => void;
    onUnlockWithGems: () => void;
    onBuyMoreGems: () => void;
}

export function DuolingoCoursePath({
    courseKey,
    color,
    tier,
    tierIdx,
    lessons,
    completedIds,
    bossDefeatedIds,
    claimedChests,
    currentUnlock,
    walletGems,
    srsDueCount,
    srsTotalCount = 0,
    completedMemoryReviews,
    claimedLessonIds,
    supportsBossBattle,
    darkCanvas,
    onStartLesson,
    onClaimChest,
    onOpenSrsReview,
    onUpgradePro,
    onGoToPreviousTier,
    onUnlockWithGems,
    onBuyMoreGems,
}: DuolingoCoursePathProps) {
    const { lang, pick } = useAppLanguage();
    const localizedTier = translateTierMeta(tier, lang);
    const isTierLocked = currentUnlock.isLocked;
    const [popoverAnchorEl, setPopoverAnchorEl] = useState<HTMLElement | null>(null);
    const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

    const nodes = useMemo(
        () =>
            buildDuolingoUnitNodes({
                courseKey,
                tier,
                tierIdx,
                lessons,
                completedIds,
                bossDefeatedIds,
                claimedChests,
                isTierLocked,
                supportsBossBattle,
                srsDueCount,
                srsTotalCount,
                completedMemoryReviews,
                claimedLessonIds,
                lang,
            }),
        [
            courseKey,
            tier,
            tierIdx,
            lessons,
            completedIds,
            bossDefeatedIds,
            claimedChests,
            isTierLocked,
            supportsBossBattle,
            srsDueCount,
            srsTotalCount,
            completedMemoryReviews,
            claimedLessonIds,
            lang,
        ]
    );

    const selectedNode = useMemo(
        () => nodes.find((n) => n.id === selectedNodeId) ?? null,
        [nodes, selectedNodeId]
    );

    const translatableNodeTexts = useMemo(() => {
        const list: string[] = [];
        for (const n of nodes) {
            if (n.type !== 'chest' && n.type !== 'review') {
                if (n.title) list.push(n.title);
                if (n.subtitle) list.push(n.subtitle);
            }
        }
        return list;
    }, [nodes]);

    const tNode = useTranslatedMap(translatableNodeTexts);

    useEffect(() => {
        setSelectedNodeId(null);
        setPopoverAnchorEl(null);
    }, [tier.id, courseKey]);

    const completedInTier = lessons.filter((l) => completedIds.has(l.id)).length;

    const unitTargetElo = getUnitTargetElo(tierIdx);

    // Compute exact (x, y) node coordinates for the continuous SVG S-curve road
    const nodePoints = useMemo(
        () =>
            nodes.map((node, idx) => ({
                x: TRAIL_CENTER_X + node.offsetX,
                y: TRAIL_TOP_Y + idx * TRAIL_STEP_Y,
            })),
        [nodes]
    );

    const fullRoadPath = useMemo(() => buildSmoothCurvePath(nodePoints), [nodePoints]);

    // Progress path reaches up to the active node (or last completed node)
    const activeIndex = useMemo(() => {
        const activeIdx = nodes.findIndex((n) => n.status === 'active');
        if (activeIdx >= 0) return activeIdx;
        let lastDone = -1;
        nodes.forEach((n, idx) => {
            if (n.status === 'completed') lastDone = idx;
        });
        return lastDone;
    }, [nodes]);

    const completedRoadPath = useMemo(() => {
        if (activeIndex <= 0) return '';
        return buildSmoothCurvePath(nodePoints.slice(0, activeIndex + 1));
    }, [nodePoints, activeIndex]);

    const activeSegmentPath = useMemo(() => {
        if (activeIndex < 0 || activeIndex >= nodePoints.length - 1) return '';
        return buildSmoothCurvePath([nodePoints[activeIndex], nodePoints[activeIndex + 1]]);
    }, [nodePoints, activeIndex]);

    const trailTotalHeight = TRAIL_TOP_Y + Math.max(0, nodes.length - 1) * TRAIL_STEP_Y + 94;

    const bannerAccent = isTierLocked ? '#334155' : tier.accent;
    const bannerDark = darkenHex(bannerAccent, 0.25);

    const surfaceBg = darkCanvas ? '#131f24' : '#ffffff';
    const surfaceBorder = darkCanvas ? '#243642' : '#e5e9f0';
    const mutedText = darkCanvas ? '#94a3b8' : '#64748b';
    const primaryText = darkCanvas ? '#f8fafc' : '#0f172a';
    const lockedNodeBg = darkCanvas ? '#2d3f4a' : '#e2e8f0';
    const lockedNodeBevel = darkCanvas ? '#1e2c35' : '#cbd5e1';
    const lockedNodeIcon = darkCanvas ? '#566b78' : '#94a3b8';

    const handleClosePopover = () => {
        setPopoverAnchorEl(null);
        setSelectedNodeId(null);
    };

    const handleNodeButtonClick = (
        event: React.MouseEvent<HTMLElement>,
        node: DuolingoPathNode
    ) => {
        if (node.type === 'chest' && (node.status === 'active' || node.status === 'available')) {
            playChessSound('complete');
            onClaimChest(node.id);
        }
        setSelectedNodeId(node.id);
        setPopoverAnchorEl(event.currentTarget);
    };

    const handlePopoverCta = (node: DuolingoPathNode) => {
        handleClosePopover();
        if (isTierLocked) {
            if (currentUnlock.needsPro) {
                onUpgradePro();
            } else {
                onUnlockWithGems();
            }
            return;
        }
        if (node.status === 'locked') {
            return;
        }
        if (node.type === 'chest') {
            if (node.status === 'active' || node.status === 'available') {
                playChessSound('complete');
                onClaimChest(node.id);
            }
            return;
        }
        if (node.type === 'review') {
            onOpenSrsReview(tier.id);
            return;
        }
        if (node.lesson) {
            onStartLesson(node.lesson, node.launchMode);
        }
    };

    const getNodePalette = (node: DuolingoPathNode) => {
        if (node.status === 'locked') {
            return {
                bg: lockedNodeBg,
                bevel: lockedNodeBevel,
                icon: lockedNodeIcon,
                accentColor: mutedText,
            };
        }
        if (node.type === 'boss') {
            const bg = node.status === 'completed' ? SUCCESS_GREEN : BOSS_PURPLE;
            return {
                bg,
                bevel: node.status === 'completed' ? '#047857' : BOSS_PURPLE_DARK,
                icon: '#ffffff',
                accentColor: bg,
            };
        }
        if (node.type === 'review') {
            const bg = node.status === 'completed' ? SUCCESS_GREEN : '#2563eb';
            return {
                bg,
                bevel: node.status === 'completed' ? '#047857' : '#1d4ed8',
                icon: '#ffffff',
                accentColor: bg,
                gradientTop: node.status === 'completed' ? '#34d399' : '#38bdf8',
                gradientBottom: node.status === 'completed' ? '#059669' : '#1d4ed8',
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
        // Upcoming unlocked node — sculpted high-contrast chess-stone medallion
        return {
            bg: darkCanvas ? '#243a47' : '#ffffff',
            bevel: darkCanvas ? '#16252e' : '#cbd5e1',
            icon: darkCanvas ? lightenHex(tier.accent, 0.22) : tier.accent,
            accentColor: tier.accent,
            ringBorder: darkCanvas ? '#365162' : alpha(tier.accent, 0.32),
        };
    };

    const getFloatingCalloutLabel = (node: DuolingoPathNode) => {
        if (node.type === 'chest') return pick('OPEN CHEST', 'ABRIR COFRE', 'ABRIR BAÚ');
        if (node.type === 'boss')
            return supportsBossBattle
                ? pick('PLAY MATCH', 'JUGAR DUELO', 'JOGAR DUELO')
                : pick('CHALLENGE', 'DESAFÍO', 'DESAFIO');
        if (node.type === 'puzzle') return pick('PUZZLE', 'TÁCTICA', 'TÁTICA');
        if (node.type === 'quiz') return pick('QUIZ', 'TEST', 'QUIZ');
        if (node.type === 'drill') return pick('DRILL', 'PRÁCTICA', 'TREINO');
        if (node.type === 'review') return pick('REVIEW', 'REPASO', 'REVISÃO');
        return pick('START', 'INICIAR', 'COMEÇAR');
    };

    const selectedPalette = selectedNode ? getNodePalette(selectedNode) : null;
    const selectedChestState: 'locked' | 'ready' | 'opened' =
        selectedNode?.status === 'completed'
            ? 'opened'
            : selectedNode?.status === 'active' || selectedNode?.status === 'available'
              ? 'ready'
              : 'locked';

    return (
        <>
            <Paper
                elevation={0}
                sx={{
                    borderRadius: 4,
                    overflow: 'hidden',
                    bgcolor: surfaceBg,
                    border: `1.5px solid ${surfaceBorder}`,
                    boxShadow: darkCanvas
                        ? '0 14px 36px -12px rgba(0, 0, 0, 0.55)'
                        : '0 8px 28px -10px rgba(15, 23, 42, 0.08)',
                    transition: 'background-color 200ms ease, border-color 200ms ease',
                }}
            >
                {/* 1. Duolingo-Style 3D Unit Header Banner */}
                <Box
                    sx={{
                        position: 'relative',
                        overflow: 'hidden',
                        m: { xs: 1.5, sm: 2.25 },
                        mb: 0,
                        px: { xs: 2.25, sm: 3 },
                        py: 2.25,
                        borderRadius: 3.25,
                        background: `linear-gradient(135deg, ${bannerAccent} 0%, ${darkenHex(bannerAccent, 0.14)} 100%)`,
                        boxShadow: `0 5px 0 ${bannerDark}`,
                        color: '#ffffff',
                    }}
                >
                    {/* Subtle Chessboard Corner Accent */}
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

                    <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                        justifyContent="space-between"
                        spacing={1.75}
                        sx={{ position: 'relative', zIndex: 1 }}
                    >
                        <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 900,
                                        letterSpacing: '0.09em',
                                        textTransform: 'uppercase',
                                        color: alpha('#ffffff', 0.88),
                                    }}
                                >
                                    {pick('Unit', 'Unidad', 'Unidade')} {tierIdx + 1} · {localizedTier.name} ·{' '}
                                    {unitTargetElo} Elo
                                </Typography>
                                {isTierLocked ? (
                                    <Chip
                                        size="small"
                                        icon={
                                            <LockRoundedIcon
                                                sx={{
                                                    fontSize: '12px !important',
                                                    color: '#ffffff !important',
                                                }}
                                            />
                                        }
                                        label={
                                            currentUnlock.needsPro
                                                ? 'PRO'
                                                : `${currentUnlock.requiredGems} ${pick('GEMS', 'GEMAS', 'GEMAS')}`
                                        }
                                        sx={{
                                            height: 20,
                                            fontSize: '0.62rem',
                                            fontWeight: 900,
                                            bgcolor: alpha('#000000', 0.24),
                                            color: '#ffffff',
                                        }}
                                    />
                                ) : (
                                    <Chip
                                        size="small"
                                        label={
                                            lessons.length === 0
                                                ? pick('NO TASKS YET', 'SIN TAREAS AÚN', 'SEM TAREFAS AINDA')
                                                : `${completedInTier}/${lessons.length} ${pick('DONE', 'LISTAS', 'FEITAS')}`
                                        }
                                        sx={{
                                            height: 20,
                                            fontSize: '0.62rem',
                                            fontWeight: 900,
                                            bgcolor: alpha('#000000', 0.18),
                                            color: '#ffffff',
                                        }}
                                    />
                                )}
                            </Stack>

                            <Typography
                                variant="h5"
                                sx={{
                                    fontWeight: 900,
                                    color: '#ffffff',
                                    mt: 0.35,
                                    letterSpacing: '-0.02em',
                                    lineHeight: 1.25,
                                }}
                            >
                                {localizedTier.tagline}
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
                                {localizedTier.focusDescription}
                            </Typography>
                        </Box>
                    </Stack>
                </Box>

                {/* Lock Banner if Unit requires Pro / Gems */}
                {isTierLocked && (
                    <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2.25 }}>
                        <TierLockBanner
                            unlock={currentUnlock}
                            walletGems={walletGems}
                            onUpgradePro={onUpgradePro}
                            onGoToPreviousTier={onGoToPreviousTier}
                            onUnlockWithGems={onUnlockWithGems}
                            onBuyMoreGems={onBuyMoreGems}
                        />
                    </Box>
                )}

                {/* 2. Illustrated Winding Chess Trail Canvas */}
                <Box
                    sx={{
                        position: 'relative',
                        px: { xs: 1.5, sm: 3 },
                        pt: 2.5,
                        pb: 3.5,
                        overflow: 'hidden',
                        backgroundImage: darkCanvas
                            ? `radial-gradient(circle at 22% 28%, ${alpha(tier.accent, 0.11)} 0%, transparent 45%), radial-gradient(circle at 78% 72%, ${alpha(BOSS_PURPLE, 0.11)} 0%, transparent 48%)`
                            : `radial-gradient(circle at 22% 26%, ${alpha(tier.accent, 0.07)} 0%, transparent 46%), radial-gradient(circle at 78% 74%, ${alpha(BOSS_PURPLE, 0.06)} 0%, transparent 48%)`,
                    }}
                >
                    {/* Subtle Minimalist Chess Silhouettes in Background Corners */}
                    <Typography
                        aria-hidden="true"
                        sx={{
                            position: 'absolute',
                            top: 28,
                            left: 26,
                            fontSize: '4.8rem',
                            lineHeight: 1,
                            color: darkCanvas ? alpha('#ffffff', 0.03) : alpha('#0f172a', 0.035),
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
                            bottom: 120,
                            right: 32,
                            fontSize: '5.2rem',
                            lineHeight: 1,
                            color: darkCanvas ? alpha('#ffffff', 0.03) : alpha('#0f172a', 0.035),
                            userSelect: 'none',
                            pointerEvents: 'none',
                            transform: 'rotate(12deg)',
                        }}
                    >
                        ♛
                    </Typography>

                    {/* Centered Pixel-Locked Winding Trail Stage */}
                    {lessons.length === 0 ? (
                        <Box
                            sx={{
                                py: 6,
                                px: 3,
                                textAlign: 'center',
                            }}
                        >
                            <Typography
                                variant="subtitle1"
                                sx={{ fontWeight: 800, color: primaryText }}
                            >
                                {pick(
                                    'No tasks added to this unit yet',
                                    'Aún no hay tareas en esta unidad',
                                    'Nenhuma tarefa adicionada a esta unidade ainda'
                                )}
                            </Typography>
                            <Typography
                                variant="body2"
                                sx={{ color: mutedText, mt: 0.5 }}
                            >
                                {pick(
                                    'Tasks configured by your coach or manager will appear here automatically.',
                                    'Las tareas configuradas por tu entrenador o administrador aparecerán aquí automáticamente.',
                                    'As tarefas configuradas pelo seu treinador ou administrador aparecerão aqui automaticamente.'
                                )}
                            </Typography>
                        </Box>
                    ) : (
                    <Box
                        sx={{
                            position: 'relative',
                            width: '100%',
                            maxWidth: TRAIL_CANVAS_W,
                            height: trailTotalHeight,
                            mx: 'auto',
                        }}
                    >
                        {/* Continuous Smooth SVG Winding S-Curve Road */}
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
                                    id={`trail-prog-${tier.id}`}
                                    x1="0%"
                                    y1="0%"
                                    x2="0%"
                                    y2="100%"
                                >
                                    <stop offset="0%" stopColor={GOLD_CHEST} />
                                    <stop offset="100%" stopColor={tier.accent} />
                                </linearGradient>
                            </defs>

                            {/* Soft outer road ribbon */}
                            <path
                                d={fullRoadPath}
                                fill="none"
                                stroke={darkCanvas ? '#1d2f3a' : '#f1f5f9'}
                                strokeWidth={24}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                            {/* Crisp center dashed trail */}
                            <path
                                d={fullRoadPath}
                                fill="none"
                                stroke={darkCanvas ? '#2e4452' : '#cbd5e1'}
                                strokeWidth={5}
                                strokeLinecap="round"
                                strokeDasharray="8 12"
                            />

                            {/* Glowing completed trail fill */}
                            {completedRoadPath && (
                                <path
                                    d={completedRoadPath}
                                    fill="none"
                                    stroke={`url(#trail-prog-${tier.id})`}
                                    strokeWidth={10}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    opacity={0.92}
                                />
                            )}

                            {/* Animated marching energy dashes toward the next milestone */}
                            {activeSegmentPath && !isTierLocked && (
                                <Box
                                    component="path"
                                    d={activeSegmentPath}
                                    fill="none"
                                    stroke={alpha(tier.accent, 0.75)}
                                    strokeWidth={4.5}
                                    strokeLinecap="round"
                                    strokeDasharray="6 10"
                                    sx={{
                                        animation: `${dashMarch} 1.4s linear infinite`,
                                    }}
                                />
                            )}
                        </Box>

                        {/* Trail Landmark: Mule Chess Logo Emblem */}
                        <Box
                            sx={{
                                display: { xs: 'none', md: 'flex' },
                                flexDirection: 'column',
                                alignItems: 'center',
                                position: 'absolute',
                                top: 186,
                                ...(tierIdx % 2 === 0
                                    ? { right: { md: 4, xl: 16 } }
                                    : { left: { md: 4, xl: 16 } }),
                                width: { md: 112, xl: 148 },
                                zIndex: 2,
                                pointerEvents: 'none',
                            }}
                        >
                            <Box
                                sx={{
                                    width: { md: 92, xl: 112 },
                                    height: { md: 92, xl: 112 },
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    bgcolor: darkCanvas ? '#1d2f3a' : '#ffffff',
                                    border: `2.5px solid ${
                                        isTierLocked
                                            ? darkCanvas
                                                ? '#314856'
                                                : '#cbd5e1'
                                            : alpha(tier.accent, darkCanvas ? 0.55 : 0.38)
                                    }`,
                                    boxShadow: isTierLocked
                                        ? darkCanvas
                                            ? '0 6px 0 #101b22, 0 12px 24px rgba(0, 0, 0, 0.35)'
                                            : '0 6px 0 #cbd5e1, 0 12px 20px rgba(15, 23, 42, 0.08)'
                                        : darkCanvas
                                          ? `0 6px 0 ${darkenHex(tier.accent, 0.45)}, 0 14px 28px rgba(0, 0, 0, 0.42)`
                                          : `0 6px 0 ${alpha(tier.accent, 0.24)}, 0 14px 24px -6px ${alpha(tier.accent, 0.28)}`,
                                    opacity: isTierLocked ? 0.72 : 1,
                                }}
                            >
                                <Box
                                    component="img"
                                    src="/assets/images/mule-chess-logo.png"
                                    alt="Mule Chess"
                                    sx={{
                                        width: { md: 58, xl: 72 },
                                        height: { md: 58, xl: 72 },
                                        objectFit: 'contain',
                                        display: 'block',
                                        filter: darkCanvas ? 'brightness(0) invert(1)' : 'none',
                                    }}
                                />
                            </Box>
                            <Box
                                sx={{
                                    mt: 1.25,
                                    width: { md: 68, xl: 82 },
                                    height: 12,
                                    borderRadius: '50%',
                                    bgcolor: darkCanvas
                                        ? alpha('#000000', 0.35)
                                        : alpha(tier.accent, 0.14),
                                }}
                            />
                        </Box>

                        {/* Positioned Stepping-Stone Nodes locked directly onto the SVG Curve */}
                        {nodes.map((node, idx) => {
                            const pt = nodePoints[idx];
                            const leftPct = (pt.x / TRAIL_CANVAS_W) * 100;
                            const palette = getNodePalette(node);
                            const isActive = node.status === 'active';
                            const isCompleted = node.status === 'completed';
                            const isChest = node.type === 'chest';
                            const chestState: 'locked' | 'ready' | 'opened' = isCompleted
                                ? 'opened'
                                : node.status === 'active' || node.status === 'available'
                                  ? 'ready'
                                  : 'locked';

                            const circumference = 2 * Math.PI * 43;
                            const strokeOffset =
                                circumference * (1 - Math.max(0.22, node.ringProgress));
                            const isUpcomingSurface =
                                node.status === 'available' &&
                                node.type !== 'boss' &&
                                node.type !== 'review';
                            const buttonGradientTop =
                                'gradientTop' in palette && palette.gradientTop
                                    ? palette.gradientTop
                                    : lightenHex(palette.bg, 0.14);
                            const buttonGradientBottom =
                                'gradientBottom' in palette && palette.gradientBottom
                                    ? palette.gradientBottom
                                    : darkenHex(palette.bg, 0.08);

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
                                    {/* Bouncing Callout Pill cleanly spaced above the Active Node */}
                                    {isActive && selectedNodeId !== node.id && (
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                top: isChest ? -40 : -36,
                                                left: '50%',
                                                zIndex: 6,
                                                px: 1.65,
                                                py: 0.55,
                                                borderRadius: 2.25,
                                                bgcolor: darkCanvas ? '#1a2b34' : '#ffffff',
                                                border: `2px solid ${
                                                    isChest
                                                        ? GOLD_CHEST
                                                        : darkCanvas
                                                          ? '#334c5b'
                                                          : alpha(palette.accentColor, 0.45)
                                                }`,
                                                boxShadow: darkCanvas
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
                                                    bgcolor: darkCanvas ? '#1a2b34' : '#ffffff',
                                                    borderRight: `2px solid ${
                                                        isChest
                                                            ? GOLD_CHEST
                                                            : darkCanvas
                                                              ? '#334c5b'
                                                              : alpha(palette.accentColor, 0.45)
                                                    }`,
                                                    borderBottom: `2px solid ${
                                                        isChest
                                                            ? GOLD_CHEST
                                                            : darkCanvas
                                                              ? '#334c5b'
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
                                                    color: isChest
                                                        ? GOLD_CHEST
                                                        : palette.accentColor,
                                                }}
                                            >
                                                {getFloatingCalloutLabel(node)}
                                            </Typography>
                                        </Box>
                                    )}

                                    {/* Treasure Chest vs Tactile 3D Circular Stepping Stone */}
                                    {isChest ? (
                                        <Box
                                            component="button"
                                            type="button"
                                            onClick={(e) => handleNodeButtonClick(e, node)}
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
                                                '&:active': { transform: 'scale(0.95)' },
                                            }}
                                        >
                                            <TreasureChestGraphic
                                                state={chestState}
                                                darkCanvas={darkCanvas}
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
                                                width: 94,
                                                height: 94,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            {isActive && (
                                                <>
                                                    {/* Clean backdrop disc prevents trail lines from cutting through the ring gap */}
                                                    <Box
                                                        aria-hidden="true"
                                                        sx={{
                                                            position: 'absolute',
                                                            inset: 3,
                                                            borderRadius: '50%',
                                                            bgcolor: surfaceBg,
                                                            boxShadow: darkCanvas
                                                                ? `0 0 22px -4px ${alpha(palette.accentColor, 0.35)}`
                                                                : `0 6px 20px -4px ${alpha(palette.accentColor, 0.22)}`,
                                                            pointerEvents: 'none',
                                                        }}
                                                    />
                                                    <Box
                                                        component="svg"
                                                        viewBox="0 0 94 94"
                                                        sx={{
                                                            position: 'absolute',
                                                            inset: 0,
                                                            width: '100%',
                                                            height: '100%',
                                                            animation: `${ringPulse} 2.6s ease-in-out infinite`,
                                                            filter: `drop-shadow(0 0 5px ${alpha(palette.accentColor, 0.32)})`,
                                                            pointerEvents: 'none',
                                                        }}
                                                    >
                                                        <defs>
                                                            <linearGradient
                                                                id={`node-ring-${node.id}`}
                                                                x1="0%"
                                                                y1="0%"
                                                                x2="100%"
                                                                y2="100%"
                                                            >
                                                                <stop
                                                                    offset="0%"
                                                                    stopColor={buttonGradientTop}
                                                                />
                                                                <stop
                                                                    offset="100%"
                                                                    stopColor={palette.accentColor}
                                                                />
                                                            </linearGradient>
                                                        </defs>
                                                        <circle
                                                            cx="47"
                                                            cy="47"
                                                            r="43"
                                                            fill="none"
                                                            stroke={
                                                                darkCanvas
                                                                    ? '#243642'
                                                                    : alpha(
                                                                          palette.accentColor,
                                                                          0.16
                                                                      )
                                                            }
                                                            strokeWidth="4"
                                                        />
                                                        <circle
                                                            cx="47"
                                                            cy="47"
                                                            r="43"
                                                            fill="none"
                                                            stroke={`url(#node-ring-${node.id})`}
                                                            strokeWidth="4"
                                                            strokeLinecap="round"
                                                            strokeDasharray={circumference}
                                                            strokeDashoffset={strokeOffset}
                                                        />
                                                    </Box>
                                                </>
                                            )}

                                            <Box
                                                component="button"
                                                type="button"
                                                onClick={(e) => handleNodeButtonClick(e, node)}
                                                aria-label={node.title}
                                                sx={{
                                                    position: 'relative',
                                                    width: 70,
                                                    height: 66,
                                                    mt: '-5px',
                                                    borderRadius: '50%',
                                                    border: palette.ringBorder
                                                        ? `2px solid ${palette.ringBorder}`
                                                        : `1px solid ${alpha('#ffffff', isUpcomingSurface || node.status === 'locked' ? 0 : 0.24)}`,
                                                    p: 0,
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    bgcolor: palette.bg,
                                                    backgroundImage:
                                                        node.status === 'locked' || isUpcomingSurface
                                                            ? 'none'
                                                            : `linear-gradient(180deg, ${buttonGradientTop} 0%, ${palette.bg} 56%, ${buttonGradientBottom} 100%)`,
                                                    color: palette.icon,
                                                    boxShadow:
                                                        node.status === 'locked' || isUpcomingSurface
                                                            ? `0 5px 0 ${palette.bevel}, 0 10px 18px -6px ${alpha(palette.bevel, 0.28)}`
                                                            : `inset 0 2px 3px ${alpha('#ffffff', 0.42)}, inset 0 -2px 4px ${alpha('#000000', 0.16)}, 0 5px 0 ${palette.bevel}, 0 12px 22px -6px ${alpha(
                                                                  palette.accentColor,
                                                                  isActive ? 0.52 : 0.3
                                                              )}`,
                                                    transition:
                                                        'transform 120ms ease, box-shadow 120ms ease, filter 140ms ease',
                                                    '&::before':
                                                        node.status === 'locked' || isUpcomingSurface
                                                            ? undefined
                                                            : {
                                                                  content: '""',
                                                                  position: 'absolute',
                                                                  top: 3,
                                                                  left: '14%',
                                                                  right: '14%',
                                                                  height: '42%',
                                                                  borderRadius: '50%',
                                                                  background:
                                                                      'linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 100%)',
                                                                  pointerEvents: 'none',
                                                              },
                                                    '& > svg': {
                                                        position: 'relative',
                                                        zIndex: 1,
                                                        filter:
                                                            node.status === 'locked' ||
                                                            isUpcomingSurface
                                                                ? 'none'
                                                                : 'drop-shadow(0 1.5px 2px rgba(15, 23, 42, 0.24))',
                                                    },
                                                    '&:hover': {
                                                        filter: 'brightness(1.06)',
                                                        transform: 'translateY(-1.5px)',
                                                    },
                                                    '&:active': {
                                                        transform: 'translateY(4px)',
                                                        boxShadow:
                                                            node.status === 'locked' ||
                                                            isUpcomingSurface
                                                                ? `0 1px 0 ${palette.bevel}`
                                                                : `inset 0 2px 3px ${alpha('#ffffff', 0.32)}, 0 1px 0 ${palette.bevel}`,
                                                    },
                                                }}
                                            >
                                                {node.type === 'boss' ? (
                                                    <ChessRookIcon size={30} />
                                                ) : node.type === 'puzzle' ? (
                                                    <ExtensionRoundedIcon sx={{ fontSize: 30 }} />
                                                ) : node.type === 'quiz' ? (
                                                    <QuizRoundedIcon sx={{ fontSize: 30 }} />
                                                ) : node.type === 'drill' ? (
                                                    <FitnessCenterRoundedIcon
                                                        sx={{ fontSize: 30 }}
                                                    />
                                                ) : node.type === 'review' ? (
                                                    <ReplayRoundedIcon sx={{ fontSize: 30 }} />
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
                                                            bgcolor: SUCCESS_GREEN,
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

                                                {isCompleted && node.bossDefeated && (
                                                    <Box
                                                        sx={{
                                                            position: 'absolute',
                                                            bottom: -2,
                                                            left: -2,
                                                            width: 22,
                                                            height: 22,
                                                            borderRadius: '50%',
                                                            bgcolor: BOSS_PURPLE,
                                                            color: '#ffffff',
                                                            border: `2.5px solid ${surfaceBg}`,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                        }}
                                                    >
                                                        <ShieldRoundedIcon sx={{ fontSize: 12 }} />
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
                                                            bgcolor: darkCanvas
                                                                ? '#1a2b34'
                                                                : '#64748b',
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

                                    {/* Clean Crisp Micro-Label Pill (never collides with next node's callout!) */}
                                    <Box
                                        sx={{
                                            position: 'absolute',
                                            top: isChest ? 64 : isActive ? 98 : 90,
                                            px: 1.35,
                                            py: 0.32,
                                            borderRadius: 999,
                                            bgcolor: darkCanvas
                                                ? alpha('#131f24', 0.92)
                                                : alpha('#ffffff', 0.96),
                                            border: `1px solid ${
                                                isActive
                                                    ? alpha(palette.accentColor, 0.32)
                                                    : darkCanvas
                                                      ? '#243642'
                                                      : '#e2e8f0'
                                            }`,
                                            boxShadow: darkCanvas
                                                ? '0 2px 8px rgba(0, 0, 0, 0.35)'
                                                : '0 2px 8px rgba(15, 23, 42, 0.06)',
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
                                                        ? mutedText
                                                        : primaryText,
                                            }}
                                        >
                                            {formatCompactNodeLabel(
                                                node.type === 'chest' || node.type === 'review'
                                                    ? node
                                                    : { ...node, title: tNode(node.title) },
                                                chestState === 'opened',
                                                lang
                                            )}
                                        </Typography>
                                    </Box>
                                </Box>
                            );
                        })}
                    </Box>
                    )}

                    {/* Minimalist Path Legend (shown once on Unit 1) */}
                    {tierIdx === 0 && (
                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="center"
                            spacing={2}
                            flexWrap="wrap"
                            useFlexGap
                            sx={{ mt: 2, pt: 2, borderTop: `1px solid ${surfaceBorder}` }}
                        >
                            {[
                                {
                                    icon: <StarRoundedIcon sx={{ fontSize: 15, color: tier.accent }} />,
                                    label: pick('Theory', 'Teoría', 'Teoria'),
                                },
                                {
                                    icon: (
                                        <FitnessCenterRoundedIcon
                                            sx={{ fontSize: 14, color: tier.accent }}
                                        />
                                    ),
                                    label: pick('Drill', 'Práctica', 'Treino'),
                                },
                                {
                                    icon: <MuleGemIcon size={15} />,
                                    label: pick('Chest', 'Cofre', 'Baú'),
                                },
                                {
                                    icon: <ChessRookIcon size={14} color={BOSS_PURPLE} />,
                                    label: pick('Boss', 'Jefe', 'Chefe'),
                                },
                                {
                                    icon: <ReplayRoundedIcon sx={{ fontSize: 14, color: '#2563eb' }} />,
                                    label: pick('Memory', 'Memoria', 'Memória'),
                                },
                            ].map((item) => (
                                <Stack key={item.label} direction="row" alignItems="center" spacing={0.5}>
                                    {item.icon}
                                    <Typography
                                        variant="caption"
                                        sx={{ fontWeight: 700, color: mutedText, fontSize: '0.7rem' }}
                                    >
                                        {item.label}
                                    </Typography>
                                </Stack>
                            ))}
                        </Stack>
                    )}
                </Box>
            </Paper>

            {/* Compact Click-to-Inspect Popover */}
            <Popover
                open={Boolean(popoverAnchorEl && selectedNode)}
                anchorEl={popoverAnchorEl}
                onClose={handleClosePopover}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                transformOrigin={{ vertical: 'top', horizontal: 'center' }}
                PaperProps={{
                    sx: {
                        mt: 1.25,
                        p: 1.75,
                        width: 292,
                        maxWidth: 'calc(100vw - 32px)',
                        borderRadius: '14px',
                        bgcolor: darkCanvas ? '#182730' : '#ffffff',
                        border: `1px solid ${darkCanvas ? '#2a3d49' : '#e2e8f0'}`,
                        boxShadow: darkCanvas
                            ? '0 16px 36px rgba(0, 0, 0, 0.52), 0 2px 8px rgba(0, 0, 0, 0.3)'
                            : '0 14px 32px -8px rgba(15, 23, 42, 0.16), 0 4px 10px -2px rgba(15, 23, 42, 0.06)',
                    },
                }}
            >
                {selectedNode && selectedPalette && (
                    <>
                        <Stack direction="row" spacing={1.5} alignItems="flex-start" mb={1.5}>
                            {selectedNode.previewFen && (
                                <Box
                                    sx={{
                                        flexShrink: 0,
                                        borderRadius: '8px',
                                        overflow: 'hidden',
                                        boxShadow: '0 3px 10px rgba(15, 23, 42, 0.14)',
                                    }}
                                >
                                    <MiniChessBoard
                                        fen={selectedNode.previewFen}
                                        orientation={color}
                                        boardTheme="emerald"
                                        size={62}
                                        borderRadius={1}
                                    />
                                </Box>
                            )}

                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={0.6}
                                    flexWrap="wrap"
                                    useFlexGap
                                    mb={0.5}
                                >
                                    <Chip
                                        size="small"
                                        label={selectedNode.badgeLabel}
                                        sx={{
                                            height: 19,
                                            borderRadius: '6px',
                                            fontSize: '0.62rem',
                                            fontWeight: 800,
                                            letterSpacing: '0.04em',
                                            textTransform: 'uppercase',
                                            bgcolor: alpha(selectedPalette.accentColor, 0.12),
                                            color: selectedPalette.accentColor,
                                            '& .MuiChip-label': { px: 0.85 },
                                        }}
                                    />
                                    {selectedNode.eco && (
                                        <Chip
                                            size="small"
                                            label={selectedNode.eco}
                                            sx={{
                                                height: 19,
                                                borderRadius: '6px',
                                                fontSize: '0.62rem',
                                                fontWeight: 700,
                                                fontFamily:
                                                    'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                bgcolor: darkCanvas ? '#243642' : '#f1f5f9',
                                                color: mutedText,
                                                '& .MuiChip-label': { px: 0.75 },
                                            }}
                                        />
                                    )}
                                    {selectedNode.moveCount && (
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 600,
                                                color: mutedText,
                                                fontSize: '0.67rem',
                                            }}
                                        >
                                            {selectedNode.moveCount} {pick('moves', 'jugadas', 'lances')}
                                        </Typography>
                                    )}
                                </Stack>

                                <Typography
                                    sx={{
                                        fontSize: '0.92rem',
                                        fontWeight: 800,
                                        color: primaryText,
                                        letterSpacing: '-0.01em',
                                        lineHeight: 1.25,
                                    }}
                                >
                                    {selectedNode.type === 'chest' || selectedNode.type === 'review'
                                        ? selectedNode.title
                                        : tNode(selectedNode.title)}
                                </Typography>

                                <Typography
                                    sx={{
                                        display: 'block',
                                        color: mutedText,
                                        mt: 0.4,
                                        fontSize: '0.76rem',
                                        lineHeight: 1.45,
                                        fontWeight: 500,
                                    }}
                                >
                                    {selectedNode.type === 'chest' || selectedNode.type === 'review'
                                        ? selectedNode.subtitle
                                        : tNode(selectedNode.subtitle)}
                                </Typography>
                            </Box>
                        </Stack>

                        <Stack direction="row" spacing={0.85} alignItems="center">
                            <Button
                                fullWidth
                                size="small"
                                variant="contained"
                                disableElevation
                                disabled={
                                    !isTierLocked &&
                                    (selectedNode.status === 'locked' ||
                                        (selectedNode.type === 'chest' &&
                                            selectedChestState !== 'ready'))
                                }
                                startIcon={
                                    !isTierLocked && selectedNode.status === 'locked' ? (
                                        <LockRoundedIcon sx={{ fontSize: 15 }} />
                                    ) : undefined
                                }
                                endIcon={
                                    selectedNode.status !== 'locked' &&
                                    selectedNode.type !== 'chest' ? (
                                        <PlayArrowRoundedIcon sx={{ fontSize: 16 }} />
                                    ) : undefined
                                }
                                onClick={() => handlePopoverCta(selectedNode)}
                                sx={{
                                    height: 36,
                                    borderRadius: '10px',
                                    textTransform: 'none',
                                    letterSpacing: '0.01em',
                                    fontWeight: 700,
                                    fontSize: '0.82rem',
                                    bgcolor:
                                        selectedNode.type === 'chest'
                                            ? GOLD_CHEST
                                            : isTierLocked
                                              ? '#ea580c'
                                              : selectedNode.status === 'locked'
                                                ? '#64748b'
                                                : selectedPalette.accentColor,
                                    color: '#ffffff',
                                    boxShadow: `0 2px 8px -2px ${alpha(
                                        selectedNode.type === 'chest'
                                            ? GOLD_CHEST
                                            : isTierLocked
                                              ? '#ea580c'
                                              : selectedPalette.accentColor,
                                        0.42
                                    )}`,
                                    transition: 'transform 120ms ease, filter 140ms ease',
                                    '&:hover': {
                                        bgcolor:
                                            selectedNode.type === 'chest'
                                                ? GOLD_CHEST
                                                : isTierLocked
                                                  ? '#ea580c'
                                                  : selectedNode.status === 'locked'
                                                    ? '#64748b'
                                                    : selectedPalette.accentColor,
                                        filter: 'brightness(1.06)',
                                    },
                                    '&:active': {
                                        transform: 'scale(0.985)',
                                    },
                                }}
                            >
                                {selectedNode.ctaLabel}
                            </Button>

                            {!isTierLocked &&
                                selectedNode.status !== 'locked' &&
                                selectedNode.lesson &&
                                selectedNode.launchMode !== 'explain' && (
                                    <Tooltip
                                        title={pick(
                                            'Study Theory Walkthrough',
                                            'Estudiar explicación guiada',
                                            'Estudar teoria guiada'
                                        )}
                                        arrow
                                    >
                                        <IconButton
                                            onClick={() => {
                                                const target = selectedNode.lesson;
                                                handleClosePopover();
                                                if (target) onStartLesson(target, 'explain');
                                            }}
                                            sx={{
                                                width: 36,
                                                height: 36,
                                                borderRadius: '10px',
                                                border: `1px solid ${surfaceBorder}`,
                                                color: mutedText,
                                                '&:hover': {
                                                    color: tier.accent,
                                                    borderColor: tier.accent,
                                                },
                                            }}
                                        >
                                            <MenuBookRoundedIcon sx={{ fontSize: 18 }} />
                                        </IconButton>
                                    </Tooltip>
                                )}
                        </Stack>
                    </>
                )}
            </Popover>
        </>
    );
}
