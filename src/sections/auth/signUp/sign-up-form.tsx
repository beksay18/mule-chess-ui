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
import { fetchLichessProfile } from 'src/api/lichess';
import { Iconify } from 'src/components/iconify';
import { useAppLanguage } from 'src/utils/i18n';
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

type PlatformKind = 'chess.com' | 'lichess';

type Props = {
    isSubmitting?: boolean;
    onSubmit: (data: {
        firstName: string;
        lastName: string;
        phoneNumber: string;
        username: string;
        password: string;
        chessComUsername?: string;
        lichessUsername?: string;
    }) => void | Promise<void>;
};

type AccountCheckState = 'idle' | 'checking' | 'valid' | 'not_found' | 'error';

export function SignUpForm({ onSubmit, isSubmitting = false }: Props) {
    const { pick } = useAppLanguage();
    const [searchParams] = useSearchParams();
    const initialLichess = (searchParams.get('lichess') || '').trim();
    const initialChessCom = (searchParams.get('chesscom') || '').trim();
    const [platform, setPlatform] = useState<PlatformKind>(
        initialLichess && !initialChessCom ? 'lichess' : 'chess.com'
    );
    const [form, setForm] = useState({
        firstName: '',
        lastName: '',
        phoneNumber: '',
        username: '',
        password: '',
        chessHandle: initialLichess && !initialChessCom ? initialLichess : initialChessCom,
    });
    const [showPassword, setShowPassword] = useState(false);
    const [handleStatus, setHandleStatus] = useState<AccountCheckState>('idle');
    const [verifiedUsername, setVerifiedUsername] = useState<string>('');
    const [handleErrorText, setHandleErrorText] = useState<string>('');
    const checkSeqRef = useRef(0);

    const [errors, setErrors] = useState({
        firstName: false,
        lastName: false,
        phoneNumber: false,
        username: false,
        password: false,
        chessHandle: false,
    });

    const verifyAccount = useCallback(
        async (rawUsername: string, targetPlatform: PlatformKind): Promise<string | null> => {
            const trimmed = rawUsername.trim();
            const siteLabel = targetPlatform === 'lichess' ? 'Lichess.org' : 'Chess.com';
            const pattern =
                targetPlatform === 'lichess' ? /^[a-zA-Z0-9_-]{2,30}$/ : /^[a-zA-Z0-9_-]{3,40}$/;

            if (!pattern.test(trimmed)) {
                setHandleStatus('idle');
                setVerifiedUsername('');
                setHandleErrorText(
                    targetPlatform === 'lichess'
                        ? pick(
                              '2–30 letters, numbers, _ or -',
                              '2–30 letras, números, _ o -',
                              '2–30 letras, números, _ ou -'
                          )
                        : pick(
                              '3–40 letters, numbers, _ or -',
                              '3–40 letras, números, _ o -',
                              '3–40 letras, números, _ ou -'
                          )
                );
                return null;
            }

            const seq = ++checkSeqRef.current;
            setHandleStatus('checking');
            setHandleErrorText('');

            try {
                const canonical =
                    targetPlatform === 'lichess'
                        ? (await fetchLichessProfile(trimmed)).username || trimmed
                        : (await fetchChessComProfile(trimmed)).username || trimmed;
                if (seq !== checkSeqRef.current) return null;
                setHandleStatus('valid');
                setVerifiedUsername(canonical);
                setErrors((prev) => ({ ...prev, chessHandle: false }));
                return canonical;
            } catch (err: unknown) {
                if (seq !== checkSeqRef.current) return null;
                const msg = err instanceof Error ? err.message : '';
                if (msg === 'CHESS_COM_NOT_FOUND' || msg === 'LICHESS_NOT_FOUND') {
                    setHandleStatus('not_found');
                    setVerifiedUsername('');
                    setHandleErrorText(
                        pick(
                            `"${trimmed}" was not found on ${siteLabel}`,
                            `No se encontró "${trimmed}" en ${siteLabel}`,
                            `"${trimmed}" não foi encontrado no ${siteLabel}`
                        )
                    );
                } else {
                    setHandleStatus('error');
                    setVerifiedUsername('');
                    setHandleErrorText(
                        pick(
                            `Could not reach ${siteLabel}. Please try again.`,
                            `No se pudo conectar con ${siteLabel}. Inténtalo de nuevo.`,
                            `Não foi possível conectar ao ${siteLabel}. Tente novamente.`
                        )
                    );
                }
                setErrors((prev) => ({ ...prev, chessHandle: true }));
                return null;
            }
        },
        [pick]
    );

    // Live debounced Chess.com / Lichess.org lookup as user types
    useEffect(() => {
        const trimmed = form.chessHandle.trim();
        const pattern = platform === 'lichess' ? /^[a-zA-Z0-9_-]{2,30}$/ : /^[a-zA-Z0-9_-]{3,40}$/;
        if (!trimmed) {
            setHandleStatus('idle');
            setVerifiedUsername('');
            setHandleErrorText('');
            return undefined;
        }
        if (!pattern.test(trimmed)) {
            setHandleStatus('idle');
            setVerifiedUsername('');
            return undefined;
        }
        if (
            handleStatus === 'valid' &&
            verifiedUsername.toLowerCase() === trimmed.toLowerCase()
        ) {
            return undefined;
        }

        const timer = window.setTimeout(() => {
            void verifyAccount(trimmed, platform);
        }, 450);
        return () => window.clearTimeout(timer);
    }, [form.chessHandle, platform, handleStatus, verifiedUsername, verifyAccount]);

    const handlePlatformChange = (next: PlatformKind) => {
        if (next === platform) return;
        checkSeqRef.current += 1;
        setPlatform(next);
        setHandleStatus('idle');
        setVerifiedUsername('');
        setHandleErrorText('');
        setErrors((prev) => ({ ...prev, chessHandle: false }));
    };

    const handleChange = (field: keyof typeof form, value: string) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setErrors((prev) => ({ ...prev, [field]: false }));
        if (field === 'chessHandle') {
            setHandleStatus('idle');
            setVerifiedUsername('');
            setHandleErrorText('');
        }
    };

    const handleSubmit = async (e?: FormEvent) => {
        e?.preventDefault();

        const trimmedHandle = form.chessHandle.trim();
        const siteLabel = platform === 'lichess' ? 'Lichess.org' : 'Chess.com';
        const pattern = platform === 'lichess' ? /^[a-zA-Z0-9_-]{2,30}$/ : /^[a-zA-Z0-9_-]{3,40}$/;
        const formatValid = pattern.test(trimmedHandle);
        const newErrors = {
            firstName: form.firstName.trim() === '',
            lastName: form.lastName.trim() === '',
            phoneNumber: !isValidUsPhoneNumber(form.phoneNumber),
            username: form.username.trim() === '' || !isValidEmail(form.username),
            password: form.password.trim() === '',
            chessHandle: !formatValid,
        };

        if (!formatValid) {
            setHandleErrorText(
                pick(
                    `Enter a valid ${siteLabel} username (${platform === 'lichess' ? '2–30' : '3–40'} chars)`,
                    `Ingresa un usuario válido de ${siteLabel} (${platform === 'lichess' ? '2–30' : '3–40'} caracteres)`,
                    `Digite um usuário válido do ${siteLabel} (${platform === 'lichess' ? '2–30' : '3–40'} caracteres)`
                )
            );
        }

        setErrors(newErrors);
        const hasError = Object.values(newErrors).some(Boolean);
        if (hasError) return;

        // Verify the chosen Chess.com / Lichess.org username exists before creating the account
        let finalHandle = verifiedUsername;
        if (
            handleStatus !== 'valid' ||
            verifiedUsername.toLowerCase() !== trimmedHandle.toLowerCase()
        ) {
            const checked = await verifyAccount(trimmedHandle, platform);
            if (!checked) return;
            finalHandle = checked;
        }

        const resolvedHandle = finalHandle || trimmedHandle;
        void onSubmit({
            firstName: form.firstName,
            lastName: form.lastName,
            username: form.username,
            password: form.password,
            phoneNumber: stripPhoneDigits(form.phoneNumber),
            chessComUsername: platform === 'chess.com' ? resolvedHandle : '',
            lichessUsername: platform === 'lichess' ? resolvedHandle : '',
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
                        {pick('First name', 'Nombre', 'Nome')}
                    </Typography>
                    <TextField
                        id="signup-first"
                        fullWidth
                        placeholder="Alex"
                        autoComplete="given-name"
                        value={form.firstName}
                        onChange={(e) => handleChange('firstName', e.target.value)}
                        error={errors.firstName}
                        helperText={errors.firstName && pick('Required', 'Obligatorio', 'Obrigatório')}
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
                        {pick('Last name', 'Apellido', 'Sobrenome')}
                    </Typography>
                    <TextField
                        id="signup-last"
                        fullWidth
                        placeholder="Carlsen"
                        autoComplete="family-name"
                        value={form.lastName}
                        onChange={(e) => handleChange('lastName', e.target.value)}
                        error={errors.lastName}
                        helperText={errors.lastName && pick('Required', 'Obligatorio', 'Obrigatório')}
                        sx={fieldSx}
                    />
                </Box>
            </Box>

            {/* Platform Selector + Chess Account Username + Phone Row */}
            <Box>
                <Typography
                    variant="caption"
                    sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 0.6 }}
                >
                    {pick('Chess platform', 'Plataforma de ajedrez', 'Plataforma de xadrez')}
                </Typography>
                <Stack
                    direction="row"
                    spacing={0.75}
                    sx={{
                        p: 0.45,
                        borderRadius: 2.25,
                        bgcolor: '#f1f5f9',
                        border: '1px solid #d6dfeb',
                    }}
                >
                    {(
                        [
                            { id: 'chess.com' as const, label: 'Chess.com' },
                            { id: 'lichess' as const, label: 'Lichess.org' },
                        ]
                    ).map((opt) => {
                        const active = platform === opt.id;
                        return (
                            <Button
                                key={opt.id}
                                type="button"
                                fullWidth
                                size="small"
                                onClick={() => handlePlatformChange(opt.id)}
                                sx={{
                                    py: 0.65,
                                    borderRadius: 1.75,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    fontSize: '0.82rem',
                                    bgcolor: active ? '#ffffff' : 'transparent',
                                    color: active ? '#0f172a' : '#64748b',
                                    boxShadow: active
                                        ? '0 2px 6px rgba(15, 23, 42, 0.08)'
                                        : 'none',
                                    '&:hover': {
                                        bgcolor: active ? '#ffffff' : alpha('#0f172a', 0.04),
                                    },
                                }}
                            >
                                {opt.label}
                            </Button>
                        );
                    })}
                </Stack>
            </Box>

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
                        htmlFor="signup-chess-handle"
                        variant="caption"
                        sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 0.6 }}
                    >
                        {platform === 'lichess'
                            ? pick('Lichess.org username', 'Usuario de Lichess.org', 'Usuário do Lichess.org')
                            : pick('Chess.com username', 'Usuario de Chess.com', 'Usuário do Chess.com')}
                    </Typography>
                    <TextField
                        id="signup-chess-handle"
                        fullWidth
                        placeholder={
                            platform === 'lichess'
                                ? pick('e.g. DrNykterstein', 'ej. DrNykterstein', 'ex.: DrNykterstein')
                                : pick('e.g. hikaru', 'ej. hikaru', 'ex.: hikaru')
                        }
                        autoComplete="off"
                        value={form.chessHandle}
                        onChange={(e) => handleChange('chessHandle', e.target.value)}
                        onBlur={() => {
                            const t = form.chessHandle.trim();
                            if (t && handleStatus === 'idle') {
                                void verifyAccount(t, platform);
                            }
                        }}
                        error={
                            errors.chessHandle ||
                            handleStatus === 'not_found' ||
                            handleStatus === 'error'
                        }
                        helperText={
                            handleStatus === 'checking'
                                ? pick(
                                      `Checking ${platform === 'lichess' ? 'Lichess.org' : 'Chess.com'} account…`,
                                      `Verificando cuenta de ${platform === 'lichess' ? 'Lichess.org' : 'Chess.com'}…`,
                                      `Verificando conta do ${platform === 'lichess' ? 'Lichess.org' : 'Chess.com'}…`
                                  )
                                : handleStatus === 'valid'
                                  ? pick(
                                        `Verified: ${verifiedUsername}`,
                                        `Verificado: ${verifiedUsername}`,
                                        `Verificado: ${verifiedUsername}`
                                    )
                                  : errors.chessHandle ||
                                      handleStatus === 'not_found' ||
                                      handleStatus === 'error'
                                    ? handleErrorText ||
                                      (platform === 'lichess'
                                          ? pick(
                                                '2–30 letters, numbers, _ or -',
                                                '2–30 letras, números, _ o -',
                                                '2–30 letras, números, _ ou -'
                                            )
                                          : pick(
                                                '3–40 letters, numbers, _ or -',
                                                '3–40 letras, números, _ o -',
                                                '3–40 letras, números, _ ou -'
                                            ))
                                    : pick(
                                          `Verified live on ${platform === 'lichess' ? 'Lichess.org' : 'Chess.com'}`,
                                          `Verificado en vivo en ${platform === 'lichess' ? 'Lichess.org' : 'Chess.com'}`,
                                          `Verificado ao vivo no ${platform === 'lichess' ? 'Lichess.org' : 'Chess.com'}`
                                      )
                        }
                        slotProps={{
                            input: {
                                endAdornment: (
                                    <InputAdornment position="end">
                                        {handleStatus === 'checking' && (
                                            <CircularProgress size={16} sx={{ color: BRAND_BLUE }} />
                                        )}
                                        {handleStatus === 'valid' && (
                                            <CheckCircleRoundedIcon
                                                sx={{ fontSize: 19, color: '#059669' }}
                                            />
                                        )}
                                        {(handleStatus === 'not_found' ||
                                            handleStatus === 'error') && (
                                            <ErrorOutlineRoundedIcon
                                                sx={{ fontSize: 19, color: '#dc2626' }}
                                            />
                                        )}
                                    </InputAdornment>
                                ),
                            },
                            formHelperText: {
                                sx:
                                    handleStatus === 'valid'
                                        ? { color: '#059669', fontWeight: 700 }
                                        : undefined,
                            },
                        }}
                        sx={{
                            ...fieldSx,
                            ...(handleStatus === 'valid' && {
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
                        {pick('Phone number', 'Teléfono', 'Telefone')}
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
                                ? pick('Required', 'Obligatorio', 'Obrigatório')
                                : pick('Enter 10 digits', 'Ingresa 10 dígitos', 'Digite 10 dígitos'))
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
                    {pick('Email address', 'Correo electrónico', 'Endereço de e-mail')}
                </Typography>
                <TextField
                    id="signup-email"
                    fullWidth
                    placeholder={pick('you@example.com', 'tu@ejemplo.com', 'voce@exemplo.com')}
                    autoComplete="email"
                    value={form.username}
                    onChange={(e) => handleChange('username', e.target.value)}
                    error={errors.username}
                    helperText={
                        errors.username &&
                        (form.username.trim() === ''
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

            {/* Password */}
            <Box>
                <Typography
                    component="label"
                    htmlFor="signup-password"
                    variant="caption"
                    sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 0.6 }}
                >
                    {pick('Password', 'Contraseña', 'Senha')}
                </Typography>
                <TextField
                    id="signup-password"
                    fullWidth
                    placeholder={pick('Create a password', 'Crea una contraseña', 'Crie uma senha')}
                    autoComplete="new-password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => handleChange('password', e.target.value)}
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
                disabled={isSubmitting || handleStatus === 'checking'}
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
                {isSubmitting ? (
                    <CircularProgress size={20} color="inherit" />
                ) : (
                    pick('Create account', 'Crear cuenta', 'Criar conta')
                )}
            </Button>
        </Stack>
    );
}
