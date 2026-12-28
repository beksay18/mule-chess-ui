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
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';

import type { FoundationRoadmapResponse } from 'src/api/foundations';
import { MuleGemIcon, type TierUnlockState } from 'src/components/gem';
import type { OpeningTierMeta, OpeningLessonItem } from 'src/utils/opening-curriculum';
import { darkenHex } from './duolingo-path-utils';

const BRAND_BLUE = '#175195';
const LOSS_RED = '#ef4444';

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
    earnedGemsInTier?: number;
    totalGemsInTier?: number;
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
    currentTier,
    nextTier,
    tierIdx,
    totalTiers,
    currentUnlock,
    walletGems,
    roadmap,
    tierPct,
    completedCountInTier,
    totalLessonsInTier,
    earnedGemsInTier = 0,
    totalGemsInTier = 0,
    totalCompletedInCourse,
    nextPlayableLesson,
    darkCanvas = false,
    onSelectTierIdx,
    onStartTraining,
    onUpgradePro,
    onUnlockWithGems,
    onResetProgress,
}: DuolingoCourseSidebarProps) {
    const weekDays = roadmap?.weekDays ?? [];
    const isTierLocked = currentUnlock.isLocked;
    const accentDark = darkenHex(currentTier.accent, 0.24);

    const cardBg = darkCanvas ? '#1a2b34' : '#ffffff';
    const cardBorder = darkCanvas ? '#2b3f4b' : '#e5e9f0';
    const textPrimary = darkCanvas ? '#f8fafc' : '#0f172a';
    const textSecondary = darkCanvas ? '#94a3b8' : '#64748b';
    const subtleBg = darkCanvas ? '#132028' : '#f8fafc';

    return (
        <Stack spacing={2.25} sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
            {/* 1. Unit Goal, Tier Stepper & 7-Day Streak Card */}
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
                <Stack direction="row" alignItems="center" spacing={0.85} mb={1.75}>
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

                {/* Unit Mule Gems Progress */}
                {totalGemsInTier > 0 && (
                    <Box
                        sx={{
                            mb: weekDays.length > 0 ? 1.75 : 0,
                            px: 1.4,
                            py: 1.15,
                            borderRadius: 2.25,
                            bgcolor: darkCanvas ? alpha('#0284c7', 0.1) : '#f0f9ff',
                            border: `1px solid ${
                                darkCanvas ? alpha('#38bdf8', 0.2) : '#bae6fd'
                            }`,
                        }}
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            sx={{ mb: 0.8 }}
                        >
                            <Stack direction="row" alignItems="center" spacing={0.65}>
                                <MuleGemIcon size={17} />
                                <Typography
                                    variant="caption"
                                    sx={{ fontWeight: 800, color: textPrimary }}
                                >
                                    Unit Mule Gems
                                </Typography>
                            </Stack>
                            <Typography
                                variant="caption"
                                sx={{
                                    fontWeight: 900,
                                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                    color:
                                        !isTierLocked && earnedGemsInTier >= totalGemsInTier
                                            ? '#059669'
                                            : darkCanvas
                                              ? '#38bdf8'
                                              : '#0369a1',
                                }}
                            >
                                {isTierLocked ? 0 : earnedGemsInTier} / {totalGemsInTier}
                            </Typography>
                        </Stack>
                        <LinearProgress
                            variant="determinate"
                            value={
                                isTierLocked
                                    ? 0
                                    : Math.min(
                                          100,
                                          Math.round((earnedGemsInTier / totalGemsInTier) * 100)
                                      )
                            }
                            sx={{
                                height: 7,
                                borderRadius: 999,
                                bgcolor: darkCanvas ? '#1e3342' : '#e0f2fe',
                                '& .MuiLinearProgress-bar': {
                                    borderRadius: 999,
                                    bgcolor:
                                        !isTierLocked && earnedGemsInTier >= totalGemsInTier
                                            ? '#10b981'
                                            : '#0284c7',
                                },
                            }}
                        />
                    </Box>
                )}

                {/* 7-Day Streak Row */}
                {weekDays.length > 0 && (
                    <Box sx={{ pt: 1.5, borderTop: `1px solid ${cardBorder}` }}>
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
