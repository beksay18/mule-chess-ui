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
import { useTranslation } from 'src/assets/languages/useTranslation';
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
    const { lang, t } = useTranslation();
    const [selectedId, setSelectedId] = useState<string>('popular');
    const packs: GemPack[] =
        lang === 'ko'
            ? [
                  {
                      id: 'starter',
                      name: '스타터 파우치',
                      gems: 44,
                      priceUsd: 1.99,
                      subtitle: '코스 유닛 2개 완전 잠금 해제',
                  },
                  {
                      id: 'popular',
                      name: '나이트 백',
                      gems: 220,
                      priceUsd: 6.99,
                      badge: '가장 인기',
                      subtitle: '스타터 대비 30% 절약',
                  },
                  {
                      id: 'chest',
                      name: '그랜드마스터 상자',
                      gems: 528,
                      priceUsd: 12.99,
                      badge: '최고 가성비',
                      subtitle: '45% 절약 — 최대 젬 패키지',
                  },
              ]
            : lang === 'ja'
              ? [
                    {
                        id: 'starter',
                        name: 'スターターポーチ',
                        gems: 44,
                        priceUsd: 1.99,
                        subtitle: 'コースの2ユニットを完全解放',
                    },
                    {
                        id: 'popular',
                        name: 'ナイトバッグ',
                        gems: 220,
                        priceUsd: 6.99,
                        badge: '一番人気',
                        subtitle: 'スターター比で30%お得',
                    },
                    {
                        id: 'chest',
                        name: 'グランドマスターチェスト',
                        gems: 528,
                        priceUsd: 12.99,
                        badge: '最もお得',
                        subtitle: '45%お得 — 最大ジェムパック',
                    },
                ]
              : lang === 'ru'
                ? [
                      {
                          id: 'starter',
                          name: 'Стартовый мешочек',
                          gems: 44,
                          priceUsd: 1.99,
                          subtitle: 'Открывает 2 полных раздела курса',
                      },
                      {
                          id: 'popular',
                          name: 'Сумка коня',
                          gems: 220,
                          priceUsd: 6.99,
                          badge: 'ПОПУЛЯРНЫЙ',
                          subtitle: 'Экономия 30% по сравнению со стартовым',
                      },
                      {
                          id: 'chest',
                          name: 'Сундук гроссмейстера',
                          gems: 528,
                          priceUsd: 12.99,
                          badge: 'ЛУЧШАЯ ВЫГОДА',
                          subtitle: 'Экономия 45% — максимальный набор',
                      },
                  ]
                : lang === 'fr'
            ? [
                  {
                      id: 'starter',
                      name: 'Bourse Départ',
                      gems: 44,
                      priceUsd: 1.99,
                      subtitle: 'Débloque 2 unités complètes de cours',
                  },
                  {
                      id: 'popular',
                      name: 'Sac du Cavalier',
                      gems: 220,
                      priceUsd: 6.99,
                      badge: 'PLUS POPULAIRE',
                      subtitle: 'Économisez 30 % par rapport à Départ',
                  },
                  {
                      id: 'chest',
                      name: 'Coffre Grand Maître',
                      gems: 528,
                      priceUsd: 12.99,
                      badge: 'MEILLEURE VALEUR',
                      subtitle: 'Économisez 45 % — plus grand pack de gemmes',
                  },
              ]
            : lang === 'pt'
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
                t('buyGems.unableToStartStripeCheckout')
            );
            setPurchasing(false);
        } catch (err) {
            toast.error(
                extractApiErrorMessage(
                    err,
                    t('buyGems.unableToStartStripeCheckout')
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
                            {t('buyGems.buyMuleChessGems')}
                        </Typography>
                        <Typography variant="body2" sx={{ color: alpha('#ffffff', 0.82), mt: 0.35 }}>
                            {t('buyGems.currentBalance')}{' '}
                            <strong>
                                {currentGems.toLocaleString()}{' '}
                                {t('buyGems.muleGems')}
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
                                                {pack.gems.toLocaleString()} {t('buyGems.gems')}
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
                    {t('buyGems.buyGems', { selectedPack: selectedPack.gems.toLocaleString(), selectedPack2: selectedPack.priceUsd.toFixed(2) })}
                </Button>
            </DialogContent>
        </Dialog>
    );
}
