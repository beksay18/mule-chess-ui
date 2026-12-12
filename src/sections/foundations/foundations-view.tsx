import { useMemo, useState, useEffect, useCallback } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';

import {
    getFoundationsRoadmap,
    skipFoundationChapter,
    type FoundationChapter,
    type FoundationLessonNode,
    type FoundationLessonType,
    type FoundationRoadmapResponse,
} from 'src/api/foundations';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';

const PATH_OFFSETS = [0, 32, 48, 32, 0, -32, -48, -32];

const pulseRing = keyframes`
  0% { transform: scale(0.95); opacity: 0.7; }
  50% { transform: scale(1.06); opacity: 1; }
  100% { transform: scale(0.95); opacity: 0.7; }
`;

function LessonIcon({ type, fontSize = 26 }: { type: FoundationLessonType; fontSize?: number }) {
    if (type === 'DRILL') return <FitnessCenterRoundedIcon sx={{ fontSize }} />;
    if (type === 'MASTERY') return <EmojiEventsRoundedIcon sx={{ fontSize }} />;
    return <MenuBookRoundedIcon sx={{ fontSize }} />;
}

function findInitialChapterIndex(chapters: FoundationChapter[]): number {
    const firstIncomplete = chapters.findIndex((c) => c.completedLessons < c.totalLessons);
    return firstIncomplete >= 0 ? firstIncomplete : 0;
}

