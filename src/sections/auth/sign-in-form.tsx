import { useState, type FormEvent } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';

import { Iconify } from 'src/components/iconify';
import { useTranslation } from 'src/assets/languages/useTranslation';
import { isValidEmail } from '../../utils/validator';

const BRAND_BLUE = '#175195';

const fieldSx = {
    '& .MuiOutlinedInput-root': {
        borderRadius: 2.5,
        bgcolor: '#ffffff',
        boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
        transition: 'box-shadow 150ms ease, border-color 150ms ease',
        '& .MuiOutlinedInput-input': {
            py: 1.5,
            fontSize: '0.94rem',
        },
        '& .MuiOutlinedInput-notchedOutline': {
            borderColor: '#dde5ef',
        },
        '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: alpha(BRAND_BLUE, 0.45),
        },
        '&.Mui-focused': {
            boxShadow: `0 0 0 3px ${alpha(BRAND_BLUE, 0.12)}`,
        },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: BRAND_BLUE,
            borderWidth: 1.5,
        },
    },
};

export function SignInForm({
    onSubmit,
    isSubmitting = false,
    onClearError,
}: {
    onSubmit: (username: string, password: string) => void | Promise<void>;
    isSubmitting?: boolean;
    onClearError?: () => void;
}) {
    const { t } = useTranslation();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({ username: false, password: false });

    const handleSubmit = (e?: FormEvent) => {
        e?.preventDefault();

        const newErrors = {
            username: username.trim() === '' || !isValidEmail(username),
            password: password.trim() === '',
        };

        setErrors(newErrors);

        if (!newErrors.username && !newErrors.password) {
            void onSubmit(username, password);
        }
    };

    return (
        <Stack component="form" onSubmit={handleSubmit} spacing={2.25} sx={{ width: '100%' }}>
            <Box>
                <Typography
                    component="label"
                    htmlFor="signin-email"
                    variant="caption"
                    sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 0.75 }}
                >
                    {t('signInForm.emailAddress')}
                </Typography>
                <TextField
                    id="signin-email"
                    fullWidth
                    placeholder={t('signInForm.youExampleCom')}
                    autoComplete="email"
                    value={username}
                    onChange={(e) => {
                        onClearError?.();
                        setUsername(e.target.value);
                        if (errors.username) setErrors((prev) => ({ ...prev, username: false }));
                    }}
                    error={errors.username}
                    helperText={
                        errors.username &&
                        (username.trim() === ''
                            ? t('signInForm.emailIsRequired')
                            : t('signInForm.enterAValidEmailAddress'))
                    }
                    sx={fieldSx}
                />
            </Box>

            <Box>
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ mb: 0.75 }}
                >
                    <Typography
                        component="label"
                        htmlFor="signin-password"
                        variant="caption"
                        sx={{ fontWeight: 700, color: '#334155' }}
                    >
                        {t('signInForm.password')}
                    </Typography>
                    <Link
                        href="/forgot-password"
                        underline="hover"
                        sx={{ color: BRAND_BLUE, fontWeight: 700, fontSize: '0.78rem' }}
                    >
                        {t('signInForm.forgotPassword')}
                    </Link>
                </Stack>
                <TextField
                    id="signin-password"
                    fullWidth
                    placeholder={t('signInForm.enterYourPassword')}
                    autoComplete="current-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                        onClearError?.();
                        setPassword(e.target.value);
                        if (errors.password) setErrors((prev) => ({ ...prev, password: false }));
                    }}
                    error={errors.password}
                    helperText={
                        errors.password &&
                        t('signInForm.passwordIsRequired')
                    }
                    slotProps={{
                        input: {
                            endAdornment: (
                                <InputAdornment position="end">
                                    <IconButton
                                        onClick={() => setShowPassword(!showPassword)}
                                        edge="end"
                                        aria-label={
                                            showPassword
                                                ? t('signInForm.hidePassword')
                                                : t('signInForm.showPassword')
                                        }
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
                    py: 1.35,
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    borderRadius: 999,
                    background: `linear-gradient(135deg, ${BRAND_BLUE} 0%, #1d62b3 100%)`,
                    textTransform: 'none',
                    boxShadow: `0 10px 24px -8px ${alpha(BRAND_BLUE, 0.48)}`,
                    transition: 'background 150ms ease, box-shadow 150ms ease',
                    '&:hover': {
                        background: `linear-gradient(135deg, #13447e 0%, ${BRAND_BLUE} 100%)`,
                        boxShadow: `0 12px 26px -8px ${alpha(BRAND_BLUE, 0.56)}`,
                    },
                }}
            >
                {isSubmitting ? (
                    <CircularProgress size={20} color="inherit" />
                ) : (
                    t('signInForm.signIn')
                )}
            </Button>
        </Stack>
    );
}
