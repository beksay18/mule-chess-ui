import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';

import { translateTierName } from 'src/utils/chess-i18n';
import { useAppLanguage } from 'src/utils/i18n';
import { MuleGemIcon } from './mule-gem-icon';
import type { TierUnlockState } from './tier-unlock';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';

type TierLockBannerProps = {
    unlock: TierUnlockState;
    walletGems: number;
    onUpgradePro: () => void;
    onGoToPreviousTier?: () => void;
    onUnlockWithGems: () => void;
    onBuyMoreGems: () => void;
};

export function TierLockBanner({
    unlock,
    walletGems,
    onUpgradePro,
    onGoToPreviousTier,
    onUnlockWithGems,
    onBuyMoreGems,
}: TierLockBannerProps) {
    const { lang, pick } = useAppLanguage();
    if (!unlock.isLocked) return null;

    const localizedTierName = translateTierName(unlock.tierName, lang);
    const localizedPrevTierName = translateTierName(unlock.previousTierName || 'Starter', lang);

    const gemPct =
        unlock.requiredGems > 0
            ? Math.min(100, Math.round((walletGems / unlock.requiredGems) * 100))
            : 100;
    const canAffordWithWallet = walletGems >= unlock.missingGems;
    const remainingToBuy = Math.max(0, unlock.missingGems - walletGems);

    return (
        <Box
            sx={{
                mb: 2.5,
                p: 2.25,
                borderRadius: 3,
                bgcolor: unlock.needsPro ? 'rgba(234, 88, 12, 0.12)' : '#f0f9ff',
                border: '1.5px solid',
                borderColor: unlock.needsPro ? alpha(ACCENT_ORANGE, 0.35) : '#bae6fd',
            }}
        >
            <Stack spacing={1.75}>
                <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    justifyContent="space-between"
                    spacing={1.5}
                >
                    <Stack direction="row" spacing={1.5} alignItems="center">
                        {unlock.needsPro ? (
                            <AutoAwesomeRoundedIcon
                                sx={{ color: ACCENT_ORANGE, fontSize: 24, flexShrink: 0 }}
                            />
                        ) : (
                            <Box
                                sx={{
                                    width: 38,
                                    height: 38,
                                    borderRadius: 2,
                                    bgcolor: '#e0f2fe',
                                    border: '1px solid #bae6fd',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                }}
                            >
                                <MuleGemIcon size={24} />
                            </Box>
                        )}

                        <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                {unlock.needsPro && unlock.needsGems
                                    ? pick(
                                          `Requires Pro + ${unlock.requiredGems} Mule Gems to unlock ${localizedTierName}`,
                                          `Requiere Pro + ${unlock.requiredGems} Mule Gems para desbloquear ${localizedTierName}`,
                                          `Requer Pro + ${unlock.requiredGems} Mule Gems para desbloquear ${localizedTierName}`
                                      )
                                    : unlock.needsPro
                                      ? pick(
                                            `Upgrade to Pro to unlock ${localizedTierName}`,
                                            `Mejora a Pro para desbloquear ${localizedTierName}`,
                                            `Faça upgrade para Pro para desbloquear ${localizedTierName}`
                                        )
                                      : pick(
                                            `Unlock ${localizedTierName} with ${unlock.requiredGems} Mule Gems`,
                                            `Desbloquea ${localizedTierName} con ${unlock.requiredGems} Mule Gems`,
                                            `Desbloqueie ${localizedTierName} com ${unlock.requiredGems} Mule Gems`
                                        )}
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.2 }}>
                                {unlock.needsGems
                                    ? canAffordWithWallet
                                        ? pick(
                                              `You have ${walletGems} Mule Gems available. Spend ${unlock.missingGems} Gems to unlock ${localizedTierName}.`,
                                              `Tienes ${walletGems} Mule Gems disponibles. Usa ${unlock.missingGems} Gemas para desbloquear ${localizedTierName}.`,
                                              `Você tem ${walletGems} Mule Gems disponíveis. Use ${unlock.missingGems} Gemas para desbloquear ${localizedTierName}.`
                                          )
                                        : pick(
                                              `Your Mule Gems: ${walletGems} / ${unlock.requiredGems} (${remainingToBuy} more needed). Earn Gems in ${localizedPrevTierName} or buy Mule Gems to unlock.`,
                                              `Tus Mule Gems: ${walletGems} / ${unlock.requiredGems} (faltan ${remainingToBuy}). Gana Gemas en ${localizedPrevTierName} o compra Mule Gems para desbloquear.`,
                                              `Suas Mule Gems: ${walletGems} / ${unlock.requiredGems} (faltam ${remainingToBuy}). Ganhe Gemas em ${localizedPrevTierName} ou compre Mule Gems para desbloquear.`
                                          )
                                    : pick(
                                          `You already unlocked ${localizedTierName} with Gems! Activate Pro to access ${localizedTierName} → Legend.`,
                                          `¡Ya desbloqueaste ${localizedTierName} con Gemas! Activa Pro para acceder desde ${localizedTierName} hasta Leyenda.`,
                                          `Você já desbloqueou ${localizedTierName} com Gemas! Ative o Pro para acessar de ${localizedTierName} até Lenda.`
                                      )}
                            </Typography>
                        </Box>
                    </Stack>

                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ flexShrink: 0 }}>
                        {unlock.needsPro ? (
                            <Button
                                variant="contained"
                                size="small"
                                startIcon={<LockOpenRoundedIcon sx={{ fontSize: 16 }} />}
                                onClick={onUpgradePro}
                                sx={{
                                    px: 2.25,
                                    py: 0.85,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    bgcolor: ACCENT_ORANGE,
                                    '&:hover': { bgcolor: '#c2410c' },
                                }}
                            >
                                {pick('Upgrade to Pro', 'Mejorar a Pro', 'Fazer upgrade para Pro')}
                            </Button>
                        ) : (
                            <>
                                {onGoToPreviousTier && unlock.previousTierName && (
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        onClick={onGoToPreviousTier}
                                        sx={{
                                            px: 1.75,
                                            py: 0.75,
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            borderColor: alpha(BRAND_BLUE, 0.35),
                                            color: BRAND_BLUE,
                                            bgcolor: 'background.paper',
                                            '&:hover': {
                                                borderColor: BRAND_BLUE,
                                                bgcolor: alpha(BRAND_BLUE, 0.05),
                                            },
                                        }}
                                    >
                                        {pick(
                                            `Earn in ${localizedPrevTierName}`,
                                            `Ganar en ${localizedPrevTierName}`,
                                            `Ganhar em ${localizedPrevTierName}`
                                        )}
                                    </Button>
                                )}

                                {canAffordWithWallet ? (
                                    <Button
                                        size="small"
                                        variant="contained"
                                        startIcon={<MuleGemIcon size={16} />}
                                        onClick={onUnlockWithGems}
                                        sx={{
                                            px: 2,
                                            py: 0.75,
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 800,
                                            bgcolor: BRAND_BLUE,
                                            '&:hover': { bgcolor: '#124578' },
                                        }}
                                    >
                                        {pick(
                                            `Unlock (${unlock.missingGems} Gems)`,
                                            `Desbloquear (${unlock.missingGems} Gemas)`,
                                            `Desbloquear (${unlock.missingGems} Gemas)`
                                        )}
                                    </Button>
                                ) : (
                                    <Button
                                        size="small"
                                        variant="contained"
                                        startIcon={<MuleGemIcon size={16} />}
                                        onClick={onBuyMoreGems}
                                        sx={{
                                            px: 2,
                                            py: 0.75,
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 800,
                                            bgcolor: BRAND_BLUE,
                                            '&:hover': { bgcolor: '#124578' },
                                        }}
                                    >
                                        {pick('Buy More Gems', 'Comprar más Gemas', 'Comprar mais Gemas')}
                                    </Button>
                                )}
                            </>
                        )}
                    </Stack>
                </Stack>

                {unlock.needsGems && (
                    <Box>
                        <Stack direction="row" justifyContent="space-between" mb={0.5}>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: '#0369a1' }}>
                                {pick('Your Mule Gems', 'Tus Mule Gems', 'Suas Mule Gems')}
                            </Typography>
                            <Typography variant="caption" sx={{ fontWeight: 800, color: '#0369a1' }}>
                                {walletGems} / {unlock.requiredGems} {pick('Gems', 'Gemas', 'Gemas')}
                            </Typography>
                        </Stack>
                        <LinearProgress
                            variant="determinate"
                            value={gemPct}
                            sx={{
                                height: 7,
                                borderRadius: 999,
                                bgcolor: '#e0f2fe',
                                '& .MuiLinearProgress-bar': {
                                    borderRadius: 999,
                                    bgcolor: '#0284c7',
                                },
                            }}
                        />
                    </Box>
                )}
            </Stack>
        </Box>
    );
}
