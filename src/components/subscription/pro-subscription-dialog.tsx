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

import { updateCurrentUserPerson } from 'src/api';
import { upgradeToProSubscription } from 'src/api/subscription';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const SUCCESS_GREEN = '#059669';

const PRO_BENEFITS = [
    'Unlock all 9 Pro mastery tiers: Beginner, Novice, Apprentice, Adept, Graduate, Expert, Master, Grandmaster & Legend',
    'Personalized individual lessons generated directly from your Chess.com games & losses',
    'Deep opening variation breakdown & weaker-line recovery drills for both White & Black',
    'Unlimited interactive opening training across every opening in your repertoire',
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
    onUpgraded,
}: ProSubscriptionDialogProps) {
    const [upgrading, setUpgrading] = useState(false);
    const [error, setError] = useState('');

    const handleUpgrade = async () => {
        setUpgrading(true);
        setError('');
        try {
            await upgradeToProSubscription().catch(() => null);
            updateCurrentUserPerson({ subscriptionPlan: 'PRO' });
            onUpgraded?.();
            onClose();
        } catch {
            setError('Could not activate Pro right now. Please try again.');
        } finally {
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
                    border: '1px solid #e5e9f0',
                    boxShadow: '0 24px 64px -16px rgba(15, 23, 42, 0.28)',
                },
            }}
        >
            {/* Premium Navy + Amber Header */}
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
                            label={`${highlightTierName} Tier`}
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
                    {openingName
                        ? `Master the ${openingName}`
                        : 'Unlock Every Opening Tier'}
                </Typography>
                <Typography variant="body2" sx={{ color: alpha('#ffffff', 0.84), mt: 0.6 }}>
                    Starter lessons are always free. Upgrade to Pro for personalized lessons from
                    Beginner all the way to Legend.
                </Typography>
            </Box>

            <DialogContent sx={{ p: { xs: 3, sm: 4 } }}>
                <Stack spacing={3}>
                    {error && (
                        <Alert severity="error" sx={{ borderRadius: 2 }}>
                            {error}
                        </Alert>
                    )}

                    {/* Plan Comparison Strip */}
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: '1fr 1.25fr' },
                            gap: 1.5,
                        }}
                    >
                        <Box
                            sx={{
                                p: 2,
                                borderRadius: 2.5,
                                bgcolor: '#f8fafc',
                                border: '1px solid #e2e8f0',
                            }}
                        >
                            <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748b' }}>
                                FREE PLAN
                            </Typography>
                            <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', mt: 0.25 }}>
                                $0
                                <Box component="span" sx={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
                                    {' '}
                                    / mo
                                </Box>
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mt: 0.5 }}>
                                Starter lessons in every opening + Learn Chess + Dashboard
                            </Typography>
                        </Box>

                        <Box
                            sx={{
                                p: 2,
                                borderRadius: 2.5,
                                bgcolor: '#fffaf5',
                                border: `1.5px solid ${alpha(ACCENT_ORANGE, 0.55)}`,
                                boxShadow: `0 8px 20px -10px ${alpha(ACCENT_ORANGE, 0.3)}`,
                            }}
                        >
                            <Stack direction="row" alignItems="center" justifyContent="space-between">
                                <Typography
                                    variant="caption"
                                    sx={{ fontWeight: 800, color: ACCENT_ORANGE }}
                                >
                                    PRO PLAN
                                </Typography>
                                <Chip
                                    size="small"
                                    label="All 10 Tiers"
                                    sx={{
                                        height: 20,
                                        fontSize: '0.66rem',
                                        fontWeight: 800,
                                        bgcolor: ACCENT_ORANGE,
                                        color: '#ffffff',
                                    }}
                                />
                            </Stack>
                            <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a', mt: 0.25 }}>
                                $7.99
                                <Box component="span" sx={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
                                    {' '}
                                    / month
                                </Box>
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#475569', display: 'block', mt: 0.5 }}>
                                Cancel anytime · Instant access to Beginner → Legend
                            </Typography>
                        </Box>
                    </Box>

                    {/* Benefits List */}
                    <Stack spacing={1.25}>
                        {PRO_BENEFITS.map((text) => (
                            <Stack key={text} direction="row" spacing={1.25} alignItems="flex-start">
                                <CheckCircleRoundedIcon
                                    sx={{ fontSize: 18, color: SUCCESS_GREEN, mt: 0.15, flexShrink: 0 }}
                                />
                                <Typography variant="body2" sx={{ color: '#334155', lineHeight: 1.5 }}>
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
                            ) : (
                                'Start Mule Chess Pro — $7.99 / month'
                            )}
                        </Button>
                        <Typography
                            variant="caption"
                            sx={{ textAlign: 'center', color: '#94a3b8' }}
                        >
                            Billed monthly at $7.99 USD. Manage or cancel anytime in your Profile.
                        </Typography>
                    </Stack>
                </Stack>
            </DialogContent>
        </Dialog>
    );
}
