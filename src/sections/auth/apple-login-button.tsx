import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';

import { SessionStorage } from 'src/api';
import { getAppleConfig, loginWithApple, type AppleConfigResponse } from 'src/api/auth';
import { languageManager } from 'src/assets/languages/languageManager';
import { useTranslation } from 'src/assets/languages/useTranslation';
import { useRouter } from 'src/routes/hooks';
import { syncStoredLanguageFromUser } from 'src/utils/i18n';

interface AppleAuthResponse {
    authorization?: {
        id_token?: string;
        code?: string;
        state?: string;
    };
    user?: {
        email?: string;
        name?: {
            firstName?: string;
            lastName?: string;
        };
    };
}

declare global {
    interface Window {
        AppleID?: {
            auth: {
                init: (config: Record<string, unknown>) => void;
                signIn: () => Promise<AppleAuthResponse>;
            };
        };
    }
}

function waitForAppleAuth(): Promise<NonNullable<Window['AppleID']>['auth']> {
    if (window.AppleID?.auth) {
        return Promise.resolve(window.AppleID.auth);
    }

    return new Promise((resolve, reject) => {
        const started = Date.now();
        const timer = window.setInterval(() => {
            if (window.AppleID?.auth) {
                window.clearInterval(timer);
                resolve(window.AppleID.auth);
                return;
            }
            if (Date.now() - started > 10000) {
                window.clearInterval(timer);
                reject(new Error('Apple Sign-In failed to load. Please refresh and try again.'));
            }
        }, 80);
    });
}

function AppleMarkIcon() {
    return (
        <Box
            component="svg"
            viewBox="0 0 24 24"
            aria-hidden="true"
            sx={{ width: 19, height: 19, flexShrink: 0, display: 'block', fill: 'currentColor' }}
        >
            <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
        </Box>
    );
}

type AppleLoginButtonProps = {
    onError?: (message: string) => void;
};

export function AppleLoginButton({ onError }: AppleLoginButtonProps) {
    const router = useRouter();
    const { t } = useTranslation();
    const [signingIn, setSigningIn] = useState(false);
    const [config, setConfig] = useState<AppleConfigResponse | null>(null);

    useEffect(() => {
        let cancelled = false;
        getAppleConfig()
            .then((res) => {
                if (!cancelled) setConfig(res);
            })
            .catch(() => {
                // Handled cleanly on click if config couldn't be fetched
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const handleAppleClick = async () => {
        if (signingIn) return;
        onError?.('');
        setSigningIn(true);
        try {
            const activeConfig = config ?? (await getAppleConfig());
            if (!activeConfig?.enabled || !activeConfig.clientId) {
                onError?.(t('socialLogin.appleNotConfigured'));
                setSigningIn(false);
                return;
            }

            const appleAuth = await waitForAppleAuth();
            const redirectURI =
                activeConfig.redirectUri || `${window.location.origin}/sign-in`;

            appleAuth.init({
                clientId: activeConfig.clientId,
                scope: 'name email',
                redirectURI,
                usePopup: true,
            });

            const authResponse = await appleAuth.signIn();
            const idToken = authResponse?.authorization?.id_token;
            if (!idToken) {
                onError?.(t('socialLogin.appleSignInFailed'));
                setSigningIn(false);
                return;
            }

            const res = await loginWithApple({
                idToken,
                firstName: authResponse.user?.name?.firstName,
                lastName: authResponse.user?.name?.lastName,
                preferredLanguage: languageManager.getShortLanguageCode(),
            });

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
            const appleErr =
                error && typeof error === 'object' && 'error' in error
                    ? String((error as { error?: unknown }).error || '')
                    : '';
            if (appleErr === 'popup_closed_by_user' || appleErr === 'user_cancelled_authorize') {
                setSigningIn(false);
                return;
            }

            const apiMessage =
                error && typeof error === 'object' && 'response' in error
                    ? (error as { response?: { data?: { message?: string } } }).response?.data
                          ?.message
                    : undefined;
            onError?.(apiMessage || t('socialLogin.appleSignInFailed'));
            setSigningIn(false);
        }
    };

    return (
        <Button
            type="button"
            fullWidth
            disabled={signingIn}
            onClick={handleAppleClick}
            sx={{
                height: 48,
                borderRadius: 999,
                bgcolor: '#0f172a',
                color: '#ffffff',
                textTransform: 'none',
                px: 2.5,
                gap: 1.5,
                boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.35)',
                transition: 'background-color 150ms ease, box-shadow 150ms ease',
                '&:hover': {
                    bgcolor: '#1e293b',
                    boxShadow: '0 8px 20px -6px rgba(15, 23, 42, 0.42)',
                },
                '&.Mui-disabled': {
                    bgcolor: '#334155',
                    color: '#e2e8f0',
                },
            }}
        >
            {signingIn ? (
                <CircularProgress size={19} sx={{ color: '#ffffff' }} />
            ) : (
                <AppleMarkIcon />
            )}
            <Typography
                component="span"
                sx={{
                    fontWeight: 700,
                    fontSize: '0.93rem',
                    color: 'inherit',
                    letterSpacing: '-0.01em',
                    whiteSpace: 'nowrap',
                }}
            >
                {t('socialLogin.continueWithApple')}
            </Typography>
        </Button>
    );
}
