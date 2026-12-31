import { memo, useMemo } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';

import { darkenHex, lightenHex } from 'src/components/course-path';
import { translateTierName } from 'src/utils/chess-i18n';
import { useAppLanguage } from 'src/utils/i18n';
import {
    type MatePuzzle,
    getEffectiveMateTierMeta,
    getCustomPuzzleByGlobalIndex,
} from 'src/utils/puzzles-data';
import { useTranslatedMap } from 'src/utils/use-translated-text';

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

const ringPulse = keyframes`
    0%, 100% { transform: scale(1); opacity: 0.78; }
    50% { transform: scale(1.06); opacity: 1; }
`;

const dashMarch = keyframes`
    to { stroke-dashoffset: -28; }
`;

export type PuzzleNodeKind = 'lesson' | 'drill' | 'boss';
export type PuzzleNodeStatus = 'completed' | 'active' | 'locked';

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
    prevPuzzleNumber?: number;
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

export interface PuzzleUnitSectionProps {
    tierIdx: number;
    unitNumber: number;
    totalUnitsInTier: number;
    totalCustomPuzzles: number;
    puzzles: MatePuzzle[];
    solvedSet: Set<string>;
    selectedNodeId: string | null;
    showActiveCallout: boolean;
    darkMode: boolean;
    cmsVersion?: number;
    onSelectNode: (anchorEl: HTMLElement, node: PuzzlePathNode) => void;
}