export function FoundationsView() {
    const router = useRouter();
    const [roadmap, setRoadmap] = useState<FoundationRoadmapResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [chapterIdx, setChapterIdx] = useState(0);
    const [skipDialogOpen, setSkipDialogOpen] = useState(false);
    const [skipping, setSkipping] = useState(false);

    const loadRoadmap = useCallback(async (selectCurrentChapter = false) => {
        setLoading(true);
        setError('');
        try {
            const data = await getFoundationsRoadmap();
            setRoadmap(data);
            if (selectCurrentChapter && data.chapters.length > 0) {
                setChapterIdx(findInitialChapterIndex(data.chapters));
            }
        } catch {
            setError('Could not load Foundations curriculum. Please refresh and try again.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadRoadmap(true);
    }, [loadRoadmap]);

    const currentChapter = useMemo(() => {
        if (!roadmap || roadmap.chapters.length === 0) return null;
        return roadmap.chapters[Math.min(chapterIdx, roadmap.chapters.length - 1)];
    }, [roadmap, chapterIdx]);

    const nextChapter = useMemo(() => {
        if (!roadmap || chapterIdx + 1 >= roadmap.chapters.length) return null;
        return roadmap.chapters[chapterIdx + 1];
    }, [roadmap, chapterIdx]);

    const handleRoadmapUpdated = (updated: FoundationRoadmapResponse) => {
        setRoadmap(updated);
        if (updated.chapters.length > 0) {
            setChapterIdx(findInitialChapterIndex(updated.chapters));
        }
    };

    const handleConfirmSkip = async () => {
        if (!currentChapter) return;
        setSkipping(true);
        try {
            const updated = await skipFoundationChapter(currentChapter.id);
            setSkipDialogOpen(false);
            handleRoadmapUpdated(updated);
        } catch {
            setError('Could not skip this chapter. Please try again.');
        } finally {
            setSkipping(false);
        }
    };

    const handleNodeClick = (lesson: FoundationLessonNode) => {
        if (lesson.status === 'LOCKED') return;
        router.push(`/foundations/lessons/${lesson.id}`);
    };

    if (loading) {
        return (
            <DashboardContent maxWidth="lg">
                <Box sx={{ py: 12, display: 'flex', justifyContent: 'center' }}>
                    <CircularProgress sx={{ color: BRAND_BLUE }} />
                </Box>
            </DashboardContent>
        );
    }

    if (error || !roadmap || !currentChapter) {
        return (
            <DashboardContent maxWidth="lg">
                <Alert severity="error">{error || 'No Foundations chapters found.'}</Alert>
            </DashboardContent>
        );
    }

    const chapterProgressPct =
        currentChapter.totalLessons > 0
            ? Math.round((currentChapter.completedLessons / currentChapter.totalLessons) * 100)
            : 0;

    return (
        <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
            <Box
                sx={{
                    maxWidth: 960,
                    mx: 'auto',
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', md: '1fr 310px' },
                    gap: { xs: 3, md: 5 },
                    alignItems: 'start',
                }}
            >
                {/* Center Winding Path */}
                <Stack spacing={4.5} sx={{ minWidth: 0 }}>
                    {currentChapter.sections.map((section) => {
                        const accent = section.accentColor || BRAND_BLUE;

                        return (
                            <Box key={section.id}>
                                {/* Clean Section Banner */}
                                <Paper
                                    elevation={0}
                                    sx={{
                                        p: { xs: 2.25, sm: 2.75 },
                                        mb: 4,
                                        borderRadius: 3,
                                        bgcolor: accent,
                                        color: '#ffffff',
                                        boxShadow: `0 10px 24px ${alpha(accent, 0.22)}`,
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="flex-start"
                                        justifyContent="space-between"
                                        spacing={2}
                                    >
                                        <Box>
                                            <Typography
                                                variant="caption"
                                                sx={{
                                                    fontWeight: 700,
                                                    letterSpacing: '0.08em',
                                                    color: alpha('#ffffff', 0.82),
                                                    textTransform: 'uppercase',
                                                }}
                                            >
                                                Section {section.sectionNumber}
                                            </Typography>
                                            <Typography
                                                variant="h5"
                                                sx={{ fontWeight: 800, color: '#ffffff', mt: 0.25 }}
                                            >
                                                {section.title}
                                            </Typography>
                                            {section.description && (
                                                <Typography
                                                    variant="body2"
                                                    sx={{ color: alpha('#ffffff', 0.88), mt: 0.5 }}
                                                >
                                                    {section.description}
                                                </Typography>
                                            )}
                                        </Box>
                                        <Chip
                                            label={`${section.completedLessons}/${section.totalLessons}`}
                                            size="small"
                                            sx={{
                                                fontWeight: 800,
                                                bgcolor: alpha('#ffffff', 0.2),
                                                color: '#ffffff',
                                                flexShrink: 0,
                                            }}
                                        />
                                    </Stack>
                                </Paper>

                                {/* Winding Lesson Path */}
                                <Box
                                    sx={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: 3.25,
                                        py: 0.5,
                                    }}
                                >
                                    {section.lessons.map((lesson, idx) => {
                                        const offset = PATH_OFFSETS[idx % PATH_OFFSETS.length];
                                        const isCurrent = lesson.status === 'CURRENT';
                                        const isCompleted = lesson.status === 'COMPLETED';
                                        const isLocked = lesson.status === 'LOCKED';

                                        const nodeBg = isCurrent
                                            ? ACCENT_ORANGE
                                            : isCompleted
                                              ? accent
                                              : '#e2e8f0';
                                        const nodeColor = isCurrent || isCompleted ? '#ffffff' : '#64748b';

                                        return (
                                            <Stack
                                                key={lesson.id}
                                                alignItems="center"
                                                spacing={1}
                                                sx={{
                                                    transform: `translateX(${offset}px)`,
                                                }}
                                            >
                                                <Box
                                                    sx={{
                                                        position: 'relative',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                    }}
                                                >
                                                    {/* Floating START speech bubble for active node */}
                                                    {isCurrent && (
                                                        <Box
                                                            onClick={() => handleNodeClick(lesson)}
                                                            sx={{
                                                                position: 'absolute',
                                                                right: 'calc(100% + 16px)',
                                                                bgcolor: '#ffffff',
                                                                color: ACCENT_ORANGE,
                                                                px: 1.75,
                                                                py: 0.65,
                                                                borderRadius: 2,
                                                                fontWeight: 800,
                                                                fontSize: '0.75rem',
                                                                letterSpacing: '0.06em',
                                                                border: `1px solid ${alpha(ACCENT_ORANGE, 0.35)}`,
                                                                boxShadow: `0 6px 16px ${alpha(ACCENT_ORANGE, 0.18)}`,
                                                                cursor: 'pointer',
                                                                whiteSpace: 'nowrap',
                                                                '&::after': {
                                                                    content: '""',
                                                                    position: 'absolute',
                                                                    right: -6,
                                                                    top: '50%',
                                                                    transform: 'translateY(-50%) rotate(45deg)',
                                                                    width: 10,
                                                                    height: 10,
                                                                    bgcolor: '#ffffff',
                                                                    borderRight: `1px solid ${alpha(ACCENT_ORANGE, 0.35)}`,
                                                                    borderTop: `1px solid ${alpha(ACCENT_ORANGE, 0.35)}`,
                                                                },
                                                            }}
                                                        >
                                                            START
                                                        </Box>
                                                    )}

                                                    {/* Outer halo ring on current node */}
                                                    {isCurrent && (
                                                        <Box
                                                            sx={{
                                                                position: 'absolute',
                                                                width: 82,
                                                                height: 82,
                                                                borderRadius: '50%',
                                                                border: `3px solid ${alpha(ACCENT_ORANGE, 0.4)}`,
                                                                animation: `${pulseRing} 2.2s ease-in-out infinite`,
                                                                pointerEvents: 'none',
                                                            }}
                                                        />
                                                    )}

                                                    <Tooltip
                                                        title={
                                                            isLocked
                                                                ? 'Complete previous lessons to unlock'
                                                                : `${lesson.title} (+${lesson.xpReward} XP)`
                                                        }
                                                        arrow
                                                        placement="right"
                                                    >
                                                        <Box
                                                            component="button"
                                                            type="button"
                                                            onClick={() => handleNodeClick(lesson)}
                                                            disabled={isLocked}
                                                            aria-label={lesson.title}
                                                            sx={{
                                                                position: 'relative',
                                                                width: 64,
                                                                height: 64,
                                                                borderRadius: '50%',
                                                                border: 'none',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                bgcolor: nodeBg,
                                                                color: nodeColor,
                                                                cursor: isLocked ? 'not-allowed' : 'pointer',
                                                                boxShadow: isCurrent
                                                                    ? `0 6px 0 #c2410c, 0 12px 24px ${alpha(ACCENT_ORANGE, 0.25)}`
                                                                    : isCompleted
                                                                      ? `0 5px 0 ${alpha('#0f172a', 0.22)}, 0 8px 18px ${alpha(accent, 0.22)}`
                                                                      : '0 4px 0 #cbd5e1',
                                                                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                                                                '&:hover': !isLocked
                                                                    ? {
                                                                          transform: 'translateY(-2px)',
                                                                      }
                                                                    : undefined,
                                                                '&:active': !isLocked
                                                                    ? {
                                                                          transform: 'translateY(2px)',
                                                                      }
                                                                    : undefined,
                                                            }}
                                                        >
                                                            <LessonIcon type={lesson.lessonType} />

                                                            {isCompleted && (
                                                                <Box
                                                                    sx={{
                                                                        position: 'absolute',
                                                                        bottom: -2,
                                                                        right: -2,
                                                                        width: 22,
                                                                        height: 22,
                                                                        borderRadius: '50%',
                                                                        bgcolor: '#16a34a',
                                                                        color: '#ffffff',
                                                                        border: '2px solid #ffffff',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                    }}
                                                                >
                                                                    <CheckRoundedIcon sx={{ fontSize: 14 }} />
                                                                </Box>
                                                            )}

                                                            {isLocked && (
                                                                <Box
                                                                    sx={{
                                                                        position: 'absolute',
                                                                        bottom: -2,
                                                                        right: -2,
                                                                        width: 22,
                                                                        height: 22,
                                                                        borderRadius: '50%',
                                                                        bgcolor: '#94a3b8',
                                                                        color: '#ffffff',
                                                                        border: '2px solid #ffffff',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                    }}
                                                                >
                                                                    <LockRoundedIcon sx={{ fontSize: 12 }} />
                                                                </Box>
                                                            )}
                                                        </Box>
                                                    </Tooltip>
                                                </Box>

                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        fontWeight: isCurrent ? 700 : 600,
                                                        color: isLocked ? 'text.disabled' : '#334155',
                                                        textAlign: 'center',
                                                        maxWidth: 160,
                                                        lineHeight: 1.3,
                                                    }}
                                                >
                                                    {lesson.title}
                                                </Typography>
                                            </Stack>
                                        );
                                    })}
                                </Box>
                            </Box>
                        );
                    })}
                </Stack>

                {/* Right Sticky Progress & Streak Sidebar */}
                <Stack spacing={2.5} sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
                    {/* Chapter Progress Card */}
                    <Paper
                        elevation={0}
                        sx={{
                            p: 2.5,
                            borderRadius: 3,
                            bgcolor: '#ffffff',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)',
                        }}
                    >
                        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.5}>
                            <Chip
                                size="small"
                                label={`Chapter ${currentChapter.chapterNumber} of ${roadmap.chapters.length}`}
                                sx={{
                                    fontWeight: 700,
                                    fontSize: '0.75rem',
                                    bgcolor: alpha(BRAND_BLUE, 0.08),
                                    color: BRAND_BLUE,
                                }}
                            />
                            <Stack direction="row" spacing={0.5}>
                                <IconButton
                                    size="small"
                                    disabled={chapterIdx === 0}
                                    onClick={() => setChapterIdx((idx) => Math.max(0, idx - 1))}
                                    aria-label="Previous chapter"
                                >
                                    <ChevronLeftRoundedIcon fontSize="small" />
                                </IconButton>
                                <IconButton
                                    size="small"
                                    disabled={!nextChapter}
                                    onClick={() =>
                                        setChapterIdx((idx) =>
                                            Math.min(roadmap.chapters.length - 1, idx + 1)
                                        )
                                    }
                                    aria-label="Next chapter"
                                >
                                    <ChevronRightRoundedIcon fontSize="small" />
                                </IconButton>
                            </Stack>
                        </Stack>

                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a' }}>
                            {currentChapter.title}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.25, mb: 2 }}>
                            {currentChapter.completedLessons} of {currentChapter.totalLessons} lessons completed
                        </Typography>

                        <LinearProgress
                            variant="determinate"
                            value={chapterProgressPct}
                            sx={{
                                height: 8,
                                borderRadius: 4,
                                bgcolor: '#f1f5f9',
                                '& .MuiLinearProgress-bar': {
                                    borderRadius: 4,
                                    bgcolor: BRAND_BLUE,
                                },
                            }}
                        />
                    </Paper>

                    {/* Daily Streak Card */}
                    <Paper
                        elevation={0}
                        sx={{
                            p: 2.5,
                            borderRadius: 3,
                            bgcolor: '#ffffff',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)',
                        }}
                    >
                        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
                            <Box>
                                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                    {roadmap.currentStreak} Day Streak
                                </Typography>
                                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.25 }}>
                                    {roadmap.completedToday
                                        ? 'Streak completed for today'
                                        : 'Finish a lesson today to keep going'}
                                </Typography>
                            </Box>
                            <LocalFireDepartmentRoundedIcon
                                sx={{
                                    fontSize: 36,
                                    color: roadmap.currentStreak > 0 ? ACCENT_ORANGE : '#cbd5e1',
                                    flexShrink: 0,
                                }}
                            />
                        </Stack>

                        <Stack direction="row" justifyContent="space-between" spacing={0.5} mb={2}>
                            {roadmap.weekDays.map((day) => (
                                <Stack key={day.date} alignItems="center" spacing={0.75}>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 700,
                                            color: day.today || day.completed ? ACCENT_ORANGE : 'text.secondary',
                                        }}
                                    >
                                        {day.label}
                                    </Typography>
                                    <Box
                                        sx={{
                                            width: 28,
                                            height: 28,
                                            borderRadius: 1.5,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            bgcolor: day.completed ? ACCENT_ORANGE : '#f1f5f9',
                                            color: day.completed ? '#ffffff' : 'transparent',
                                            border: day.today && !day.completed
                                                ? `1.5px solid ${alpha(ACCENT_ORANGE, 0.6)}`
                                                : '1px solid transparent',
                                        }}
                                    >
                                        <CheckRoundedIcon sx={{ fontSize: 16 }} />
                                    </Box>
                                </Stack>
                            ))}
                        </Stack>

                        <Box
                            sx={{
                                pt: 1.5,
                                borderTop: '1px solid #f1f5f9',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                            }}
                        >
                            <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                                Total Experience
                            </Typography>
                            <Chip
                                size="small"
                                label={`${roadmap.totalXp} XP`}
                                sx={{
                                    fontWeight: 800,
                                    bgcolor: alpha(BRAND_BLUE, 0.08),
                                    color: BRAND_BLUE,
                                }}
                            />
                        </Box>
                    </Paper>

                    {/* Skip Ahead Action */}
                    {currentChapter.completedLessons < currentChapter.totalLessons && (
                        <Button
                            fullWidth
                            variant="outlined"
                            onClick={() => setSkipDialogOpen(true)}
                            sx={{
                                py: 1.2,
                                borderRadius: 2.5,
                                textTransform: 'none',
                                fontWeight: 700,
                                fontSize: '0.875rem',
                                color: '#64748b',
                                bgcolor: '#ffffff',
                                borderColor: '#e2e8f0',
                                '&:hover': {
                                    color: ACCENT_ORANGE,
                                    borderColor: alpha(ACCENT_ORANGE, 0.45),
                                    bgcolor: alpha(ACCENT_ORANGE, 0.04),
                                },
                            }}
                        >
                            This is too easy for me
                        </Button>
                    )}
                </Stack>
            </Box>

            {/* Skip Chapter Confirmation */}
            <Dialog open={skipDialogOpen} onClose={() => setSkipDialogOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontWeight: 800 }}>Skip Chapter {currentChapter.chapterNumber}?</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Mark all remaining lessons in <strong>{currentChapter.title}</strong> as complete
                        {nextChapter ? ` and unlock Chapter ${nextChapter.chapterNumber}` : ''}?
                    </DialogContentText>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2.5 }}>
                    <Button onClick={() => setSkipDialogOpen(false)} sx={{ textTransform: 'none' }}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleConfirmSkip}
                        disabled={skipping}
                        sx={{
                            textTransform: 'none',
                            fontWeight: 700,
                            bgcolor: ACCENT_ORANGE,
                            '&:hover': { bgcolor: '#c2410c' },
                        }}
                    >
                        {skipping ? 'Unlocking…' : 'Skip ahead'}
                    </Button>
                </DialogActions>
            </Dialog>
        </DashboardContent>
    );
}
