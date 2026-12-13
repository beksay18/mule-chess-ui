import { useState, useEffect, type FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import SportsEsportsRoundedIcon from '@mui/icons-material/SportsEsportsRounded';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';

import {
    getCurrentUser,
    updateCurrentUserPerson,
    getEffectiveChessComUsername,
} from 'src/api';
import {
    clearChessComCache,
    type ChessComStats,
    type ChessComProfile,
    verifyChessComAccount,
} from 'src/api/chess-com';
import { updatePersonalInfo } from 'src/api/profile';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';

export function ChessComOnboardingGate() {
    const [linkedUsername, setLinkedUsername] = useState<string>(() =>
        getEffectiveChessComUsername()
    );
    const [input, setInput] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [verified, setVerified] = useState<{
        profile: ChessComProfile;
        stats: ChessComStats;
    } | null>(null);

    useEffect(() => {
        const sync = () => setLinkedUsername(getEffectiveChessComUsername());
        window.addEventListener('current-user-updated', sync);
        return () => window.removeEventListener('current-user-updated', sync);
    }, []);

    const currentUser = getCurrentUser();
    const normalizedRole = (currentUser?.role || '').toUpperCase();
    const isStaff = normalizedRole === 'ROLE_ADMIN' || normalizedRole === 'ROLE_MANAGER';
    const open = Boolean(currentUser) && !isStaff && !linkedUsername;

    const handleVerifyAndContinue = async (e?: FormEvent) => {
        e?.preventDefault();
        const trimmed = input.trim();
        if (!trimmed) {
            setError('Please enter your Chess.com username to continue.');
            return;
        }
        if (!/^[a-zA-Z0-9_-]{3,40}$/.test(trimmed)) {
            setError('Enter a valid Chess.com username (letters, numbers, underscores, or hyphens).');
            return;
        }

        setError('');
        setVerifying(true);
        try {
            const result = await verifyChessComAccount(trimmed);
            setVerified(result);
        } catch (err: unknown) {
            setVerified(null);
            if (err instanceof Error && err.message === 'CHESS_COM_NOT_FOUND') {
                setError(`No Chess.com player found with username "${trimmed}". Check the spelling and try again.`);
            } else {
                setError('Could not reach Chess.com to verify that username. Please try again.');
            }
        } finally {
            setVerifying(false);
        }
    };

    const handleConfirmSave = async () => {
        if (!currentUser || !verified) return;
        const canonicalUsername = verified.profile.username || input.trim();
        setSaving(true);
        setError('');
        try {
            await updatePersonalInfo(currentUser.userId, {
                firstName: currentUser.person?.firstName || '',
                lastName: currentUser.person?.lastName || '',
                phoneNumber: currentUser.person?.phoneNumber || '',
                chessComUsername: canonicalUsername,
            }).catch(() => null);

            clearChessComCache();
            updateCurrentUserPerson({ chessComUsername: canonicalUsername });
            setLinkedUsername(canonicalUsername);
        } catch {
            setError('Could not save your Chess.com account. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    if (!open) return null;

    return (
        <Dialog
            open={open}
            maxWidth="sm"
            fullWidth
            disableEscapeKeyDown
            PaperProps={{
                sx: {
                    borderRadius: 4,
                    overflow: 'hidden',
                    border: '1px solid #e5e9f0',
                    boxShadow: '0 24px 64px -16px rgba(15, 23, 42, 0.24)',
                },
            }}
        >
            {/* Top Banner */}
            <Box
                sx={{
                    px: { xs: 3, sm: 4 },
                    py: 3,
                    background: `linear-gradient(135deg, ${BRAND_BLUE} 0%, #103b6d 100%)`,
                    color: '#ffffff',
                }}
            >
                <Stack direction="row" alignItems="center" spacing={1.5} mb={1}>
                    <Box
                        sx={{
                            width: 40,
                            height: 40,
                            borderRadius: 2.5,
                            bgcolor: alpha('#ffffff', 0.16),
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <SportsEsportsRoundedIcon sx={{ fontSize: 22 }} />
                    </Box>
                    <Chip
                        label="Required Step"
                        size="small"
                        sx={{
                            fontWeight: 800,
                            fontSize: '0.7rem',
                            letterSpacing: '0.05em',
                            textTransform: 'uppercase',
                            bgcolor: alpha('#ffffff', 0.18),
                            color: '#ffffff',
                        }}
                    />
                </Stack>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#ffffff' }}>
                    Connect your Chess.com account
                </Typography>
                <Typography variant="body2" sx={{ color: alpha('#ffffff', 0.85), mt: 0.5 }}>
                    We&apos;ll import your recent games, analyze your weaker sides, and map your
                    White &amp; Black opening win rates automatically.
                </Typography>
            </Box>

            <DialogContent sx={{ p: { xs: 3, sm: 4 } }}>
                <Stack component="form" onSubmit={handleVerifyAndContinue} spacing={2.5}>
                    {error && (
                        <Alert severity="error" sx={{ borderRadius: 2 }}>
                            {error}
                        </Alert>
                    )}

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
                        <TextField
                            fullWidth
                            autoFocus
                            label="Chess.com username"
                            placeholder="e.g. hikaru or magnuscarlsen"
                            value={input}
                            onChange={(e) => {
                                setInput(e.target.value);
                                setVerified(null);
                                setError('');
                            }}
                            sx={{
                                '& .MuiOutlinedInput-root': { borderRadius: 2.25 },
                            }}
                        />
                        <Button
                            type="submit"
                            variant={verified ? 'outlined' : 'contained'}
                            disabled={verifying || !input.trim()}
                            sx={{
                                px: 3,
                                minWidth: 120,
                                borderRadius: 2.25,
                                textTransform: 'none',
                                fontWeight: 700,
                                flexShrink: 0,
                                ...(!verified && {
                                    bgcolor: BRAND_BLUE,
                                    '&:hover': { bgcolor: '#124578' },
                                }),
                            }}
                        >
                            {verifying ? <CircularProgress size={18} color="inherit" /> : 'Verify'}
                        </Button>
                    </Stack>

                    {verified && (
                        <Box
                            sx={{
                                p: 2.25,
                                borderRadius: 3,
                                bgcolor: '#f8fafc',
                                border: '1px solid #a7f3d0',
                            }}
                        >
                            <Stack direction="row" alignItems="center" spacing={1.75} mb={2}>
                                <Avatar
                                    src={verified.profile.avatar}
                                    sx={{
                                        width: 48,
                                        height: 48,
                                        bgcolor: BRAND_BLUE,
                                        fontWeight: 800,
                                    }}
                                >
                                    {verified.profile.username.slice(0, 2).toUpperCase()}
                                </Avatar>
                                <Box sx={{ minWidth: 0, flex: 1 }}>
                                    <Stack direction="row" alignItems="center" spacing={0.75}>
                                        <Typography
                                            variant="subtitle1"
                                            sx={{ fontWeight: 800, color: '#0f172a' }}
                                        >
                                            {verified.profile.username}
                                        </Typography>
                                        <CheckCircleRoundedIcon
                                            sx={{ fontSize: 18, color: SUCCESS_GREEN }}
                                        />
                                    </Stack>
                                    <Typography variant="caption" sx={{ color: '#64748b' }}>
                                        {verified.profile.name || 'Verified Chess.com player'}
                                    </Typography>
                                </Box>
                            </Stack>

                            <Stack direction="row" spacing={1.25}>
                                {[
                                    {
                                        label: 'Blitz',
                                        val: verified.stats.chess_blitz?.last?.rating,
                                        icon: <BoltRoundedIcon sx={{ fontSize: 14, color: '#d97706' }} />,
                                    },
                                    {
                                        label: 'Rapid',
                                        val: verified.stats.chess_rapid?.last?.rating,
                                        icon: <TimerOutlinedIcon sx={{ fontSize: 14, color: SUCCESS_GREEN }} />,
                                    },
                                    {
                                        label: 'Bullet',
                                        val: verified.stats.chess_bullet?.last?.rating,
                                        icon: <BoltRoundedIcon sx={{ fontSize: 14, color: '#ea580c' }} />,
                                    },
                                ].map((item) => (
                                    <Box
                                        key={item.label}
                                        sx={{
                                            flex: 1,
                                            p: 1.25,
                                            borderRadius: 2,
                                            bgcolor: '#ffffff',
                                            border: '1px solid #e5e9f0',
                                        }}
                                    >
                                        <Stack direction="row" alignItems="center" spacing={0.5}>
                                            {item.icon}
                                            <Typography
                                                variant="caption"
                                                sx={{ fontWeight: 700, color: '#64748b' }}
                                            >
                                                {item.label}
                                            </Typography>
                                        </Stack>
                                        <Typography
                                            variant="subtitle1"
                                            sx={{ fontWeight: 800, color: '#0f172a', mt: 0.25 }}
                                        >
                                            {item.val ?? '—'}
                                        </Typography>
                                    </Box>
                                ))}
                            </Stack>
                        </Box>
                    )}

                    <Button
                        fullWidth
                        size="large"
                        variant="contained"
                        disabled={!verified || saving}
                        endIcon={<ArrowForwardRoundedIcon />}
                        onClick={handleConfirmSave}
                        sx={{
                            py: 1.3,
                            borderRadius: 2.5,
                            textTransform: 'none',
                            fontWeight: 800,
                            bgcolor: SUCCESS_GREEN,
                            boxShadow: verified
                                ? `0 8px 20px ${alpha(SUCCESS_GREEN, 0.28)}`
                                : 'none',
                            '&:hover': { bgcolor: '#047857' },
                        }}
                    >
                        {saving ? 'Connecting account…' : 'Continue to Dashboard'}
                    </Button>
                </Stack>
            </DialogContent>
        </Dialog>
    );
}
