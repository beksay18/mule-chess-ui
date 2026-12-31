import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';

import { getMentorBossQuip } from 'src/components/course-path';
import { MuleMentorMascot } from 'src/components/mentor/mule-mentor-mascot';
import type { BossMoveSource, BossPlayerMoveEval } from 'src/utils/boss-bot';
import { translateOpeningName } from 'src/utils/chess-i18n';
import { type AppLanguage } from 'src/utils/i18n';
import { useTranslation } from 'src/assets/languages/useTranslation';
import { useTranslatedText } from 'src/utils/use-translated-text';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';
const BOSS_PURPLE = '#7c3aed';

export interface BossMoveTrailItem {
    san: string;
    isPlayer: boolean;
    source?: BossMoveSource;
    verdict?: BossPlayerMoveEval['verdict'];
}

export interface BossBattlePanelProps {
    openingName: string;
    lessonTitle: string;
    targetMoves: number;
    playerMovesSurvived: number;
    shieldsLeft: number;
    maxShields: number;
    status: 'playing' | 'won' | 'lost';
    isBotThinking: boolean;
    lastBotSource: BossMoveSource | null;
    lastEvaluation: BossPlayerMoveEval | null;
    trail: BossMoveTrailItem[];
    alreadyDefeated: boolean;
    hasNextLesson: boolean;
    onRestart: () => void;
    onNextOrCourse: () => void;
    onBackToTraining: () => void;
}

function sourceBadgeMeta(
    source: BossMoveSource | null,
    lang: AppLanguage
): { label: string; color: string; bg: string } | null {
    if (!source) return null;
    const labels: Record<
        AppLanguage,
        { lesson: string; book: string; chesscom: string; engine: string }
    > = {
        en: {
            lesson: 'Main Line',
            book: 'Book Sideline',
            chesscom: 'Your Chess.com Opponent',
            engine: 'Tactical Engine',
        },
        es: {
            lesson: 'Línea principal',
            book: 'Variante teórica',
            chesscom: 'Tu rival de Chess.com',
            engine: 'Motor táctico',
        },
        pt: {
            lesson: 'Linha principal',
            book: 'Variante teórica',
            chesscom: 'Seu adversário do Chess.com',
            engine: 'Motor tático',
        },
        fr: {
            lesson: 'Ligne principale',
            book: 'Variante théorique',
            chesscom: 'Votre adversaire Chess.com',
            engine: 'Moteur tactique',
        },
        ko: {
            lesson: '메인 라인',
            book: '이론 사이드라인',
            chesscom: 'Chess.com 상대',
            engine: '전술 엔진',
        },
        ja: {
            lesson: 'メインライン',
            book: '定跡サイドライン',
            chesscom: 'Chess.comの対戦相手',
            engine: '戦術エンジン',
        },
        ru: {
            lesson: 'Основная линия',
            book: 'Теоретический вариант',
            chesscom: 'Ваш соперник на Chess.com',
            engine: 'Тактический движок',
        },
    };
    const dict = labels[lang] ?? labels.en;
    if (source === 'lesson') {
        return { label: dict.lesson, color: BRAND_BLUE, bg: alpha(BRAND_BLUE, 0.1) };
    }
    if (source === 'book') {
        return { label: dict.book, color: BOSS_PURPLE, bg: alpha(BOSS_PURPLE, 0.1) };
    }
    if (source === 'chesscom') {
        return { label: dict.chesscom, color: ACCENT_ORANGE, bg: alpha(ACCENT_ORANGE, 0.1) };
    }
    return { label: dict.engine, color: 'text.secondary', bg: 'background.neutral' };
}

