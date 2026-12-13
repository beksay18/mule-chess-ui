import { useRef, useState, useEffect, useCallback, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';

import { fetchChessComProfile } from 'src/api/chess-com';
import { Iconify } from 'src/components/iconify';
import {
    isValidEmail,
    stripPhoneDigits,
    formatUsPhoneNumber,
    isValidUsPhoneNumber,
} from '../../../utils/validator';

const BRAND_BLUE = '#175195';

const fieldSx = {
    '& .MuiOutlinedInput-root': {
        borderRadius: 2.25,
        bgcolor: '#ffffff',
        '& .MuiOutlinedInput-notchedOutline': {
            borderColor: '#d6dfeb',
        },
        '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: alpha(BRAND_BLUE, 0.5),
        },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: BRAND_BLUE,
            borderWidth: 2,
        },
    },
};

type Props = {
    isSubmitting?: boolean;
    onSubmit: (data: {
        firstName: string;
        lastName: string;
        phoneNumber: string;
        username: string;
        password: string;
        chessComUsername: string;
    }) => void | Promise<void>;
};

type ChessComCheckState = 'idle' | 'checking' | 'valid' | 'not_found' | 'error';

export function SignUpForm({ onSubmit, isSubmitting = false }: Props) {
    const [searchParams] = useSearchParams();
    const initialChessCom = (searchParams.get('chesscom') || '').trim();
    const [form, setForm] = useState({
        firstName: '',
        lastName: '',
        phoneNumber: '',
        username: '',
        password: '',
        chessComUsername: initialChessCom,
    });
    const [showPassword, setShowPassword] = useState(false);
    const [chessComStatus, setChessComStatus] = useState<ChessComCheckState>('idle');
    const [verifiedUsername, setVerifiedUsername] = useState<string>('');
    const [chessComErrorText, setChessComErrorText] = useState<string>('');
    const checkSeqRef = useRef(0);

    const [errors, setErrors] = useState({
        firstName: false,
        lastName: false,
        phoneNumber: false,
        username: false,
        password: false,
        chessComUsername: false,
    });

    const verifyChessCom = useCallback(async (rawUsername: string): Promise<string | null> => {
        const trimmed = rawUsername.trim();
        if (!/^[a-zA-Z0-9_-]{3,40}$/.test(trimmed)) {
            setChessComStatus('idle');
            setVerifiedUsername('');
            setChessComErrorText('3–40 letters, numbers, _ or -');
            return null;
        }

        const seq = ++checkSeqRef.current;
        setChessComStatus('checking');
        setChessComErrorText('');

        try {
            const profile = await fetchChessComProfile(trimmed);
            if (seq !== checkSeqRef.current) return null;
            const canonical = profile.username || trimmed;
            setChessComStatus('valid');
            setVerifiedUsername(canonical);
            setErrors((prev) => ({ ...prev, chessComUsername: false }));
            return canonical;
        } catch (err: unknown) {
            if (seq !== checkSeqRef.current) return null;
            const msg = err instanceof Error ? err.message : '';
            if (msg === 'CHESS_COM_NOT_FOUND') {
                setChessComStatus('not_found');
                setVerifiedUsername('');
                setChessComErrorText(`"${trimmed}" was not found on Chess.com`);
            } else {
                setChessComStatus('error');
                setVerifiedUsername('');
                setChessComErrorText('Could not reach Chess.com. Please try again.');
            }
            setErrors((prev) => ({ ...prev, chessComUsername: true }));
            return null;
        }
    }, []);

    // Live debounced Chess.com lookup as user types (or when pre-filled from landing page)
    useEffect(() => {
        const trimmed = form.chessComUsername.trim();
        if (!trimmed) {
            setChessComStatus('idle');
            setVerifiedUsername('');
            setChessComErrorText('');
            return undefined;
        }
        if (!/^[a-zA-Z0-9_-]{3,40}$/.test(trimmed)) {
            setChessComStatus('idle');
            setVerifiedUsername('');
            return undefined;
        }
        if (
            chessComStatus === 'valid' &&
            verifiedUsername.toLowerCase() === trimmed.toLowerCase()
        ) {
            return undefined;
        }

        const timer = window.setTimeout(() => {
            void verifyChessCom(trimmed);
        }, 450);
        return () => window.clearTimeout(timer);
    }, [form.chessComUsername, chessComStatus, verifiedUsername, verifyChessCom]);

    const handleChange = (field: keyof typeof form, value: string) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setErrors((prev) => ({ ...prev, [field]: false }));
        if (field === 'chessComUsername') {
            setChessComStatus('idle');
            setVerifiedUsername('');
            setChessComErrorText('');
        }
    };

    const handleSubmit = async (e?: FormEvent) => {
        e?.preventDefault();

        const trimmedChessCom = form.chessComUsername.trim();
        const formatValid = /^[a-zA-Z0-9_-]{3,40}$/.test(trimmedChessCom);
        const newErrors = {
            firstName: form.firstName.trim() === '',
            lastName: form.lastName.trim() === '',
            phoneNumber: !isValidUsPhoneNumber(form.phoneNumber),
            username: form.username.trim() === '' || !isValidEmail(form.username),
            password: form.password.trim() === '',
            chessComUsername: !formatValid,
        };

        if (!formatValid) {
            setChessComErrorText('Enter a valid Chess.com username (3–40 chars)');
        }

        setErrors(newErrors);
        const hasError = Object.values(newErrors).some(Boolean);
        if (hasError) return;

        // Verify the Chess.com username actually exists before creating the account
        let finalChessCom = verifiedUsername;
        if (
            chessComStatus !== 'valid' ||
            verifiedUsername.toLowerCase() !== trimmedChessCom.toLowerCase()
        ) {
            const checked = await verifyChessCom(trimmedChessCom);
            if (!checked) return;
            finalChessCom = checked;
        }

        void onSubmit({
            ...form,
            chessComUsername: finalChessCom || trimmedChessCom,
            phoneNumber: stripPhoneDigits(form.phoneNumber),
        });
    };

    return (
        <Stack component="form" onSubmit={handleSubmit} spacing={2} sx={{ width: '100%' }}>
            {/* Name Row */}
            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                    gap: 1.75,
                }}
            >
                <Box>
                    <Typography
                        component="label"
                        htmlFor="signup-first"
                        variant="caption"
                        sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 0.6 }}
                    >
                        First name
                    </Typography>
                    <TextField
                        id="signup-first"
                        fullWidth
                        placeholder="Alex"
                        autoComplete="given-name"
                        value={form.firstName}
                        onChange={(e) => handleChange('firstName', e.target.value)}
                        error={errors.firstName}
                        helperText={errors.firstName && 'Required'}
                        sx={fieldSx}
                    />
                </Box>

                <Box>
                    <Typography
                        component="label"
                        htmlFor="signup-last"
                        variant="caption"
                        sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 0.6 }}
                    >
                        Last name
                    </Typography>
                    <TextField
                        id="signup-last"
                        fullWidth
                        placeholder="Carlsen"
                        autoComplete="family-name"
                        value={form.lastName}
                        onChange={(e) => handleChange('lastName', e.target.value)}
                        error={errors.lastName}
                        helperText={errors.lastName && 'Required'}
                        sx={fieldSx}
                    />
                </Box>
            </Box>

            {/* Chess.com Username + Phone Row */}
            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                    gap: 1.75,
                }}
            >
                <Box>
                    <Typography
                        component="label"
                        htmlFor="signup-chesscom"
                        variant="caption"
                        sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 0.6 }}
                    >
                        Chess.com username
                    </Typography>
                    <TextField
                        id="signup-chesscom"
                        fullWidth
                        placeholder="e.g. hikaru"
                        autoComplete="off"
                        value={form.chessComUsername}
                        onChange={(e) => handleChange('chessComUsername', e.target.value)}
                        onBlur={() => {
                            const t = form.chessComUsername.trim();
                            if (t && chessComStatus === 'idle') {
                                void verifyChessCom(t);
                            }
                        }}
                        error={
                            errors.chessComUsername ||
                            chessComStatus === 'not_found' ||
                            chessComStatus === 'error'
                        }
                        helperText={
                            chessComStatus === 'checking'
                                ? 'Checking Chess.com account…'
                                : chessComStatus === 'valid'
                                  ? `Verified: ${verifiedUsername}`
                                  : errors.chessComUsername ||
                                      chessComStatus === 'not_found' ||
                                      chessComStatus === 'error'
                                    ? chessComErrorText || '3–40 letters, numbers, _ or -'
                                    : 'Verified live on Chess.com'
                        }
                        slotProps={{
                            input: {
                                endAdornment: (
                                    <InputAdornment position="end">
                                        {chessComStatus === 'checking' && (
                                            <CircularProgress size={16} sx={{ color: BRAND_BLUE }} />
                                        )}
                                        {chessComStatus === 'valid' && (
                                            <CheckCircleRoundedIcon
                                                sx={{ fontSize: 19, color: '#059669' }}
                                            />
                                        )}
                                        {(chessComStatus === 'not_found' ||
                                            chessComStatus === 'error') && (
                                            <ErrorOutlineRoundedIcon
                                                sx={{ fontSize: 19, color: '#dc2626' }}
                                            />
                                        )}
                                    </InputAdornment>
                                ),
                            },
                            formHelperText: {
                                sx:
                                    chessComStatus === 'valid'
                                        ? { color: '#059669', fontWeight: 700 }
                                        : undefined,
                            },
                        }}
                        sx={{
                            ...fieldSx,
                            ...(chessComStatus === 'valid' && {
                                '& .MuiOutlinedInput-root .MuiOutlinedInput-notchedOutline': {
                                    borderColor: '#059669',
                                },
                            }),
                        }}
                    />
                </Box>

                <Box>
                    <Typography
                        component="label"
                        htmlFor="signup-phone"
                        variant="caption"
                        sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 0.6 }}
                    >
                        Phone number
                    </Typography>
                    <TextField
                        id="signup-phone"
                        fullWidth
                        type="tel"
                        autoComplete="tel"
                        placeholder="(555) 555-5555"
                        value={form.phoneNumber}
                        onChange={(e) =>
                            handleChange('phoneNumber', formatUsPhoneNumber(e.target.value))
                        }
                        error={errors.phoneNumber}
                        helperText={
                            errors.phoneNumber &&
                            (stripPhoneDigits(form.phoneNumber).length === 0
                                ? 'Required'
                                : 'Enter 10 digits')
                        }
                        slotProps={{
                            htmlInput: { inputMode: 'numeric', maxLength: 14 },
                        }}
                        sx={fieldSx}
                    />
                </Box>
            </Box>

            {/* Email */}
            <Box>
                <Typography
                    component="label"
                    htmlFor="signup-email"
                    variant="caption"
                    sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 0.6 }}
                >
                    Email address
                </Typography>
                <TextField
                    id="signup-email"
                    fullWidth
                    placeholder="you@example.com"
                    autoComplete="email"
                    value={form.username}
                    onChange={(e) => handleChange('username', e.target.value)}
                    error={errors.username}
                    helperText={
                        errors.username &&
                        (form.username.trim() === ''
                            ? 'Email is required'
                            : 'Enter a valid email address')
                    }
                    sx={fieldSx}
                />
            </Box>

            {/* Password */}
            <Box>
                <Typography
                    component="label"
                    htmlFor="signup-password"
                    variant="caption"
                    sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 0.6 }}
                >
                    Password
                </Typography>
                <TextField
                    id="signup-password"
                    fullWidth
                    placeholder="Create a password"
                    autoComplete="new-password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => handleChange('password', e.target.value)}
                    error={errors.password}
                    helperText={errors.password && 'Password is required'}
                    slotProps={{
                        input: {
                            endAdornment: (
                                <InputAdornment position="end">
                                    <IconButton
                                        onClick={() => setShowPassword(!showPassword)}
                                        edge="end"
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        sx={{ color: '#64748b' }}
                                    >
                                        <Iconify
                                            icon={
                                                showPassword
                                                    ? 'solar:eye-bold'
                                                    : 'solar:eye-closed-bold'
                                            }
                                        />
                                    </IconButton>
                                </InputAdornment>
                            ),
                        },
                    }}
                    sx={fieldSx}
                />
            </Box>

            <Button
                fullWidth
                size="large"
                variant="contained"
                type="submit"
                disabled={isSubmitting || chessComStatus === 'checking'}
                endIcon={
                    isSubmitting ? undefined : <ArrowForwardRoundedIcon sx={{ fontSize: 18 }} />
                }
                sx={{
                    mt: 0.75,
                    py: 1.4,
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    borderRadius: 2.25,
                    bgcolor: BRAND_BLUE,
                    textTransform: 'none',
                    boxShadow: `0 10px 24px -8px ${alpha(BRAND_BLUE, 0.48)}`,
                    transition:
                        'transform 150ms ease, background-color 150ms ease, box-shadow 150ms ease',
                    '&:hover': {
                        bgcolor: '#124578',
                        transform: 'translateY(-1px)',
                        boxShadow: `0 14px 28px -8px ${alpha(BRAND_BLUE, 0.54)}`,
                    },
                }}
            >
                {isSubmitting ? <CircularProgress size={20} color="inherit" /> : 'Create account'}
            </Button>
        </Stack>
    );
}
