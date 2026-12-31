import { useState } from 'react';
import { toast } from 'react-toastify';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

import {
    extractApiErrorMessage,
    buildCheckoutReturnUrls,
    createGemCheckoutSession,
} from 'src/api/subscription';
import { useAppLanguage } from 'src/utils/i18n';
import { MuleGemIcon } from './mule-gem-icon';

const BRAND_BLUE = '#175195';

type GemPack = {
    id: string;
    name: string;
    gems: number;
    priceUsd: number;
    badge?: string;
    subtitle: string;
};

const GEM_PACKS: GemPack[] = [
    {
        id: 'starter',
        name: 'Starter Pouch',
        gems: 44,
        priceUsd: 1.99,
        subtitle: 'Unlocks 2 full course units',
    },
    {
        id: 'popular',
        name: 'Knight Bag',
        gems: 220,
        priceUsd: 6.99,
        badge: 'MOST POPULAR',
        subtitle: 'Save 30% compared to Starter',
    },
    {
        id: 'chest',
        name: 'Grandmaster Chest',
        gems: 528,
        priceUsd: 12.99,
        badge: 'BEST VALUE',
        subtitle: 'Save 45% — biggest gem bundle',
    },
];

type BuyGemsDialogProps = {
    open: boolean;
    currentGems: number;
    onClose: () => void;
    onPurchased?: () => void;
};

