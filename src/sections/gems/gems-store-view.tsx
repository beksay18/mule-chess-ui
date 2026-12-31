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
import { useAppLanguage } from 'src/utils/i18n';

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
    const { isEs, isPt, pick } = useAppLanguage();
    const currentUser = getCurrentUser();
    const [selectedId, setSelectedId] = useState<string>('popular');
    const [purchased, setPurchased] = useState(false);
    const [roadmapXp, setRoadmapXp] = useState(0);
    const [gemTick, setGemTick] = useState(0);

    const packs: GemPack[] = isPt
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
        const onUpdate = () => setGemTick((t) => t + 1);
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
                pick(
                    'Unable to start Stripe checkout. Please try again.',
                    'No se pudo iniciar el pago con Stripe. Inténtalo de nuevo.',
                    'Não foi possível iniciar o pagamento com Stripe. Tente novamente.'
                )
            );
            setPurchased(false);
        } catch (err) {
            toast.error(
                extractApiErrorMessage(
                    err,
                    pick(
                        'Unable to start Stripe checkout. Please try again.',
                        'No se pudo iniciar el pago con Stripe. Inténtalo de nuevo.',
                        'Não foi possível iniciar o pagamento com Stripe. Tente novamente.'
                    )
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
                        {pick('Back to Dashboard', 'Volver al Panel', 'Voltar ao Painel')}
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
                                    {pick(
                                        'Buy Mule Chess Gems',
                                        'Comprar Gemas Mule Chess',
                                        'Comprar Gemas Mule Chess'
                                    )}
                                </Typography>
                                <Typography variant="body2" sx={{ color: alpha('#ffffff', 0.82), mt: 0.4 }}>
                                    {pick(
                                        'Select one gem bundle below to complete your purchase.',
                                        'Selecciona un paquete de gemas abajo para completar tu compra.',
                                        'Selecione um pacote de gemas abaixo para concluir sua compra.'
                                    )}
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
                                {pick('Your Gems', 'Tus Gemas', 'Suas Gemas')}
                            </Typography>
                            <Stack direction="row" alignItems="center" spacing={0.85} mt={0.3}>
                                <MuleGemIcon size={22} />
                                <Typography variant="h5" sx={{ fontWeight: 800, color: '#ffffff' }}>
                                    {totalGems.toLocaleString()}{' '}
                                    {totalGems === 1
                                        ? pick('Gem', 'Gema', 'Gema')
                                        : pick('Gems', 'Gemas', 'Gemas')}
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
                                                {pick('Mule Gems', 'Gemas Mule', 'Gemas Mule')}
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
                        {pick(
                            `Purchase ${selectedPack.gems.toLocaleString()} Gems — $${selectedPack.priceUsd.toFixed(2)}`,
                            `Comprar ${selectedPack.gems.toLocaleString()} Gemas — $${selectedPack.priceUsd.toFixed(2)}`,
                            `Comprar ${selectedPack.gems.toLocaleString()} Gemas — $${selectedPack.priceUsd.toFixed(2)}`
                        )}
                    </Button>
                </Box>
            </Box>
        </DashboardContent>
    );
}
