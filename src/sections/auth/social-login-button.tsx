import { useRef, useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { SessionStorage } from 'src/api';
import { loginWithGoogle, getGoogleClientId } from 'src/api/auth';
import { useTranslation } from 'src/assets/languages/useTranslation';
import { useRouter } from 'src/routes/hooks';
import { syncStoredLanguageFromUser } from 'src/utils/i18n';
import { AppleLoginButton } from './apple-login-button';

const BRAND_BLUE = '#175195';

declare global {
    interface Window {
        google?: {
            accounts: {
                id: {
                    initialize: (config: Record<string, unknown>) => void;
                    renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
                };
            };
        };
    }
}

function waitForGoogleIdentity(): Promise<NonNullable<Window['google']>['accounts']['id']> {
    if (window.google?.accounts?.id) {
        return Promise.resolve(window.google.accounts.id);
    }

    return new Promise((resolve, reject) => {
        const started = Date.now();
        const timer = window.setInterval(() => {
            if (window.google?.accounts?.id) {
                window.clearInterval(timer);
                resolve(window.google.accounts.id);
                return;
            }
            if (Date.now() - started > 10000) {
                window.clearInterval(timer);
                reject(new Error('Google Sign-In failed to load. Please refresh and try again.'));
            }
        }, 80);
    });
}

function GoogleMarkIcon() {
    return (
        <Box
            component="svg"
            viewBox="0 0 24 24"
            aria-hidden="true"
            sx={{ width: 20, height: 20, flexShrink: 0, display: 'block' }}
        >
            <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
            />
            <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24z"
            />
            <path
                fill="#FBBC05"
                d="M5.28 14.29A7.18 7.18 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.09z"
            />
            <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96z"
            />
        </Box>
    );
}

type SocialLoginButtonProps = {
    onError?: (message: string) => void;
};

export function SocialLoginButton({ onError }: SocialLoginButtonProps) {
    const router = useRouter();
    const { lang, t } = useTranslation();
    const [signingIn, setSigningIn] = useState(false);
    const [ready, setReady] = useState(false);
    const callbackRef = useRef<(response: { credential?: string }) => void>(() => undefined);

    callbackRef.current = async (response) => {
        if (!response?.credential) {
            onError?.(t('socialLogin.googleDidNotReturnA'));
            return;
        }

        setSigningIn(true);
        try {
            const res = await loginWithGoogle({ idToken: response.credential });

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
            const message =
                error && typeof error === 'object' && 'response' in error
                    ? (error as { response?: { data?: { message?: string } } }).response?.data
                          ?.message
                    : undefined;
            onError?.(message || t('socialLogin.googleSignInFailedPlease'));
            setSigningIn(false);
        }
    };

    const wrapperRef = useRef<HTMLDivElement>(null);
    const googleHostRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;
        const host = googleHostRef.current;
        const wrapper = wrapperRef.current;
        if (!host || !wrapper) return undefined;

        Promise.all([getGoogleClientId(), waitForGoogleIdentity()])
            .then(([clientId, googleId]) => {
                if (cancelled) return;
                if (!clientId) {
                    throw new Error('Google Sign-In is not configured.');
                }
                const width = Math.min(400, Math.max(240, Math.floor(wrapper.offsetWidth)));
                googleId.initialize({
                    client_id: clientId,
                    callback: (response: { credential?: string }) => callbackRef.current(response),
                    ux_mode: 'popup',
                    auto_select: false,
                });
                host.replaceChildren();
                googleId.renderButton(host, {
                    theme: 'outline',
                    size: 'large',
                    width,
                    text: 'continue_with',
                    shape: 'pill',
                    locale: lang,
                });
                setReady(true);
            })
            .catch((error: Error) => {
                if (!cancelled) onError?.(error.message);
            });

        return () => {
            cancelled = true;
        };
    }, [onError, lang]);

    return (
        <Stack spacing={1.25} sx={{ width: '100%' }}>
            <AppleLoginButton onError={onError} />

            <Box
                ref={wrapperRef}
                sx={{
                    position: 'relative',
                    width: '100%',
                    height: 48,
                    borderRadius: 999,
                    overflow: 'hidden',
                    bgcolor: '#ffffff',
                    border: '1.5px solid #dde5ef',
                    boxShadow: '0 2px 8px -2px rgba(15, 23, 42, 0.08)',
                    cursor: signingIn ? 'wait' : 'pointer',
                    transition: 'border-color 150ms ease, box-shadow 150ms ease, background-color 150ms ease',
                    '&:hover': {
                        borderColor: alpha(BRAND_BLUE, 0.45),
                        bgcolor: '#f8fbff',
                        boxShadow: `0 8px 20px -8px ${alpha(BRAND_BLUE, 0.25)}`,
                    },
                }}
            >
                {/* Visual Custom Pill Button */}
                <Box
                    aria-hidden="true"
                    sx={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 1.5,
                        px: 2.5,
                        pointerEvents: 'none',
                        opacity: ready || signingIn ? 1 : 0.72,
                    }}
                >
                    {signingIn ? (
                        <CircularProgress size={19} sx={{ color: BRAND_BLUE }} />
                    ) : (
                        <GoogleMarkIcon />
                    )}
                    <Typography
                        sx={{
                            fontWeight: 700,
                            fontSize: '0.93rem',
                            color: '#1e293b',
                            letterSpacing: '-0.01em',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {t('socialLogin.continueWithGoogle')}
                    </Typography>
                </Box>

                {/* Official Google GIS Click Layer (transparent, covers full pill cleanly) */}
                <Box
                    ref={googleHostRef}
                    sx={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: 0.0001,
                        transform: 'scale(1.22)',
                        transformOrigin: 'center',
                        pointerEvents: signingIn ? 'none' : 'auto',
                    }}
                />
            </Box>
        </Stack>
    );
}
