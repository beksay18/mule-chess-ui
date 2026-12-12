import { useState, type FormEvent } from 'react';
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

export function SignUpForm({ onSubmit, isSubmitting = false }: Props) {
    const [form, setForm] = useState({
        firstName: '',
        lastName: '',
        phoneNumber: '',
        username: '',
        password: '',
        chessComUsername: '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({
        firstName: false,
        lastName: false,
        phoneNumber: false,
        username: false,
        password: false,
        chessComUsername: false,
    });

    const handleChange = (field: keyof typeof form, value: string) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setErrors((prev) => ({ ...prev, [field]: false }));
    };

    const handleSubmit = (e?: FormEvent) => {
        e?.preventDefault();

        const trimmedChessCom = form.chessComUsername.trim();
        const newErrors = {
            firstName: form.firstName.trim() === '',
            lastName: form.lastName.trim() === '',
            phoneNumber: !isValidUsPhoneNumber(form.phoneNumber),
            username: form.username.trim() === '' || !isValidEmail(form.username),
            password: form.password.trim() === '',
            chessComUsername: !/^[a-zA-Z0-9_-]{3,40}$/.test(trimmedChessCom),
        };

        setErrors(newErrors);
        const hasError = Object.values(newErrors).some(Boolean);
        if (hasError) return;

        void onSubmit({
            ...form,
            chessComUsername: trimmedChessCom,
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
                        error={errors.chessComUsername}
                        helperText={
                            errors.chessComUsername
                                ? '3–40 letters, numbers, _ or -'
                                : 'Syncs your games & openings'
                        }
                        sx={fieldSx}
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
                disabled={isSubmitting}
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
