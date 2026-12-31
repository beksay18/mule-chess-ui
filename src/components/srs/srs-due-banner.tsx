import { useState, useEffect, useCallback } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';

import {
    fetchSrsSummary,
    SRS_UPDATED_EVENT,
    type SrsSummaryResponse,
} from 'src/api/srs';
import { useRouter } from 'src/routes/hooks';
import { translateOpeningName } from 'src/utils/chess-i18n';
import { useAppLanguage } from 'src/utils/i18n';
import { useTranslatedMap } from 'src/utils/use-translated-text';

const ACCENT_ORANGE = '#ea580c';
const SUCCESS_GREEN = '#059669';
const BRAND_BLUE = '#175195';

export interface SrsDueBannerProps {
    compact?: boolean;
    onSummaryLoaded?: (summary: SrsSummaryResponse) => void;
}

export function SrsDueBanner({ compact = false, onSummaryLoaded }: SrsDueBannerProps) {
    const router = useRouter();
    const { lang, pick } = useAppLanguage();
    const [summary, setSummary] = useState<SrsSummaryResponse | null>(null);

    const dynamicTopicNames =
        summary?.byOpening
            .filter((o) => o.dueCount > 0)
            .slice(0, 3)
            .map((o) => translateOpeningName(o.topicName, lang)) ?? [];
    const tTopic = useTranslatedMap(dynamicTopicNames);

    const loadSummary = useCallback(() => {
        fetchSrsSummary()
            .then((data) => {
                setSummary(data);
                onSummaryLoaded?.(data);
            })
            .catch(() => {
                // Gracefully hide if unauthenticated or offline
            });
    }, [onSummaryLoaded]);

    useEffect(() => {
        loadSummary();
        window.addEventListener(SRS_UPDATED_EVENT, loadSummary);
        window.addEventListener('focus', loadSummary);
        return () => {
            window.removeEventListener(SRS_UPDATED_EVENT, loadSummary);
            window.removeEventListener('focus', loadSummary);
        };
    }, [loadSummary]);

    if (!summary || summary.totalCards === 0) {
        return null;
    }

    const hasDue = summary.dueCount > 0;
    const topDueOpenings = summary.byOpening.filter((o) => o.dueCount > 0).slice(0, 3);

    return (
        <Paper
            elevation={0}
            sx={{
                p: compact ? 2 : { xs: 2, sm: 2.5 },
                borderRadius: 3.25,
                bgcolor: hasDue ? alpha(ACCENT_ORANGE, 0.05) : alpha(SUCCESS_GREEN, 0.05),
                border: `1.5px solid ${
                    hasDue ? alpha(ACCENT_ORANGE, 0.28) : alpha(SUCCESS_GREEN, 0.24)
                }`,
                boxShadow: hasDue
                    ? `0 8px 24px -12px ${alpha(ACCENT_ORANGE, 0.35)}`
                    : 'none',
            }}
        >
            <Stack
                direction={{ xs: 'column', sm: 'row' }}
                alignItems={{ xs: 'stretch', sm: 'center' }}
                justifyContent="space-between"
                spacing={2}
            >
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                    <Box
                        sx={{
                            width: 44,
                            height: 44,
                            borderRadius: 2.5,
                            bgcolor: hasDue ? ACCENT_ORANGE : SUCCESS_GREEN,
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            boxShadow: `0 6px 14px -4px ${alpha(
                                hasDue ? ACCENT_ORANGE : SUCCESS_GREEN,
                                0.5
                            )}`,
                        }}
                    >
                        {hasDue ? (
                            <ReplayRoundedIcon sx={{ fontSize: 22 }} />
                        ) : (
                            <CheckCircleRoundedIcon sx={{ fontSize: 22 }} />
                        )}
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" alignItems="center" spacing={0.85} flexWrap="wrap">
                            <Typography
                                variant="subtitle1"
                                sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.25 }}
                            >
                                {hasDue
                                    ? pick(
                                          'Spaced Repetition Review',
                                          'Repaso por repetición espaciada',
                                          'Revisão por repetição espaciada'
                                      )
                                    : pick(
                                          'Opening Memory Fresh',
                                          'Memoria de aperturas al día',
                                          'Memória de aberturas em dia'
                                      )}
                            </Typography>
                            <Chip
                                size="small"
                                icon={
                                    hasDue ? (
                                        <AutoAwesomeRoundedIcon
                                            sx={{ fontSize: '13px !important', color: '#ffffff !important' }}
                                        />
                                    ) : undefined
                                }
                                label={
                                    hasDue
                                        ? pick(
                                              `Due for Review (${summary.dueCount})`,
                                              `Pendientes de repaso (${summary.dueCount})`,
                                              `Pendentes para revisão (${summary.dueCount})`
                                          )
                                        : pick(
                                              `0 Due · ${summary.masteredCount}/${summary.totalCards} Mastered`,
                                              `0 pendientes · ${summary.masteredCount}/${summary.totalCards} dominadas`,
                                              `0 pendentes · ${summary.masteredCount}/${summary.totalCards} dominadas`
                                          )
                                }
                                sx={{
                                    height: 22,
                                    fontSize: '0.7rem',
                                    fontWeight: 800,
                                    bgcolor: hasDue ? ACCENT_ORANGE : alpha(SUCCESS_GREEN, 0.14),
                                    color: hasDue ? '#ffffff' : '#047857',
                                }}
                            />
                        </Stack>

                        <Typography
                            variant="body2"
                            sx={{ color: 'text.secondary', mt: 0.4, fontSize: '0.84rem' }}
                        >
                            {hasDue
                                ? topDueOpenings.length > 0
                                    ? pick(
                                          `Resurfacing weak & key positions from ${topDueOpenings
                                              .map((o) => `${o.topicName} (${o.dueCount})`)
                                              .join(', ')}.`,
                                          `Repasando posiciones débiles y clave de ${topDueOpenings
                                              .map(
                                                  (o) =>
                                                      `${tTopic(translateOpeningName(o.topicName, lang))} (${o.dueCount})`
                                              )
                                              .join(', ')}.`,
                                          `Revisando posições fracas e decisivas de ${topDueOpenings
                                              .map(
                                                  (o) =>
                                                      `${tTopic(translateOpeningName(o.topicName, lang))} (${o.dueCount})`
                                              )
                                              .join(', ')}.`
                                      )
                                    : pick(
                                          'Drill your missed and due opening positions to lock them into long-term memory.',
                                          'Entrena tus posiciones falladas y pendientes para fijarlas en tu memoria a largo plazo.',
                                          'Treine suas posições erradas e pendentes para fixá-las na memória de longo prazo.'
                                      )
                                : pick(
                                      `All ${summary.totalCards} tracked positions are scheduled for future intervals.`,
                                      `Las ${summary.totalCards} posiciones guardadas están programadas para intervalos futuros.`,
                                      `Todas as ${summary.totalCards} posições acompanhadas estão agendadas para intervalos futuros.`
                                  )}
                        </Typography>
                    </Box>
                </Stack>

                <Button
                    variant={hasDue ? 'contained' : 'outlined'}
                    startIcon={<PlayArrowRoundedIcon />}
                    onClick={() => router.push('/openings/review')}
                    sx={{
                        px: 2.25,
                        py: 1,
                        borderRadius: 2.25,
                        textTransform: 'none',
                        fontWeight: 800,
                        flexShrink: 0,
                        bgcolor: hasDue ? ACCENT_ORANGE : 'background.paper',
                        borderColor: hasDue ? ACCENT_ORANGE : alpha(BRAND_BLUE, 0.35),
                        color: hasDue ? '#ffffff' : BRAND_BLUE,
                        boxShadow: hasDue
                            ? `0 6px 16px -4px ${alpha(ACCENT_ORANGE, 0.45)}`
                            : 'none',
                        '&:hover': {
                            bgcolor: hasDue ? '#c2410c' : alpha(BRAND_BLUE, 0.05),
                        },
                    }}
                >
                    {hasDue
                        ? pick(
                              `Review Now (${summary.dueCount})`,
                              `Repasar ahora (${summary.dueCount})`,
                              `Revisar agora (${summary.dueCount})`
                          )
                        : pick(
                              'Open Review Deck',
                              'Abrir mazo de repaso',
                              'Abrir baralho de revisão'
                          )}
                </Button>
            </Stack>
        </Paper>
    );
}
