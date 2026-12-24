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

const BRAND_BLUE = '#175195';

const CANCEL_REASONS = [
    'Too expensive for me right now',
    'Not playing or training enough',
    'Found another chess training platform',
    'Missing openings or features I need',
    'Technical issues or bugs',
    'Taking a temporary break',
    'Other',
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
                            Cancel Pro Subscription
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.25 }}>
                            Before you go, let us know if there is anything we could improve.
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
                                    ? `Even if you cancel your subscription, you will still have Pro access until ${expiresAtLabel}.`
                                    : 'Even if you cancel your subscription, you will still have Pro access until the end of your current billing period.'}
                            </Typography>
                            <Typography
                                variant="caption"
                                sx={{ color: '#b45309', display: 'block', mt: 0.35 }}
                            >
                                You will not be charged again, and you can resume your subscription anytime before it expires.
                            </Typography>
                        </Box>
                    </Box>

                    {/* Optional Cancellation Reason Options */}
                    <Box>
                        <Stack direction="row" alignItems="center" spacing={0.75} mb={1.25}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                Why are you canceling?
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                (Optional)
                            </Typography>
                        </Stack>

                        <Stack spacing={1}>
                            {CANCEL_REASONS.map((reason) => {
                                const selected = selectedReason === reason;
                                return (
                                    <Box
                                        key={reason}
                                        component="button"
                                        type="button"
                                        onClick={() => handleToggleReason(reason)}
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
                                            {reason}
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
                                placeholder="Tell us more (optional)…"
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
                    Keep Pro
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
                            <span>Canceling…</span>
                        </Stack>
                    ) : (
                        'Cancel Subscription'
                    )}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