export function BossBattlePanel({
    openingName,
    lessonTitle,
    targetMoves,
    playerMovesSurvived,
    shieldsLeft,
    maxShields,
    status,
    isBotThinking,
    lastBotSource,
    lastEvaluation,
    trail,
    alreadyDefeated,
    hasNextLesson,
    onRestart,
    onNextOrCourse,
    onBackToTraining,
}: BossBattlePanelProps) {
    const { t, lang } = useTranslation();
    const localizedOpeningName = translateOpeningName(openingName, lang);
    const localizedLessonTitle = useTranslatedText(lessonTitle);
    const progressPct = Math.min(100, Math.round((playerMovesSurvived / Math.max(1, targetMoves)) * 100));
    const sourceBadge = sourceBadgeMeta(lastBotSource, lang);
    const rawMentorQuip = getMentorBossQuip({
        status,
        verdict: lastEvaluation?.verdict,
        movesSurvived: playerMovesSurvived,
        shieldsLeft,
        openingName,
    });
    const mentorQuip = useTranslatedText(rawMentorQuip);
    const evalMessage = useTranslatedText(lastEvaluation?.message);

    return (
        <>
            {/* Top Boss HUD */}
            <Box
                sx={{
                    px: { xs: 2.5, sm: 3.25 },
                    pt: 2.25,
                    pb: 1.75,
                    borderBottom: '1px solid var(--palette-divider)',
                    bgcolor: alpha(BOSS_PURPLE, 0.03),
                }}
            >
                <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.25}>
                    <Chip
                        size="small"
                        icon={<ShieldRoundedIcon sx={{ fontSize: '15px !important' }} />}
                        label={t('bossBattle.bossBattleMoves', { playerMovesSurvived, targetMoves })}
                        sx={{
                            fontWeight: 800,
                            fontSize: '0.74rem',
                            bgcolor: alpha(BOSS_PURPLE, 0.12),
                            color: BOSS_PURPLE,
                            '& .MuiChip-icon': { color: BOSS_PURPLE },
                        }}
                    />

                    {/* Blunder Shields */}
                    <Stack direction="row" alignItems="center" spacing={0.35}>
                        {Array.from({ length: maxShields }).map((_, idx) =>
                            idx < shieldsLeft ? (
                                <FavoriteRoundedIcon
                                    key={idx}
                                    sx={{ fontSize: 19, color: LOSS_RED }}
                                />
                            ) : (
                                <FavoriteBorderRoundedIcon
                                    key={idx}
                                    sx={{ fontSize: 19, color: '#cbd5e1' }}
                                />
                            )
                        )}
                    </Stack>
                </Stack>

                <LinearProgress
                    variant="determinate"
                    value={progressPct}
                    sx={{
                        height: 8,
                        borderRadius: 999,
                        bgcolor: 'background.neutral',
                        '& .MuiLinearProgress-bar': {
                            borderRadius: 999,
                            bgcolor:
                                status === 'won'
                                    ? SUCCESS_GREEN
                                    : status === 'lost'
                                      ? LOSS_RED
                                      : BOSS_PURPLE,
                        },
                    }}
                />
            </Box>

            {/* Body */}
            <Box
                sx={{
                    p: { xs: 2.5, sm: 3 },
                    flex: 1,
                    minHeight: 0,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                {status === 'won' ? (
                    <Box
                        sx={{
                            p: 2.25,
                            borderRadius: 2.5,
                            bgcolor: alpha(SUCCESS_GREEN, 0.08),
                            border: `1.5px solid ${alpha(SUCCESS_GREEN, 0.34)}`,
                            mb: 2,
                        }}
                    >
                        <Stack direction="row" spacing={1.5} alignItems="center">
                            <MuleMentorMascot variant="full" width={58} greetKey="completed" />
                            <Box sx={{ minWidth: 0, flex: 1 }}>
                                <Stack direction="row" spacing={0.6} alignItems="center" mb={0.4}>
                                    <EmojiEventsRoundedIcon sx={{ fontSize: 18, color: AMBER_XP }} />
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 800,
                                            letterSpacing: '0.05em',
                                            textTransform: 'uppercase',
                                            color: SUCCESS_GREEN,
                                        }}
                                    >
                                        {t('bossBattle.lineDefeated')}
                                    </Typography>
                                </Stack>
                                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', mb: 0.4 }}>
                                    {t('bossBattle.conquered', { lessonTitle: localizedLessonTitle })}
                                </Typography>
                                <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.55 }}>
                                    {alreadyDefeated
                                        ? t('bossBattle.blunderProofMastery', {
                                                  targetMoves,
                                                  openingName: localizedOpeningName,
                                                  shieldsLeft,
                                                  maxShields,
                                              })
                                        : t('bossBattle.blunderProofMasteryYouHeld', { targetMoves, shieldsLeft, maxShields })}
                                </Typography>
                            </Box>
                        </Stack>
                    </Box>
                ) : status === 'lost' ? (
                    <Box
                        sx={{
                            p: 2.25,
                            borderRadius: 2.5,
                            bgcolor: alpha(LOSS_RED, 0.06),
                            border: `1.5px solid ${alpha(LOSS_RED, 0.3)}`,
                            mb: 2,
                        }}
                    >
                        <Stack direction="row" spacing={1} alignItems="center" mb={0.75}>
                            <WarningAmberRoundedIcon sx={{ fontSize: 20, color: LOSS_RED }} />
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: LOSS_RED }}>
                                {t('bossBattle.shieldsBrokenBossWinsThis')}
                            </Typography>
                        </Stack>
                        <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.55 }}>
                            {t('bossBattle.everyBlunderHasBeenAdded')}
                        </Typography>
                    </Box>
                ) : (
                    <>
                        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.25}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                {isBotThinking
                                    ? t('bossBattle.bossIsChoosingAReply')
                                    : t('bossBattle.holdYourOpeningPlan')}
                            </Typography>
                            {sourceBadge && (
                                <Chip
                                    size="small"
                                    label={sourceBadge.label}
                                    sx={{
                                        height: 22,
                                        fontSize: '0.68rem',
                                        fontWeight: 800,
                                        bgcolor: sourceBadge.bg,
                                        color: sourceBadge.color,
                                    }}
                                />
                            )}
                        </Stack>

                        {/* Oscar-style Mule Mentor Coach Commentary Bubble */}
                        <Stack
                            direction="row"
                            spacing={1.5}
                            alignItems="center"
                            sx={{
                                p: 1.5,
                                mb: 1.75,
                                borderRadius: 2.5,
                                bgcolor: 'background.neutral',
                                border: '1.5px solid var(--palette-divider)',
                            }}
                        >
                            <MuleMentorMascot
                                variant="avatar"
                                width={42}
                                height={54}
                                facing="right"
                                greetKey={`${playerMovesSurvived}-${shieldsLeft}`}
                            />
                            <Box sx={{ minWidth: 0, flex: 1 }}>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 900,
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.06em',
                                        color: BOSS_PURPLE,
                                        display: 'block',
                                        mb: 0.2,
                                    }}
                                >
                                    {t('bossBattle.muleMentorBossSpar')}
                                </Typography>
                                <Typography
                                    variant="body2"
                                    sx={{ color: 'text.primary', fontWeight: 700, lineHeight: 1.45 }}
                                >
                                    &ldquo;{mentorQuip}&rdquo;
                                </Typography>
                            </Box>
                        </Stack>

                        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2, lineHeight: 1.55 }}>
                            {t('bossBattle.surviveLead')}{' '}
                            <strong>
                                {t('bossBattle.surviveHighlight', { targetMoves })}
                            </strong>{' '}
                            {t('bossBattle.surviveTail')}
                        </Typography>

                        {lastEvaluation && (
                            <Box
                                sx={{
                                    p: 1.65,
                                    borderRadius: 2.25,
                                    bgcolor:
                                        lastEvaluation.verdict === 'blunder'
                                            ? alpha(LOSS_RED, 0.07)
                                            : lastEvaluation.verdict === 'inaccuracy'
                                              ? alpha(AMBER_XP, 0.08)
                                              : alpha(SUCCESS_GREEN, 0.08),
                                    border: `1px solid ${
                                        lastEvaluation.verdict === 'blunder'
                                            ? alpha(LOSS_RED, 0.3)
                                            : lastEvaluation.verdict === 'inaccuracy'
                                              ? alpha(AMBER_XP, 0.3)
                                              : alpha(SUCCESS_GREEN, 0.28)
                                    }`,
                                    mb: 2,
                                }}
                            >
                                <Stack direction="row" spacing={0.85} alignItems="flex-start">
                                    {lastEvaluation.verdict === 'blunder' ||
                                    lastEvaluation.verdict === 'inaccuracy' ? (
                                        <WarningAmberRoundedIcon
                                            sx={{
                                                fontSize: 18,
                                                color:
                                                    lastEvaluation.verdict === 'blunder'
                                                        ? LOSS_RED
                                                        : AMBER_XP,
                                                mt: 0.15,
                                            }}
                                        />
                                    ) : (
                                        <CheckCircleRoundedIcon
                                            sx={{ fontSize: 18, color: SUCCESS_GREEN, mt: 0.15 }}
                                        />
                                    )}
                                    <Typography
                                        variant="body2"
                                        sx={{ color: 'text.primary', fontWeight: 600, lineHeight: 1.5 }}
                                    >
                                        {evalMessage}
                                    </Typography>
                                </Stack>
                            </Box>
                        )}
                    </>
                )}

                {/* Battle Move Trail */}
                {trail.length > 0 && (
                    <Box sx={{ mt: 'auto', pt: 1.5 }}>
                        <Typography
                            variant="caption"
                            sx={{
                                display: 'block',
                                fontWeight: 700,
                                color: '#94a3b8',
                                letterSpacing: '0.06em',
                                textTransform: 'uppercase',
                                mb: 0.75,
                            }}
                        >
                            {t('bossBattle.battleLog')}
                        </Typography>
                        <Stack direction="row" flexWrap="wrap" useFlexGap spacing={0.5}>
                            {trail.map((item, idx) => (
                                <Box
                                    key={`${idx}-${item.san}`}
                                    component="span"
                                    sx={{
                                        px: 0.85,
                                        py: 0.25,
                                        borderRadius: 1.25,
                                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                        fontSize: '0.72rem',
                                        fontWeight: item.isPlayer ? 800 : 600,
                                        bgcolor: !item.isPlayer
                                            ? '#f1f5f9'
                                            : item.verdict === 'inaccuracy'
                                              ? '#fef3c7'
                                              : '#ecfdf5',
                                        color: !item.isPlayer
                                            ? '#475569'
                                            : item.verdict === 'inaccuracy'
                                              ? '#b45309'
                                              : '#047857',
                                        border: '1px solid',
                                        borderColor: !item.isPlayer
                                            ? '#e2e8f0'
                                            : item.verdict === 'inaccuracy'
                                              ? '#fde68a'
                                              : '#a7f3d0',
                                    }}
                                >
                                    {item.san}
                                </Box>
                            ))}
                        </Stack>
                    </Box>
                )}
            </Box>

            {/* Footer */}
            <Box
                sx={{
                    px: { xs: 2.5, sm: 3.25 },
                    py: 2.25,
                    borderTop: '1px solid var(--palette-divider)',
                    bgcolor: '#fafbfd',
                }}
            >
                {status === 'won' ? (
                    <Stack direction="row" spacing={1.25}>
                        <Button
                            variant="outlined"
                            startIcon={<RestartAltRoundedIcon />}
                            onClick={onRestart}
                            sx={{
                                height: 46,
                                borderRadius: 2.25,
                                textTransform: 'none',
                                fontWeight: 700,
                                borderColor: 'divider',
                                color: 'text.secondary',
                                flexShrink: 0,
                            }}
                        >
                            {t('bossBattle.rematch')}
                        </Button>
                        <Button
                            fullWidth
                            variant="contained"
                            endIcon={<ArrowForwardRoundedIcon />}
                            onClick={onNextOrCourse}
                            sx={{
                                height: 46,
                                borderRadius: 2.25,
                                textTransform: 'none',
                                fontWeight: 800,
                                bgcolor: ACCENT_ORANGE,
                                '&:hover': { bgcolor: '#c2410c' },
                            }}
                        >
                            {hasNextLesson
                                ? t('bossBattle.nextLesson')
                                : t('bossBattle.nextMemoryReview')}
                        </Button>
                    </Stack>
                ) : (
                    <Stack direction="row" spacing={1.25}>
                        <Button
                            variant="outlined"
                            onClick={onBackToTraining}
                            sx={{
                                height: 44,
                                borderRadius: 2.25,
                                textTransform: 'none',
                                fontWeight: 700,
                                borderColor: 'divider',
                                color: 'text.secondary',
                            }}
                        >
                            {t('bossBattle.training')}
                        </Button>
                        <Button
                            fullWidth
                            variant="contained"
                            startIcon={<RestartAltRoundedIcon />}
                            onClick={onRestart}
                            sx={{
                                height: 44,
                                borderRadius: 2.25,
                                textTransform: 'none',
                                fontWeight: 800,
                                bgcolor: status === 'lost' ? ACCENT_ORANGE : BOSS_PURPLE,
                                '&:hover': {
                                    bgcolor: status === 'lost' ? '#c2410c' : '#6d28d9',
                                },
                            }}
                        >
                            {status === 'lost'
                                ? t('bossBattle.retryBossBattle')
                                : t('bossBattle.restartBattle')}
                        </Button>
                    </Stack>
                )}
            </Box>
        </>
    );
}
