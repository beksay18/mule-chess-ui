import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';

import {
    type BillingInterval,
    extractApiErrorMessage,
    buildCheckoutReturnUrls,
    createProCheckoutSession,
} from 'src/api/subscription';
import { useTranslation } from 'src/assets/languages/useTranslation';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const SUCCESS_GREEN = '#059669';

const MONTHLY_PRICE = 5.99;
const ANNUAL_PRICE = 53.88; // 25% off vs $71.88/yr ($4.49/mo)
const ANNUAL_MONTHLY_EQUIV = (ANNUAL_PRICE / 12).toFixed(2);
const ANNUAL_SAVINGS = (MONTHLY_PRICE * 12 - ANNUAL_PRICE).toFixed(2);

const PRO_BENEFITS = [
    'Pro access across every White & Black opening, Middlegame, Endgame, and Practice drill',
    'Advance through all 10 mastery tiers (Starter through Legend) as you earn or top up Mule Chess Gems',
    'Personalized individual lessons analyzed directly from your Chess.com games & losses across every opening',
    'Unlimited interactive game reviews, variation breakdowns, and weaker-sides diagnostics — cancel anytime',
];

type ProSubscriptionDialogProps = {
    open: boolean;
    onClose: () => void;
    highlightTierName?: string;
    openingName?: string;
    onUpgraded?: () => void;
};

