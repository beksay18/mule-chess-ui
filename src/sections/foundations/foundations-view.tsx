import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';

import { getCurrentUser } from 'src/api';
import { MuleGemIcon } from 'src/components/gem';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import { useAppDarkMode } from 'src/utils/app-theme-mode';
import {
    LEARN_MODULES,
    type LearnTabId,
    getStageMaxGems,
    loadLearnProgress,
    clearLearnProgress,
    getCategoriesForTab,
    type LearnProgressMap,
} from 'src/utils/learn-chess-data';
import { LearnModuleIcon } from './learn-module-icon';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#10b981';

const CATEGORY_ACCENTS = [
    '#3b6eb5', // Soft Navy Blue
    '#2f8f83', // Calm Sage Teal
    '#b7791f', // Muted Warm Ochre
    '#6b5ca5', // Soft Slate Violet
    '#2b7a9b', // Muted Ocean
    '#a3536b', // Dusty Rose
];

export function FoundationsView() {
    const router = useRouter();
    const user = getCurrentUser();
    const { darkMode } = useAppDarkMode();
    const [searchParams, setSearchParams] = useSearchParams();

    const initialTab: LearnTabId = searchParams.get('tab') === 'practice' ? 'practice' : 'basics';
    const [activeTab, setActiveTab] = useState<LearnTabId>(initialTab);
    const [progress, setProgress] = useState<LearnProgressMap>(() => loadLearnProgress(user?.userId));
    const [resetOpen, setResetOpen] = useState(false);

    useEffect(() => {
        const t = searchParams.get('tab');
        if (t === 'basics' || t === 'practice') {
            setActiveTab(t);
        }
    }, [searchParams]);

    useEffect(() => {
        const refreshProgress = () => setProgress(loadLearnProgress(user?.userId));
        refreshProgress();
        window.addEventListener('mule-gems-updated', refreshProgress);
        return () => window.removeEventListener('mule-gems-updated', refreshProgress);
    }, [user?.userId]);

    const handleTabChange = (next: LearnTabId) => {
        setActiveTab(next);
        setSearchParams({ tab: next }, { replace: true });
    };

    const categories = useMemo(() => getCategoriesForTab(activeTab), [activeTab]);

    const tabStats = useMemo(() => {
        const mods = LEARN_MODULES.filter((m) => m.tab === activeTab);
        let totalStages = 0;
        let completedStages = 0;
        let earnedGems = 0;
        let maxGems = 0;

        for (const m of mods) {
            totalStages += m.stages.length;
            for (const s of m.stages) {
                const stageMax = getStageMaxGems(s);
                maxGems += stageMax;
                const earned = Math.min(progress[s.id] || 0, stageMax);
                if (earned > 0) {
                    completedStages += 1;
                    earnedGems += earned;
                }
            }
        }

        const pct = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;
        return {
            totalStages,
            completedStages,
            earnedGems,
            maxGems,
            pct,
        };
    }, [activeTab, progress]);

    const nextUpModule = useMemo(() => {
        const mods = LEARN_MODULES.filter((m) => m.tab === activeTab);
        const inProgress = mods.find((m) => {
            const done = m.stages.filter((s) => (progress[s.id] || 0) > 0).length;
            return done > 0 && done < m.stages.length;
        });
        if (inProgress) return inProgress;
        const firstIncomplete = mods.find((m) =>
            m.stages.some((s) => (progress[s.id] || 0) === 0)
        );
        return firstIncomplete ?? mods[0] ?? null;
    }, [activeTab, progress]);

    const handleConfirmReset = () => {
        setProgress(clearLearnProgress(user?.userId));
        setResetOpen(false);
    };

    return (
        <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
            <Box sx={{ maxWidth: 1120, mx: 'auto', width: '100%' }}>
                {/* Calm, Airy Header Card */}
                <Paper
                    elevation={0}
                    sx={{
                        mb: 4,
                        p: { xs: 2.25, sm: 3 },
                        borderRadius: 3.5,
                        bgcolor: 'background.paper',
                        border: '1px solid var(--palette-divider)',
                        boxShadow: darkMode
                            ? '0 4px 20px rgba(0, 0, 0, 0.24)'
                            : '0 4px 20px -10px rgba(15, 23, 42, 0.06)',
                    }}
                >
                    <Stack
                        direction={{ xs: 'column', md: 'row' }}
                        alignItems={{ xs: 'stretch', md: 'center' }}
                        justifyContent="space-between"
                        spacing={2.5}
                    >
                        {/* Left: Title + Subtle Mode Switcher */}
                        <Stack spacing={1.75} sx={{ minWidth: 0, flex: 1 }}>
                            <Stack direction="row" alignItems="center" spacing={1.75}>
                                <Box
                                    sx={{
                                        width: 48,
                                        height: 48,
                                        borderRadius: 2.5,
                                        bgcolor: darkMode
                                            ? alpha('#38bdf8', 0.1)
                                            : alpha(BRAND_BLUE, 0.06),
                                        border: `1px solid ${
                                            darkMode
                                                ? alpha('#38bdf8', 0.18)
                                                : alpha(BRAND_BLUE, 0.12)
                                        }`,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0,
                                    }}
                                >
                                    <Box
                                        component="img"
                                        src="/assets/images/mule-chess-logo.png"
                                        alt="Mule Chess"
                                        sx={{
                                            width: 30,
                                            height: 30,
                                            objectFit: 'contain',
                                            display: 'block',
                                            filter: darkMode ? 'brightness(0) invert(1)' : 'none',
                                        }}
                                    />
                                </Box>

                                <Box sx={{ minWidth: 0 }}>
                                    <Typography
                                        variant="h5"
                                        sx={{
                                            fontWeight: 800,
                                            color: 'text.primary',
                                            letterSpacing: '-0.02em',
                                            lineHeight: 1.2,
                                        }}
                                    >
                                        {activeTab === 'basics' ? 'Learn Chess' : 'Practice Tactics'}
                                    </Typography>
                                    <Typography
                                        variant="body2"
                                        sx={{
                                            color: 'text.secondary',
                                            fontWeight: 500,
                                            mt: 0.25,
                                        }}
                                    >
                                        {activeTab === 'basics'
                                            ? 'Master piece movement, rules, and fundamentals step by step.'
                                            : 'Train classic checkmate patterns, tactical motifs, and endgames.'}
                                    </Typography>
                                </Box>
                            </Stack>

                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                                flexWrap="wrap"
                                useFlexGap
                            >
                                <Stack
                                    direction="row"
                                    spacing={0.5}
                                    sx={{
                                        p: 0.45,
                                        borderRadius: 2.25,
                                        bgcolor: 'background.neutral',
                                        border: '1px solid var(--palette-divider)',
                                    }}
                                >
                                    {(
                                        [
                                            {
                                                key: 'basics' as LearnTabId,
                                                label: 'Chess Basics',
                                                icon: <SchoolRoundedIcon sx={{ fontSize: 16 }} />,
                                            },
                                            {
                                                key: 'practice' as LearnTabId,
                                                label: 'Practice',
                                                icon: (
                                                    <FitnessCenterRoundedIcon
                                                        sx={{ fontSize: 16 }}
                                                    />
                                                ),
                                            },
                                        ]
                                    ).map((tab) => {
                                        const active = activeTab === tab.key;
                                        return (
                                            <Box
                                                key={tab.key}
                                                component="button"
                                                type="button"
                                                onClick={() => handleTabChange(tab.key)}
                                                sx={{
                                                    px: 1.75,
                                                    py: 0.7,
                                                    borderRadius: 1.75,
                                                    border: 'none',
                                                    cursor: 'pointer',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: 0.75,
                                                    fontWeight: active ? 700 : 600,
                                                    fontSize: '0.82rem',
                                                    bgcolor: active
                                                        ? 'background.paper'
                                                        : 'transparent',
                                                    color: active
                                                        ? 'text.primary'
                                                        : 'text.secondary',
                                                    boxShadow: active
                                                        ? darkMode
                                                            ? '0 2px 6px rgba(0, 0, 0, 0.3)'
                                                            : '0 1px 4px rgba(15, 23, 42, 0.08)'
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

                                {tabStats.completedStages > 0 && (
                                    <Button
                                        size="small"
                                        startIcon={<RestartAltRoundedIcon sx={{ fontSize: 15 }} />}
                                        onClick={() => setResetOpen(true)}
                                        sx={{
                                            textTransform: 'none',
                                            fontWeight: 600,
                                            fontSize: '0.76rem',
                                            color: 'text.secondary',
                                            borderRadius: 2,
                                            px: 1.15,
                                            '&:hover': {
                                                color: 'error.main',
                                                bgcolor: alpha('#ef4444', 0.08),
                                            },
                                        }}
                                    >
                                        Reset
                                    </Button>
                                )}
                            </Stack>
                        </Stack>

                        {/* Right: Clean Progress Summary + Calm Brand Continue Button */}
                        <Box
                            sx={{
                                width: { xs: '100%', md: 290 },
                                flexShrink: 0,
                                p: 2,
                                borderRadius: 2.75,
                                bgcolor: 'background.neutral',
                                border: '1px solid var(--palette-divider)',
                            }}
                        >
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                mb={0.85}
                            >
                                <Typography
                                    variant="caption"
                                    sx={{ fontWeight: 700, color: 'text.secondary' }}
                                >
                                    Progress · {tabStats.pct}%
                                </Typography>
                                <Stack direction="row" alignItems="center" spacing={0.45}>
                                    <MuleGemIcon size={15} />
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 700,
                                            color: 'text.primary',
                                            fontVariantNumeric: 'tabular-nums',
                                        }}
                                    >
                                        {tabStats.earnedGems}/{tabStats.maxGems}
                                    </Typography>
                                </Stack>
                            </Stack>

                            <LinearProgress
                                variant="determinate"
                                value={tabStats.pct}
                                sx={{
                                    height: 6,
                                    borderRadius: 999,
                                    mb: 1.5,
                                    bgcolor: darkMode ? '#243642' : '#e2e8f0',
                                    '& .MuiLinearProgress-bar': {
                                        borderRadius: 999,
                                        bgcolor: darkMode ? '#38bdf8' : BRAND_BLUE,
                                    },
                                }}
                            />

                            {nextUpModule && (
                                <Button
                                    fullWidth
                                    size="small"
                                    variant="contained"
                                    endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
                                    onClick={() =>
                                        router.push(`/foundations/learn/${nextUpModule.id}`)
                                    }
                                    sx={{
                                        py: 0.9,
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        fontSize: '0.82rem',
                                        bgcolor: BRAND_BLUE,
                                        color: '#ffffff',
                                        boxShadow: 'none',
                                        '&:hover': {
                                            bgcolor: '#12427a',
                                            boxShadow: 'none',
                                        },
                                    }}
                                >
                                    {tabStats.completedStages > 0
                                        ? `Continue: ${nextUpModule.title}`
                                        : `Start: ${nextUpModule.title}`}
                                </Button>
                            )}
                        </Box>
                    </Stack>
                </Paper>

                {/* Category Sections */}
                <Stack spacing={4}>
                    {categories.map((group, catIdx) => {
                        const categoryAccent =
                            CATEGORY_ACCENTS[catIdx % CATEGORY_ACCENTS.length];
                        const masteredInCat = group.modules.filter((m) => {
                            const done = m.stages.filter((s) => (progress[s.id] || 0) > 0).length;
                            return m.stages.length > 0 && done >= m.stages.length;
                        }).length;

                        return (
                            <Box key={group.name}>
                                {/* Quiet Category Heading */}
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    spacing={1.5}
                                    mb={1.75}
                                >
                                    <Typography
                                        variant="overline"
                                        sx={{
                                            fontWeight: 800,
                                            fontSize: '0.76rem',
                                            letterSpacing: '0.08em',
                                            color: 'text.secondary',
                                        }}
                                    >
                                        {group.name}
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 700,
                                            fontSize: '0.72rem',
                                            color:
                                                masteredInCat === group.modules.length
                                                    ? SUCCESS_GREEN
                                                    : 'text.secondary',
                                        }}
                                    >
                                        {masteredInCat}/{group.modules.length} completed
                                    </Typography>
                                </Stack>

                                {/* Spacious Soft Module Cards */}
                                <Box
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: {
                                            xs: '1fr',
                                            sm: 'repeat(auto-fill, minmax(275px, 1fr))',
                                        },
                                        gap: 2,
                                    }}
                                >
                                    {group.modules.map((mod) => {
                                        const doneCount = mod.stages.filter(
                                            (s) => (progress[s.id] || 0) > 0
                                        ).length;
                                        const totalCount = mod.stages.length;
                                        const isComplete =
                                            totalCount > 0 && doneCount >= totalCount;
                                        const isInProgress = doneCount > 0 && !isComplete;

                                        let modEarnedGems = 0;
                                        let modMaxGems = 0;
                                        for (const s of mod.stages) {
                                            const sMax = getStageMaxGems(s);
                                            modMaxGems += sMax;
                                            modEarnedGems += Math.min(progress[s.id] || 0, sMax);
                                        }

                                        const pct =
                                            totalCount > 0
                                                ? Math.round((doneCount / totalCount) * 100)
                                                : 0;

                                        const tone = isComplete
                                            ? SUCCESS_GREEN
                                            : isInProgress
                                              ? BRAND_BLUE
                                              : categoryAccent;

                                        return (
                                            <Paper
                                                key={mod.id}
                                                elevation={0}
                                                onClick={() =>
                                                    router.push(`/foundations/learn/${mod.id}`)
                                                }
                                                sx={{
                                                    p: 2.25,
                                                    borderRadius: 3,
                                                    bgcolor: 'background.paper',
                                                    border: '1px solid',
                                                    borderColor: isComplete
                                                        ? alpha(SUCCESS_GREEN, 0.3)
                                                        : isInProgress
                                                          ? alpha(BRAND_BLUE, darkMode ? 0.4 : 0.28)
                                                          : 'divider',
                                                    boxShadow: darkMode
                                                        ? '0 2px 10px rgba(0, 0, 0, 0.18)'
                                                        : '0 2px 10px -6px rgba(15, 23, 42, 0.05)',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    justifyContent: 'space-between',
                                                    gap: 1.75,
                                                    transition:
                                                        'transform 150ms ease, border-color 150ms ease, box-shadow 150ms ease',
                                                    '&:hover': {
                                                        transform: 'translateY(-2px)',
                                                        borderColor: alpha(
                                                            tone,
                                                            darkMode ? 0.55 : 0.45
                                                        ),
                                                        boxShadow: darkMode
                                                            ? '0 8px 20px rgba(0, 0, 0, 0.32)'
                                                            : '0 8px 20px -10px rgba(15, 23, 42, 0.1)',
                                                    },
                                                }}
                                            >
                                                {/* Top Row: Soft Pastel Icon + Title & Subtitle + Status */}
                                                <Stack
                                                    direction="row"
                                                    alignItems="flex-start"
                                                    spacing={1.75}
                                                >
                                                    <Box
                                                        sx={{
                                                            width: 46,
                                                            height: 46,
                                                            borderRadius: 2.25,
                                                            bgcolor: alpha(
                                                                tone,
                                                                darkMode ? 0.16 : 0.1
                                                            ),
                                                            color: darkMode && tone === BRAND_BLUE
                                                                ? '#60a5fa'
                                                                : tone,
                                                            border: `1px solid ${alpha(tone, darkMode ? 0.25 : 0.16)}`,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        <LearnModuleIcon icon={mod.icon} size={24} />
                                                    </Box>

                                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                                        <Stack
                                                            direction="row"
                                                            alignItems="center"
                                                            justifyContent="space-between"
                                                            spacing={1}
                                                        >
                                                            <Typography
                                                                variant="subtitle2"
                                                                noWrap
                                                                sx={{
                                                                    fontWeight: 700,
                                                                    fontSize: '0.94rem',
                                                                    color: 'text.primary',
                                                                    lineHeight: 1.25,
                                                                }}
                                                            >
                                                                {mod.title}
                                                            </Typography>
                                                            {isComplete ? (
                                                                <Box
                                                                    sx={{
                                                                        width: 20,
                                                                        height: 20,
                                                                        borderRadius: '50%',
                                                                        bgcolor: alpha(
                                                                            SUCCESS_GREEN,
                                                                            0.14
                                                                        ),
                                                                        color: SUCCESS_GREEN,
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                        flexShrink: 0,
                                                                    }}
                                                                >
                                                                    <CheckRoundedIcon
                                                                        sx={{ fontSize: 13 }}
                                                                    />
                                                                </Box>
                                                            ) : (
                                                                <Typography
                                                                    variant="caption"
                                                                    sx={{
                                                                        fontSize: '0.7rem',
                                                                        fontWeight: 700,
                                                                        color: isInProgress
                                                                            ? darkMode
                                                                                ? '#60a5fa'
                                                                                : BRAND_BLUE
                                                                            : 'text.secondary',
                                                                        flexShrink: 0,
                                                                    }}
                                                                >
                                                                    {isInProgress
                                                                        ? `${doneCount}/${totalCount}`
                                                                        : `${totalCount} stages`}
                                                                </Typography>
                                                            )}
                                                        </Stack>

                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                color: 'text.secondary',
                                                                fontWeight: 500,
                                                                display: 'block',
                                                                mt: 0.35,
                                                                lineHeight: 1.4,
                                                            }}
                                                        >
                                                            {mod.subtitle}
                                                        </Typography>
                                                    </Box>
                                                </Stack>

                                                {/* Bottom Row: Subtle Progress Bar + Gems */}
                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    spacing={1.5}
                                                >
                                                    <Box sx={{ flex: 1 }}>
                                                        <LinearProgress
                                                            variant="determinate"
                                                            value={pct}
                                                            sx={{
                                                                height: 4,
                                                                borderRadius: 999,
                                                                bgcolor: darkMode
                                                                    ? '#243642'
                                                                    : '#edf2f7',
                                                                '& .MuiLinearProgress-bar': {
                                                                    borderRadius: 999,
                                                                    bgcolor:
                                                                        darkMode &&
                                                                        tone === BRAND_BLUE
                                                                            ? '#60a5fa'
                                                                            : tone,
                                                                },
                                                            }}
                                                        />
                                                    </Box>
                                                    <Stack
                                                        direction="row"
                                                        alignItems="center"
                                                        spacing={0.45}
                                                        sx={{ flexShrink: 0 }}
                                                    >
                                                        <MuleGemIcon size={13} />
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                fontWeight: 700,
                                                                fontSize: '0.7rem',
                                                                color: isComplete
                                                                    ? SUCCESS_GREEN
                                                                    : 'text.secondary',
                                                                fontVariantNumeric: 'tabular-nums',
                                                            }}
                                                        >
                                                            {modEarnedGems}/{modMaxGems}
                                                        </Typography>
                                                    </Stack>
                                                </Stack>
                                            </Paper>
                                        );
                                    })}
                                </Box>
                            </Box>
                        );
                    })}
                </Stack>
            </Box>

            {/* Reset Progress Dialog */}
            <Dialog
                open={resetOpen}
                onClose={() => setResetOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3.5 } }}
            >
                <DialogTitle sx={{ fontWeight: 800 }}>Reset Learn Chess progress?</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        This will clear all earned gems across Chess Basics and Practice so you can
                        replay from the beginning.
                    </DialogContentText>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2.5 }}>
                    <Button onClick={() => setResetOpen(false)} sx={{ textTransform: 'none' }}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        color="error"
                        onClick={handleConfirmReset}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                    >
                        Reset Progress
                    </Button>
                </DialogActions>
            </Dialog>
        </DashboardContent>
    );
}
