import { useState, useCallback } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { LanguageSwitcher } from 'src/components/language/language-switcher';
import { Logo } from 'src/components/logo';
import { RouterLink } from 'src/routes/components';
import { useRouter } from 'src/routes/hooks';
import { syncStoredLanguageFromUser } from 'src/utils/i18n';
import { useTranslation } from 'src/assets/languages/useTranslation';
import { SessionStorage } from '../../../api';
import { signIn } from '../../../api/auth';
import { SignInForm } from '../sign-in-form';
import { SocialLoginButton } from '../social-login-button';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';

export function SignInView() {
    const router = useRouter();
    const { t } = useTranslation();
    const [errorMessage, setErrorMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSignIn = useCallback(
        async (username: string, password: string) => {
            setErrorMessage('');
            setIsSubmitting(true);
            try {
                const res = await signIn({ username, password });

                SessionStorage.setJSONValue('access-token', { 'access-token': res.accessToken });
                SessionStorage.setJSONValue('current-user', {
                    userId: res.id,
                    username: res.username,
                    role: res.role,
                    person: res.person,
                });
                syncStoredLanguageFromUser();

                router.push('/dashboard');
            } catch (error: unknown) {
                const apiMessage =
                    error && typeof error === 'object' && 'response' in error
                        ? (error as { response?: { data?: { message?: string } } }).response?.data
                              ?.message
                        : undefined;
                const invalidCredsMsg = t('signIn.incorrectEmailOrPasswordPlease');
                const message =
                    apiMessage === 'Bad credentials' || apiMessage === 'User not found'
                        ? invalidCredsMsg
                        : apiMessage || invalidCredsMsg;
                setErrorMessage(message);
                console.error('Sign-in failed:', error);
            } finally {
                setIsSubmitting(false);
            }
        },
        [router, t]
    );

    return (
        <Box
            sx={{
                position: 'relative',
                minHeight: '100dvh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                background: `radial-gradient(circle at 14% 14%, ${alpha(BRAND_BLUE, 0.08)} 0%, transparent 38%), radial-gradient(circle at 86% 86%, ${alpha(ACCENT_ORANGE, 0.08)} 0%, transparent 38%), #ffffff`,
            }}
        >
            {/* Subtle Outer-Edge Chessboard Texture (keeps center silky-clean behind form) */}
            <Box
                aria-hidden="true"
                sx={{
                    position: 'absolute',
                    inset: 0,
                    opacity: 0.04,
                    backgroundImage: `linear-gradient(45deg, ${BRAND_BLUE} 25%, transparent 25%), linear-gradient(-45deg, ${BRAND_BLUE} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${BRAND_BLUE} 75%), linear-gradient(-45deg, transparent 75%, ${BRAND_BLUE} 75%)`,
                    backgroundSize: '44px 44px',
                    backgroundPosition: '0 0, 0 22px, 22px -22px, -22px 0',
                    maskImage:
                        'radial-gradient(ellipse 48% 58% at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,1) 100%)',
                    WebkitMaskImage:
                        'radial-gradient(ellipse 48% 58% at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,1) 100%)',
                    pointerEvents: 'none',
                }}
            />

            {/* Minimal Top Bar */}
            <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                spacing={1}
                sx={{
                    position: 'relative',
                    zIndex: 1,
                    width: '100%',
                    px: { xs: 2.5, sm: 4 },
                    py: { xs: 2, sm: 2.5 },
                }}
            >
                <Logo />
                <LanguageSwitcher variant="compact" />
            </Stack>

            {/* Centered Borderless Sign-In Layout */}
            <Box
                sx={{
                    position: 'relative',
                    zIndex: 1,
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    px: { xs: 2.5, sm: 3 },
                    pb: { xs: 5, sm: 7 },
                    pt: { xs: 1, sm: 2 },
                }}
            >
                <Box
                    sx={{
                        width: '100%',
                        maxWidth: 368,
                    }}
                >
                    {/* Clean Heading + Tagline */}
                    <Box sx={{ textAlign: 'center', mb: 3.5 }}>
                        <Typography
                            variant="h4"
                            sx={{
                                fontWeight: 800,
                                fontSize: { xs: '1.55rem', sm: '1.75rem' },
                                letterSpacing: '-0.03em',
                                color: '#0f172a',
                                mb: 0.75,
                            }}
                        >
                            {t('signIn.welcomeBack')}
                        </Typography>
                        <Typography
                            variant="body2"
                            sx={{
                                color: '#64748b',
                                fontSize: '0.92rem',
                                lineHeight: 1.5,
                            }}
                        >
                            {t('signIn.builtForAmbitiousPlayers')}
                        </Typography>
                    </Box>

                    {errorMessage && (
                        <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2.25 }}>
                            {errorMessage}
                        </Alert>
                    )}

                    <SocialLoginButton onError={setErrorMessage} />

                    <Divider sx={{ my: 2.75 }}>
                        <Typography
                            variant="caption"
                            sx={{
                                color: '#94a3b8',
                                fontWeight: 700,
                                letterSpacing: '0.08em',
                                textTransform: 'uppercase',
                                fontSize: '0.68rem',
                            }}
                        >
                            {t('signIn.orContinueWith')}
                        </Typography>
                    </Divider>

                    <SignInForm
                        onSubmit={handleSignIn}
                        isSubmitting={isSubmitting}
                        onClearError={() => setErrorMessage('')}
                    />

                    <Typography
                        variant="body2"
                        sx={{ color: '#64748b', textAlign: 'center', mt: 3 }}
                    >
                        {t('signIn.donTHaveAnAccount')}{' '}
                        <Link
                            component={RouterLink}
                            href="/sign-up"
                            underline="hover"
                            sx={{ fontWeight: 800, color: BRAND_BLUE }}
                        >
                            {t('signIn.createOne')}
                        </Link>
                    </Typography>
                </Box>

                {/* Quiet Legal Links */}
                <Stack
                    direction="row"
                    spacing={1.5}
                    justifyContent="center"
                    alignItems="center"
                    sx={{ mt: 3 }}
                >
                    <Link
                        component={RouterLink}
                        href="/privacy"
                        underline="hover"
                        sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8' }}
                    >
                        {t('signIn.privacyPolicy')}
                    </Link>
                    <Typography variant="caption" sx={{ color: '#cbd5e1' }}>
                        ·
                    </Typography>
                    <Link
                        component={RouterLink}
                        href="/terms"
                        underline="hover"
                        sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8' }}
                    >
                        {t('signIn.termsOfService')}
                    </Link>
                </Stack>
            </Box>
        </Box>
    );
}