export function ProSubscriptionDialog({
    open,
    onClose,
    highlightTierName,
    openingName,
}: ProSubscriptionDialogProps) {
    const { t, lang } = useTranslation();
    const [interval, setInterval] = useState<BillingInterval>('ANNUAL');
    const [upgrading, setUpgrading] = useState(false);
    const [error, setError] = useState('');

    const isAnnual = interval === 'ANNUAL';
    const proBenefits =
        lang === 'ko'
            ? [
                  '모든 백/흑 오프닝, 미들게임, 엔드게임, 실전 연습에 대한 Pro 액세스',
                  'Mule Gems를 획득하거나 충전하며 10개 마스터리 티어(스타터~레전드) 전체 도전',
                  'Chess.com 대국과 패배에서 직접 분석된 맞춤형 개별 레슨',
                  '무제한 인터랙티브 게임 복기, 바리에이션 분석, 약점 진단 — 언제든 해지 가능',
              ]
            : lang === 'ja'
              ? [
                    'すべての白・黒オープニング、ミドルゲーム、エンドゲーム、実践ドリルへのProアクセス',
                    'Mule Gemsを獲得または購入しながら全10段階のマスターティア（スターター〜レジェンド）を攻略',
                    'Chess.comの対局と敗局から直接分析されたパーソナライズ個別レッスン',
                    '無制限のインタラクティブ棋譜検討、変化分析、弱点診断 — いつでも解約可能',
                ]
              : lang === 'ru'
                ? [
                      'Pro-доступ ко всем дебютам за Белых и Чёрных, миттельшпилю, эндшпилю и практике',
                      'Продвигайтесь через все 10 уровней мастерства (от Старта до Легенды) с помощью Mule Gems',
                      'Персональные уроки на основе ваших партий и поражений на Chess.com',
                      'Безлимитный интерактивный разбор партий, анализ вариантов и диагностика слабых сторон — отмена в любой момент',
                  ]
                : lang === 'fr'
            ? [
                  'Accès Pro à toutes les ouvertures Blancs & Noirs, Milieu de jeu, Finales et Pratique',
                  'Progressez à travers les 10 paliers de maîtrise (Départ à Légende) en gagnant ou en achetant des Gemmes Mule',
                  'Leçons personnalisées analysées directement à partir de vos parties et défaites Chess.com',
                  'Analyses interactives illimitées, étude de variantes et diagnostic des points faibles — résiliable à tout moment',
              ]
            : lang === 'pt'
            ? [
                  'Acesso Pro em todas as aberturas de Brancas e Pretas, Meio-Jogo, Finais e Prática',
                  'Avance pelos 10 níveis de domínio (Inicial até Lenda) ganhando ou comprando Mule Gems',
                  'Lições personalizadas analisadas diretamente das suas partidas e derrotas no Chess.com',
                  'Revisões interativas ilimitadas, análise de variantes e diagnóstico de pontos fracos — cancele quando quiser',
              ]
            : lang === 'es'
              ? [
                    'Acceso Pro en todas las aperturas con Blancas y Negras, Medio Juego, Finales y Práctica',
                    'Avanza por los 10 niveles de dominio (Starter hasta Leyenda) ganando o comprando Gemas Mule',
                    'Lecciones personalizadas analizadas directamente desde tus partidas y derrotas de Chess.com',
                    'Revisiones interactivas ilimitadas, desglose de variantes y diagnóstico de puntos débiles — cancela cuando quieras',
                ]
              : PRO_BENEFITS;

    const handleUpgrade = async () => {
        setUpgrading(true);
        setError('');
        try {
            const res = await createProCheckoutSession(interval, buildCheckoutReturnUrls('pro'));
            if (res?.checkoutUrl) {
                window.location.assign(res.checkoutUrl);
                return;
            }
            setError(
                t('proDialog.stripeCheckoutUrlWasNot')
            );
            setUpgrading(false);
        } catch (err) {
            setError(
                extractApiErrorMessage(
                    err,
                    t('proDialog.couldNotStartStripeCheckout')
                )
            );
            setUpgrading(false);
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 4,
                    overflow: 'hidden',
                    border: '1px solid var(--palette-divider)',
                    boxShadow: '0 24px 64px -16px rgba(15, 23, 42, 0.28)',
                },
            }}
        >
            {/* Header */}
            <Box
                sx={{
                    position: 'relative',
                    px: { xs: 3, sm: 4 },
                    py: 3.25,
                    background: `linear-gradient(135deg, #0b1e38 0%, ${BRAND_BLUE} 65%, #1d5fa8 100%)`,
                    color: '#ffffff',
                }}
            >
                <IconButton
                    size="small"
                    onClick={onClose}
                    aria-label="Close"
                    sx={{
                        position: 'absolute',
                        top: 14,
                        right: 14,
                        color: alpha('#ffffff', 0.78),
                        '&:hover': { bgcolor: alpha('#ffffff', 0.12) },
                    }}
                >
                    <CloseRoundedIcon fontSize="small" />
                </IconButton>

                <Stack direction="row" alignItems="center" spacing={1} mb={1.25}>
                    <Chip
                        size="small"
                        icon={
                            <AutoAwesomeRoundedIcon
                                sx={{ fontSize: '14px !important', color: '#fbbf24 !important' }}
                            />
                        }
                        label="MULE CHESS PRO"
                        sx={{
                            fontWeight: 800,
                            fontSize: '0.7rem',
                            letterSpacing: '0.07em',
                            bgcolor: alpha('#f59e0b', 0.2),
                            color: '#fef3c7',
                            border: `1px solid ${alpha('#fbbf24', 0.4)}`,
                        }}
                    />
                    {highlightTierName && (
                        <Chip
                            size="small"
                            label={t('proDialog.tier', { highlightTierName })}
                            sx={{
                                fontWeight: 700,
                                fontSize: '0.7rem',
                                bgcolor: alpha('#ffffff', 0.14),
                                color: '#ffffff',
                            }}
                        />
                    )}
                </Stack>

                <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
                    {t('proDialog.upgradeToMuleChessPro')}
                </Typography>
                <Typography variant="body2" sx={{ color: alpha('#ffffff', 0.84), mt: 0.6 }}>
                    {openingName
                        ? t('proDialog.unlockProSubtitleOpening', { openingName })
                        : t('proDialog.unlockProSubtitle')}
                </Typography>
            </Box>

            <DialogContent sx={{ p: { xs: 3, sm: 4 } }}>
                <Stack spacing={2.75}>
                    {error && (
                        <Alert severity="error" sx={{ borderRadius: 2 }}>
                            {error}
                        </Alert>
                    )}

                    {/* Billing Cycle Switcher: Monthly vs Annual (16% OFF) */}
                    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                        <Stack
                            direction="row"
                            spacing={0.5}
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
                                        key: 'MONTHLY' as BillingInterval,
                                        label: t('proDialog.monthly'),
                                    },
                                    {
                                        key: 'ANNUAL' as BillingInterval,
                                        label: t('proDialog.annual'),
                                        badge: t('proDialog.save25'),
                                    },
                                ]
                            ).map((opt) => {
                                const active = interval === opt.key;
                                return (
                                    <Box
                                        key={opt.key}
                                        component="button"
                                        type="button"
                                        onClick={() => setInterval(opt.key)}
                                        sx={{
                                            px: 2.25,
                                            py: 0.85,
                                            borderRadius: 2,
                                            border: 'none',
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 0.85,
                                            fontWeight: 800,
                                            fontSize: '0.825rem',
                                            bgcolor: active ? 'background.paper' : 'transparent',
                                            color: active ? 'text.primary' : 'text.secondary',
                                            boxShadow: active
                                                ? '0 2px 8px rgba(15, 23, 42, 0.08)'
                                                : 'none',
                                            transition: 'all 150ms ease',
                                        }}
                                    >
                                        <span>{opt.label}</span>
                                        {opt.badge && (
                                            <Box
                                                component="span"
                                                sx={{
                                                    px: 0.8,
                                                    py: 0.2,
                                                    borderRadius: 999,
                                                    fontSize: '0.66rem',
                                                    fontWeight: 800,
                                                    bgcolor: 'rgba(16, 185, 129, 0.14)',
                                                    color: SUCCESS_GREEN,
                                                }}
                                            >
                                                {opt.badge}
                                            </Box>
                                        )}
                                    </Box>
                                );
                            })}
                        </Stack>
                    </Box>

                    {/* Plan Comparison Strip */}
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: '1fr 1.3fr' },
                            gap: 1.5,
                        }}
                    >
                        <Box
                            sx={{
                                p: 2,
                                borderRadius: 2.5,
                                bgcolor: 'background.neutral',
                                border: '1px solid var(--palette-divider)',
                            }}
                        >
                            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>
                                {t('proDialog.freePlan')}
                            </Typography>
                            <Typography
                                variant="h5"
                                sx={{ fontWeight: 800, color: 'text.primary', mt: 0.25 }}
                            >
                                $0
                                <Box
                                    component="span"
                                    sx={{ fontSize: '0.8rem', color: 'text.secondary', fontWeight: 600 }}
                                >
                                    {' '}
                                    {t('proDialog.mo')}
                                </Box>
                            </Typography>
                            <Typography
                                variant="caption"
                                sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}
                            >
                                {t('proDialog.starterLessonsInEveryOpening')}
                            </Typography>
                        </Box>

                        <Box
                            sx={{
                                p: 2,
                                borderRadius: 2.5,
                                bgcolor: 'rgba(234, 88, 12, 0.12)',
                                border: `1.5px solid ${alpha(ACCENT_ORANGE, 0.55)}`,
                                boxShadow: `0 8px 20px -10px ${alpha(ACCENT_ORANGE, 0.3)}`,
                            }}
                        >
                            <Stack direction="row" alignItems="center" justifyContent="space-between">
                                <Typography
                                    variant="caption"
                                    sx={{ fontWeight: 800, color: ACCENT_ORANGE }}
                                >
                                    {isAnnual
                                        ? t('proDialog.proAnnual')
                                        : t('proDialog.proMonthly')}
                                </Typography>
                                <Chip
                                    size="small"
                                    label={
                                        isAnnual
                                            ? t('proDialog.saveYr', { ANNUAL_SAVINGS })
                                            : t('proDialog.allAccess')
                                    }
                                    sx={{
                                        height: 20,
                                        fontSize: '0.66rem',
                                        fontWeight: 800,
                                        bgcolor: isAnnual ? SUCCESS_GREEN : ACCENT_ORANGE,
                                        color: '#ffffff',
                                    }}
                                />
                            </Stack>

                            <Stack direction="row" alignItems="baseline" spacing={1} mt={0.25}>
                                <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                    ${isAnnual ? ANNUAL_MONTHLY_EQUIV : MONTHLY_PRICE.toFixed(2)}
                                    <Box
                                        component="span"
                                        sx={{
                                            fontSize: '0.85rem',
                                            color: 'text.secondary',
                                            fontWeight: 600,
                                        }}
                                    >
                                        {' '}
                                        {t('proDialog.month')}
                                    </Box>
                                </Typography>
                                {isAnnual && (
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            color: '#94a3b8',
                                            textDecoration: 'line-through',
                                            fontWeight: 700,
                                        }}
                                    >
                                        ${MONTHLY_PRICE.toFixed(2)}
                                    </Typography>
                                )}
                            </Stack>

                            <Typography
                                variant="caption"
                                sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}
                            >
                                {isAnnual
                                    ? t('proDialog.billedOnceAYear25', { ANNUAL_PRICE: ANNUAL_PRICE.toFixed(2) })
                                    : t('proDialog.proFeaturesTierProgressionCancel')}
                            </Typography>
                        </Box>
                    </Box>

                    {/* Benefits List */}
                    <Stack spacing={1.25}>
                        {proBenefits.map((text) => (
                            <Stack key={text} direction="row" spacing={1.25} alignItems="flex-start">
                                <CheckCircleRoundedIcon
                                    sx={{ fontSize: 18, color: SUCCESS_GREEN, mt: 0.15, flexShrink: 0 }}
                                />
                                <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.5 }}>
                                    {text}
                                </Typography>
                            </Stack>
                        ))}
                    </Stack>

                    {/* Primary CTA */}
                    <Stack spacing={1}>
                        <Button
                            fullWidth
                            size="large"
                            variant="contained"
                            disabled={upgrading}
                            startIcon={
                                upgrading ? undefined : <LockOpenRoundedIcon sx={{ fontSize: 19 }} />
                            }
                            onClick={handleUpgrade}
                            sx={{
                                py: 1.4,
                                borderRadius: 2.5,
                                textTransform: 'none',
                                fontWeight: 800,
                                fontSize: '0.975rem',
                                bgcolor: ACCENT_ORANGE,
                                boxShadow: `0 10px 24px -8px ${alpha(ACCENT_ORANGE, 0.5)}`,
                                '&:hover': { bgcolor: '#c2410c' },
                            }}
                        >
                            {upgrading ? (
                                <CircularProgress size={20} color="inherit" />
                            ) : isAnnual ? (
                                t('proDialog.startAnnualProYear25', { ANNUAL_PRICE: ANNUAL_PRICE.toFixed(2) })
                            ) : (
                                t('proDialog.startMonthlyProMonth', { MONTHLY_PRICE: MONTHLY_PRICE.toFixed(2) })
                            )}
                        </Button>
                        <Typography
                            variant="caption"
                            sx={{ textAlign: 'center', color: '#94a3b8' }}
                        >
                            {isAnnual
                                ? t('proDialog.billedAnnuallyAtUsdMo', { ANNUAL_PRICE: ANNUAL_PRICE.toFixed(2), ANNUAL_MONTHLY_EQUIV })
                                : t('proDialog.billedMonthlyAtUsdSwitch', { MONTHLY_PRICE: MONTHLY_PRICE.toFixed(2) })}
                        </Typography>
                    </Stack>
                </Stack>
            </DialogContent>
        </Dialog>
    );
}