export const PuzzleUnitSection = memo(function PuzzleUnitSection({
    tierIdx,
    unitNumber,
    totalUnitsInTier,
    totalCustomPuzzles,
    puzzles: unitPuzzles,
    solvedSet,
    selectedNodeId,
    showActiveCallout,
    darkMode,
    cmsVersion = 0,
    onSelectNode,
}: PuzzleUnitSectionProps) {
    const { lang, pick } = useAppLanguage();
    const tier = useMemo(
        () => getEffectiveMateTierMeta(tierIdx),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [tierIdx, cmsVersion]
    );

    const translatableTexts = useMemo(() => {
        const list: Array<string | null | undefined> = [tier.tagline, tier.description];
        for (const p of unitPuzzles) {
            list.push(p.title, p.motif);
            if (p.globalIndex > 0) {
                const prev = getCustomPuzzleByGlobalIndex(p.globalIndex - 1);
                if (prev) list.push(prev.title);
            }
        }
        return list;
    }, [tier.tagline, tier.description, unitPuzzles]);
    const tPuzzle = useTranslatedMap(translatableTexts);
    const localizedTierName = translateTierName(tier.name, lang);

    const unitSolvedCount = useMemo(
        () => unitPuzzles.filter((p) => solvedSet.has(p.id)).length,
        [unitPuzzles, solvedSet]
    );

    const pathNodes: PuzzlePathNode[] = useMemo(() => {
        const stepConfigs: Array<{
            slug: string;
            kind: PuzzleNodeKind;
            badge: string;
            index: number;
            isBoss: boolean;
        }> = [
            {
                slug: 'step-1',
                kind: 'lesson',
                badge: pick(`Mate in ${tier.mateIn}`, `Mate en ${tier.mateIn}`, `Mate em ${tier.mateIn}`),
                index: 0,
                isBoss: false,
            },
            {
                slug: 'step-2',
                kind: 'drill',
                badge: pick('Pattern Drill', 'Práctica de patrón', 'Treino de padrão'),
                index: 1,
                isBoss: false,
            },
            {
                slug: 'step-3',
                kind: 'lesson',
                badge: pick(`Mate in ${tier.mateIn}`, `Mate en ${tier.mateIn}`, `Mate em ${tier.mateIn}`),
                index: 2,
                isBoss: false,
            },
            {
                slug: 'step-4',
                kind: 'drill',
                badge: pick('Sharp Drill', 'Práctica aguda', 'Treino afiado'),
                index: 3,
                isBoss: false,
            },
            {
                slug: 'boss',
                kind: 'boss',
                badge: pick('Boss Mate', 'Mate Jefe', 'Mate Chefe'),
                index: 4,
                isBoss: true,
            },
        ];

        const nodes: PuzzlePathNode[] = [];

        stepConfigs.forEach((step) => {
            const puzzle = unitPuzzles[step.index];
            if (!puzzle) return;

            const prevPuzzle =
                puzzle.globalIndex > 0
                    ? getCustomPuzzleByGlobalIndex(puzzle.globalIndex - 1)
                    : null;
            const isPrevSolved = !prevPuzzle || solvedSet.has(prevPuzzle.id);
            const isDone = solvedSet.has(puzzle.id);

            let status: PuzzleNodeStatus;
            if (isDone) {
                status = 'completed';
            } else if (isPrevSolved) {
                status = 'active';
            } else {
                status = 'locked';
            }

            const offsetIdx = nodes.length;
            const rawOffset = S_CURVE_OFFSETS[offsetIdx % S_CURVE_OFFSETS.length];
            const localizedTitle = tPuzzle(puzzle.title);
            const localizedMotif = tPuzzle(puzzle.motif);
            const localizedPrevTitle = prevPuzzle ? tPuzzle(prevPuzzle.title) : '';

            nodes.push({
                id: `puzzles:${tier.id}:u${unitNumber}:${step.slug}`,
                kind: step.kind,
                status,
                title: `#${puzzle.number} ${localizedTitle}`,
                shortLabel: `#${puzzle.number} · ${localizedTitle}`,
                subtitle:
                    status === 'locked' && prevPuzzle
                        ? pick(
                              `Complete #${prevPuzzle.number} (${localizedPrevTitle}) first to unlock.`,
                              `Completa el #${prevPuzzle.number} (${localizedPrevTitle}) primero para desbloquear.`,
                              `Conclua o #${prevPuzzle.number} (${localizedPrevTitle}) primeiro para desbloquear.`
                          )
                        : pick(
                              `Forced Mate in ${tier.mateIn} · ${localizedMotif} · +1 Puzzle Pt`,
                              `Mate forzado en ${tier.mateIn} · ${localizedMotif} · +1 Pt Táctica`,
                              `Mate forçado em ${tier.mateIn} · ${localizedMotif} · +1 Pt Tática`
                          ),
                badge: status === 'locked' ? pick('Locked', 'Bloqueado', 'Bloqueado') : step.badge,
                puzzles: [puzzle],
                solvedCount: isDone ? 1 : 0,
                prevPuzzleNumber: prevPuzzle?.number,
                isBoss: step.isBoss,
                accentColor: step.isBoss ? BOSS_PURPLE : tier.accent,
                offsetX: (tierIdx + unitNumber) % 2 === 1 ? -rawOffset : rawOffset,
                ringProgress: isDone ? 1 : status === 'active' ? 0.25 : 0,
            });
        });

        return nodes;
    }, [tier, unitNumber, unitPuzzles, solvedSet, tierIdx, pick, tPuzzle]);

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
                            {pick(
                                `${localizedTierName} · Unit ${unitNumber} of ${totalUnitsInTier} · Mate in ${tier.mateIn}`,
                                `${localizedTierName} · Unidad ${unitNumber} de ${totalUnitsInTier} · Mate en ${tier.mateIn}`,
                                `${localizedTierName} · Unidade ${unitNumber} de ${totalUnitsInTier} · Mate em ${tier.mateIn}`
                            )}
                        </Typography>
                        <Chip
                            size="small"
                            label={pick(
                                `${unitSolvedCount}/${unitPuzzles.length} DONE`,
                                `${unitSolvedCount}/${unitPuzzles.length} LISTO`,
                                `${unitSolvedCount}/${unitPuzzles.length} FEITO`
                            )}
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
                        {tPuzzle(tier.tagline)}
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
                        {unitPuzzles.length === 1
                            ? pick(
                                  `Puzzle #${unitPuzzles[0]?.number} of ${totalCustomPuzzles.toLocaleString()}`,
                                  `Problema #${unitPuzzles[0]?.number} de ${totalCustomPuzzles.toLocaleString()}`,
                                  `Problema #${unitPuzzles[0]?.number} de ${totalCustomPuzzles.toLocaleString()}`
                              )
                            : pick(
                                  `Puzzles #${unitPuzzles[0]?.number}–#${unitPuzzles[unitPuzzles.length - 1]?.number} of ${totalCustomPuzzles.toLocaleString()}`,
                                  `Problemas #${unitPuzzles[0]?.number}–#${unitPuzzles[unitPuzzles.length - 1]?.number} de ${totalCustomPuzzles.toLocaleString()}`,
                                  `Problemas #${unitPuzzles[0]?.number}–#${unitPuzzles[unitPuzzles.length - 1]?.number} de ${totalCustomPuzzles.toLocaleString()}`
                              )}
                        {' · '}
                        {tPuzzle(tier.description)}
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

                    {/* Trail Landmark: Mule Chess Logo Emblem */}
                    <Box
                        sx={{
                            display: { xs: 'none', md: 'flex' },
                            flexDirection: 'column',
                            alignItems: 'center',
                            position: 'absolute',
                            top: 186,
                            ...((tierIdx + unitNumber) % 2 === 0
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
                                bgcolor: cardBg,
                                border: `2.5px solid ${alpha(tier.accent, darkMode ? 0.55 : 0.38)}`,
                                boxShadow: darkMode
                                    ? `0 6px 0 ${darkenHex(tier.accent, 0.45)}, 0 14px 28px rgba(0, 0, 0, 0.42)`
                                    : `0 6px 0 ${alpha(tier.accent, 0.24)}, 0 14px 24px -6px ${alpha(tier.accent, 0.28)}`,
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
                                    filter: darkMode ? 'brightness(0) invert(1)' : 'none',
                                }}
                            />
                        </Box>
                        <Box
                            sx={{
                                mt: 1.25,
                                width: { md: 68, xl: 82 },
                                height: 12,
                                borderRadius: '50%',
                                bgcolor: darkMode
                                    ? alpha('#000000', 0.35)
                                    : alpha(tier.accent, 0.14),
                            }}
                        />
                    </Box>

                    {/* Stepping Stones */}
                    {pathNodes.map((node, idx) => {
                        const pt = nodePoints[idx];
                        const leftPct = (pt.x / TRAIL_CANVAS_W) * 100;
                        const palette = getNodePalette(node);
                        const isActive = node.status === 'active';
                        const isCompleted = node.status === 'completed';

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
                                            top: -36,
                                            left: '50%',
                                            zIndex: 6,
                                            px: 1.65,
                                            py: 0.55,
                                            borderRadius: 2.25,
                                            bgcolor: cardBg,
                                            border: `2px solid ${alpha(palette.accentColor, 0.45)}`,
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
                                                borderRight: `2px solid ${alpha(palette.accentColor, 0.45)}`,
                                                borderBottom: `2px solid ${alpha(palette.accentColor, 0.45)}`,
                                            },
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 900,
                                                fontSize: '0.7rem',
                                                letterSpacing: '0.07em',
                                                color: palette.accentColor,
                                            }}
                                        >
                                            {node.isBoss
                                                ? pick('BOSS MATE', 'MATE JEFE', 'MATE CHEFE')
                                                : node.kind === 'drill'
                                                  ? pick('DRILL', 'PRÁCTICA', 'TREINO')
                                                  : pick('START', 'INICIAR', 'INICIAR')}
                                        </Typography>
                                    </Box>
                                )}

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

                                <Box
                                    title={node.shortLabel}
                                    sx={{
                                        position: 'absolute',
                                        top: 88,
                                        px: 1.15,
                                        py: 0.25,
                                        maxWidth: { xs: 175, sm: 220 },
                                        borderRadius: 999,
                                        bgcolor: darkMode
                                            ? alpha('#131f24', 0.88)
                                            : alpha('#ffffff', 0.92),
                                        border: `1px solid ${
                                            isActive
                                                ? alpha(palette.accentColor, 0.35)
                                                : cardBorder
                                        }`,
                                        pointerEvents: 'none',
                                    }}
                                >
                                    <Typography
                                        variant="caption"
                                        noWrap
                                        sx={{
                                            display: 'block',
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
