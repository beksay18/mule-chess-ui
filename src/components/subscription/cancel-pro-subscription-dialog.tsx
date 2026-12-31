import { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Radio from '@mui/material/Radio';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';

import { useAppLanguage } from 'src/utils/i18n';

const BRAND_BLUE = '#175195';

const CANCEL_REASONS: Array<{ value: string; en: string; es: string; pt: string }> = [
    {
        value: 'Too expensive for me right now',
        en: 'Too expensive for me right now',
        es: 'Demasiado caro para mí en este momento',
        pt: 'Muito caro para mim no momento',
    },
    {
        value: 'Not playing or training enough',
        en: 'Not playing or training enough',
        es: 'No estoy jugando ni entrenando lo suficiente',
        pt: 'Não estou jogando nem treinando o suficiente',
    },
    {
        value: 'Found another chess training platform',
        en: 'Found another chess training platform',
        es: 'Encontré otra plataforma de entrenamiento',
        pt: 'Encontrei outra plataforma de treinamento de xadrez',
    },
    {
        value: 'Missing openings or features I need',
        en: 'Missing openings or features I need',
        es: 'Faltan aperturas o funciones que necesito',
        pt: 'Faltam aberturas ou recursos de que preciso',
    },
    {
        value: 'Technical issues or bugs',
        en: 'Technical issues or bugs',
        es: 'Problemas técnicos o errores',
        pt: 'Problemas técnicos ou bugs',
    },
    {
        value: 'Taking a temporary break',
        en: 'Taking a temporary break',
        es: 'Tomando un descanso temporal',
        pt: 'Fazendo uma pausa temporária',
    },
    { value: 'Other', en: 'Other', es: 'Otro', pt: 'Outro' },
];

type CancelProSubscriptionDialogProps = {
    open: boolean;
    expiresAtLabel: string | null;
    canceling: boolean;
    onClose: () => void;
    onConfirmCancel: (reason?: string) => void;
};

export function CancelProSubscriptionDialog({
    open,
    expiresAtLabel,
    canceling,
    onClose,
    onConfirmCancel,
}: CancelProSubscriptionDialogProps) {
    const { lang, pick } = useAppLanguage();
    const [selectedReason, setSelectedReason] = useState<string>('');
    const [otherNote, setOtherNote] = useState<string>('');

    useEffect(() => {
        if (open) {
            setSelectedReason('');
            setOtherNote('');
        }
    }, [open]);

    const handleToggleReason = (option: string) => {
        setSelectedReason((prev) => (prev === option ? '' : option));
    };

    const handleConfirm = () => {
        const finalReason =
            selectedReason === 'Other'
                ? otherNote.trim() || 'Other'
                : selectedReason || undefined;
        onConfirmCancel(finalReason);
    };

    return (
        <Dialog
            open={open}
            onClose={canceling ? undefined : onClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 3.5,
                    overflow: 'hidden',
                    border: '1px solid var(--palette-divider)',
                    boxShadow: '0 24px 64px -16px rgba(15, 23, 42, 0.28)',
                },
            }}
        >
            <DialogTitle sx={{ px: 3, pt: 2.5, pb: 2 }}>
                <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={2}>
                    <Box>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary' }}>
                            {pick(
                                'Cancel Pro Subscription',
                                'Cancelar Suscripción Pro',
                                'Cancelar Assinatura Pro'
                            )}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.25 }}>
                            {pick(
                                'Before you go, let us know if there is anything we could improve.',
                                'Antes de irte, cuéntanos si hay algo que podamos mejorar.',
                                'Antes de sair, diga-nos se há algo que possamos melhorar.'
                            )}
                        </Typography>
                    </Box>
                    <IconButton
                        size="small"
                        disabled={canceling}
                        onClick={onClose}
                        aria-label="Close"
                        sx={{ color: 'text.secondary', '&:hover': { bgcolor: 'background.neutral' } }}
                    >
                        <CloseRoundedIcon fontSize="small" />
                    </IconButton>
                </Stack>
            </DialogTitle>

            <Divider />

            <DialogContent sx={{ px: 3, py: 2.5 }}>
                <Stack spacing={2.25}>
                    {/* Keep-Access Notice */}
                    <Box
                        sx={{
                            p: 1.75,
                            borderRadius: 2.5,
                            bgcolor: 'rgba(245, 158, 11, 0.14)',
                            border: '1px solid #fde68a',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 1.25,
                        }}
                    >
                        <TimerOutlinedIcon
                            sx={{ fontSize: 20, color: '#b45309', mt: 0.15, flexShrink: 0 }}
                        />
                        <Box>
                            <Typography
                                variant="body2"
                                sx={{ fontWeight: 700, color: '#92400e', lineHeight: 1.45 }}
                            >
                                {expiresAtLabel
                                    ? pick(
                                          `Even if you cancel your subscription, you will still have Pro access until ${expiresAtLabel}.`,
                                          `Aunque canceles tu suscripción, mantendrás el acceso Pro hasta el ${expiresAtLabel}.`,
                                          `Mesmo cancelando sua assinatura, você continuará com acesso Pro até ${expiresAtLabel}.`
                                      )
                                    : pick(
                                          'Even if you cancel your subscription, you will still have Pro access until the end of your current billing period.',
                                          'Aunque canceles tu suscripción, mantendrás el acceso Pro hasta el final de tu período actual.',
                                          'Mesmo cancelando sua assinatura, você continuará com acesso Pro até o fim do período atual de cobrança.'
                                      )}
                            </Typography>
                            <Typography
                                variant="caption"
                                sx={{ color: '#b45309', display: 'block', mt: 0.35 }}
                            >
                                {pick(
                                    'You will not be charged again, and you can resume your subscription anytime before it expires.',
                                    'No se te volverá a cobrar y podrás reanudar tu suscripción en cualquier momento antes de que expire.',
                                    'Você não será cobrado novamente e poderá retomar sua assinatura a qualquer momento antes de expirar.'
                                )}
                            </Typography>
                        </Box>
                    </Box>

                    {/* Optional Cancellation Reason Options */}
                    <Box>
                        <Stack direction="row" alignItems="center" spacing={0.75} mb={1.25}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                {pick(
                                    'Why are you canceling?',
                                    '¿Por qué deseas cancelar?',
                                    'Por que você está cancelando?'
                                )}
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                {pick('(Optional)', '(Opcional)', '(Opcional)')}
                            </Typography>
                        </Stack>

                        <Stack spacing={1}>
                            {CANCEL_REASONS.map((reason) => {
                                const selected = selectedReason === reason.value;
                                return (
                                    <Box
                                        key={reason.value}
                                        component="button"
                                        type="button"
                                        onClick={() => handleToggleReason(reason.value)}
                                        sx={{
                                            width: '100%',
                                            textAlign: 'left',
                                            px: 1.5,
                                            py: 1,
                                            borderRadius: 2,
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1,
                                            border: '1.5px solid',
                                            borderColor: selected ? BRAND_BLUE : 'divider',
                                            bgcolor: selected ? alpha(BRAND_BLUE, 0.05) : 'background.paper',
                                            transition: 'border-color 140ms ease, background-color 140ms ease',
                                            '&:hover': {
                                                borderColor: selected ? BRAND_BLUE : 'divider',
                                                bgcolor: selected ? alpha(BRAND_BLUE, 0.07) : 'background.neutral',
                                            },
                                        }}
                                    >
                                        <Radio
                                            size="small"
                                            checked={selected}
                                            tabIndex={-1}
                                            disableRipple
                                            sx={{
                                                p: 0.25,
                                                color: '#94a3b8',
                                                '&.Mui-checked': { color: BRAND_BLUE },
                                            }}
                                        />
                                        <Typography
                                            variant="body2"
                                            sx={{
                                                fontWeight: selected ? 700 : 500,
                                                color: selected ? 'text.primary' : 'text.secondary',
                                            }}
                                        >
                                            {lang === 'pt'
                                                ? reason.pt
                                                : lang === 'es'
                                                  ? reason.es
                                                  : reason.en}
                                        </Typography>
                                    </Box>
                                );
                            })}
                        </Stack>

                        {selectedReason === 'Other' && (
                            <TextField
                                fullWidth
                                multiline
                                minRows={2}
                                size="small"
                                value={otherNote}
                                onChange={(e) => setOtherNote(e.target.value)}
                                placeholder={pick(
                                    'Tell us more (optional)…',
                                    'Cuéntanos más (opcional)…',
                                    'Conte-nos mais (opcional)…'
                                )}
                                sx={{ mt: 1.25 }}
                            />
                        )}
                    </Box>
                </Stack>
            </DialogContent>

            <Divider />

            <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
                <Button
                    variant="outlined"
                    disabled={canceling}
                    onClick={onClose}
                    sx={{
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 700,
                        px: 2.25,
                        borderColor: 'divider',
                        color: 'text.secondary',
                        '&:hover': { borderColor: '#94a3b8', bgcolor: 'background.neutral' },
                    }}
                >
                    {pick('Keep Pro', 'Mantener Pro', 'Manter Pro')}
                </Button>
                <Button
                    variant="contained"
                    color="error"
                    disabled={canceling}
                    onClick={handleConfirm}
                    sx={{
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 800,
                        px: 2.5,
                        bgcolor: '#dc2626',
                        '&:hover': { bgcolor: '#b91c1c' },
                    }}
                >
                    {canceling ? (
                        <Stack direction="row" alignItems="center" spacing={1}>
                            <CircularProgress size={16} color="inherit" />
                            <span>{pick('Canceling…', 'Cancelando…', 'Cancelando…')}</span>
                        </Stack>
                    ) : (
                        pick('Cancel Subscription', 'Cancelar Suscripción', 'Cancelar Assinatura')
                    )}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
