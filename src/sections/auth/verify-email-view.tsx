import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';

import { verifyEmailToken } from 'src/api/auth';
import { useTranslation } from 'src/assets/languages/useTranslation';
import { LanguageSwitcher } from 'src/components/language/language-switcher';
import { Logo } from 'src/components/logo';
import { RouterLink } from 'src/routes/components';
import { useRouter } from 'src/routes/hooks';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const SUCCESS_GREEN = '#059669';

type VerifyStatus = 'verifying' | 'success' | 'error';

export function VerifyEmailView() {
    const router = useRouter();
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const token = (searchParams.get('token') || '').trim();

    const [status, setStatus] = useState<VerifyStatus>(token ? 'verifying' : 'error');
    const [errorMessage, setErrorMessage] = useState(
        token ? '' : t('verifyEmail.invalidOrExpired')
    );
    const verifiedOnceRef = useRef(false);

    useEffect(() => {
        if (!token || verifiedOnceRef.current) return;
        verifiedOnceRef.current = true;

        verifyEmailToken(token)
            .then(() => {
                setStatus('success');
            })
            .catch((error: unknown) => {
                const apiMessage =
                    error && typeof error === 'object' && 'response' in error
                        ? (error as { response?: { data?: { message?: string } } }).response?.data
                              ?.message
                        : undefined;
                setErrorMessage(apiMessage || t('verifyEmail.invalidOrExpired'));
                setStatus('error');
            });
    }, [token, t]);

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
                    pb: { xs: 6, sm: 8 },
                }}
            >
                <Stack
                    spacing={2.5}
                    alignItems="center"
                    sx={{ width: '100%', maxWidth: 400, textAlign: 'center' }}
                >
                    {status === 'verifying' && (
                        <>
                            <CircularProgress size={44} sx={{ color: BRAND_BLUE }} />
                            <Typography
                                variant="h5"
                                sx={{ fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}
                            >
                                {t('verifyEmail.verifyingTitle')}
                            </Typography>
                            <Typography variant="body2" sx={{ color: '#64748b' }}>
                                {t('verifyEmail.verifyingSubtitle')}
                            </Typography>
                        </>
                    )}

                    {status === 'success' && (
                        <>
                            <Box
                                sx={{
                                    width: 68,
                                    height: 68,
                                    borderRadius: '50%',
                                    bgcolor: '#ecfdf5',
                                    color: SUCCESS_GREEN,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <CheckCircleRoundedIcon sx={{ fontSize: 38 }} />
                            </Box>
                            <Box>
                                <Typography
                                    variant="h4"
                                    sx={{
                                        fontWeight: 800,
                                        fontSize: { xs: '1.55rem', sm: '1.75rem' },
                                        letterSpacing: '-0.03em',
                                        color: '#0f172a',
                                        mb: 1,
                                    }}
                                >
                                    {t('verifyEmail.successTitle')}
                                </Typography>
                                <Typography
                                    variant="body2"
                                    sx={{ color: '#64748b', lineHeight: 1.6 }}
                                >
                                    {t('verifyEmail.successSubtitle')}
                                </Typography>
                            </Box>
                            <Button
                                fullWidth
                                size="large"
                                variant="contained"
                                endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 18 }} />}
                                onClick={() => router.push('/sign-in')}
                                sx={{
                                    mt: 1,
                                    py: 1.35,
                                    borderRadius: 999,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    fontSize: '0.95rem',
                                    background: `linear-gradient(135deg, ${BRAND_BLUE} 0%, #1d62b3 100%)`,
                                    boxShadow: `0 10px 24px -8px ${alpha(BRAND_BLUE, 0.48)}`,
                                    '&:hover': {
                                        background: `linear-gradient(135deg, #13447e 0%, ${BRAND_BLUE} 100%)`,
                                    },
                                }}
                            >
                                {t('verifyEmail.continueToSignIn')}
                            </Button>
                        </>
                    )}

                    {status === 'error' && (
                        <>
                            <Box
                                sx={{
                                    width: 68,
                                    height: 68,
                                    borderRadius: '50%',
                                    bgcolor: '#fef2f2',
                                    color: '#dc2626',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <ErrorOutlineRoundedIcon sx={{ fontSize: 38 }} />
                            </Box>
                            <Box>
                                <Typography
                                    variant="h4"
                                    sx={{
                                        fontWeight: 800,
                                        fontSize: { xs: '1.5rem', sm: '1.7rem' },
                                        letterSpacing: '-0.03em',
                                        color: '#0f172a',
                                        mb: 1,
                                    }}
                                >
                                    {t('verifyEmail.errorTitle')}
                                </Typography>
                                <Typography
                                    variant="body2"
                                    sx={{ color: '#64748b', lineHeight: 1.6 }}
                                >
                                    {errorMessage}
                                </Typography>
                            </Box>
                            <Button
                                fullWidth
                                size="large"
                                variant="contained"
                                onClick={() => router.push('/sign-up')}
                                sx={{
                                    mt: 1,
                                    py: 1.35,
                                    borderRadius: 999,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    fontSize: '0.95rem',
                                    background: `linear-gradient(135deg, ${BRAND_BLUE} 0%, #1d62b3 100%)`,
                                    '&:hover': {
                                        background: `linear-gradient(135deg, #13447e 0%, ${BRAND_BLUE} 100%)`,
                                    },
                                }}
                            >
                                {t('verifyEmail.backToSignUp')}
                            </Button>
                            <Link
                                component={RouterLink}
                                href="/sign-in"
                                underline="hover"
                                sx={{ fontSize: '0.88rem', fontWeight: 700, color: '#64748b' }}
                            >
                                {t('signUp.signIn')}
                            </Link>
                        </>
                    )}
                </Stack>
            </Box>
        </Box>
    );
}
