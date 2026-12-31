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
import { useAppLanguage } from 'src/utils/i18n';
import { isValidEmail } from '../../utils/validator';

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

export function SignInForm({
    onSubmit,
    isSubmitting = false,
    onClearError,
}: {
    onSubmit: (username: string, password: string) => void | Promise<void>;
    isSubmitting?: boolean;
    onClearError?: () => void;
}) {
    const { pick } = useAppLanguage();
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
                    {pick('Email address', 'Correo electrónico', 'Endereço de e-mail')}
                </Typography>
                <TextField
                    id="signin-email"
                    fullWidth
                    placeholder={pick('you@example.com', 'tu@ejemplo.com', 'voce@exemplo.com')}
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
                            ? pick(
                                  'Email is required',
                                  'El correo electrónico es obligatorio',
                                  'O e-mail é obrigatório'
                              )
                            : pick(
                                  'Enter a valid email address',
                                  'Ingresa un correo electrónico válido',
                                  'Digite um endereço de e-mail válido'
                              ))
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
                        {pick('Password', 'Contraseña', 'Senha')}
                    </Typography>
                    <Link
                        href="/forgot-password"
                        underline="hover"
                        sx={{ color: BRAND_BLUE, fontWeight: 700, fontSize: '0.78rem' }}
                    >
                        {pick('Forgot password?', '¿Olvidaste tu contraseña?', 'Esqueceu a senha?')}
                    </Link>
                </Stack>
                <TextField
                    id="signin-password"
                    fullWidth
                    placeholder={pick('Enter your password', 'Ingresa tu contraseña', 'Digite sua senha')}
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
                        pick('Password is required', 'La contraseña es obligatoria', 'A senha é obrigatória')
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
                                                ? pick('Hide password', 'Ocultar contraseña', 'Ocultar senha')
                                                : pick('Show password', 'Mostrar contraseña', 'Mostrar senha')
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
                    mt: 0.5,
                    py: 1.4,
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    borderRadius: 2.25,
                    bgcolor: BRAND_BLUE,
                    textTransform: 'none',
                    boxShadow: `0 10px 24px -8px ${alpha(BRAND_BLUE, 0.48)}`,
                    transition: 'transform 150ms ease, background-color 150ms ease, box-shadow 150ms ease',
                    '&:hover': {
                        bgcolor: '#124578',
                        transform: 'translateY(-1px)',
                        boxShadow: `0 14px 28px -8px ${alpha(BRAND_BLUE, 0.54)}`,
                    },
                }}
            >
                {isSubmitting ? (
                    <CircularProgress size={20} color="inherit" />
                ) : (
                    pick('Sign in', 'Iniciar sesión', 'Entrar')
                )}
            </Button>
        </Stack>
    );
}
