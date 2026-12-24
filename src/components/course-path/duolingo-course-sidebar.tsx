import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import ExtensionRoundedIcon from '@mui/icons-material/ExtensionRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';

import type { FoundationRoadmapResponse } from 'src/api/foundations';
import { MuleGemIcon, type TierUnlockState } from 'src/components/gem';
import { MuleMentorMascot } from 'src/components/mentor/mule-mentor-mascot';
import { playChessSound } from 'src/utils/chess-sounds';
import type { OpeningTierMeta, OpeningLessonItem } from 'src/utils/opening-curriculum';
import { darkenHex } from './duolingo-path-utils';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#10b981';
const DUO_GREEN = '#58cc02';
const DUO_GREEN_DARK = '#46a302';
const GOLD_REWARD = '#f59e0b';
const GOLD_REWARD_DARK = '#b45309';
const LOSS_RED = '#ef4444';
const BOSS_PURPLE = '#7c3aed';

type SparOptionKey = 'mentor' | 'srs' | 'puzzles';

export interface DuolingoCourseSidebarProps {
    topicName: string;
    currentTier: OpeningTierMeta;
    nextTier: OpeningTierMeta | null;
    tierIdx: number;
    totalTiers: number;
    currentUnlock: TierUnlockState;
    walletGems: number;
    courseElo: number;
    isPro: boolean;
    roadmap: FoundationRoadmapResponse | null;
    discoveredPositions: number;
    totalPositionsInTier: number;
    tierPct: number;
    completedCountInTier: number;
    totalLessonsInTier: number;
    bossDefeatedInTier: number;
    totalCompletedInCourse: number;
    claimedChestsInCourse: number;
    claimedQuests: Record<string, number>;
    srsDueCount: number;
    supportsBossBattle: boolean;
    nextPlayableLesson: OpeningLessonItem | null;
    darkCanvas?: boolean;
    onSelectTierIdx: (nextIdx: number) => void;
    onPlayMentorBoss: () => void;
    onOpenSrsReview: () => void;
    onOpenPuzzles: () => void;
    onOpenBookExplorer: () => void;
    onClaimQuest: (questKey: string, rewardGems: number, title: string) => void;
    onStartTraining: () => void;
    onUpgradePro: () => void;
    onUnlockWithGems: () => void;
    onResetProgress: () => void;
}

