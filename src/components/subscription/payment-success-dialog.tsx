import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import { alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import DialogContent from '@mui/material/DialogContent';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';

import { useAppLanguage } from 'src/utils/i18n';
import { MuleGemIcon } from 'src/components/gem';

import type { BillingInterval } from 'src/api/subscription';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const SUCCESS_GREEN = '#059669';

export type PaymentSuccessModalState =
    | {
          type: 'PRO';
          billingInterval: BillingInterval;
          renewsAt?: number | null;
          amountPaidUsd?: number;
          orderNumber?: string;
      }
    | {
          type: 'GEMS';
          gemsReceived: number;
          itemName?: string;
          newTotalGems?: number;
          amountPaidUsd?: number;
          orderNumber?: string;
      };

type PaymentSuccessDialogProps = {
    data: PaymentSuccessModalState | null;
    onClose: () => void;
};

export function PaymentSuccessDialog({ data, onClose }: PaymentSuccessDialogProps) {
    const { pick } = useAppLanguage();
    if (!data) {
        return null;
    }

    const isPro = data.type === 'PRO';
    const isAnnual = isPro && data.billingInterval === 'ANNUAL';

    return (
        <Dialog
            open={Boolean(data)}
            onClose={onClose}
            maxWidth="xs"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 4,
                    overflow: 'hidden',
                    border: '1px solid var(--palette-divider)',
                    boxShadow: '0 24px 64px -16px rgba(15, 23, 42, 0.32)',
                },
            }}
        >
            {/* Celebratory Header Banner */}
            <Box
                sx={{
                    position: 'relative',
                    px: 3.5,
                    pt: 4,
                    pb: 3.25,
                    textAlign: 'center',
                    background: isPro
                        ? `linear-gradient(135deg, #0b1e38 0%, ${BRAND_BLUE} 55%, ${ACCENT_ORANGE} 100%)`
                        : `linear-gradient(135deg, #0b2545 0%, ${BRAND_BLUE} 55%, #0284c7 100%)`,
                    color: '#ffffff',
                }}
            >
                <IconButton
                    size="small"
                    onClick={onClose}
                    aria-label="Close"
                    sx={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        color: alpha('#ffffff', 0.8),
                        bgcolor: alpha('#ffffff', 0.12),
                        '&:hover': { bgcolor: alpha('#ffffff', 0.22) },
                    }}
                >
                    <CloseRoundedIcon fontSize="small" />
                </IconButton>

                <Box
                    sx={{
                        width: 72,
                        height: 72,
                        mx: 'auto',
                        mb: 1.75,
                        borderRadius: '22px',
                        bgcolor: alpha('#ffffff', 0.16),
                        border: `1.5px solid ${alpha('#ffffff', 0.3)}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 12px 28px -8px rgba(0, 0, 0, 0.28)',
                    }}
                >
                    {isPro ? (
                        <AutoAwesomeRoundedIcon sx={{ fontSize: 38, color: '#fbbf24' }} />
                    ) : (
                        <MuleGemIcon size={46} />
                    )}
                </Box>

                <Chip
                    size="small"
                    icon={
                        <CheckCircleRoundedIcon
                            sx={{ fontSize: '15px !important', color: '#34d399 !important' }}
                        />
                    }
                    label={pick('PAYMENT CONFIRMED', 'PAGO CONFIRMADO', 'PAGAMENTO CONFIRMADO')}
                    sx={{
                        mb: 1.25,
                        fontWeight: 800,
                        fontSize: '0.68rem',
                        letterSpacing: '0.07em',
                        bgcolor: alpha('#10b981', 0.22),
                        color: '#ecfdf5',
                        border: `1px solid ${alpha('#34d399', 0.45)}`,
                    }}
                />

                <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                    {isPro
                        ? pick(
                              'Congratulations! You’re Pro!',
                              '¡Felicidades! ¡Ya eres Pro!',
                              'Parabéns! Agora você é Pro!'
                          )
                        : pick('Congratulations!', '¡Felicidades!', 'Parabéns!')}
                </Typography>

                <Typography variant="body2" sx={{ color: alpha('#ffffff', 0.88), mt: 0.75 }}>
                    {isPro
                        ? pick(
                              'Your Mule Chess Pro account is now active and all Pro features are unlocked.',
                              'Tu cuenta Mule Chess Pro ya está activa y todas las funciones Pro están desbloqueadas.',
                              'Sua conta Mule Chess Pro já está ativa e todos os recursos Pro foram desbloqueados.'
                          )
                        : pick(
                              'Your Mule Chess Gems have been added to your account.',
                              'Tus Gemas Mule Chess se han añadido a tu cuenta.',
                              'Suas Mule Chess Gems foram adicionadas à sua conta.'
                          )}
                </Typography>
            </Box>

            {/* Body */}
            <DialogContent sx={{ p: 3.25 }}>
                <Stack spacing={2.25}>
                    {isPro ? (
                        <Box
                            sx={{
                                p: 2.25,
                                borderRadius: 3,
                                bgcolor: alpha(ACCENT_ORANGE, 0.08),
                                border: `1.5px solid ${alpha(ACCENT_ORANGE, 0.35)}`,
                                textAlign: 'center',
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{ fontWeight: 800, color: ACCENT_ORANGE, letterSpacing: '0.06em' }}
                            >
                                {pick('ACTIVE SUBSCRIPTION', 'SUSCRIPCIÓN ACTIVA', 'ASSINATURA ATIVA')}
                            </Typography>
                            <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', mt: 0.35 }}>
                                Mule Chess Pro ·{' '}
                                {isAnnual
                                    ? pick('Annual', 'Anual', 'Anual')
                                    : pick('Monthly', 'Mensual', 'Mensal')}
                            </Typography>
                            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.4 }}>
                                {data.renewsAt
                                    ? pick(
                                          `Renews on ${dayjs(data.renewsAt).format('MMM D, YYYY')}`,
                                          `Se renueva el ${dayjs(data.renewsAt).format('MMM D, YYYY')}`,
                                          `Renova em ${dayjs(data.renewsAt).format('MMM D, YYYY')}`
                                      )
                                    : isAnnual
                                      ? pick(
                                            'Annual plan active (25% savings)',
                                            'Plan anual activo (25% de ahorro)',
                                            'Plano anual ativo (25% de economia)'
                                        )
                                      : pick(
                                            'Monthly plan active',
                                            'Plan mensual activo',
                                            'Plano mensal ativo'
                                        )}
                            </Typography>
                        </Box>
                    ) : (
                        <Box
                            sx={{
                                p: 2.5,
                                borderRadius: 3,
                                bgcolor: 'rgba(14, 165, 233, 0.1)',
                                border: '1.5px solid rgba(2, 132, 199, 0.38)',
                                textAlign: 'center',
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{ fontWeight: 800, color: '#0284c7', letterSpacing: '0.06em' }}
                            >
                                {data.itemName
                                    ? data.itemName.toUpperCase()
                                    : pick('GEMS RECEIVED', 'GEMAS RECIBIDAS', 'GEMAS RECEBIDAS')}
                            </Typography>

                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="center"
                                spacing={1}
                                sx={{ mt: 0.75 }}
                            >
                                <MuleGemIcon size={32} />
                                <Typography
                                    variant="h3"
                                    sx={{ fontWeight: 900, color: 'text.primary', letterSpacing: '-0.02em' }}
                                >
                                    +{data.gemsReceived.toLocaleString()}
                                </Typography>
                            </Stack>

                            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0369a1', mt: 0.25 }}>
                                {pick(
                                    `Mule ${data.gemsReceived === 1 ? 'Gem' : 'Gems'} Received`,
                                    `${data.gemsReceived === 1 ? 'Gema Mule Recibida' : 'Gemas Mule Recibidas'}`,
                                    `${data.gemsReceived === 1 ? 'Mule Gem Recebida' : 'Mule Gems Recebidas'}`
                                )}
                            </Typography>

                            {typeof data.newTotalGems === 'number' && (
                                <Box
                                    sx={{
                                        mt: 1.5,
                                        pt: 1.25,
                                        borderTop: '1px dashed var(--palette-divider)',
                                    }}
                                >
                                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                        {pick(
                                            'New Total Balance:',
                                            'Nuevo Saldo Total:',
                                            'Novo Saldo Total:'
                                        )}{' '}
                                        <Box
                                            component="strong"
                                            sx={{ color: 'text.primary', fontWeight: 800 }}
                                        >
                                            {data.newTotalGems.toLocaleString()}{' '}
                                            {pick('Mule Gems', 'Gemas Mule', 'Mule Gems')}
                                        </Box>
                                    </Typography>
                                </Box>
                            )}
                        </Box>
                    )}

                    {/* Receipt Summary */}
                    {(data.orderNumber || typeof data.amountPaidUsd === 'number') && (
                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            sx={{
                                px: 2,
                                py: 1.25,
                                borderRadius: 2,
                                bgcolor: 'background.neutral',
                                border: '1px solid var(--palette-divider)',
                            }}
                        >
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                {data.orderNumber
                                    ? pick(
                                          `Order ${data.orderNumber}`,
                                          `Pedido ${data.orderNumber}`,
                                          `Pedido ${data.orderNumber}`
                                      )
                                    : pick(
                                          'Payment Receipt',
                                          'Recibo de Pago',
                                          'Recibo de Pagamento'
                                      )}
                            </Typography>
                            {typeof data.amountPaidUsd === 'number' && (
                                <Typography
                                    variant="caption"
                                    sx={{ color: SUCCESS_GREEN, fontWeight: 800 }}
                                >
                                    ${data.amountPaidUsd.toFixed(2)} USD{' '}
                                    {pick('Paid', 'Pagado', 'Pago')}
                                </Typography>
                            )}
                        </Stack>
                    )}

                    <Button
                        fullWidth
                        size="large"
                        variant="contained"
                        onClick={onClose}
                        sx={{
                            py: 1.35,
                            borderRadius: 2.5,
                            textTransform: 'none',
                            fontWeight: 800,
                            fontSize: '0.975rem',
                            bgcolor: isPro ? ACCENT_ORANGE : BRAND_BLUE,
                            boxShadow: `0 10px 24px -8px ${alpha(isPro ? ACCENT_ORANGE : BRAND_BLUE, 0.48)}`,
                            '&:hover': {
                                bgcolor: isPro ? '#c2410c' : '#124578',
                            },
                        }}
                    >
                        {isPro
                            ? pick(
                                  'Start Pro Training',
                                  'Empezar Entrenamiento Pro',
                                  'Começar Treino Pro'
                              )
                            : pick('Awesome, Let’s Go!', '¡Genial, Vamos!', 'Incrível, Vamos Lá!')}
                    </Button>
                </Stack>
            </DialogContent>
        </Dialog>
    );
}
