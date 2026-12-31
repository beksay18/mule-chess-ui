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

import { useTranslation } from 'src/assets/languages/useTranslation';

const BRAND_BLUE = '#175195';

const CANCEL_REASONS: Array<{
    value: string;
    en: string;
    es: string;
    pt: string;
    fr: string;
    ko: string;
    ja: string;
    ru: string;
}> = [
    {
        value: 'Too expensive for me right now',
        en: 'Too expensive for me right now',
        es: 'Demasiado caro para mí en este momento',
        pt: 'Muito caro para mim no momento',
        fr: 'Trop cher pour moi en ce moment',
        ko: '지금은 가격이 다소 부담스러워요',
        ja: '今は料金が少し高いと感じています',
        ru: 'Сейчас для меня слишком дорого',
    },
    {
        value: 'Not playing or training enough',
        en: 'Not playing or training enough',
        es: 'No estoy jugando ni entrenando lo suficiente',
        pt: 'Não estou jogando nem treinando o suficiente',
        fr: 'Je ne joue ou ne m’entraîne pas assez',
        ko: '체스를 자주 두거나 훈련하지 못하고 있어요',
        ja: '対局やトレーニングの時間が十分に取れていません',
        ru: 'Я недостаточно часто играю и тренируюсь',
    },
    {
        value: 'Found another chess training platform',
        en: 'Found another chess training platform',
        es: 'Encontré otra plataforma de entrenamiento',
        pt: 'Encontrei outra plataforma de treinamento de xadrez',
        fr: 'J’ai trouvé une autre plateforme d’entraînement',
        ko: '다른 체스 훈련 플랫폼을 이용 중이에요',
        ja: '別のチェス学習プラットフォームを利用しています',
        ru: 'Нашёл другую платформу для тренировок',
    },
    {
        value: 'Missing openings or features I need',
        en: 'Missing openings or features I need',
        es: 'Faltan aperturas o funciones que necesito',
        pt: 'Faltam aberturas ou recursos de que preciso',
        fr: 'Il manque des ouvertures ou fonctionnalités dont j’ai besoin',
        ko: '필요한 오프닝이나 기능이 부족해요',
        ja: '必要なオープニングや機能が不足しています',
        ru: 'Не хватает нужных дебютов или функций',
    },
    {
        value: 'Technical issues or bugs',
        en: 'Technical issues or bugs',
        es: 'Problemas técnicos o errores',
        pt: 'Problemas técnicos ou bugs',
        fr: 'Problèmes techniques ou bugs',
        ko: '기술적인 문제나 버그가 있었어요',
        ja: '技術的な問題やバグがありました',
        ru: 'Технические проблемы или ошибки',
    },
    {
        value: 'Taking a temporary break',
        en: 'Taking a temporary break',
        es: 'Tomando un descanso temporal',
        pt: 'Fazendo uma pausa temporária',
        fr: 'Je fais une pause temporaire',
        ko: '잠시 휴식을 취하려고 해요',
        ja: '一時的に休止します',
        ru: 'Делаю временный перерыв',
    },
    {
        value: 'Other',
        en: 'Other',
        es: 'Otro',
        pt: 'Outro',
        fr: 'Autre',
        ko: '기타',
        ja: 'その他',
        ru: 'Другое',
    },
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
    const { lang, t } = useTranslation();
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
                            {t('cancelPro.cancelProSubscription')}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.25 }}>
                            {t('cancelPro.beforeYouGoLetUs')}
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
                                    ? t('cancelPro.evenIfYouCancelYour', { expiresAtLabel })
                                    : t('cancelPro.evenIfYouCancelYour2')}
                            </Typography>
                            <Typography
                                variant="caption"
                                sx={{ color: '#b45309', display: 'block', mt: 0.35 }}
                            >
                                {t('cancelPro.youWillNotBeCharged')}
                            </Typography>
                        </Box>
                    </Box>

                    {/* Optional Cancellation Reason Options */}
                    <Box>
                        <Stack direction="row" alignItems="center" spacing={0.75} mb={1.25}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                {t('cancelPro.whyAreYouCanceling')}
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                {t('cancelPro.optional')}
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
                                            {reason[lang] ?? reason.en}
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
                                placeholder={t('cancelPro.tellUsMoreOptional')}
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
                    {t('cancelPro.keepPro')}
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
                            <span>{t('cancelPro.canceling')}</span>
                        </Stack>
                    ) : (
                        t('cancelPro.cancelSubscription')
                    )}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
