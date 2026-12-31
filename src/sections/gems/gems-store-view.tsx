import { useMemo, useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';

import { getCurrentUser } from 'src/api';
import { getFoundationsRoadmap } from 'src/api/foundations';
import {
    extractApiErrorMessage,
    buildCheckoutReturnUrls,
    createGemCheckoutSession,
} from 'src/api/subscription';
import { MuleGemIcon, getPlayerGemTotals } from 'src/components/gem';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import { useTranslation } from 'src/assets/languages/useTranslation';

const BRAND_BLUE = '#175195';

type GemPack = {
    id: string;
    name: string;
    gems: number;
    priceUsd: number;
    badge?: string;
    subtitle: string;
    perks: string[];
};

const GEM_PACKS: GemPack[] = [
    {
        id: 'starter',
        name: 'Starter Pouch',
        gems: 44,
        priceUsd: 1.99,
        subtitle: 'Unlocks 2 full course units',
        perks: ['44 Mule Chess Gems (2 units)', 'Added to your balance immediately'],
    },
    {
        id: 'popular',
        name: 'Knight Bag',
        gems: 220,
        priceUsd: 6.99,
        badge: 'MOST POPULAR',
        subtitle: 'Save 30% compared to Starter',
        perks: ['220 Mule Chess Gems (10 units)', '30% bonus value', 'Added to your balance immediately'],
    },
    {
        id: 'chest',
        name: 'Grandmaster Chest',
        gems: 528,
        priceUsd: 12.99,
        badge: 'BEST VALUE',
        subtitle: 'Save 45% — biggest gem bundle',
        perks: ['528 Mule Chess Gems (24 units)', '45% bonus value', 'Added to your balance immediately'],
    },
];

export function GemsStoreView() {
    const router = useRouter();
    const { isEs, isPt, isFr, isKo, isJa, isRu, t } = useTranslation();
    const currentUser = getCurrentUser();
    const [selectedId, setSelectedId] = useState<string>('popular');
    const [purchased, setPurchased] = useState(false);
    const [roadmapXp, setRoadmapXp] = useState(0);
    const [gemTick, setGemTick] = useState(0);

    const packs: GemPack[] = isKo
        ? [
              {
                  id: 'starter',
                  name: '스타터 파우치',
                  gems: 44,
                  priceUsd: 1.99,
                  subtitle: '코스 유닛 2개 완전 잠금 해제',
                  perks: ['Mule Chess 젬 44개 (2유닛)', '잔액에 즉시 지급'],
              },
              {
                  id: 'popular',
                  name: '나이트 백',
                  gems: 220,
                  priceUsd: 6.99,
                  badge: '가장 인기',
                  subtitle: '스타터 대비 30% 절약',
                  perks: [
                      'Mule Chess 젬 220개 (10유닛)',
                      '30% 보너스 혜택',
                      '잔액에 즉시 지급',
                  ],
              },
              {
                  id: 'chest',
                  name: '그랜드마스터 상자',
                  gems: 528,
                  priceUsd: 12.99,
                  badge: '최고 가성비',
                  subtitle: '45% 절약 — 최대 젬 패키지',
                  perks: [
                      'Mule Chess 젬 528개 (24유닛)',
                      '45% 보너스 혜택',
                      '잔액에 즉시 지급',
                  ],
              },
          ]
        : isJa
          ? [
                {
                    id: 'starter',
                    name: 'スターターポーチ',
                    gems: 44,
                    priceUsd: 1.99,
                    subtitle: 'コースの2ユニットを完全解放',
                    perks: ['Mule Chess ジェム 44個（2ユニット）', '残高に即時反映'],
                },
                {
                    id: 'popular',
                    name: 'ナイトバッグ',
                    gems: 220,
                    priceUsd: 6.99,
                    badge: '一番人気',
                    subtitle: 'スターター比で30%お得',
                    perks: [
                        'Mule Chess ジェム 220個（10ユニット）',
                        '30%ボーナス価値',
                        '残高に即時反映',
                    ],
                },
                {
                    id: 'chest',
                    name: 'グランドマスターチェスト',
                    gems: 528,
                    priceUsd: 12.99,
                    badge: '最もお得',
                    subtitle: '45%お得 — 最大ジェムパック',
                    perks: [
                        'Mule Chess ジェム 528個（24ユニット）',
                        '45%ボーナス価値',
                        '残高に即時反映',
                    ],
                },
            ]
          : isRu
            ? [
                  {
                      id: 'starter',
                      name: 'Стартовый мешочек',
                      gems: 44,
                      priceUsd: 1.99,
                      subtitle: 'Открывает 2 полных раздела курса',
                      perks: ['44 кристалла Mule Chess (2 раздела)', 'Мгновенное зачисление на баланс'],
                  },
                  {
                      id: 'popular',
                      name: 'Сумка коня',
                      gems: 220,
                      priceUsd: 6.99,
                      badge: 'ПОПУЛЯРНЫЙ',
                      subtitle: 'Экономия 30% по сравнению со стартовым',
                      perks: [
                          '220 кристаллов Mule Chess (10 разделов)',
                          'Выгода 30%',
                          'Мгновенное зачисление на баланс',
                      ],
                  },
                  {
                      id: 'chest',
                      name: 'Сундук гроссмейстера',
                      gems: 528,
                      priceUsd: 12.99,
                      badge: 'ЛУЧШАЯ ВЫГОДА',
                      subtitle: 'Экономия 45% — максимальный набор',
                      perks: [
                          '528 кристаллов Mule Chess (24 раздела)',
                          'Выгода 45%',
                          'Мгновенное зачисление на баланс',
                      ],
                  },
              ]
            : isFr
        ? [
              {
                  id: 'starter',
                  name: 'Bourse Départ',
                  gems: 44,
                  priceUsd: 1.99,
                  subtitle: 'Débloque 2 unités complètes de cours',
                  perks: [
                      '44 Gemmes Mule Chess (2 unités)',
                      'Ajoutées immédiatement à votre solde',
                  ],
              },
              {
                  id: 'popular',
                  name: 'Sac du Cavalier',
                  gems: 220,
                  priceUsd: 6.99,
                  badge: 'PLUS POPULAIRE',
                  subtitle: 'Économisez 30 % par rapport à Départ',
                  perks: [
                      '220 Gemmes Mule Chess (10 unités)',
                      '30 % de valeur bonus',
                      'Ajoutées immédiatement à votre solde',
                  ],
              },
              {
                  id: 'chest',
                  name: 'Coffre Grand Maître',
                  gems: 528,
                  priceUsd: 12.99,
                  badge: 'MEILLEURE VALEUR',
                  subtitle: 'Économisez 45 % — plus grand pack de gemmes',
                  perks: [
                      '528 Gemmes Mule Chess (24 unités)',
                      '45 % de valeur bonus',
                      'Ajoutées immédiatement à votre solde',
                  ],
              },
          ]
        : isPt
        ? [
              {
                  id: 'starter',
                  name: 'Bolsa Inicial',
                  gems: 44,
                  priceUsd: 1.99,
                  subtitle: 'Desbloqueia 2 unidades completas do curso',
                  perks: [
                      '44 Gemas Mule Chess (2 unidades)',
                      'Adicionadas ao seu saldo imediatamente',
                  ],
              },
              {
                  id: 'popular',
                  name: 'Bolsa do Cavalo',
                  gems: 220,
                  priceUsd: 6.99,
                  badge: 'MAIS POPULAR',
                  subtitle: 'Economize 30% em relação à Inicial',
                  perks: [
                      '220 Gemas Mule Chess (10 unidades)',
                      '30% de valor bônus',
                      'Adicionadas ao seu saldo imediatamente',
                  ],
              },
              {
                  id: 'chest',
                  name: 'Baú Grande Mestre',
                  gems: 528,
                  priceUsd: 12.99,
                  badge: 'MELHOR VALOR',
                  subtitle: 'Economize 45% — maior pacote de gemas',
                  perks: [
                      '528 Gemas Mule Chess (24 unidades)',
                      '45% de valor bônus',
                      'Adicionadas ao seu saldo imediatamente',
                  ],
              },
          ]
        : isEs
          ? [
                {
                    id: 'starter',
                    name: 'Bolsa Inicial',
                    gems: 44,
                    priceUsd: 1.99,
                    subtitle: 'Desbloquea 2 unidades completas',
                    perks: [
                        '44 Gemas Mule Chess (2 unidades)',
                        'Se añaden a tu saldo de inmediato',
                    ],
                },
                {
                    id: 'popular',
                    name: 'Bolsa del Caballo',
                    gems: 220,
                    priceUsd: 6.99,
                    badge: 'MÁS POPULAR',
                    subtitle: 'Ahorra 30% frente a la Inicial',
                    perks: [
                        '220 Gemas Mule Chess (10 unidades)',
                        '30% de valor extra',
                        'Se añaden a tu saldo de inmediato',
                    ],
                },
                {
                    id: 'chest',
                    name: 'Cofre Gran Maestro',
                    gems: 528,
                    priceUsd: 12.99,
                    badge: 'MEJOR VALOR',
                    subtitle: 'Ahorra 45% — paquete más grande',
                    perks: [
                        '528 Gemas Mule Chess (24 unidades)',
                        '45% de valor extra',
                        'Se añaden a tu saldo de inmediato',
                    ],
                },
            ]
          : GEM_PACKS;

    useEffect(() => {
        let active = true;
        getFoundationsRoadmap()
            .then((data) => {
                if (active) setRoadmapXp(data?.totalXp ?? 0);
            })
            .catch(() => null);
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        const onUpdate = () => setGemTick((prev) => prev + 1);
        window.addEventListener('mule-gems-updated', onUpdate);
        return () => window.removeEventListener('mule-gems-updated', onUpdate);
    }, []);

    const totalGems = useMemo(
        () => getPlayerGemTotals(currentUser?.userId, roadmapXp).totalGems,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [currentUser?.userId, roadmapXp, gemTick]
    );

    const selectedPack = packs.find((p) => p.id === selectedId) ?? packs[1];

    const handlePurchase = async () => {
        if (purchased) return;
        setPurchased(true);
        try {
            const res = await createGemCheckoutSession(
                selectedPack.id,
                buildCheckoutReturnUrls('gems')
            );
            if (res?.checkoutUrl) {
                window.location.assign(res.checkoutUrl);
                return;
            }
            toast.error(
                t('gemsStore.unableToStartStripeCheckout')
            );
            setPurchased(false);
        } catch (err) {
            toast.error(
                extractApiErrorMessage(
                    err,
                    t('gemsStore.unableToStartStripeCheckout')
                )
            );
            setPurchased(false);
        }
    };

    return (
        <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
            <Box sx={{ maxWidth: 980, mx: 'auto', width: '100%' }}>
                {/* Back Button */}
                <Box sx={{ mb: 2.5 }}>
                    <Button
                        size="small"
                        startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 17 }} />}
                        onClick={() => router.push('/dashboard')}
                        sx={{
                            px: 1.75,
                            py: 0.7,
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 700,
                            bgcolor: 'background.paper',
                            border: '1px solid var(--palette-divider)',
                            color: 'text.secondary',
                            '&:hover': {
                                bgcolor: alpha(BRAND_BLUE, 0.06),
                                color: BRAND_BLUE,
                            },
                        }}
                    >
                        {t('gemsStore.backToDashboard')}
                    </Button>
                </Box>

                {/* Hero Banner */}
                <Paper
                    elevation={0}
                    sx={{
                        mb: 3.5,
                        p: { xs: 3, sm: 4 },
                        borderRadius: 4,
                        background: `linear-gradient(135deg, #0b2545 0%, ${BRAND_BLUE} 55%, #0284c7 100%)`,
                        color: '#ffffff',
                        boxShadow: `0 16px 36px -14px ${alpha(BRAND_BLUE, 0.42)}`,
                    }}
                >
                    <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                        justifyContent="space-between"
                        spacing={2.5}
                    >
                        <Stack direction="row" alignItems="center" spacing={2}>
                            <Box
                                sx={{
                                    width: 60,
                                    height: 60,
                                    borderRadius: 3,
                                    bgcolor: alpha('#ffffff', 0.14),
                                    border: `1px solid ${alpha('#ffffff', 0.25)}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                }}
                            >
                                <MuleGemIcon size={38} />
                            </Box>
                            <Box>
                                <Typography
                                    variant="h4"
                                    sx={{ fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em' }}
                                >
                                    {t('gemsStore.buyMuleChessGems')}
                                </Typography>
                                <Typography variant="body2" sx={{ color: alpha('#ffffff', 0.82), mt: 0.4 }}>
                                    {t('gemsStore.selectOneGemBundleBelow')}
                                </Typography>
                            </Box>
                        </Stack>

                        <Box
                            sx={{
                                px: 2.25,
                                py: 1.25,
                                borderRadius: 3,
                                bgcolor: alpha('#ffffff', 0.14),
                                border: `1px solid ${alpha('#ffffff', 0.24)}`,
                                backdropFilter: 'blur(8px)',
                                flexShrink: 0,
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{
                                    display: 'block',
                                    fontWeight: 700,
                                    color: alpha('#ffffff', 0.78),
                                    lineHeight: 1.2,
                                }}
                            >
                                {t('gemsStore.yourGems')}
                            </Typography>
                            <Stack direction="row" alignItems="center" spacing={0.85} mt={0.3}>
                                <MuleGemIcon size={22} />
                                <Typography variant="h5" sx={{ fontWeight: 800, color: '#ffffff' }}>
                                    {totalGems.toLocaleString()}{' '}
                                    {totalGems === 1
                                        ? t('gemsStore.gem')
                                        : t('gemsStore.gems')}
                                </Typography>
                            </Stack>
                        </Box>
                    </Stack>
                </Paper>

                {/* Selectable Gem Bundles Grid */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: '1fr',
                            sm: 'repeat(auto-fit, minmax(230px, 1fr))',
                        },
                        gap: 2.5,
                    }}
                >
                    {packs.map((pack) => {
                        const selected = pack.id === selectedPack.id;
                        return (
                            <Card
                                key={pack.id}
                                onClick={() => setSelectedId(pack.id)}
                                sx={{
                                    p: 3,
                                    borderRadius: 3.5,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    border: '2px solid',
                                    borderColor: selected ? '#0284c7' : 'divider',
                                    bgcolor: selected ? '#f8fcff' : 'background.paper',
                                    boxShadow: selected
                                        ? '0 14px 32px -12px rgba(2, 132, 199, 0.25)'
                                        : '0 6px 24px -8px rgba(15, 23, 42, 0.05)',
                                    transition: 'transform 160ms ease, border-color 140ms ease, box-shadow 160ms ease',
                                    '&:hover': {
                                        transform: 'translateY(-2px)',
                                        borderColor: selected ? '#0284c7' : '#94a3b8',
                                    },
                                }}
                            >
                                <Box>
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        mb={2}
                                        sx={{ minHeight: 24 }}
                                    >
                                        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.secondary' }}>
                                            {pack.name}
                                        </Typography>
                                        <Stack direction="row" alignItems="center" spacing={0.75}>
                                            {pack.badge && (
                                                <Chip
                                                    size="small"
                                                    label={pack.badge}
                                                    sx={{
                                                        height: 22,
                                                        fontSize: '0.66rem',
                                                        fontWeight: 800,
                                                        bgcolor: selected ? '#0284c7' : '#e0f2fe',
                                                        color: selected ? '#ffffff' : '#0369a1',
                                                    }}
                                                />
                                            )}
                                            {selected && (
                                                <CheckCircleRoundedIcon sx={{ fontSize: 20, color: '#0284c7' }} />
                                            )}
                                        </Stack>
                                    </Stack>

                                    <Stack direction="row" alignItems="center" spacing={1.5} mb={1}>
                                        <Box
                                            sx={{
                                                width: 52,
                                                height: 52,
                                                borderRadius: 2.5,
                                                bgcolor: 'rgba(14, 165, 233, 0.14)',
                                                border: '1px solid #bae6fd',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flexShrink: 0,
                                            }}
                                        >
                                            <MuleGemIcon size={34} />
                                        </Box>
                                        <Box>
                                            <Typography
                                                variant="h4"
                                                sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.1 }}
                                            >
                                                {pack.gems.toLocaleString()}
                                            </Typography>
                                            <Typography variant="caption" sx={{ fontWeight: 700, color: '#0369a1' }}>
                                                {t('gemsStore.muleGems')}
                                            </Typography>
                                        </Box>
                                    </Stack>

                                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2.25 }}>
                                        {pack.subtitle}
                                    </Typography>

                                    <Typography
                                        variant="h4"
                                        sx={{ fontWeight: 800, color: 'text.primary', mb: 2 }}
                                    >
                                        ${pack.priceUsd.toFixed(2)}
                                    </Typography>

                                    <Stack spacing={1}>
                                        {pack.perks.map((perk) => (
                                            <Stack key={perk} direction="row" alignItems="center" spacing={1}>
                                                <CheckCircleRoundedIcon sx={{ fontSize: 17, color: '#0284c7' }} />
                                                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                                    {perk}
                                                </Typography>
                                            </Stack>
                                        ))}
                                    </Stack>
                                </Box>
                            </Card>
                        );
                    })}
                </Box>

                {/* Single Purchase CTA */}
                <Box sx={{ mt: 3.5, display: 'flex', justifyContent: 'center' }}>
                    <Button
                        size="large"
                        variant="contained"
                        disabled={purchased}
                        startIcon={<MuleGemIcon size={20} />}
                        onClick={handlePurchase}
                        sx={{
                            px: 5,
                            py: 1.4,
                            minWidth: { xs: '100%', sm: 340 },
                            borderRadius: 2.5,
                            textTransform: 'none',
                            fontWeight: 800,
                            fontSize: '1rem',
                            bgcolor: BRAND_BLUE,
                            boxShadow: `0 12px 26px -8px ${alpha(BRAND_BLUE, 0.48)}`,
                            '&:hover': { bgcolor: '#124578' },
                        }}
                    >
                        {t('gemsStore.purchaseGems', { selectedPack: selectedPack.gems.toLocaleString(), selectedPack2: selectedPack.priceUsd.toFixed(2) })}
                    </Button>
                </Box>
            </Box>
        </DashboardContent>
    );
}