export function BuyGemsDialog({
    open,
    currentGems,
    onClose,
}: BuyGemsDialogProps) {
    const { lang, pick } = useAppLanguage();
    const [selectedId, setSelectedId] = useState<string>('popular');
    const packs: GemPack[] =
        lang === 'pt'
            ? [
                  {
                      id: 'starter',
                      name: 'Bolsa Inicial',
                      gems: 44,
                      priceUsd: 1.99,
                      subtitle: 'Desbloqueia 2 unidades completas do curso',
                  },
                  {
                      id: 'popular',
                      name: 'Bolsa do Cavalo',
                      gems: 220,
                      priceUsd: 6.99,
                      badge: 'MAIS POPULAR',
                      subtitle: 'Economize 30% em relação à Inicial',
                  },
                  {
                      id: 'chest',
                      name: 'Baú Grande Mestre',
                      gems: 528,
                      priceUsd: 12.99,
                      badge: 'MELHOR CUSTO-BENEFÍCIO',
                      subtitle: 'Economize 45% — maior pacote de gemas',
                  },
              ]
            : lang === 'es'
              ? [
                    {
                        id: 'starter',
                        name: 'Bolsa Inicial',
                        gems: 44,
                        priceUsd: 1.99,
                        subtitle: 'Desbloquea 2 unidades completas',
                    },
                    {
                        id: 'popular',
                        name: 'Bolsa del Caballo',
                        gems: 220,
                        priceUsd: 6.99,
                        badge: 'MÁS POPULAR',
                        subtitle: 'Ahorra 30% frente a la Inicial',
                    },
                    {
                        id: 'chest',
                        name: 'Cofre Gran Maestro',
                        gems: 528,
                        priceUsd: 12.99,
                        badge: 'MEJOR VALOR',
                        subtitle: 'Ahorra 45% — paquete más grande',
                    },
                ]
              : GEM_PACKS;
    const selectedPack = packs.find((p) => p.id === selectedId) ?? packs[1];

    const [purchasing, setPurchasing] = useState(false);

    const handlePurchase = async () => {
        if (purchasing) return;
        setPurchasing(true);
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
                    'Não foi possível iniciar o pagamento no Stripe. Tente novamente.'
                )
            );
            setPurchasing(false);
        } catch (err) {
            toast.error(
                extractApiErrorMessage(
                    err,
                    pick(
                        'Unable to start Stripe checkout. Please try again.',
                        'No se pudo iniciar el pago con Stripe. Inténtalo de nuevo.',
                        'Não foi possível iniciar o pagamento no Stripe. Tente novamente.'
                    )
                )
            );
            setPurchasing(false);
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
            {/* Header Banner */}
            <Box
                sx={{
                    px: { xs: 2.5, sm: 3.5 },
                    py: 3,
                    background: `linear-gradient(135deg, #0b2545 0%, ${BRAND_BLUE} 55%, #0284c7 100%)`,
                    color: '#ffffff',
                    position: 'relative',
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
                        color: alpha('#ffffff', 0.8),
                        bgcolor: alpha('#ffffff', 0.12),
                        '&:hover': { bgcolor: alpha('#ffffff', 0.22) },
                    }}
                >
                    <CloseRoundedIcon fontSize="small" />
                </IconButton>

                <Stack direction="row" alignItems="center" spacing={1.75}>
                    <Box
                        sx={{
                            width: 52,
                            height: 52,
                            borderRadius: 3,
                            bgcolor: alpha('#ffffff', 0.14),
                            border: `1px solid ${alpha('#ffffff', 0.24)}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                        }}
                    >
                        <MuleGemIcon size={34} />
                    </Box>
                    <Box>
                        <Typography variant="h5" sx={{ fontWeight: 800, color: '#ffffff', lineHeight: 1.2 }}>
                            {pick(
                                'Buy Mule Chess Gems',
                                'Comprar Gemas Mule Chess',
                                'Comprar Mule Chess Gems'
                            )}
                        </Typography>
                        <Typography variant="body2" sx={{ color: alpha('#ffffff', 0.82), mt: 0.35 }}>
                            {pick('Current balance:', 'Saldo actual:', 'Saldo atual:')}{' '}
                            <strong>
                                {currentGems.toLocaleString()}{' '}
                                {pick('Mule Gems', 'Gemas Mule', 'Mule Gems')}
                            </strong>
                        </Typography>
                    </Box>
                </Stack>
            </Box>

            <DialogContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                <Stack spacing={1.5}>
                    {packs.map((pack) => {
                        const selected = pack.id === selectedPack.id;
                        return (
                            <Box
                                key={pack.id}
                                component="button"
                                type="button"
                                onClick={() => setSelectedId(pack.id)}
                                sx={{
                                    width: '100%',
                                    textAlign: 'left',
                                    p: 2,
                                    borderRadius: 3,
                                    cursor: 'pointer',
                                    border: '2px solid',
                                    borderColor: selected ? '#0284c7' : 'divider',
                                    bgcolor: selected ? 'rgba(14, 165, 233, 0.14)' : 'background.paper',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 2,
                                    transition: 'all 140ms ease',
                                    '&:hover': {
                                        borderColor: selected ? '#0284c7' : '#94a3b8',
                                    },
                                }}
                            >
                                <Stack direction="row" alignItems="center" spacing={1.5}>
                                    <MuleGemIcon size={32} />
                                    <Box>
                                        <Stack direction="row" alignItems="center" spacing={0.85} flexWrap="wrap" useFlexGap>
                                            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                                {pack.gems.toLocaleString()} {pick('Gems', 'Gemas', 'Gemas')}
                                            </Typography>
                                            {pack.badge && (
                                                <Chip
                                                    size="small"
                                                    label={pack.badge}
                                                    sx={{
                                                        height: 20,
                                                        fontSize: '0.65rem',
                                                        fontWeight: 800,
                                                        bgcolor: '#e0f2fe',
                                                        color: '#0369a1',
                                                    }}
                                                />
                                            )}
                                        </Stack>
                                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                                            {pack.name} · {pack.subtitle}
                                        </Typography>
                                    </Box>
                                </Stack>

                                <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                        ${pack.priceUsd.toFixed(2)}
                                    </Typography>
                                    {selected && (
                                        <CheckCircleRoundedIcon sx={{ fontSize: 20, color: '#0284c7' }} />
                                    )}
                                </Stack>
                            </Box>
                        );
                    })}
                </Stack>

                <Button
                    fullWidth
                    size="large"
                    variant="contained"
                    disabled={purchasing}
                    onClick={handlePurchase}
                    sx={{
                        mt: 3,
                        py: 1.35,
                        borderRadius: 2.5,
                        textTransform: 'none',
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        bgcolor: BRAND_BLUE,
                        boxShadow: `0 10px 24px -8px ${alpha(BRAND_BLUE, 0.45)}`,
                        '&:hover': { bgcolor: '#124578' },
                    }}
                >
                    {pick(
                        `Buy ${selectedPack.gems.toLocaleString()} Gems — $${selectedPack.priceUsd.toFixed(2)}`,
                        `Comprar ${selectedPack.gems.toLocaleString()} Gemas — $${selectedPack.priceUsd.toFixed(2)}`,
                        `Comprar ${selectedPack.gems.toLocaleString()} Gemas — $${selectedPack.priceUsd.toFixed(2)}`
                    )}
                </Button>
            </DialogContent>
        </Dialog>
    );
}
