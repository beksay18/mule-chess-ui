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
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import FastForwardRoundedIcon from '@mui/icons-material/FastForwardRounded';
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';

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
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';

const pulseHalo = keyframes`
    0%, 100% { transform: scale(0.96); opacity: 0.72; }
    50% { transform: scale(1.09); opacity: 0.25; }
`;

function LessonIcon({ type, fontSize = 22 }: { type: FoundationLessonType; fontSize?: number }) {
    if (type === 'DRILL') return <FitnessCenterRoundedIcon sx={{ fontSize }} />;
    if (type === 'MASTERY') return <EmojiEventsRoundedIcon sx={{ fontSize }} />;
    return <MenuBookRoundedIcon sx={{ fontSize }} />;
}

function getLessonTypeLabel(type: FoundationLessonType): string {
    if (type === 'DRILL') return 'Drill';
    if (type === 'MASTERY') return 'Mastery';
    return 'Lesson';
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
            setError('Could not load Learn Chess curriculum. Please refresh and try again.');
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

    const activeLessonInChapter = useMemo(() => {
        if (!currentChapter) return null;
        for (const section of currentChapter.sections) {
            const found = section.lessons.find((l) => l.status === 'CURRENT');
            if (found) return found;
        }
        return null;
    }, [currentChapter]);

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
                <Box sx={{ py: 14, display: 'flex', justifyContent: 'center' }}>
                    <CircularProgress sx={{ color: BRAND_BLUE }} />
                </Box>
            </DashboardContent>
        );
    }

    if (error || !roadmap || !currentChapter) {
        return (
            <DashboardContent maxWidth="lg">
                <Alert severity="error" sx={{ borderRadius: 2.5 }}>
                    {error || 'No Learn Chess chapters found.'}
                </Alert>
            </DashboardContent>
        );
    }

    const chapterProgressPct =
        currentChapter.totalLessons > 0
            ? Math.round((currentChapter.completedLessons / currentChapter.totalLessons) * 100)
            : 0;

    const resumeLessonId = activeLessonInChapter?.id ?? roadmap.activeLessonId;

    return (
        <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
            <Box sx={{ maxWidth: 1020, mx: 'auto', width: '100%' }}>
                {/* Chapter Switcher Strip */}
                {roadmap.chapters.length > 1 && (
                    <Box
                        sx={{
                            mb: 3,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            overflowX: 'auto',
                            pb: 0.5,
                            '&::-webkit-scrollbar': { height: 4 },
                        }}
                    >
                        {roadmap.chapters.map((chapter, idx) => {
                            const isSelected = idx === chapterIdx;
                            const isComplete =
                                chapter.totalLessons > 0 &&
                                chapter.completedLessons >= chapter.totalLessons;

                            return (
                                <Box
                                    key={chapter.id}
                                    component="button"
                                    type="button"
                                    onClick={() => setChapterIdx(idx)}
                                    sx={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 1,
                                        px: 2,
                                        py: 1,
                                        borderRadius: 2.5,
                                        border: '1px solid',
                                        borderColor: isSelected ? BRAND_BLUE : '#e5e9f0',
                                        bgcolor: isSelected ? BRAND_BLUE : '#ffffff',
                                        color: isSelected ? '#ffffff' : '#334155',
                                        fontWeight: 700,
                                        fontSize: '0.825rem',
                                        whiteSpace: 'nowrap',
                                        cursor: 'pointer',
                                        boxShadow: isSelected
                                            ? `0 6px 16px ${alpha(BRAND_BLUE, 0.22)}`
                                            : '0 1px 4px rgba(15, 23, 42, 0.04)',
                                        transition: 'all 160ms ease',
                                        '&:hover': {
                                            borderColor: isSelected ? BRAND_BLUE : '#cbd5e1',
                                            bgcolor: isSelected ? '#124578' : '#f8fafc',
                                        },
                                    }}
                                >
                                    <Box
                                        component="span"
                                        sx={{
                                            width: 20,
                                            height: 20,
                                            borderRadius: '50%',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '0.7rem',
                                            fontWeight: 800,
                                            bgcolor: isComplete
                                                ? SUCCESS_GREEN
                                                : isSelected
                                                  ? alpha('#ffffff', 0.2)
                                                  : '#eef2f7',
                                            color: isComplete
                                                ? '#ffffff'
                                                : isSelected
                                                  ? '#ffffff'
                                                  : '#475569',
                                        }}
                                    >
                                        {isComplete ? (
                                            <CheckRoundedIcon sx={{ fontSize: 13 }} />
                                        ) : (
                                            chapter.chapterNumber
                                        )}
                                    </Box>
                                    <span>{chapter.title}</span>
                                    <Box
                                        component="span"
                                        sx={{
                                            fontSize: '0.72rem',
                                            fontWeight: 700,
                                            opacity: isSelected ? 0.85 : 0.65,
                                        }}
                                    >
                                        {chapter.completedLessons}/{chapter.totalLessons}
                                    </Box>
                                </Box>
                            );
                        })}
                    </Box>
                )}

                {/* Main Two-Column Curriculum Grid */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 320px' },
                        gap: { xs: 3, md: 3.5 },
                        alignItems: 'start',
                    }}
                >
                    {/* LEFT COLUMN: Connected Section Cards & Lesson Journey */}
                    <Stack spacing={3.5} sx={{ minWidth: 0 }}>
                        {currentChapter.sections.map((section) => {
                            const accent = section.accentColor || BRAND_BLUE;
                            const sectionPct =
                                section.totalLessons > 0
                                    ? Math.round(
                                          (section.completedLessons / section.totalLessons) * 100
                                      )
                                    : 0;
                            const sectionCompleted =
                                section.totalLessons > 0 &&
                                section.completedLessons >= section.totalLessons;

                            return (
                                <Paper
                                    key={section.id}
                                    elevation={0}
                                    sx={{
                                        borderRadius: 3.5,
                                        overflow: 'hidden',
                                        bgcolor: '#ffffff',
                                        border: '1px solid #e5e9f0',
                                        boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.06)',
                                    }}
                                >
                                    {/* Elevated Section Header with Subtle Checkerboard Motif */}
                                    <Box
                                        sx={{
                                            position: 'relative',
                                            overflow: 'hidden',
                                            px: { xs: 2.5, sm: 3.25 },
                                            pt: { xs: 2.5, sm: 2.75 },
                                            pb: 2.25,
                                            background: `linear-gradient(135deg, ${accent} 0%, ${alpha(accent, 0.86)} 100%)`,
                                            color: '#ffffff',
                                        }}
                                    >
                                        {/* Subtle Chessboard Corner Watermark */}
                                        <Box
                                            aria-hidden="true"
                                            sx={{
                                                position: 'absolute',
                                                top: -12,
                                                right: -12,
                                                width: 128,
                                                height: 128,
                                                opacity: 0.1,
                                                backgroundImage:
                                                    'linear-gradient(45deg, #ffffff 25%, transparent 25%), linear-gradient(-45deg, #ffffff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ffffff 75%), linear-gradient(-45deg, transparent 75%, #ffffff 75%)',
                                                backgroundSize: '28px 28px',
                                                backgroundPosition: '0 0, 0 14px, 14px -14px, -14px 0',
                                                pointerEvents: 'none',
                                            }}
                                        />

                                        <Stack
                                            direction="row"
                                            alignItems="flex-start"
                                            justifyContent="space-between"
                                            spacing={2}
                                            sx={{ position: 'relative', zIndex: 1 }}
                                        >
                                            <Box sx={{ minWidth: 0 }}>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        fontWeight: 800,
                                                        letterSpacing: '0.09em',
                                                        color: alpha('#ffffff', 0.8),
                                                        textTransform: 'uppercase',
                                                        display: 'block',
                                                    }}
                                                >
                                                    Section {section.sectionNumber}
                                                </Typography>
                                                <Typography
                                                    variant="h5"
                                                    sx={{
                                                        fontWeight: 800,
                                                        color: '#ffffff',
                                                        letterSpacing: '-0.015em',
                                                        mt: 0.25,
                                                    }}
                                                >
                                                    {section.title}
                                                </Typography>
                                                {section.description && (
                                                    <Typography
                                                        variant="body2"
                                                        sx={{
                                                            color: alpha('#ffffff', 0.88),
                                                            mt: 0.5,
                                                            maxWidth: 520,
                                                            lineHeight: 1.5,
                                                        }}
                                                    >
                                                        {section.description}
                                                    </Typography>
                                                )}
                                            </Box>

                                            <Chip
                                                icon={
                                                    sectionCompleted ? (
                                                        <CheckRoundedIcon
                                                            sx={{
                                                                fontSize: '15px !important',
                                                                color: '#ffffff !important',
                                                            }}
                                                        />
                                                    ) : undefined
                                                }
                                                label={`${section.completedLessons}/${section.totalLessons}`}
                                                size="small"
                                                sx={{
                                                    fontWeight: 800,
                                                    bgcolor: alpha('#ffffff', 0.2),
                                                    color: '#ffffff',
                                                    backdropFilter: 'blur(4px)',
                                                    flexShrink: 0,
                                                }}
                                            />
                                        </Stack>

                                        {/* Section Mini Progress Bar */}
                                        <LinearProgress
                                            variant="determinate"
                                            value={sectionPct}
                                            sx={{
                                                mt: 2,
                                                height: 5,
                                                borderRadius: 999,
                                                bgcolor: alpha('#ffffff', 0.22),
                                                '& .MuiLinearProgress-bar': {
                                                    borderRadius: 999,
                                                    bgcolor: '#ffffff',
                                                },
                                            }}
                                        />
                                    </Box>

                                    {/* Connected Lesson Stepping-Stone List */}
                                    <Box sx={{ p: { xs: 2, sm: 2.75 } }}>
                                        {section.lessons.map((lesson, idx) => {
                                            const isLast = idx === section.lessons.length - 1;
                                            const isCurrent = lesson.status === 'CURRENT';
                                            const isCompleted = lesson.status === 'COMPLETED';
                                            const isLocked = lesson.status === 'LOCKED';

                                            const nodeBg = isCurrent
                                                ? ACCENT_ORANGE
                                                : isCompleted
                                                  ? accent
                                                  : '#edf2f7';
                                            const nodeColor =
                                                isCurrent || isCompleted ? '#ffffff' : '#94a3b8';

                                            return (
                                                <Box
                                                    key={lesson.id}
                                                    sx={{
                                                        display: 'grid',
                                                        gridTemplateColumns: '56px minmax(0, 1fr)',
                                                        columnGap: { xs: 1.75, sm: 2.25 },
                                                        alignItems: 'stretch',
                                                    }}
                                                >
                                                    {/* Left Rail: Medallion + Connector Line */}
                                                    <Box
                                                        sx={{
                                                            display: 'flex',
                                                            flexDirection: 'column',
                                                            alignItems: 'center',
                                                        }}
                                                    >
                                                        {/* Top connector segment (except first) */}
                                                        <Box
                                                            sx={{
                                                                width: 2.5,
                                                                height: idx === 0 ? 10 : 14,
                                                                bgcolor:
                                                                    idx === 0
                                                                        ? 'transparent'
                                                                        : isCompleted || isCurrent
                                                                          ? alpha(accent, 0.55)
                                                                          : '#e2e8f0',
                                                                borderRadius: 999,
                                                            }}
                                                        />

                                                        {/* Tactile Circular Node Medallion */}
                                                        <Box
                                                            sx={{
                                                                position: 'relative',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            {isCurrent && (
                                                                <Box
                                                                    sx={{
                                                                        position: 'absolute',
                                                                        width: 66,
                                                                        height: 66,
                                                                        borderRadius: '50%',
                                                                        border: `2.5px solid ${alpha(ACCENT_ORANGE, 0.45)}`,
                                                                        animation: `${pulseHalo} 2.2s ease-in-out infinite`,
                                                                        pointerEvents: 'none',
                                                                    }}
                                                                />
                                                            )}

                                                            <Box
                                                                component="button"
                                                                type="button"
                                                                onClick={() => handleNodeClick(lesson)}
                                                                disabled={isLocked}
                                                                aria-label={lesson.title}
                                                                sx={{
                                                                    position: 'relative',
                                                                    width: 50,
                                                                    height: 50,
                                                                    borderRadius: '50%',
                                                                    border: 'none',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    bgcolor: nodeBg,
                                                                    color: nodeColor,
                                                                    cursor: isLocked
                                                                        ? 'not-allowed'
                                                                        : 'pointer',
                                                                    boxShadow: isCurrent
                                                                        ? `0 4px 0 #c2410c, 0 10px 20px ${alpha(ACCENT_ORANGE, 0.28)}`
                                                                        : isCompleted
                                                                          ? `0 3px 0 ${alpha('#0f172a', 0.2)}, 0 6px 14px ${alpha(accent, 0.2)}`
                                                                          : 'inset 0 0 0 1px #cbd5e1',
                                                                    transition:
                                                                        'transform 150ms ease, box-shadow 150ms ease',
                                                                    '&:hover': !isLocked
                                                                        ? { transform: 'translateY(-1.5px)' }
                                                                        : undefined,
                                                                    '&:active': !isLocked
                                                                        ? { transform: 'translateY(1.5px)' }
                                                                        : undefined,
                                                                }}
                                                            >
                                                                <LessonIcon
                                                                    type={lesson.lessonType}
                                                                    fontSize={22}
                                                                />

                                                                {isCompleted && (
                                                                    <Box
                                                                        sx={{
                                                                            position: 'absolute',
                                                                            bottom: -2,
                                                                            right: -2,
                                                                            width: 20,
                                                                            height: 20,
                                                                            borderRadius: '50%',
                                                                            bgcolor: SUCCESS_GREEN,
                                                                            color: '#ffffff',
                                                                            border: '2px solid #ffffff',
                                                                            display: 'flex',
                                                                            alignItems: 'center',
                                                                            justifyContent: 'center',
                                                                        }}
                                                                    >
                                                                        <CheckRoundedIcon
                                                                            sx={{ fontSize: 12 }}
                                                                        />
                                                                    </Box>
                                                                )}

                                                                {isLocked && (
                                                                    <Box
                                                                        sx={{
                                                                            position: 'absolute',
                                                                            bottom: -2,
                                                                            right: -2,
                                                                            width: 20,
                                                                            height: 20,
                                                                            borderRadius: '50%',
                                                                            bgcolor: '#94a3b8',
                                                                            color: '#ffffff',
                                                                            border: '2px solid #ffffff',
                                                                            display: 'flex',
                                                                            alignItems: 'center',
                                                                            justifyContent: 'center',
                                                                        }}
                                                                    >
                                                                        <LockRoundedIcon
                                                                            sx={{ fontSize: 11 }}
                                                                        />
                                                                    </Box>
                                                                )}
                                                            </Box>
                                                        </Box>

                                                        {/* Bottom connector segment */}
                                                        {!isLast && (
                                                            <Box
                                                                sx={{
                                                                    flex: 1,
                                                                    minHeight: 16,
                                                                    width: 2.5,
                                                                    my: 0.5,
                                                                    borderRadius: 999,
                                                                    ...(isCompleted
                                                                        ? {
                                                                              bgcolor: alpha(
                                                                                  accent,
                                                                                  0.55
                                                                              ),
                                                                          }
                                                                        : {
                                                                              borderLeft:
                                                                                  '2px dashed #cbd5e1',
                                                                              width: 0,
                                                                          }),
                                                                }}
                                                            />
                                                        )}
                                                    </Box>

                                                    {/* Right Content: Clickable Lesson Row / Spotlight Card */}
                                                    <Box
                                                        onClick={() => handleNodeClick(lesson)}
                                                        role={!isLocked ? 'button' : undefined}
                                                        tabIndex={!isLocked ? 0 : undefined}
                                                        onKeyDown={(e) => {
                                                            if (
                                                                !isLocked &&
                                                                (e.key === 'Enter' || e.key === ' ')
                                                            ) {
                                                                e.preventDefault();
                                                                handleNodeClick(lesson);
                                                            }
                                                        }}
                                                        sx={{
                                                            mb: isLast ? 0.5 : 1.75,
                                                            px: { xs: 1.75, sm: 2.25 },
                                                            py: isCurrent ? 2 : 1.5,
                                                            borderRadius: 2.5,
                                                            border: '1px solid',
                                                            borderColor: isCurrent
                                                                ? alpha(ACCENT_ORANGE, 0.45)
                                                                : isCompleted
                                                                  ? '#e2e8f0'
                                                                  : '#eef2f6',
                                                            bgcolor: isCurrent
                                                                ? '#fffaf5'
                                                                : isCompleted
                                                                  ? '#ffffff'
                                                                  : '#f8fafc',
                                                            boxShadow: isCurrent
                                                                ? `0 8px 22px -10px ${alpha(ACCENT_ORANGE, 0.28)}`
                                                                : 'none',
                                                            cursor: isLocked ? 'default' : 'pointer',
                                                            opacity: isLocked ? 0.72 : 1,
                                                            transition:
                                                                'border-color 150ms ease, background-color 150ms ease, transform 150ms ease, box-shadow 150ms ease',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'space-between',
                                                            gap: 2,
                                                            ...(!isLocked && {
                                                                '&:hover': {
                                                                    borderColor: isCurrent
                                                                        ? ACCENT_ORANGE
                                                                        : alpha(accent, 0.45),
                                                                    bgcolor: isCurrent
                                                                        ? '#fff7ed'
                                                                        : '#fcfdff',
                                                                    transform: 'translateX(2px)',
                                                                },
                                                            }),
                                                        }}
                                                    >
                                                        <Box sx={{ minWidth: 0 }}>
                                                            <Stack
                                                                direction="row"
                                                                alignItems="center"
                                                                spacing={1}
                                                                flexWrap="wrap"
                                                                useFlexGap
                                                            >
                                                                {isCurrent && (
                                                                    <Box
                                                                        component="span"
                                                                        sx={{
                                                                            px: 1,
                                                                            py: 0.2,
                                                                            borderRadius: 1,
                                                                            fontSize: '0.675rem',
                                                                            fontWeight: 800,
                                                                            letterSpacing: '0.06em',
                                                                            textTransform: 'uppercase',
                                                                            bgcolor: alpha(
                                                                                ACCENT_ORANGE,
                                                                                0.14
                                                                            ),
                                                                            color: ACCENT_ORANGE,
                                                                        }}
                                                                    >
                                                                        Up Next
                                                                    </Box>
                                                                )}
                                                                <Typography
                                                                    variant="subtitle2"
                                                                    sx={{
                                                                        fontWeight: isCurrent
                                                                            ? 800
                                                                            : 700,
                                                                        fontSize: isCurrent
                                                                            ? '0.975rem'
                                                                            : '0.9125rem',
                                                                        color: isLocked
                                                                            ? '#64748b'
                                                                            : '#0f172a',
                                                                        lineHeight: 1.3,
                                                                    }}
                                                                >
                                                                    {lesson.title}
                                                                </Typography>
                                                            </Stack>

                                                            <Stack
                                                                direction="row"
                                                                alignItems="center"
                                                                spacing={1}
                                                                sx={{ mt: 0.6 }}
                                                            >
                                                                <Typography
                                                                    variant="caption"
                                                                    sx={{
                                                                        fontWeight: 700,
                                                                        color: isLocked
                                                                            ? '#94a3b8'
                                                                            : '#64748b',
                                                                    }}
                                                                >
                                                                    {getLessonTypeLabel(
                                                                        lesson.lessonType
                                                                    )}
                                                                </Typography>
                                                                <Box
                                                                    component="span"
                                                                    sx={{
                                                                        width: 3,
                                                                        height: 3,
                                                                        borderRadius: '50%',
                                                                        bgcolor: '#cbd5e1',
                                                                    }}
                                                                />
                                                                <Typography
                                                                    variant="caption"
                                                                    sx={{
                                                                        fontWeight: 600,
                                                                        color: isLocked
                                                                            ? '#94a3b8'
                                                                            : '#64748b',
                                                                    }}
                                                                >
                                                                    {lesson.stepCount}{' '}
                                                                    {lesson.stepCount === 1
                                                                        ? 'exercise'
                                                                        : 'exercises'}
                                                                </Typography>
                                                                <Box
                                                                    component="span"
                                                                    sx={{
                                                                        width: 3,
                                                                        height: 3,
                                                                        borderRadius: '50%',
                                                                        bgcolor: '#cbd5e1',
                                                                    }}
                                                                />
                                                                <Stack
                                                                    direction="row"
                                                                    alignItems="center"
                                                                    spacing={0.25}
                                                                >
                                                                    <BoltRoundedIcon
                                                                        sx={{
                                                                            fontSize: 13,
                                                                            color: isLocked
                                                                                ? '#94a3b8'
                                                                                : AMBER_XP,
                                                                        }}
                                                                    />
                                                                    <Typography
                                                                        variant="caption"
                                                                        sx={{
                                                                            fontWeight: 700,
                                                                            color: isLocked
                                                                                ? '#94a3b8'
                                                                                : '#b45309',
                                                                        }}
                                                                    >
                                                                        +{lesson.xpReward} XP
                                                                    </Typography>
                                                                </Stack>
                                                            </Stack>
                                                        </Box>

                                                        {/* Right Action Affordance */}
                                                        {isCurrent && (
                                                            <Button
                                                                size="small"
                                                                variant="contained"
                                                                endIcon={
                                                                    <PlayArrowRoundedIcon
                                                                        sx={{ fontSize: 17 }}
                                                                    />
                                                                }
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleNodeClick(lesson);
                                                                }}
                                                                sx={{
                                                                    flexShrink: 0,
                                                                    px: 2,
                                                                    py: 0.75,
                                                                    borderRadius: 2,
                                                                    textTransform: 'none',
                                                                    fontWeight: 800,
                                                                    fontSize: '0.8125rem',
                                                                    bgcolor: ACCENT_ORANGE,
                                                                    boxShadow: `0 4px 12px ${alpha(ACCENT_ORANGE, 0.3)}`,
                                                                    '&:hover': { bgcolor: '#c2410c' },
                                                                }}
                                                            >
                                                                Start
                                                            </Button>
                                                        )}

                                                        {isCompleted && (
                                                            <Chip
                                                                size="small"
                                                                icon={
                                                                    <ReplayRoundedIcon
                                                                        sx={{
                                                                            fontSize:
                                                                                '14px !important',
                                                                            color: `${SUCCESS_GREEN} !important`,
                                                                        }}
                                                                    />
                                                                }
                                                                label="Review"
                                                                sx={{
                                                                    flexShrink: 0,
                                                                    fontWeight: 700,
                                                                    fontSize: '0.725rem',
                                                                    bgcolor: '#ecfdf5',
                                                                    color: '#047857',
                                                                    border: '1px solid #a7f3d0',
                                                                }}
                                                            />
                                                        )}
                                                    </Box>
                                                </Box>
                                            );
                                        })}
                                    </Box>
                                </Paper>
                            );
                        })}
                    </Stack>

                    {/* RIGHT COLUMN: Sticky Chapter Overview, Streak & Fast-Track Sidebar */}
                    <Stack spacing={2.5} sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
                        {/* Chapter Overview & Quick Resume Card */}
                        <Paper
                            elevation={0}
                            sx={{
                                p: 2.75,
                                borderRadius: 3.5,
                                bgcolor: '#ffffff',
                                border: '1px solid #e5e9f0',
                                boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.06)',
                            }}
                        >
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                mb={1.75}
                            >
                                <Chip
                                    size="small"
                                    label={`Chapter ${currentChapter.chapterNumber} of ${roadmap.chapters.length}`}
                                    sx={{
                                        fontWeight: 800,
                                        fontSize: '0.725rem',
                                        bgcolor: alpha(BRAND_BLUE, 0.09),
                                        color: BRAND_BLUE,
                                    }}
                                />
                                <Stack direction="row" spacing={0.5}>
                                    <IconButton
                                        size="small"
                                        disabled={chapterIdx === 0}
                                        onClick={() => setChapterIdx((idx) => Math.max(0, idx - 1))}
                                        aria-label="Previous chapter"
                                        sx={{
                                            border: '1px solid #e2e8f0',
                                            width: 28,
                                            height: 28,
                                        }}
                                    >
                                        <ChevronLeftRoundedIcon sx={{ fontSize: 18 }} />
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
                                        sx={{
                                            border: '1px solid #e2e8f0',
                                            width: 28,
                                            height: 28,
                                        }}
                                    >
                                        <ChevronRightRoundedIcon sx={{ fontSize: 18 }} />
                                    </IconButton>
                                </Stack>
                            </Stack>

                            <Typography
                                variant="h6"
                                sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}
                            >
                                {currentChapter.title}
                            </Typography>
                            {currentChapter.subtitle && (
                                <Typography
                                    variant="body2"
                                    sx={{ color: '#64748b', mt: 0.4, lineHeight: 1.5 }}
                                >
                                    {currentChapter.subtitle}
                                </Typography>
                            )}

                            <Box sx={{ mt: 2.25 }}>
                                <Stack
                                    direction="row"
                                    justifyContent="space-between"
                                    alignItems="baseline"
                                    mb={0.75}
                                >
                                    <Typography
                                        variant="caption"
                                        sx={{ fontWeight: 700, color: '#475569' }}
                                    >
                                        {currentChapter.completedLessons} of{' '}
                                        {currentChapter.totalLessons} lessons completed
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 800,
                                            color:
                                                chapterProgressPct === 100
                                                    ? SUCCESS_GREEN
                                                    : BRAND_BLUE,
                                        }}
                                    >
                                        {chapterProgressPct}%
                                    </Typography>
                                </Stack>
                                <LinearProgress
                                    variant="determinate"
                                    value={chapterProgressPct}
                                    sx={{
                                        height: 8,
                                        borderRadius: 999,
                                        bgcolor: '#eef2f7',
                                        '& .MuiLinearProgress-bar': {
                                            borderRadius: 999,
                                            bgcolor:
                                                chapterProgressPct === 100
                                                    ? SUCCESS_GREEN
                                                    : BRAND_BLUE,
                                        },
                                    }}
                                />
                            </Box>

                            {resumeLessonId && (
                                <Button
                                    fullWidth
                                    variant="contained"
                                    endIcon={<ArrowForwardRoundedIcon />}
                                    onClick={() =>
                                        router.push(`/foundations/lessons/${resumeLessonId}`)
                                    }
                                    sx={{
                                        mt: 2.25,
                                        py: 1.1,
                                        borderRadius: 2.25,
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        fontSize: '0.875rem',
                                        bgcolor: BRAND_BLUE,
                                        boxShadow: `0 6px 16px ${alpha(BRAND_BLUE, 0.24)}`,
                                        '&:hover': { bgcolor: '#124578' },
                                    }}
                                >
                                    {currentChapter.completedLessons > 0
                                        ? 'Continue Learning'
                                        : 'Start Chapter'}
                                </Button>
                            )}
                        </Paper>

                        {/* Daily Streak & Experience Card */}
                        <Paper
                            elevation={0}
                            sx={{
                                p: 2.75,
                                borderRadius: 3.5,
                                bgcolor: '#ffffff',
                                border: '1px solid #e5e9f0',
                                boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.06)',
                            }}
                        >
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                spacing={1.5}
                                mb={2.25}
                            >
                                <Box>
                                    <Typography
                                        variant="h6"
                                        sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}
                                    >
                                        {roadmap.currentStreak}{' '}
                                        {roadmap.currentStreak === 1 ? 'Day' : 'Days'} Streak
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            color: roadmap.completedToday
                                                ? '#047857'
                                                : '#64748b',
                                            fontWeight: 600,
                                            display: 'block',
                                            mt: 0.4,
                                        }}
                                    >
                                        {roadmap.completedToday
                                            ? 'Completed for today'
                                            : 'Finish 1 lesson today to keep going'}
                                    </Typography>
                                </Box>
                                <Box
                                    sx={{
                                        width: 46,
                                        height: 46,
                                        borderRadius: 2.5,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        bgcolor:
                                            roadmap.currentStreak > 0 ? '#fff7ed' : '#f1f5f9',
                                        border: '1px solid',
                                        borderColor:
                                            roadmap.currentStreak > 0 ? '#fed7aa' : '#e2e8f0',
                                        flexShrink: 0,
                                    }}
                                >
                                    <LocalFireDepartmentRoundedIcon
                                        sx={{
                                            fontSize: 28,
                                            color:
                                                roadmap.currentStreak > 0
                                                    ? ACCENT_ORANGE
                                                    : '#cbd5e1',
                                        }}
                                    />
                                </Box>
                            </Stack>

                            {/* 7-Day Streak Strip */}
                            <Stack direction="row" justifyContent="space-between" spacing={0.5} mb={2.25}>
                                {roadmap.weekDays.map((day) => (
                                    <Stack key={day.date} alignItems="center" spacing={0.65}>
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 700,
                                                fontSize: '0.7rem',
                                                color:
                                                    day.today || day.completed
                                                        ? ACCENT_ORANGE
                                                        : '#64748b',
                                            }}
                                        >
                                            {day.label}
                                        </Typography>
                                        <Box
                                            sx={{
                                                width: 30,
                                                height: 30,
                                                borderRadius: '50%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                bgcolor: day.completed ? ACCENT_ORANGE : '#f1f5f9',
                                                color: day.completed ? '#ffffff' : 'transparent',
                                                border:
                                                    day.today && !day.completed
                                                        ? `2px solid ${ACCENT_ORANGE}`
                                                        : '1px solid transparent',
                                                boxShadow: day.completed
                                                    ? `0 4px 10px ${alpha(ACCENT_ORANGE, 0.28)}`
                                                    : 'none',
                                            }}
                                        >
                                            <CheckRoundedIcon sx={{ fontSize: 16 }} />
                                        </Box>
                                    </Stack>
                                ))}
                            </Stack>

                            {/* Total XP Footer */}
                            <Box
                                sx={{
                                    pt: 1.75,
                                    borderTop: '1px solid #f1f5f9',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                }}
                            >
                                <Typography
                                    variant="caption"
                                    sx={{ fontWeight: 700, color: '#64748b' }}
                                >
                                    Total Experience
                                </Typography>
                                <Chip
                                    size="small"
                                    icon={
                                        <BoltRoundedIcon
                                            sx={{
                                                fontSize: '15px !important',
                                                color: `${AMBER_XP} !important`,
                                            }}
                                        />
                                    }
                                    label={`${roadmap.totalXp} XP`}
                                    sx={{
                                        fontWeight: 800,
                                        fontSize: '0.75rem',
                                        bgcolor: '#fef3c7',
                                        color: '#b45309',
                                        '& .MuiChip-label': { pl: 0.25, pr: 1.25 },
                                    }}
                                />
                            </Box>
                        </Paper>

                        {/* Refined Fast-Track / Skip Chapter Card */}
                        {currentChapter.completedLessons < currentChapter.totalLessons && (
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2.25,
                                    borderRadius: 3,
                                    bgcolor: '#f8fafc',
                                    border: '1px dashed #cbd5e1',
                                }}
                            >
                                <Stack spacing={1.25}>
                                    <Box>
                                        <Typography
                                            variant="subtitle2"
                                            sx={{ fontWeight: 800, color: '#334155' }}
                                        >
                                            Already know these basics?
                                        </Typography>
                                        <Typography
                                            variant="caption"
                                            sx={{ color: '#64748b', display: 'block', mt: 0.25 }}
                                        >
                                            Jump ahead and unlock the next chapter right away.
                                        </Typography>
                                    </Box>
                                    <Button
                                        fullWidth
                                        size="small"
                                        variant="outlined"
                                        startIcon={<FastForwardRoundedIcon sx={{ fontSize: 17 }} />}
                                        onClick={() => setSkipDialogOpen(true)}
                                        sx={{
                                            py: 0.9,
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.8125rem',
                                            color: '#475569',
                                            bgcolor: '#ffffff',
                                            borderColor: '#cbd5e1',
                                            '&:hover': {
                                                color: ACCENT_ORANGE,
                                                borderColor: alpha(ACCENT_ORANGE, 0.5),
                                                bgcolor: '#fff7ed',
                                            },
                                        }}
                                    >
                                        Skip Chapter {currentChapter.chapterNumber}
                                    </Button>
                                </Stack>
                            </Paper>
                        )}
                    </Stack>
                </Box>
            </Box>

            {/* Skip Chapter Confirmation Dialog */}
            <Dialog
                open={skipDialogOpen}
                onClose={() => setSkipDialogOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3.5,
                        p: 0.5,
                    },
                }}
            >
                <DialogTitle sx={{ fontWeight: 800, color: '#0f172a', pb: 1 }}>
                    Skip Chapter {currentChapter.chapterNumber}?
                </DialogTitle>
                <DialogContent>
                    <DialogContentText sx={{ color: '#475569', lineHeight: 1.6 }}>
                        Mark all remaining lessons in{' '}
                        <strong style={{ color: '#0f172a' }}>{currentChapter.title}</strong> as
                        complete
                        {nextChapter ? ` and unlock Chapter ${nextChapter.chapterNumber}` : ''}?
                    </DialogContentText>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
                    <Button
                        onClick={() => setSkipDialogOpen(false)}
                        sx={{
                            textTransform: 'none',
                            fontWeight: 700,
                            color: '#64748b',
                            borderRadius: 2,
                        }}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleConfirmSkip}
                        disabled={skipping}
                        sx={{
                            px: 2.5,
                            textTransform: 'none',
                            fontWeight: 700,
                            borderRadius: 2,
                            bgcolor: ACCENT_ORANGE,
                            '&:hover': { bgcolor: '#c2410c' },
                        }}
                    >
                        {skipping ? 'Unlocking…' : 'Skip Ahead'}
                    </Button>
                </DialogActions>
            </Dialog>
        </DashboardContent>
    );
}
