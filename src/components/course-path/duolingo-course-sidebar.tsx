import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';

import type { FoundationRoadmapResponse } from 'src/api/foundations';
import { MuleGemIcon, type TierUnlockState } from 'src/components/gem';
import {
    translateTierMeta,
    translateTierName,
    translateOpeningName,
} from 'src/utils/chess-i18n';
import { useTranslation } from 'src/assets/languages/useTranslation';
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
    topicName,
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
    const { t, lang, isEs, isPt, isFr, isKo, isJa, isRu } = useTranslation();
    const localizedTier = translateTierMeta(currentTier, lang);
    const localizedNextTier = nextTier ? translateTierMeta(nextTier, lang) : null;
    const localizedTopicName = translateOpeningName(topicName, lang);
    const [resetDialogOpen, setResetDialogOpen] = useState(false);
    const weekDays = roadmap?.weekDays ?? [];
    const isTierLocked = currentUnlock.isLocked;
    const accentDark = darkenHex(currentTier.accent, 0.24);
    const isUnitComplete =
        !isTierLocked && totalLessonsInTier > 0 && completedCountInTier >= totalLessonsInTier;
    const taskPct =
        isTierLocked || totalLessonsInTier === 0
            ? 0
            : Math.min(100, Math.round((completedCountInTier / totalLessonsInTier) * 100));
    const showUnlockGemGoal = isTierLocked && currentUnlock.needsGems && currentUnlock.requiredGems > 0;
    const canAffordUnlock = walletGems >= currentUnlock.requiredGems;
    const gemCurrent = showUnlockGemGoal ? walletGems : isTierLocked ? 0 : earnedGemsInTier;
    const gemTarget = showUnlockGemGoal ? currentUnlock.requiredGems : totalGemsInTier;
    const gemPct =
        gemTarget > 0 ? Math.min(100, Math.round((gemCurrent / gemTarget) * 100)) : 0;
    const isGemBarFull = gemTarget > 0 && gemCurrent >= gemTarget;
    void tierPct;

    const cardBg = darkCanvas ? '#1a2b34' : '#ffffff';
    const cardBorder = darkCanvas ? '#2b3f4b' : '#e5e9f0';
    const textPrimary = darkCanvas ? '#f8fafc' : '#0f172a';
    const textSecondary = darkCanvas ? '#94a3b8' : '#64748b';
    const subtleBg = darkCanvas ? '#132028' : '#f8fafc';

    return (
        <>
            {/* Mobile Sticky Single-Row Unit HUD (replaces bulky desktop sidebar on < lg) */}
            <Paper
                elevation={0}
                sx={{
                    display: { xs: 'flex', lg: 'none' },
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                    px: 1.25,
                    py: 0.9,
                    borderRadius: 2.75,
                    bgcolor: darkCanvas ? alpha('#1a2b34', 0.94) : alpha('#ffffff', 0.94),
                    backdropFilter: 'blur(10px)',
                    border: `1px solid ${cardBorder}`,
                    boxShadow: darkCanvas
                        ? '0 8px 20px -8px rgba(0, 0, 0, 0.5)'
                        : '0 8px 20px -10px rgba(15, 23, 42, 0.12)',
                }}
            >
                {/* Left: < > Unit Stepper + Unit Name & Compact Progress */}
                <Stack direction="row" alignItems="center" spacing={0.75} sx={{ minWidth: 0, flex: 1 }}>
                    <Stack
                        direction="row"
                        alignItems="center"
                        sx={{
                            flexShrink: 0,
                            borderRadius: 1.75,
                            bgcolor: subtleBg,
                            border: `1px solid ${cardBorder}`,
                            px: 0.2,
                            py: 0.15,
                        }}
                    >
                        <IconButton
                            size="small"
                            disabled={tierIdx === 0}
                            onClick={() => onSelectTierIdx(Math.max(0, tierIdx - 1))}
                            aria-label="Previous unit"
                            sx={{ width: 24, height: 24, p: 0, color: textSecondary }}
                        >
                            <ChevronLeftRoundedIcon sx={{ fontSize: 17 }} />
                        </IconButton>
                        <Typography
                            variant="caption"
                            sx={{
                                fontWeight: 800,
                                fontSize: '0.68rem',
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                color: textPrimary,
                                px: 0.25,
                                userSelect: 'none',
                            }}
                        >
                            {tierIdx + 1}/{totalTiers}
                        </Typography>
                        <IconButton
                            size="small"
                            disabled={tierIdx >= totalTiers - 1}
                            onClick={() => onSelectTierIdx(Math.min(totalTiers - 1, tierIdx + 1))}
                            aria-label="Next unit"
                            sx={{ width: 24, height: 24, p: 0, color: textSecondary }}
                        >
                            <ChevronRightRoundedIcon sx={{ fontSize: 17 }} />
                        </IconButton>
                    </Stack>

                    <Box sx={{ minWidth: 0 }}>
                        <Typography
                            variant="caption"
                            noWrap
                            sx={{
                                display: 'block',
                                fontWeight: 800,
                                fontSize: '0.78rem',
                                color: textPrimary,
                                lineHeight: 1.2,
                            }}
                        >
                            {localizedTier.name}
                        </Typography>
                        <Typography
                            variant="caption"
                            noWrap
                            sx={{
                                display: 'block',
                                fontWeight: 700,
                                fontSize: '0.66rem',
                                color: isUnitComplete
                                    ? '#059669'
                                    : isTierLocked
                                      ? textSecondary
                                      : currentTier.accent,
                                lineHeight: 1.2,
                            }}
                        >
                            {isTierLocked
                                ? currentUnlock.needsPro
                                    ? t('courseSidebar.requiresPro')
                                    : t('courseSidebar.lockedGems', {
                                          requiredGems: currentUnlock.requiredGems,
                                      })
                                : totalLessonsInTier === 0
                                  ? t('courseSidebar.comingSoon')
                                  : `${completedCountInTier}/${totalLessonsInTier}`}
                        </Typography>
                    </Box>
                </Stack>

                {/* Right: Compact Action Pill + Subtle Reset Icon */}
                <Stack direction="row" alignItems="center" spacing={0.5} sx={{ flexShrink: 0 }}>
                    {currentUnlock.needsPro ? (
                        <Button
                            size="small"
                            variant="contained"
                            onClick={onUpgradePro}
                            sx={{
                                px: 1.35,
                                py: 0.55,
                                minWidth: 0,
                                borderRadius: 999,
                                textTransform: 'none',
                                fontWeight: 800,
                                fontSize: '0.72rem',
                                bgcolor: '#4f46e5',
                                boxShadow: 'none',
                                '&:hover': { bgcolor: '#4338ca' },
                            }}
                        >
                            PRO
                        </Button>
                    ) : currentUnlock.needsGems ? (
                        <Button
                            size="small"
                            variant="contained"
                            startIcon={<MuleGemIcon size={14} />}
                            onClick={
                                walletGems >= currentUnlock.missingGems
                                    ? onUnlockWithGems
                                    : () => onSelectTierIdx(currentUnlock.previousTierIdx)
                            }
                            sx={{
                                px: 1.25,
                                py: 0.55,
                                minWidth: 0,
                                borderRadius: 999,
                                textTransform: 'none',
                                fontWeight: 800,
                                fontSize: '0.72rem',
                                bgcolor: BRAND_BLUE,
                                boxShadow: 'none',
                                '&:hover': { bgcolor: '#124578' },
                            }}
                        >
                            {walletGems >= currentUnlock.missingGems
                                ? currentUnlock.missingGems
                                : translateTierName(currentUnlock.previousTierName, lang)}
                        </Button>
                    ) : (
                        <Button
                            size="small"
                            variant="contained"
                            disabled={!nextPlayableLesson}
                            onClick={onStartTraining}
                            sx={{
                                px: 1.4,
                                py: 0.55,
                                minWidth: 0,
                                borderRadius: 999,
                                textTransform: 'none',
                                fontWeight: 800,
                                fontSize: '0.74rem',
                                bgcolor: currentTier.accent,
                                boxShadow: 'none',
                                '&:hover': { bgcolor: currentTier.accent, filter: 'brightness(1.06)' },
                            }}
                        >
                            {totalLessonsInTier === 0
                                ? t('courseSidebar.noTasksYet')
                                : completedCountInTier >= totalLessonsInTier
                                  ? t('courseSidebar.reviewUnit')
                                  : t('courseSidebar.continuePath')}
                        </Button>
                    )}

                    {totalCompletedInCourse > 0 && (
                        <IconButton
                            size="small"
                            onClick={() => setResetDialogOpen(true)}
                            aria-label={t('courseSidebar.resetProgress')}
                            sx={{
                                width: 30,
                                height: 30,
                                color: textSecondary,
                                border: `1px solid ${cardBorder}`,
                                bgcolor: subtleBg,
                                '&:hover': { color: LOSS_RED },
                            }}
                        >
                            <RestartAltRoundedIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                    )}
                </Stack>
            </Paper>

            {/* Desktop Right Sticky Sidebar (lg+) */}
            <Stack spacing={2.25} sx={{ display: { xs: 'none', lg: 'flex' } }}>
                {/* 1. Unit Overview, Progress & 7-Day Streak Card */}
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
                    {/* Header: Unit Identity + Clean Stepper */}
                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} mb={1.75}>
                    <Stack direction="row" alignItems="center" spacing={1.1} sx={{ minWidth: 0 }}>
                        <Box
                            sx={{
                                width: 34,
                                height: 34,
                                borderRadius: '10px',
                                flexShrink: 0,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                bgcolor: isUnitComplete
                                    ? alpha('#10b981', 0.14)
                                    : isTierLocked
                                      ? subtleBg
                                      : alpha(currentTier.accent, 0.14),
                                color: isUnitComplete
                                    ? '#059669'
                                    : isTierLocked
                                      ? textSecondary
                                      : currentTier.accent,
                                border: `1px solid ${
                                    isUnitComplete
                                        ? alpha('#10b981', 0.35)
                                        : isTierLocked
                                          ? cardBorder
                                          : alpha(currentTier.accent, 0.35)
                                }`,
                            }}
                        >
                            {isUnitComplete ? (
                                <CheckCircleRoundedIcon sx={{ fontSize: 19 }} />
                            ) : isTierLocked ? (
                                <LockRoundedIcon sx={{ fontSize: 17 }} />
                            ) : (
                                <ShieldRoundedIcon sx={{ fontSize: 18 }} />
                            )}
                        </Box>

                        <Box sx={{ minWidth: 0 }}>
                            <Typography
                                variant="subtitle2"
                                noWrap
                                sx={{ fontWeight: 900, color: textPrimary, lineHeight: 1.25 }}
                            >
                                {t('courseSidebar.unit')} {tierIdx + 1} · {localizedTier.name}
                            </Typography>
                            <Typography
                                variant="caption"
                                sx={{
                                    display: 'block',
                                    fontWeight: 700,
                                    fontSize: '0.68rem',
                                    color: isUnitComplete
                                        ? '#059669'
                                        : isTierLocked
                                          ? textSecondary
                                          : currentTier.accent,
                                }}
                            >
                                {isUnitComplete
                                    ? t('courseSidebar.unitCompleted')
                                    : isTierLocked
                                      ? currentUnlock.needsPro
                                          ? t('courseSidebar.requiresPro')
                                          : t('courseSidebar.lockedGems', { requiredGems: currentUnlock.requiredGems })
                                      : totalLessonsInTier === 0
                                        ? t('courseSidebar.comingSoon')
                                        : t('courseSidebar.inProgress')}
                            </Typography>
                        </Box>
                    </Stack>

                    {/* Compact < 3/10 > Unit Switcher */}
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.35}
                        sx={{
                            flexShrink: 0,
                            px: 0.4,
                            py: 0.3,
                            borderRadius: '10px',
                            bgcolor: subtleBg,
                            border: `1px solid ${cardBorder}`,
                        }}
                    >
                        <IconButton
                            size="small"
                            disabled={tierIdx === 0}
                            onClick={() => onSelectTierIdx(Math.max(0, tierIdx - 1))}
                            aria-label="Previous unit"
                            sx={{ width: 22, height: 22, p: 0, color: textSecondary }}
                        >
                            <ChevronLeftRoundedIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                        <Typography
                            variant="caption"
                            sx={{
                                fontWeight: 800,
                                fontSize: '0.68rem',
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                color: textPrimary,
                                px: 0.35,
                                userSelect: 'none',
                            }}
                        >
                            {tierIdx + 1}/{totalTiers}
                        </Typography>
                        <IconButton
                            size="small"
                            disabled={tierIdx >= totalTiers - 1}
                            onClick={() => onSelectTierIdx(Math.min(totalTiers - 1, tierIdx + 1))}
                            aria-label="Next unit"
                            sx={{ width: 22, height: 22, p: 0, color: textSecondary }}
                        >
                            <ChevronRightRoundedIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                    </Stack>
                </Stack>

                {/* Progress Metrics: Tasks + Mule Gems (side-by-side on mobile, stacked on desktop) */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: showUnlockGemGoal || totalGemsInTier > 0 ? 'repeat(2, minmax(0, 1fr))' : '1fr',
                            lg: '1fr',
                        },
                        gap: { xs: 1, lg: 1.25 },
                        mb: weekDays.length > 0 || nextTier ? { xs: 1.25, lg: 1.5 } : 0,
                    }}
                >
                    {/* 1. Unit Tasks Progress */}
                    <Box
                        sx={{
                            px: { xs: 1.1, lg: 1.4 },
                            py: { xs: 0.9, lg: 1.15 },
                            borderRadius: 2.25,
                            bgcolor: subtleBg,
                            border: `1px solid ${cardBorder}`,
                            minWidth: 0,
                        }}
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            spacing={0.5}
                            sx={{ mb: 0.65, minWidth: 0 }}
                        >
                            <Typography
                                variant="caption"
                                noWrap
                                sx={{
                                    fontWeight: 800,
                                    color: textPrimary,
                                    fontSize: { xs: '0.68rem', lg: '0.75rem' },
                                }}
                            >
                                {t('courseSidebar.unitTasks')}
                            </Typography>
                            <Typography
                                variant="caption"
                                noWrap
                                sx={{
                                    fontWeight: 900,
                                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                    fontSize: { xs: '0.66rem', lg: '0.75rem' },
                                    flexShrink: 0,
                                    color: isUnitComplete
                                        ? '#059669'
                                        : isTierLocked || totalLessonsInTier === 0
                                          ? textSecondary
                                          : currentTier.accent,
                                }}
                            >
                                {totalLessonsInTier === 0
                                    ? t('courseSidebar.comingSoon')
                                    : `${isTierLocked ? 0 : completedCountInTier} / ${totalLessonsInTier}`}
                            </Typography>
                        </Stack>
                        <LinearProgress
                            variant="determinate"
                            value={taskPct}
                            sx={{
                                height: 7,
                                borderRadius: 999,
                                bgcolor: darkCanvas ? '#243642' : '#e2e8f0',
                                '& .MuiLinearProgress-bar': {
                                    borderRadius: 999,
                                    bgcolor: isUnitComplete ? '#10b981' : currentTier.accent,
                                    ...(taskPct === 0 && { display: 'none' }),
                                },
                            }}
                        />
                    </Box>

                    {/* 2. Mule Gems Progress (Unlock Cost when locked, Unit Gems when unlocked) */}
                    {(showUnlockGemGoal || totalGemsInTier > 0) && (
                        <Box
                            sx={{
                                px: { xs: 1.1, lg: 1.4 },
                                py: { xs: 0.9, lg: 1.15 },
                                borderRadius: 2.25,
                                bgcolor: darkCanvas ? alpha('#0284c7', 0.1) : '#f0f9ff',
                                border: `1px solid ${
                                    isGemBarFull
                                        ? alpha('#10b981', 0.4)
                                        : darkCanvas
                                          ? alpha('#38bdf8', 0.2)
                                          : '#bae6fd'
                                }`,
                                minWidth: 0,
                            }}
                        >
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                spacing={0.5}
                                sx={{ mb: 0.65, minWidth: 0 }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={0.5}
                                    sx={{ minWidth: 0 }}
                                >
                                    <MuleGemIcon size={15} />
                                    <Typography
                                        variant="caption"
                                        noWrap
                                        sx={{
                                            fontWeight: 800,
                                            color: textPrimary,
                                            fontSize: { xs: '0.68rem', lg: '0.75rem' },
                                        }}
                                    >
                                        {showUnlockGemGoal
                                            ? t('courseSidebar.unlockUnit')
                                            : t('courseSidebar.unitMuleGems')}
                                    </Typography>
                                </Stack>
                                <Typography
                                    variant="caption"
                                    noWrap
                                    sx={{
                                        fontWeight: 900,
                                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                        fontSize: { xs: '0.66rem', lg: '0.75rem' },
                                        flexShrink: 0,
                                        color: isGemBarFull
                                            ? '#059669'
                                            : darkCanvas
                                              ? '#38bdf8'
                                              : '#0369a1',
                                    }}
                                >
                                    {showUnlockGemGoal
                                        ? canAffordUnlock
                                            ? `${currentUnlock.requiredGems}/${currentUnlock.requiredGems}`
                                            : `${walletGems}/${currentUnlock.requiredGems}`
                                        : `${earnedGemsInTier}/${totalGemsInTier}`}
                                </Typography>
                            </Stack>
                            <LinearProgress
                                variant="determinate"
                                value={gemPct}
                                sx={{
                                    height: 7,
                                    borderRadius: 999,
                                    bgcolor: darkCanvas ? '#1e3342' : '#e0f2fe',
                                    '& .MuiLinearProgress-bar': {
                                        borderRadius: 999,
                                        bgcolor: isGemBarFull ? '#10b981' : '#0284c7',
                                        ...(gemPct === 0 && { display: 'none' }),
                                    },
                                }}
                            />
                        </Box>
                    )}
                </Box>

                {/* Next Unit Quick Link */}
                {nextTier && (
                    <Box
                        component="button"
                        type="button"
                        onClick={() => onSelectTierIdx(Math.min(totalTiers - 1, tierIdx + 1))}
                        sx={{
                            width: '100%',
                            mb: weekDays.length > 0 ? 1.5 : 0,
                            px: 1.25,
                            py: 0.65,
                            border: 'none',
                            borderRadius: 1.75,
                            bgcolor: 'transparent',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            color: textSecondary,
                            transition: 'background-color 120ms ease, color 120ms ease',
                            '&:hover': {
                                bgcolor: subtleBg,
                                color: textPrimary,
                            },
                        }}
                    >
                        <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.72rem' }}>
                            {t('courseSidebar.next')} {t('courseSidebar.unit')}{' '}
                            {tierIdx + 2} · {localizedNextTier?.name}
                        </Typography>
                        <ChevronRightRoundedIcon sx={{ fontSize: 16 }} />
                    </Box>
                )}

                {/* 7-Day Streak Row */}
                {weekDays.length > 0 && (
                    <Box sx={{ pt: { xs: 1.15, lg: 1.5 }, borderTop: `1px solid ${cardBorder}` }}>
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
                            {t('courseSidebar.unlockAll10MasteryUnits')}
                        </Typography>
                        <Typography
                            variant="caption"
                            sx={{ color: textSecondary, display: 'block', mb: 1.75, lineHeight: 1.5 }}
                        >
                            {t('courseSidebar.unlimitedShieldsFullBeginnerTo')}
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
                            {t('courseSidebar.unlockPro599Mo')}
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
                            ? t('courseSidebar.unlockGems', { missingGems: currentUnlock.missingGems })
                            : t('courseSidebar.earnGemsInTier', {
                                  tierName: translateTierName(currentUnlock.previousTierName, lang),
                              })}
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
                        {totalLessonsInTier === 0
                            ? t('courseSidebar.noTasksYet')
                            : completedCountInTier >= totalLessonsInTier
                              ? t('courseSidebar.reviewUnit')
                              : t('courseSidebar.continuePath')}
                    </Button>
                )}

                {totalCompletedInCourse > 0 && (
                    <Button
                        size="small"
                        onClick={() => setResetDialogOpen(true)}
                        sx={{
                            textTransform: 'none',
                            fontWeight: 700,
                            color: textSecondary,
                            fontSize: '0.76rem',
                            '&:hover': { color: LOSS_RED },
                        }}
                    >
                        {t('courseSidebar.resetProgress')}
                    </Button>
                )}
            </Stack>
            </Stack>

            <Dialog
                open={resetDialogOpen}
                onClose={() => setResetDialogOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: '16px',
                        bgcolor: cardBg,
                        border: `1px solid ${cardBorder}`,
                    },
                }}
            >
                <DialogTitle sx={{ fontWeight: 900, fontSize: '1.05rem', color: textPrimary, pb: 1 }}>
                    {t('courseSidebar.resetCourseProgress')}
                </DialogTitle>
                <DialogContent>
                    <Typography
                        variant="body2"
                        sx={{ color: textSecondary, lineHeight: 1.6, mb: 1.75 }}
                    >
                        {isKo ? (
                            <>
                                이 작업은{' '}
                                <Box component="span" sx={{ fontWeight: 800, color: textPrimary }}>
                                    {localizedTopicName}
                                </Box>
                                의 완료 표시와 기억 복습 진행도를 초기화하여 유닛 1부터 코스를
                                다시 연습할 수 있게 합니다.
                            </>
                        ) : isJa ? (
                            <>
                                これにより{' '}
                                <Box component="span" sx={{ fontWeight: 800, color: textPrimary }}>
                                    {localizedTopicName}
                                </Box>
                                の完了マークと記憶復習の進捗がリセットされ、ユニット1からコースを
                                やり直せます。
                            </>
                        ) : isRu ? (
                            <>
                                Это сбросит отметки о прохождении и прогресс повторения памяти для{' '}
                                <Box component="span" sx={{ fontWeight: 800, color: textPrimary }}>
                                    {localizedTopicName}
                                </Box>
                                , чтобы вы могли пройти курс заново с раздела 1.
                            </>
                        ) : isFr ? (
                            <>
                                Cela effacera vos coches de réussite et votre progression en
                                Révision mémoire pour{' '}
                                <Box component="span" sx={{ fontWeight: 800, color: textPrimary }}>
                                    {localizedTopicName}
                                </Box>{' '}
                                afin que vous puissiez recommencer le cours depuis l’Unité 1.
                            </>
                        ) : isPt ? (
                            <>
                                Isso apagará suas marcas de conclusão e o progresso da Revisão de
                                Memória de{' '}
                                <Box component="span" sx={{ fontWeight: 800, color: textPrimary }}>
                                    {localizedTopicName}
                                </Box>{' '}
                                para que você possa praticar o curso novamente desde a Unidade 1.
                            </>
                        ) : isEs ? (
                            <>
                                Esto borrará tus marcas de completado y el repaso de memoria de{' '}
                                <Box component="span" sx={{ fontWeight: 800, color: textPrimary }}>
                                    {localizedTopicName}
                                </Box>{' '}
                                para que puedas volver a practicar el curso desde la Unidad 1.
                            </>
                        ) : (
                            <>
                                This will clear your completed checkmarks and Memory Review progress
                                for{' '}
                                <Box component="span" sx={{ fontWeight: 800, color: textPrimary }}>
                                    {topicName}
                                </Box>{' '}
                                so you can practice the course again from Unit 1.
                            </>
                        )}
                    </Typography>

                    <Stack
                        direction="row"
                        spacing={1.25}
                        alignItems="flex-start"
                        sx={{
                            p: 1.5,
                            borderRadius: 2,
                            bgcolor: darkCanvas ? alpha('#0284c7', 0.12) : '#f0f9ff',
                            border: `1px solid ${darkCanvas ? alpha('#38bdf8', 0.25) : '#bae6fd'}`,
                        }}
                    >
                        <MuleGemIcon size={20} sx={{ mt: 0.15, flexShrink: 0 }} />
                        <Typography
                            variant="caption"
                            sx={{ color: textPrimary, lineHeight: 1.55, fontWeight: 600 }}
                        >
                            {isKo ? (
                                <>
                                    <strong>Mule Gems는 1회성 보상입니다.</strong> 이미 획득한
                                    Mule Gems는 유지되며, 이미 완료한 과제를 다시 풀어도 새 젬은
                                    지급되지 않습니다.
                                </>
                            ) : isJa ? (
                                <>
                                    <strong>Mule Gemsは1回限りの報酬です。</strong>すでに獲得した
                                    Mule Gemsは保持されますが、完了済みのタスクを再プレイしても
                                    新しいジェムは付与されません。
                                </>
                            ) : isRu ? (
                                <>
                                    <strong>Mule Gems выдаются один раз.</strong> Уже заработанные
                                    Mule Gems сохранятся, но повторное прохождение завершённых
                                    заданий не принесёт новых кристаллов.
                                </>
                            ) : isFr ? (
                                <>
                                    <strong>
                                        Les Gemmes Mule sont des récompenses uniques.
                                    </strong>{' '}
                                    Vous conserverez les Gemmes Mule déjà gagnées, et rejouer des
                                    tâches déjà terminées n’attribuera pas de nouvelles gemmes.
                                </>
                            ) : isPt ? (
                                <>
                                    <strong>Mule Gems são recompensas únicas.</strong> Você manterá
                                    as Mule Gems que já ganhou, e repetir tarefas já concluídas não
                                    concederá novas gemas.
                                </>
                            ) : isEs ? (
                                <>
                                    <strong>Las Gemas Mule son recompensas únicas.</strong>{' '}
                                    Conservarás las Gemas Mule que ya ganaste, y repetir tareas ya
                                    completadas no otorgará gemas nuevas.
                                </>
                            ) : (
                                <>
                                    <strong>Mule Gems are one-time rewards.</strong> You will keep
                                    the Mule Gems you already earned, and replaying tasks you
                                    already completed will not award new gems.
                                </>
                            )}
                        </Typography>
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2.25, pt: 0.5, gap: 1 }}>
                    <Button
                        size="small"
                        variant="outlined"
                        onClick={() => setResetDialogOpen(false)}
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 700,
                            borderColor: cardBorder,
                            color: textSecondary,
                        }}
                    >
                        {t('courseSidebar.cancel')}
                    </Button>
                    <Button
                        size="small"
                        variant="contained"
                        disableElevation
                        onClick={() => {
                            setResetDialogOpen(false);
                            onResetProgress();
                        }}
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 800,
                            bgcolor: LOSS_RED,
                            '&:hover': { bgcolor: '#dc2626' },
                        }}
                    >
                        {t('courseSidebar.resetProgress')}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
