import { useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { confirmPasswordReset, requestPasswordReset } from 'src/api/auth';
import { useAppLanguage } from 'src/utils/i18n';
import { isValidEmail } from 'src/utils/validator';

const BRAND_BLUE = '#175195';

function errorText(error: unknown, fallback: string) {
    const response = (error as { response?: { data?: { message?: string } } })?.response;
    return response?.data?.message || fallback;
}

export function ForgotPasswordView() {
    const { pick } = useAppLanguage();
    const [email, setEmail] = useState('');
    const [lastName, setLastName] = useState('');
    const [code, setCode] = useState('');
    const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [sending, setSending] = useState(false);

    const sendCode = async () => {
        const username = email.trim();
        const name = lastName.trim();
        if (!isValidEmail(username)) {
            setError(
                pick(
                    'Enter the email on your account.',
                    'Ingresa el correo electrónico de tu cuenta.',
                    'Digite o e-mail da sua conta.'
                )
            );
            return;
        }
        if (!name) {
            setError(
                pick(
                    'Enter the last name on your account.',
                    'Ingresa el apellido registrado en tu cuenta.',
                    'Digite o sobrenome cadastrado na sua conta.'
                )
            );
            return;
        }
        setSending(true);
        setError('');
        setMessage('');
        try {
            const result = await requestPasswordReset(username, name);
            setEmail(username);
            setLastName(name);
            setMessage(
                pick(
                    result.message,
                    'Enviamos un código de 6 dígitos a ese correo. Tu contraseña no cambiará hasta que ingreses el código.',
                    'Enviamos um código de 6 dígitos para esse e-mail. Sua senha não será alterada até você digitar o código.'
                )
            );
            setStep('code');
        } catch (err) {
            setError(
                errorText(
                    err,
                    pick(
                        'The verification email could not be sent. The password was not changed.',
                        'No se pudo enviar el correo de verificación. La contraseña no fue modificada.',
                        'Não foi possível enviar o e-mail de verificação. A senha não foi alterada.'
                    )
                )
            );
        } finally {
            setSending(false);
        }
    };

    const confirmCode = async () => {
        if (!/^\d{6}$/.test(code.trim())) {
            setError(
                pick(
                    'Enter the 6-digit code from your email. The password was not changed.',
                    'Ingresa el código de 6 dígitos de tu correo. La contraseña no fue modificada.',
                    'Digite o código de 6 dígitos enviado ao seu e-mail. A senha não foi alterada.'
                )
            );
            return;
        }
        setSending(true);
        setError('');
        setMessage('');
        try {
            const result = await confirmPasswordReset(email, lastName, code.trim());
            setMessage(
                pick(
                    result.message,
                    `Se envió una nueva contraseña a ${email}. Inicia sesión con esa contraseña.`,
                    `Uma nova senha foi enviada para ${email}. Entre usando essa senha.`
                )
            );
            setStep('done');
        } catch (err) {
            setError(
                errorText(
                    err,
                    pick(
                        'That code does not match this email, so the password was not changed.',
                        'Ese código no coincide con este correo, por lo que la contraseña no fue modificada.',
                        'Esse código não corresponde a este e-mail, portanto a senha não foi alterada.'
                    )
                )
            );
        } finally {
            setSending(false);
        }
    };

    return (
        <Box
            sx={{
                bgcolor: '#ffffff',
                py: { xs: 5, md: 8 },
                minHeight: { xs: 'calc(100dvh - 64px)', md: 'calc(100dvh - 72px)' },
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
            }}
        >
            <Container maxWidth="sm">
                <Stack spacing={3} alignItems="center">
                    <Box sx={{ textAlign: 'center', maxWidth: 440 }}>
                        <Typography sx={{ fontWeight: 800, fontSize: { xs: '2rem', md: '2.25rem' }, letterSpacing: '-0.03em' }}>
                            {pick('Forgot password', 'Recuperar contraseña', 'Recuperar senha')}
                        </Typography>
                        <Typography sx={{ color: 'text.secondary', mt: 1, lineHeight: 1.6 }}>
                            {pick(
                                'Enter the email and last name on the account. We send a code only when both match. The password changes only after you enter that code.',
                                'Ingresa el correo y el apellido de tu cuenta. Solo enviaremos un código si ambos coinciden. Tu contraseña cambiará únicamente después de ingresar el código.',
                                'Digite o e-mail e o sobrenome da sua conta. Enviaremos um código somente se ambos coincidirem. Sua senha só será alterada após você inserir esse código.'
                            )}
                        </Typography>
                    </Box>

                    <Box
                        sx={{
                            width: '100%',
                            maxWidth: 480,
                            p: { xs: 3, md: 3.5 },
                            borderRadius: 3,
                            border: `1px solid ${alpha(BRAND_BLUE, 0.12)}`,
                            boxShadow: `0 8px 32px ${alpha(BRAND_BLUE, 0.08)}`,
                        }}
                    >
                        <Stack spacing={2}>
                            {error && <Alert severity="error">{error}</Alert>}
                            {message && <Alert severity="success">{message}</Alert>}

                            {step === 'email' && (
                                <>
                                    <TextField
                                        label={pick('Email address', 'Correo electrónico', 'Endereço de e-mail')}
                                        value={email}
                                        onChange={(event) => setEmail(event.target.value)}
                                        fullWidth
                                        autoComplete="email"
                                    />
                                    <TextField
                                        label={pick('Last name', 'Apellido', 'Sobrenome')}
                                        value={lastName}
                                        onChange={(event) => setLastName(event.target.value)}
                                        fullWidth
                                        autoComplete="family-name"
                                    />
                                    <Button
                                        variant="contained"
                                        onClick={sendCode}
                                        disabled={sending}
                                        sx={{
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            borderRadius: 50,
                                            py: 1.25,
                                            bgcolor: BRAND_BLUE,
                                            '&:hover': { bgcolor: '#124578' },
                                        }}
                                    >
                                        {sending
                                            ? pick('Sending…', 'Enviando…', 'Enviando…')
                                            : pick(
                                                  'Send verification code',
                                                  'Enviar código de verificación',
                                                  'Enviar código de verificação'
                                              )}
                                    </Button>
                                </>
                            )}

                            {step === 'code' && (
                                <>
                                    <TextField
                                        label={pick('Email address', 'Correo electrónico', 'Endereço de e-mail')}
                                        value={email}
                                        fullWidth
                                        disabled
                                    />
                                    <TextField
                                        label={pick('Last name', 'Apellido', 'Sobrenome')}
                                        value={lastName}
                                        fullWidth
                                        disabled
                                    />
                                    <TextField
                                        label={pick('6-digit code', 'Código de 6 dígitos', 'Código de 6 dígitos')}
                                        value={code}
                                        onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                                        fullWidth
                                        autoComplete="one-time-code"
                                        slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6 } }}
                                        helperText={pick(
                                            'This code only verifies your email. The new password is sent after the code matches.',
                                            'Este código solo verifica tu correo. La nueva contraseña se enviará cuando el código coincida.',
                                            'Este código apenas verifica seu e-mail. A nova senha será enviada quando o código conferir.'
                                        )}
                                    />
                                    <Button
                                        variant="contained"
                                        onClick={confirmCode}
                                        disabled={sending}
                                        sx={{
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            borderRadius: 50,
                                            py: 1.25,
                                            bgcolor: BRAND_BLUE,
                                            '&:hover': { bgcolor: '#124578' },
                                        }}
                                    >
                                        {sending
                                            ? pick('Checking…', 'Verificando…', 'Verificando…')
                                            : pick(
                                                  'Verify and send new password',
                                                  'Verificar y enviar nueva contraseña',
                                                  'Verificar e enviar nova senha'
                                              )}
                                    </Button>
                                </>
                            )}

                            {step === 'done' && (
                                <Button
                                    component={Link}
                                    href="/sign-in"
                                    variant="contained"
                                    sx={{
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        borderRadius: 50,
                                        py: 1.25,
                                        bgcolor: BRAND_BLUE,
                                        '&:hover': { bgcolor: '#124578' },
                                    }}
                                >
                                    {pick('Sign in', 'Iniciar sesión', 'Entrar')}
                                </Button>
                            )}

                            {step !== 'done' && (
                                <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center' }}>
                                    {pick('Remember your password?', '¿Recuerdas tu contraseña?', 'Lembrou da sua senha?')}{' '}
                                    <Link href="/sign-in" underline="hover" sx={{ fontWeight: 700, color: BRAND_BLUE }}>
                                        {pick('Sign in', 'Iniciar sesión', 'Entrar')}
                                    </Link>
                                </Typography>
                            )}
                        </Stack>
                    </Box>
                </Stack>
            </Container>
        </Box>
    );
}
