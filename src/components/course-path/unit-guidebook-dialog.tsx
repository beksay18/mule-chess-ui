import { useMemo } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import LightbulbRoundedIcon from '@mui/icons-material/LightbulbRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';

import { MiniChessBoard } from 'src/components/chess-board';
import { MuleMentorMascot } from 'src/components/mentor/mule-mentor-mascot';
import type { PieceColor } from 'src/utils/chess-engine';
import {
    translateSide,
    translateTierMeta,
    translateOpeningName,
} from 'src/utils/chess-i18n';
import { useAppLanguage } from 'src/utils/i18n';
import type { OpeningTierMeta, OpeningLessonItem } from 'src/utils/opening-curriculum';
import { useTranslatedMap } from 'src/utils/use-translated-text';
import { darkenHex } from './duolingo-path-utils';

const DEFAULT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export interface UnitGuidebookDialogProps {
    open: boolean;
    onClose: () => void;
    topicName: string;
    color: PieceColor;
    tier: OpeningTierMeta;
    unitNumber: number;
    lessons: OpeningLessonItem[];
    completedIds: Set<string>;
    isTierLocked: boolean;
    onStartLesson: (lesson: OpeningLessonItem, mode?: 'explain' | 'training' | 'boss') => void;
}

export function UnitGuidebookDialog({
    open,
    onClose,
    topicName,
    color,
    tier,
    unitNumber,
    lessons,
    completedIds,
    isTierLocked,
    onStartLesson,
}: UnitGuidebookDialogProps) {
    const { lang, pick } = useAppLanguage();
    const darkAccent = darkenHex(tier.accent, 0.25);
    const localizedTier = translateTierMeta(tier, lang);
    const staticTopicName = translateOpeningName(topicName, lang);

    const translatableTexts = useMemo(() => {
        const list: Array<string | null | undefined> = [
            staticTopicName,
            localizedTier.tagline,
            localizedTier.focusDescription,
        ];
        for (const l of lessons) {
            list.push(l.title);
            const cleanedSub = l.subtitle.replace(/\s*·\s*Moves?\s*[\d–-]+$/i, '').trim();
            list.push(l.keyIdea || cleanedSub);
        }
        return list;
    }, [staticTopicName, localizedTier.tagline, localizedTier.focusDescription, lessons]);
    const tText = useTranslatedMap(translatableTexts);
    const localizedTopicName = tText(staticTopicName);

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 4,
                    overflow: 'hidden',
                    border: '1px solid var(--palette-divider)',
                },
            }}
        >
            <DialogTitle
                sx={{
                    p: 0,
                    background: `linear-gradient(135deg, ${tier.accent} 0%, ${darkAccent} 100%)`,
                    color: '#ffffff',
                }}
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={2}
                    sx={{ px: { xs: 2.5, sm: 3.5 }, py: 2.5 }}
                >
                    <Stack direction="row" alignItems="center" spacing={1.75} sx={{ minWidth: 0 }}>
                        <Box
                            sx={{
                                width: 46,
                                height: 46,
                                borderRadius: 2.5,
                                bgcolor: alpha('#ffffff', 0.2),
                                border: `1.5px solid ${alpha('#ffffff', 0.35)}`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                            }}
                        >
                            <MenuBookRoundedIcon sx={{ fontSize: 24, color: '#ffffff' }} />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                            <Typography
                                variant="caption"
                                sx={{
                                    fontWeight: 800,
                                    letterSpacing: '0.09em',
                                    textTransform: 'uppercase',
                                    color: alpha('#ffffff', 0.85),
                                    display: 'block',
                                }}
                            >
                                {pick(
                                    `Unit ${unitNumber} Guidebook · ${localizedTier.name}`,
                                    `Guía de Unidad ${unitNumber} · ${localizedTier.name}`,
                                    `Guia da Unidade ${unitNumber} · ${localizedTier.name}`
                                )}
                            </Typography>
                            <Typography
                                variant="h5"
                                sx={{ fontWeight: 900, color: '#ffffff', letterSpacing: '-0.02em' }}
                            >
                                {localizedTopicName}: {tText(localizedTier.tagline)}
                            </Typography>
                        </Box>
                    </Stack>

                    <IconButton
                        onClick={onClose}
                        aria-label={pick('Close guidebook', 'Cerrar guía', 'Fechar guia')}
                        sx={{
                            color: '#ffffff',
                            bgcolor: alpha('#ffffff', 0.16),
                            '&:hover': { bgcolor: alpha('#ffffff', 0.26) },
                        }}
                    >
                        <CloseRoundedIcon />
                    </IconButton>
                </Stack>
            </DialogTitle>

            <DialogContent sx={{ p: { xs: 2.25, sm: 3.25 }, bgcolor: 'background.neutral' }}>
                {/* Coach Quick Tip */}
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={2}
                    sx={{
                        p: 2,
                        mb: 2.75,
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        border: '1.5px solid #e2e8f0',
                    }}
                >
                    <MuleMentorMascot variant="avatar" width={48} height={60} facing="right" />
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Stack direction="row" alignItems="center" spacing={0.75} mb={0.25}>
                            <LightbulbRoundedIcon sx={{ fontSize: 16, color: tier.accent }} />
                            <Typography
                                variant="caption"
                                sx={{
                                    fontWeight: 800,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.06em',
                                    color: tier.accent,
                                }}
                            >
                                {pick(
                                    'Unit Key Objective',
                                    'Objetivo clave de la unidad',
                                    'Objetivo principal da unidade'
                                )}
                            </Typography>
                        </Stack>
                        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            {tText(localizedTier.focusDescription)}{' '}
                            {pick(
                                `Master these ${lessons.length} signature lines as ${translateSide(color, lang)} before facing the Unit Boss Match.`,
                                `Domina estas ${lessons.length} líneas clave con ${translateSide(color, lang)} antes de enfrentar el Duelo Jefe de la unidad.`,
                                `Domine estas ${lessons.length} linhas-chave de ${translateSide(color, lang)} antes de enfrentar o Duelo Chefe da unidade.`
                            )}
                        </Typography>
                    </Box>
                </Stack>

                {/* Key Variations & Visual Boards */}
                <Stack spacing={2}>
                    {lessons.map((lesson, idx) => {
                        const nonPlanSteps = (lesson.walkthrough ?? []).filter(
                            (w) => !w.isPlanStep
                        );
                        const previewFen =
                            nonPlanSteps[nonPlanSteps.length - 1]?.afterFen ??
                            lesson.steps[lesson.steps.length - 1]?.fen ??
                            DEFAULT_FEN;
                        const movePreview = (lesson.bookMoves ?? [])
                            .slice(0, 12)
                            .map((san, mIdx) =>
                                mIdx % 2 === 0 ? `${Math.floor(mIdx / 2) + 1}.${san}` : san
                            )
                            .join(' ');
                        const isDone = completedIds.has(lesson.id);

                        return (
                            <Box
                                key={lesson.id}
                                sx={{
                                    p: { xs: 1.75, sm: 2.25 },
                                    borderRadius: 3,
                                    bgcolor: 'background.paper',
                                    border: '1.5px solid #e2e8f0',
                                    display: 'flex',
                                    flexDirection: { xs: 'column', sm: 'row' },
                                    alignItems: { xs: 'stretch', sm: 'center' },
                                    gap: 2.25,
                                }}
                            >
                                <Box
                                    sx={{
                                        flexShrink: 0,
                                        alignSelf: { xs: 'center', sm: 'flex-start' },
                                        borderRadius: 2,
                                        overflow: 'hidden',
                                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.14)',
                                    }}
                                >
                                    <MiniChessBoard
                                        fen={previewFen}
                                        orientation={color}
                                        boardTheme="emerald"
                                        size={96}
                                        borderRadius={1.5}
                                    />
                                </Box>

                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={0.85}
                                        flexWrap="wrap"
                                        useFlexGap
                                        mb={0.5}
                                    >
                                        <Chip
                                            size="small"
                                            label={pick(
                                                `Key Line ${idx + 1}`,
                                                `Línea clave ${idx + 1}`,
                                                `Linha-chave ${idx + 1}`
                                            )}
                                            sx={{
                                                height: 20,
                                                fontSize: '0.66rem',
                                                fontWeight: 800,
                                                bgcolor: alpha(tier.accent, 0.12),
                                                color: tier.accent,
                                            }}
                                        />
                                        {lesson.eco && (
                                            <Chip
                                                size="small"
                                                label={lesson.eco}
                                                sx={{
                                                    height: 20,
                                                    fontSize: '0.66rem',
                                                    fontWeight: 800,
                                                    fontFamily:
                                                        'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                    bgcolor: 'background.neutral',
                                                    color: 'text.secondary',
                                                }}
                                            />
                                        )}
                                        {lesson.bookRef && (
                                            <Chip
                                                size="small"
                                                icon={
                                                    <AutoStoriesOutlinedIcon
                                                        sx={{ fontSize: '12px !important' }}
                                                    />
                                                }
                                                label={lesson.bookRef}
                                                sx={{
                                                    height: 20,
                                                    fontSize: '0.66rem',
                                                    fontWeight: 700,
                                                    bgcolor: 'background.neutral',
                                                    color: 'text.secondary',
                                                    border: '1px solid var(--palette-divider)',
                                                }}
                                            />
                                        )}
                                        {isDone && (
                                            <Chip
                                                size="small"
                                                label={pick('Mastered', 'Dominada', 'Dominada')}
                                                sx={{
                                                    height: 20,
                                                    fontSize: '0.66rem',
                                                    fontWeight: 800,
                                                    bgcolor: '#ecfdf5',
                                                    color: '#059669',
                                                }}
                                            />
                                        )}
                                    </Stack>

                                    <Typography
                                        variant="subtitle1"
                                        sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.3 }}
                                    >
                                        {tText(lesson.title)}
                                    </Typography>

                                    <Typography
                                        variant="body2"
                                        sx={{ color: 'text.secondary', mt: 0.35, lineHeight: 1.5 }}
                                    >
                                        {tText(
                                            lesson.keyIdea ||
                                                lesson.subtitle
                                                    .replace(/\s*·\s*Moves?\s*[\d–-]+$/i, '')
                                                    .trim()
                                        )}
                                    </Typography>

                                    {movePreview && (
                                        <Box
                                            sx={{
                                                mt: 1,
                                                px: 1.25,
                                                py: 0.65,
                                                borderRadius: 1.75,
                                                bgcolor: 'background.neutral',
                                                border: '1px solid var(--palette-divider)',
                                                fontFamily:
                                                    'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                fontSize: '0.74rem',
                                                fontWeight: 700,
                                                color: 'text.primary',
                                            }}
                                        >
                                            {movePreview}
                                        </Box>
                                    )}
                                </Box>

                                {!isTierLocked && (
                                    <Button
                                        size="small"
                                        variant="contained"
                                        endIcon={<PlayArrowRoundedIcon sx={{ fontSize: 16 }} />}
                                        onClick={() => {
                                            onClose();
                                            onStartLesson(lesson, 'explain');
                                        }}
                                        sx={{
                                            flexShrink: 0,
                                            px: 2,
                                            py: 0.9,
                                            borderRadius: 2.25,
                                            textTransform: 'none',
                                            fontWeight: 800,
                                            bgcolor: tier.accent,
                                            boxShadow: `0 3px 0 ${darkAccent}`,
                                            '&:hover': {
                                                bgcolor: tier.accent,
                                                filter: 'brightness(1.05)',
                                            },
                                            '&:active': {
                                                transform: 'translateY(2px)',
                                                boxShadow: `0 1px 0 ${darkAccent}`,
                                            },
                                        }}
                                    >
                                        {isDone
                                            ? pick('Review', 'Repasar', 'Revisar')
                                            : pick('Practice', 'Practicar', 'Praticar')}
                                    </Button>
                                )}
                            </Box>
                        );
                    })}
                </Stack>
            </DialogContent>
        </Dialog>
    );
}