export function DuolingoCourseSidebar({
    topicName,
    currentTier,
    nextTier,
    tierIdx,
    totalTiers,
    currentUnlock,
    walletGems,
    roadmap,
    discoveredPositions,
    totalPositionsInTier,
    tierPct,
    completedCountInTier,
    totalLessonsInTier,
    bossDefeatedInTier,
    totalCompletedInCourse,
    claimedChestsInCourse,
    claimedQuests,
    srsDueCount,
    supportsBossBattle,
    nextPlayableLesson,
    darkCanvas = false,
    onSelectTierIdx,
    onPlayMentorBoss,
    onOpenSrsReview,
    onOpenPuzzles,
    onOpenBookExplorer,
    onClaimQuest,
    onStartTraining,
    onUpgradePro,
    onUnlockWithGems,
    onResetProgress,
}: DuolingoCourseSidebarProps) {
    const [selectedSpar, setSelectedSpar] = useState<SparOptionKey>('mentor');

    const weekDays = roadmap?.weekDays ?? [];
    const isTierLocked = currentUnlock.isLocked;
    const accentDark = darkenHex(currentTier.accent, 0.24);

    const cardBg = darkCanvas ? '#1a2b34' : '#ffffff';
    const cardBorder = darkCanvas ? '#2b3f4b' : '#e5e9f0';
    const textPrimary = darkCanvas ? '#f8fafc' : '#0f172a';
    const textSecondary = darkCanvas ? '#94a3b8' : '#64748b';
    const subtleBg = darkCanvas ? '#132028' : '#f8fafc';

    const handleSparAction = () => {
        if (selectedSpar === 'mentor') {
            onPlayMentorBoss();
        } else if (selectedSpar === 'srs') {
            onOpenSrsReview();
        } else {
            onOpenPuzzles();
        }
    };

    const sparCtaLabel =
        selectedSpar === 'mentor'
            ? supportsBossBattle
                ? 'Play with Mentor · +30 Gems'
                : 'Start Boss Drill · +30 Gems'
            : selectedSpar === 'srs'
              ? srsDueCount > 0
                  ? `Drill ${srsDueCount} Due Cards · +15 Gems`
                  : 'Open Memory Review Deck'
              : 'Play Tactical Puzzles · +20 Gems';

    const questItems = [
        {
            key: `quest:${topicName.toLowerCase()}:unit-${tierIdx + 1}:warmup`,
            title: 'Warm-Up Step',
            subtitle: 'Complete 1 lesson in this unit',
            current: Math.min(1, completedCountInTier),
            target: 1,
            reward: 15,
            accent: currentTier.accent,
        },
        {
            key: `quest:${topicName.toLowerCase()}:unit-${tierIdx + 1}:chest`,
            title: 'Treasure Hunter',
            subtitle: 'Open a path Gem Chest',
            current: Math.min(1, claimedChestsInCourse),
            target: 1,
            reward: 20,
            accent: GOLD_REWARD,
        },
        {
            key: `quest:${topicName.toLowerCase()}:unit-${tierIdx + 1}:mastery`,
            title: 'Unit Champion',
            subtitle: 'Clear 3 steps or beat Boss',
            current: bossDefeatedInTier > 0 ? 3 : Math.min(3, completedCountInTier),
            target: 3,
            reward: 35,
            accent: BOSS_PURPLE,
        },
    ];

    return (
        <Stack spacing={2.25} sx={{ position: { lg: 'sticky' }, top: { lg: 84 } }}>
            {/* 1. "Let's Play Chess" Sparring Widget (Duolingo Chess Oscar / Friend / Anyone pattern) */}
            <Paper
                elevation={0}
                sx={{
                    p: 2.25,
                    borderRadius: 3.5,
                    bgcolor: cardBg,
                    border: `1.5px solid ${cardBorder}`,
                    boxShadow: darkCanvas
                        ? '0 10px 26px -10px rgba(0, 0, 0, 0.45)'
                        : '0 6px 24px -8px rgba(15, 23, 42, 0.06)',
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
                        Let&apos;s Play Chess
                    </Typography>
                    <Typography
                        component="button"
                        type="button"
                        onClick={onOpenBookExplorer}
                        sx={{
                            border: 'none',
                            background: 'none',
                            p: 0,
                            cursor: 'pointer',
                            fontWeight: 800,
                            fontSize: '0.7rem',
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase',
                            color: '#0ea5e9',
                            '&:hover': { textDecoration: 'underline' },
                        }}
                    >
                        Book Lines
                    </Typography>
                </Stack>

                {/* 3 Selectable Sparring Tiles */}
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
                                key: 'mentor' as SparOptionKey,
                                label: 'Mentor',
                                accent: '#10b981',
                                badge: supportsBossBattle ? 'BOSS' : 'DRILL',
                            },
                            {
                                key: 'srs' as SparOptionKey,
                                label: 'Memory',
                                accent: '#f97316',
                                badge: srsDueCount > 0 ? `${srsDueCount} DUE` : 'SRS',
                            },
                            {
                                key: 'puzzles' as SparOptionKey,
                                label: 'Puzzles',
                                accent: '#0ea5e9',
                                badge: 'TACTICS',
                            },
                        ] as const
                    ).map((opt) => {
                        const active = selectedSpar === opt.key;
                        return (
                            <Box
                                key={opt.key}
                                component="button"
                                type="button"
                                onClick={() => setSelectedSpar(opt.key)}
                                sx={{
                                    position: 'relative',
                                    p: 1.1,
                                    pt: 1.35,
                                    borderRadius: 2.5,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: 0.75,
                                    bgcolor: active ? alpha(opt.accent, darkCanvas ? 0.16 : 0.08) : subtleBg,
                                    border: active
                                        ? `2px solid ${opt.accent}`
                                        : `1.5px solid ${cardBorder}`,
                                    transition: 'all 140ms ease',
                                    '&:hover': {
                                        borderColor: opt.accent,
                                    },
                                }}
                            >
                                <Box
                                    sx={{
                                        height: 46,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    {opt.key === 'mentor' ? (
                                        <MuleMentorMascot
                                            variant="avatar"
                                            width={36}
                                            height={46}
                                            facing="right"
                                        />
                                    ) : opt.key === 'srs' ? (
                                        <Box
                                            sx={{
                                                width: 40,
                                                height: 40,
                                                borderRadius: '50%',
                                                bgcolor: alpha('#f97316', 0.16),
                                                color: '#ea580c',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            <ReplayRoundedIcon sx={{ fontSize: 22 }} />
                                        </Box>
                                    ) : (
                                        <Box
                                            sx={{
                                                width: 40,
                                                height: 40,
                                                borderRadius: '50%',
                                                bgcolor: alpha('#0ea5e9', 0.16),
                                                color: '#0284c7',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            <ExtensionRoundedIcon sx={{ fontSize: 21 }} />
                                        </Box>
                                    )}
                                </Box>

                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 800,
                                        fontSize: '0.73rem',
                                        color: active ? opt.accent : textPrimary,
                                        lineHeight: 1.1,
                                    }}
                                >
                                    {opt.label}
                                </Typography>

                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 800,
                                        fontSize: '0.58rem',
                                        letterSpacing: '0.04em',
                                        px: 0.65,
                                        py: 0.1,
                                        borderRadius: 999,
                                        bgcolor: active
                                            ? opt.accent
                                            : darkCanvas
                                              ? '#243642'
                                              : '#e2e8f0',
                                        color: active ? '#ffffff' : textSecondary,
                                    }}
                                >
                                    {opt.badge}
                                </Typography>
                            </Box>
                        );
                    })}
                </Box>

                {/* Duolingo-style 3D Tactile Primary Action Button */}
                <Button
                    fullWidth
                    size="large"
                    variant="contained"
                    onClick={handleSparAction}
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
                        '&:hover': {
                            bgcolor: '#61d800',
                            boxShadow: `0 4px 0 ${DUO_GREEN_DARK}`,
                        },
                        '&:active': {
                            transform: 'translateY(3px)',
                            boxShadow: `0 1px 0 ${DUO_GREEN_DARK}`,
                        },
                    }}
                >
                    {sparCtaLabel}
                </Button>
            </Paper>

            {/* 3. Unit Goal, Tier Stepper & Daily Quest Card */}
            <Paper
                elevation={0}
                sx={{
                    p: 2.25,
                    borderRadius: 3.5,
                    bgcolor: cardBg,
                    border: `1.5px solid ${cardBorder}`,
                    boxShadow: darkCanvas
                        ? '0 10px 26px -10px rgba(0, 0, 0, 0.45)'
                        : '0 6px 24px -8px rgba(15, 23, 42, 0.06)',
                }}
            >
                <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.5}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 900, color: textPrimary }}>
                        Unit {tierIdx + 1} · {currentTier.name}
                    </Typography>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: textSecondary }}>
                        {nextTier ? `Next: ${nextTier.name}` : 'Max Unit'}
                    </Typography>
                </Stack>

                {/* Shield Stepper */}
                <Stack direction="row" alignItems="center" spacing={0.85} mb={2}>
                    <IconButton
                        size="small"
                        disabled={tierIdx === 0}
                        onClick={() => onSelectTierIdx(Math.max(0, tierIdx - 1))}
                        aria-label="Previous unit"
                        sx={{ color: textSecondary }}
                    >
                        <ChevronLeftRoundedIcon fontSize="small" />
                    </IconButton>

                    <Box
                        sx={{
                            width: 38,
                            height: 38,
                            borderRadius: 2.25,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            bgcolor: alpha(currentTier.accent, 0.16),
                            color: currentTier.accent,
                            border: `1.5px solid ${alpha(currentTier.accent, 0.42)}`,
                        }}
                    >
                        <ShieldRoundedIcon sx={{ fontSize: 20 }} />
                    </Box>

                    <Box sx={{ flex: 1 }}>
                        <LinearProgress
                            variant="determinate"
                            value={isTierLocked ? 0 : tierPct}
                            sx={{
                                height: 8,
                                borderRadius: 999,
                                bgcolor: darkCanvas ? '#243642' : '#e2e8f0',
                                '& .MuiLinearProgress-bar': {
                                    borderRadius: 999,
                                    bgcolor: currentTier.accent,
                                },
                            }}
                        />
                    </Box>

                    <Box
                        sx={{
                            width: 38,
                            height: 38,
                            borderRadius: 2.25,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            bgcolor: subtleBg,
                            color: textSecondary,
                            border: `1px solid ${cardBorder}`,
                        }}
                    >
                        <ShieldRoundedIcon sx={{ fontSize: 20 }} />
                    </Box>

                    <IconButton
                        size="small"
                        disabled={tierIdx >= totalTiers - 1}
                        onClick={() => onSelectTierIdx(Math.min(totalTiers - 1, tierIdx + 1))}
                        aria-label="Next unit"
                        sx={{ color: textSecondary }}
                    >
                        <ChevronRightRoundedIcon fontSize="small" />
                    </IconButton>
                </Stack>

                {/* Claimable Unit Quests */}
                <Stack spacing={1.5} sx={{ pt: 1.75, borderTop: `1px solid ${cardBorder}` }}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between">
                        <Typography
                            variant="caption"
                            sx={{
                                fontWeight: 900,
                                letterSpacing: '0.06em',
                                textTransform: 'uppercase',
                                color: textSecondary,
                            }}
                        >
                            Unit Quests
                        </Typography>
                        <Typography
                            variant="caption"
                            sx={{ fontWeight: 800, color: textSecondary, fontSize: '0.68rem' }}
                        >
                            {discoveredPositions}/{totalPositionsInTier} moves
                        </Typography>
                    </Stack>

                    {questItems.map((quest) => {
                        const isClaimed = Boolean(claimedQuests[quest.key]);
                        const isReady = quest.current >= quest.target && !isClaimed;
                        const pct = Math.round((quest.current / Math.max(1, quest.target)) * 100);

                        return (
                            <Box
                                key={quest.key}
                                sx={{
                                    p: 1.25,
                                    borderRadius: 2.25,
                                    bgcolor: isReady
                                        ? alpha(GOLD_REWARD, darkCanvas ? 0.14 : 0.08)
                                        : subtleBg,
                                    border: `1.5px solid ${
                                        isReady ? alpha(GOLD_REWARD, 0.55) : cardBorder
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
                                                bgcolor: alpha(quest.accent, 0.16),
                                                color: quest.accent,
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
                                                {quest.title}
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
                                                {quest.subtitle}
                                            </Typography>
                                        </Box>
                                    </Stack>

                                    {isClaimed ? (
                                        <Chip
                                            size="small"
                                            icon={
                                                <CheckRoundedIcon
                                                    sx={{
                                                        fontSize: '12px !important',
                                                        color: `${SUCCESS_GREEN} !important`,
                                                    }}
                                                />
                                            }
                                            label="Done"
                                            sx={{
                                                height: 22,
                                                fontSize: '0.64rem',
                                                fontWeight: 900,
                                                bgcolor: alpha(SUCCESS_GREEN, 0.14),
                                                color: SUCCESS_GREEN,
                                                flexShrink: 0,
                                            }}
                                        />
                                    ) : isReady ? (
                                        <Button
                                            size="small"
                                            variant="contained"
                                            onClick={() => {
                                                playChessSound('complete');
                                                onClaimQuest(quest.key, quest.reward, quest.title);
                                            }}
                                            sx={{
                                                minWidth: 0,
                                                px: 1.25,
                                                py: 0.35,
                                                borderRadius: 1.75,
                                                textTransform: 'uppercase',
                                                fontWeight: 900,
                                                fontSize: '0.64rem',
                                                bgcolor: GOLD_REWARD,
                                                color: '#ffffff',
                                                boxShadow: `0 2.5px 0 ${GOLD_REWARD_DARK}`,
                                                flexShrink: 0,
                                                '&:hover': { bgcolor: '#d97706' },
                                            }}
                                        >
                                            +{quest.reward}
                                        </Button>
                                    ) : (
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 900,
                                                color: textSecondary,
                                                fontSize: '0.7rem',
                                                flexShrink: 0,
                                            }}
                                        >
                                            {quest.current}/{quest.target}
                                        </Typography>
                                    )}
                                </Stack>

                                <LinearProgress
                                    variant="determinate"
                                    value={isTierLocked ? 0 : pct}
                                    sx={{
                                        height: 6,
                                        borderRadius: 999,
                                        bgcolor: darkCanvas ? '#243642' : '#e2e8f0',
                                        '& .MuiLinearProgress-bar': {
                                            borderRadius: 999,
                                            bgcolor: isClaimed ? SUCCESS_GREEN : quest.accent,
                                        },
                                    }}
                                />
                            </Box>
                        );
                    })}

                    {/* 7-Day Streak Row */}
                    {weekDays.length > 0 && (
                        <Box sx={{ pt: 1.25, borderTop: `1px solid ${cardBorder}` }}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                spacing={0.5}
                            >
                                {weekDays.map((day) => (
                                    <Stack
                                        key={day.date}
                                        alignItems="center"
                                        spacing={0.4}
                                        sx={{ flex: 1 }}
                                    >
                                        <Box
                                            sx={{
                                                width: 24,
                                                height: 24,
                                                borderRadius: '50%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                bgcolor: day.completed
                                                    ? '#f97316'
                                                    : day.today
                                                      ? alpha('#f97316', 0.16)
                                                      : darkCanvas
                                                        ? '#243642'
                                                        : '#f1f5f9',
                                                border: day.today
                                                    ? '1.5px solid #f97316'
                                                    : '1px solid transparent',
                                                color: day.completed ? '#ffffff' : textSecondary,
                                                fontSize: '0.68rem',
                                                fontWeight: 900,
                                            }}
                                        >
                                            {day.completed ? '✓' : ''}
                                        </Box>
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontSize: '0.62rem',
                                                fontWeight: day.today ? 900 : 700,
                                                color: day.today ? '#f97316' : textSecondary,
                                            }}
                                        >
                                            {day.label.slice(0, 2)}
                                        </Typography>
                                    </Stack>
                                ))}
                            </Stack>
                        </Box>
                    )}
                </Stack>
            </Paper>

            {/* 4. Primary Continue / Unlock Tactile CTA */}
            <Stack spacing={1} alignItems="center">
                {currentUnlock.needsPro ? (
                    <Paper
                        elevation={0}
                        sx={{
                            width: '100%',
                            p: 2.25,
                            borderRadius: 3.5,
                            background: darkCanvas
                                ? 'linear-gradient(145deg, #1d2645 0%, #241b47 100%)'
                                : 'linear-gradient(145deg, #eef2ff 0%, #f5f3ff 100%)',
                            border: `1.5px solid ${alpha('#6366f1', darkCanvas ? 0.45 : 0.3)}`,
                        }}
                    >
                        <Chip
                            size="small"
                            icon={
                                <AutoAwesomeRoundedIcon
                                    sx={{ fontSize: '13px !important', color: '#ffffff !important' }}
                                />
                            }
                            label="MULE PRO"
                            sx={{
                                height: 22,
                                fontWeight: 900,
                                fontSize: '0.66rem',
                                letterSpacing: '0.07em',
                                background: 'linear-gradient(90deg, #10b981 0%, #6366f1 100%)',
                                color: '#ffffff',
                                mb: 1.1,
                            }}
                        />
                        <Typography
                            variant="subtitle2"
                            sx={{ fontWeight: 900, color: textPrimary, mb: 0.4 }}
                        >
                            Unlock all 10 Mastery Units
                        </Typography>
                        <Typography
                            variant="caption"
                            sx={{ color: textSecondary, display: 'block', mb: 1.75, lineHeight: 1.5 }}
                        >
                            Unlimited shields, full Beginner-to-Legend paths, and adaptive Boss
                            Matches.
                        </Typography>
                        <Button
                            fullWidth
                            size="medium"
                            variant="contained"
                            startIcon={<LockOpenRoundedIcon />}
                            onClick={onUpgradePro}
                            sx={{
                                py: 1.1,
                                borderRadius: 2.5,
                                textTransform: 'uppercase',
                                letterSpacing: '0.04em',
                                fontWeight: 900,
                                fontSize: '0.76rem',
                                bgcolor: '#4f46e5',
                                boxShadow: '0 4px 0 #3730a3',
                                '&:hover': { bgcolor: '#4338ca' },
                                '&:active': {
                                    transform: 'translateY(3px)',
                                    boxShadow: '0 1px 0 #3730a3',
                                },
                            }}
                        >
                            Unlock Pro · $5.99/mo
                        </Button>
                    </Paper>
                ) : currentUnlock.needsGems ? (
                    <Button
                        fullWidth
                        size="large"
                        variant="contained"
                        startIcon={<MuleGemIcon size={18} />}
                        onClick={
                            walletGems >= currentUnlock.missingGems
                                ? onUnlockWithGems
                                : () => onSelectTierIdx(currentUnlock.previousTierIdx)
                        }
                        sx={{
                            py: 1.3,
                            borderRadius: 2.75,
                            textTransform: 'uppercase',
                            letterSpacing: '0.03em',
                            fontWeight: 900,
                            fontSize: '0.82rem',
                            bgcolor: BRAND_BLUE,
                            boxShadow: `0 4px 0 ${darkenHex(BRAND_BLUE, 0.3)}`,
                            '&:hover': { bgcolor: '#124578' },
                            '&:active': {
                                transform: 'translateY(3px)',
                                boxShadow: `0 1px 0 ${darkenHex(BRAND_BLUE, 0.3)}`,
                            },
                        }}
                    >
                        {walletGems >= currentUnlock.missingGems
                            ? `Unlock (${currentUnlock.missingGems} Gems)`
                            : `Earn Gems in ${currentUnlock.previousTierName}`}
                    </Button>
                ) : (
                    <Button
                        fullWidth
                        size="large"
                        variant="contained"
                        disabled={!nextPlayableLesson}
                        onClick={onStartTraining}
                        sx={{
                            py: 1.3,
                            borderRadius: 2.75,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                            fontWeight: 900,
                            fontSize: '0.84rem',
                            bgcolor: currentTier.accent,
                            boxShadow: `0 4px 0 ${accentDark}`,
                            '&:hover': {
                                bgcolor: currentTier.accent,
                                filter: 'brightness(1.06)',
                            },
                            '&:active': {
                                transform: 'translateY(3px)',
                                boxShadow: `0 1px 0 ${accentDark}`,
                            },
                        }}
                    >
                        {completedCountInTier >= totalLessonsInTier
                            ? 'Review Unit'
                            : 'Continue Path →'}
                    </Button>
                )}

                {totalCompletedInCourse > 0 && (
                    <Button
                        size="small"
                        onClick={onResetProgress}
                        sx={{
                            textTransform: 'none',
                            fontWeight: 700,
                            color: textSecondary,
                            fontSize: '0.76rem',
                            '&:hover': { color: LOSS_RED },
                        }}
                    >
                        Reset Progress
                    </Button>
                )}
            </Stack>
        </Stack>
    );
}
