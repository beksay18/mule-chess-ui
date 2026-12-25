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
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';

import { getCurrentUser } from 'src/api';
import { MuleGemIcon } from 'src/components/gem';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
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
const ACTIVE_BLUE = '#1d74d8';
const PURPLE_TILE = '#7c3aed';
const SUCCESS_GREEN = '#059669';

export function FoundationsView() {
    const router = useRouter();
    const user = getCurrentUser();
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
        let earnedStars = 0;
        let maxStars = 0;

        for (const m of mods) {
            totalStages += m.stages.length;
            for (const s of m.stages) {
                const stageMax = getStageMaxGems(s);
                maxStars += stageMax;
                const stars = Math.min(progress[s.id] || 0, stageMax);
                if (stars > 0) {
                    completedStages += 1;
                    earnedStars += stars;
                }
            }
        }

        const pct = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;
        return {
            totalStages,
            completedStages,
            earnedStars,
            maxStars,
            pct,
        };
    }, [activeTab, progress]);

    const handleConfirmReset = () => {
        setProgress(clearLearnProgress(user?.userId));
        setResetOpen(false);
    };

    return (
        <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
            <Box sx={{ maxWidth: 1120, mx: 'auto', width: '100%' }}>
                {/* Top Mode Switcher: Chess Basics | Practice */}
                <Paper
                    elevation={0}
                    sx={{
                        mb: 3.5,
                        p: 1.5,
                        borderRadius: 3.5,
                        bgcolor: 'background.paper',
                        border: '1px solid var(--palette-divider)',
                        boxShadow: '0 4px 18px -8px rgba(15, 23, 42, 0.05)',
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        alignItems: { xs: 'stretch', sm: 'center' },
                        justifyContent: 'space-between',
                        gap: 1.5,
                    }}
                >
                    <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{
                            p: 0.5,
                            borderRadius: 2.5,
                            bgcolor: 'background.neutral',
                            border: '1px solid var(--palette-divider)',
                        }}
                    >
                        {(
                            [
                                {
                                    key: 'basics' as LearnTabId,
                                    label: 'Chess Basics',
                                    icon: <SchoolRoundedIcon sx={{ fontSize: 18 }} />,
                                },
                                {
                                    key: 'practice' as LearnTabId,
                                    label: 'Practice',
                                    icon: <FitnessCenterRoundedIcon sx={{ fontSize: 18 }} />,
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
                                        flex: { xs: 1, sm: 'none' },
                                        px: 2.25,
                                        py: 0.9,
                                        borderRadius: 2,
                                        border: 'none',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 1,
                                        fontWeight: 800,
                                        fontSize: '0.85rem',
                                        bgcolor: active ? 'background.paper' : 'transparent',
                                        color: active ? 'text.primary' : 'text.secondary',
                                        boxShadow: active
                                            ? '0 2px 8px rgba(15, 23, 42, 0.08)'
                                            : 'none',
                                        transition: 'all 150ms ease',
                                    }}
                                >
                                    {tab.icon}
                                    <span>{tab.label}</span>
                                </Box>
                            );
                        })}
                    </Stack>

                    <Typography
                        variant="caption"
                        sx={{ fontWeight: 600, color: 'text.secondary', px: 1 }}
                    >
                        {activeTab === 'basics'
                            ? 'Interactive piece gem-collection & chess fundamentals'
                            : 'Checkmate patterns, tactical motifs & endgame drills'}
                    </Typography>
                </Paper>

                {/* Lichess-Inspired Two-Column Hub: Left Sticky Progress Card + Right 2-Column Module Grid */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: '1fr',
                            md: '240px minmax(0, 1fr)',
                            xl: '260px minmax(0, 1fr)',
                        },
                        gap: { xs: 3, md: 3 },
                        alignItems: 'start',
                    }}
                >
                    {/* LEFT STICKY PROGRESS CARD (Lichess "Learn chess by playing!" style) */}
                    <Paper
                        elevation={0}
                        sx={{
                            position: { md: 'sticky' },
                            top: { md: 80, lg: 24 },
                            p: 3,
                            borderRadius: 3.5,
                            bgcolor: 'background.paper',
                            border: '1px solid var(--palette-divider)',
                            boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.06)',
                            textAlign: 'center',
                        }}
                    >
                        <Box
                            sx={{
                                width: 88,
                                height: 88,
                                mx: 'auto',
                                mb: 2,
                                borderRadius: 3.5,
                                bgcolor: alpha(BRAND_BLUE, 0.12),
                                border: `1px solid ${alpha(BRAND_BLUE, 0.25)}`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Box
                                component="img"
                                src="/assets/images/mule-chess-logo.png"
                                alt="Mule Chess"
                                sx={{
                                    width: 54,
                                    height: 54,
                                    objectFit: 'contain',
                                    '[data-color-scheme="dark"] &': {
                                        filter: 'brightness(0) invert(1)',
                                    },
                                }}
                            />
                        </Box>

                        <Typography
                            variant="h5"
                            sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.02em' }}
                        >
                            {activeTab === 'basics' ? 'Learn chess' : 'Practice tactics'}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2.5 }}>
                            {activeTab === 'basics' ? 'by playing!' : 'sharpen your vision!'}
                        </Typography>

                        {/* Blue Progress Pill Bar */}
                        <Box
                            sx={{
                                position: 'relative',
                                borderRadius: 2,
                                overflow: 'hidden',
                                bgcolor: 'background.neutral',
                                border: '1px solid var(--palette-divider)',
                                height: 32,
                                mb: 1.5,
                            }}
                        >
                            <LinearProgress
                                variant="determinate"
                                value={tabStats.pct}
                                sx={{
                                    height: '100%',
                                    bgcolor: 'transparent',
                                    '& .MuiLinearProgress-bar': {
                                        bgcolor: ACTIVE_BLUE,
                                        borderRadius: 0,
                                    },
                                }}
                            />
                            <Typography
                                variant="caption"
                                sx={{
                                    position: 'absolute',
                                    inset: 0,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 800,
                                    color: tabStats.pct > 45 ? '#ffffff' : 'text.primary',
                                }}
                            >
                                Progress: {tabStats.pct}%
                            </Typography>
                        </Box>

                        {/* Star Counter */}
                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="center"
                            spacing={0.5}
                            mb={2}
                        >
                            <MuleGemIcon size={18} />
                            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>
                                {tabStats.earnedStars} / {tabStats.maxStars} gems
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                                ({tabStats.completedStages}/{tabStats.totalStages} stages)
                            </Typography>
                        </Stack>

                        <Button
                            size="small"
                            onClick={() => setResetOpen(true)}
                            disabled={tabStats.completedStages === 0}
                            sx={{
                                textTransform: 'none',
                                fontWeight: 700,
                                fontSize: '0.78rem',
                                color: 'text.secondary',
                                '&:hover': { color: '#dc2626', bgcolor: 'rgba(239, 68, 68, 0.14)' },
                            }}
                        >
                            Reset my progress
                        </Button>
                    </Paper>

                    {/* RIGHT COLUMN: Category Sections with 2-Column Module Cards */}
                    <Stack spacing={4} sx={{ minWidth: 0 }}>
                        {categories.map((group) => (
                            <Box key={group.name}>
                                <Typography
                                    variant="overline"
                                    sx={{
                                        fontWeight: 800,
                                        fontSize: '0.8rem',
                                        letterSpacing: '0.1em',
                                        color: 'text.secondary',
                                        display: 'block',
                                        mb: 1.5,
                                    }}
                                >
                                    {group.name}
                                </Typography>

                                <Box
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: {
                                            xs: '1fr',
                                            sm: 'repeat(auto-fill, minmax(235px, 1fr))',
                                        },
                                        gap: 1.75,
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

                                        const tileBg = isComplete
                                            ? SUCCESS_GREEN
                                            : isInProgress
                                              ? ACTIVE_BLUE
                                              : PURPLE_TILE;

                                        return (
                                            <Paper
                                                key={mod.id}
                                                elevation={0}
                                                onClick={() =>
                                                    router.push(`/foundations/learn/${mod.id}`)
                                                }
                                                sx={{
                                                    position: 'relative',
                                                    overflow: 'hidden',
                                                    p: 2,
                                                    borderRadius: 2.5,
                                                    bgcolor: 'background.paper',
                                                    border: '1.5px solid',
                                                    borderColor: isInProgress
                                                        ? ACTIVE_BLUE
                                                        : isComplete
                                                          ? alpha(SUCCESS_GREEN, 0.45)
                                                          : 'divider',
                                                    boxShadow: isInProgress
                                                        ? `0 6px 20px -8px ${alpha(ACTIVE_BLUE, 0.28)}`
                                                        : '0 2px 10px -4px rgba(15, 23, 42, 0.04)',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 2,
                                                    transition:
                                                        'transform 150ms ease, border-color 150ms ease, box-shadow 150ms ease',
                                                    '&:hover': {
                                                        transform: 'translateY(-2px)',
                                                        borderColor: tileBg,
                                                        boxShadow: `0 10px 24px -10px ${alpha(tileBg, 0.28)}`,
                                                    },
                                                }}
                                            >
                                                {/* Lichess-style Diagonal Corner Progress Ribbon */}
                                                {(isInProgress || isComplete) && (
                                                    <Box
                                                        sx={{
                                                            position: 'absolute',
                                                            top: 10,
                                                            right: -28,
                                                            width: 96,
                                                            py: 0.25,
                                                            transform: 'rotate(45deg)',
                                                            bgcolor: isComplete
                                                                ? SUCCESS_GREEN
                                                                : ACTIVE_BLUE,
                                                            color: '#ffffff',
                                                            textAlign: 'center',
                                                            fontSize: '0.68rem',
                                                            fontWeight: 800,
                                                            boxShadow:
                                                                '0 2px 6px rgba(15, 23, 42, 0.2)',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                        }}
                                                    >
                                                        {isComplete ? (
                                                            <CheckRoundedIcon sx={{ fontSize: 14 }} />
                                                        ) : (
                                                            `${doneCount}/${totalCount}`
                                                        )}
                                                    </Box>
                                                )}

                                                {/* Square Colored Icon Badge */}
                                                <Box
                                                    sx={{
                                                        width: 48,
                                                        height: 48,
                                                        borderRadius: 1.75,
                                                        bgcolor: tileBg,
                                                        color: '#ffffff',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        flexShrink: 0,
                                                        boxShadow: `0 4px 12px ${alpha(tileBg, 0.28)}`,
                                                    }}
                                                >
                                                    <LearnModuleIcon icon={mod.icon} size={27} />
                                                </Box>

                                                <Box sx={{ minWidth: 0, pr: isInProgress || isComplete ? 3.5 : 0 }}>
                                                    <Typography
                                                        variant="subtitle1"
                                                        noWrap
                                                        sx={{
                                                            fontWeight: 800,
                                                            color: 'text.primary',
                                                            lineHeight: 1.25,
                                                        }}
                                                    >
                                                        {mod.title}
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        noWrap
                                                        sx={{
                                                            color: 'text.secondary',
                                                            fontWeight: 500,
                                                            display: 'block',
                                                            mt: 0.25,
                                                        }}
                                                    >
                                                        {mod.subtitle}
                                                    </Typography>
                                                </Box>
                                            </Paper>
                                        );
                                    })}
                                </Box>
                            </Box>
                        ))}
                    </Stack>
                </Box>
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
