import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Collapse from '@mui/material/Collapse';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import ExpandLessRoundedIcon from '@mui/icons-material/ExpandLessRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import MarkEmailUnreadRoundedIcon from '@mui/icons-material/MarkEmailUnreadRounded';

import { SessionStorage } from 'src/api';
import {
    checkEmailAvailability,
    checkEmailVerification,
    resendVerificationEmail,
    signUp,
} from 'src/api/auth';
import { fetchChessComProfile } from 'src/api/chess-com';
import { fetchLichessProfile } from 'src/api/lichess';
import { languageManager } from 'src/assets/languages/languageManager';
import { useTranslation } from 'src/assets/languages/useTranslation';
import { Iconify } from 'src/components/iconify';
import { LanguageSwitcher } from 'src/components/language/language-switcher';
import { Logo } from 'src/components/logo';
import { RouterLink } from 'src/routes/components';
import { useRouter } from 'src/routes/hooks';
import { syncStoredLanguageFromUser } from 'src/utils/i18n';
import { isValidEmail } from 'src/utils/validator';
import { SocialLoginButton } from '../../social-login-button';

const BRAND_BLUE = '#175195';
const ACCENT_ORANGE = '#ea580c';
const SUCCESS_GREEN = '#059669';

type SignUpStep = 'email' | 'password' | 'name' | 'verify';
type PlatformKind = 'chess.com' | 'lichess';
type AccountCheckState = 'idle' | 'checking' | 'valid' | 'not_found' | 'error';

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

function countCharacterClasses(value: string): number {
    let classes = 0;
    if (/[a-z]/.test(value)) classes += 1;
    if (/[A-Z]/.test(value)) classes += 1;
    if (/[0-9]/.test(value)) classes += 1;
    if (/[^a-zA-Z0-9]/.test(value)) classes += 1;
    return classes;
}

function generateStrongPassword(): string {
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const digits = '23456789';
    const symbols = '!?#@$%&*';
    const all = lower + upper + digits + symbols;

    const pick = (pool: string): string => {
        const buf = new Uint32Array(1);
        window.crypto.getRandomValues(buf);
        return pool[buf[0] % pool.length];
    };

    const chars = [
        pick(lower),
        pick(lower),
        pick(upper),
        pick(upper),
        pick(digits),
        pick(digits),
        pick(symbols),
        pick(symbols),
    ];
    while (chars.length < 14) {
        chars.push(pick(all));
    }

    for (let i = chars.length - 1; i > 0; i -= 1) {
        const buf = new Uint32Array(1);
        window.crypto.getRandomValues(buf);
        const j = buf[0] % (i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
}

function splitPlayerName(fullName: string): { firstName: string; lastName: string } {
    const trimmed = fullName.trim().replace(/\s+/g, ' ');
    const spaceIdx = trimmed.indexOf(' ');
    if (spaceIdx === -1) {
        return { firstName: trimmed, lastName: '' };
    }
    return {
        firstName: trimmed.slice(0, spaceIdx),
        lastName: trimmed.slice(spaceIdx + 1),
    };
}

export function SignUpView() {
    const router = useRouter();
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const initialLichess = (searchParams.get('lichess') || '').trim();
    const initialChessCom = (searchParams.get('chesscom') || '').trim();

    const [step, setStep] = useState<SignUpStep>('email');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [playerName, setPlayerName] = useState('');

    // Optional Chess.com / Lichess connection (auto-open when coming from hero input)
    const [showChessConnect, setShowChessConnect] = useState(Boolean(initialChessCom || initialLichess));
    const [platform, setPlatform] = useState<PlatformKind>(
        initialLichess && !initialChessCom ? 'lichess' : 'chess.com'
    );
    const [chessHandle, setChessHandle] = useState(
        initialLichess && !initialChessCom ? initialLichess : initialChessCom
    );
    const [handleStatus, setHandleStatus] = useState<AccountCheckState>('idle');
    const [verifiedUsername, setVerifiedUsername] = useState('');
    const [handleErrorText, setHandleErrorText] = useState('');
    const checkSeqRef = useRef(0);

    // Status & errors
    const [errorMessage, setErrorMessage] = useState('');
    const [emailExistsError, setEmailExistsError] = useState(false);
    const [isCheckingEmail, setIsCheckingEmail] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Step 4 verification state
    const [isCheckingVerified, setIsCheckingVerified] = useState(false);
    const [notConfirmedYet, setNotConfirmedYet] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);
    const [resendSuccess, setResendSuccess] = useState(false);

    // Password validation rules
    const hasMinLength = password.length >= 10;
    const hasCharVariety = countCharacterClasses(password) >= 3;
    const passwordValid = hasMinLength && hasCharVariety;
    const emailValid = isValidEmail(email.trim());
    const nameValid = playerName.trim().length >= 2;

    // Resend cooldown timer
    useEffect(() => {
        if (resendCooldown <= 0) return undefined;
        const timer = window.setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [resendCooldown]);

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
                        ? t('signUpForm.230LettersNumbersOr')
                        : t('signUpForm.340LettersNumbersOr')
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
                return canonical;
            } catch (err: unknown) {
                if (seq !== checkSeqRef.current) return null;
                const msg = err instanceof Error ? err.message : '';
                if (msg === 'CHESS_COM_NOT_FOUND' || msg === 'LICHESS_NOT_FOUND') {
                    setHandleStatus('not_found');
                    setVerifiedUsername('');
                    setHandleErrorText(t('signUpForm.wasNotFoundOn', { trimmed, siteLabel }));
                } else {
                    setHandleStatus('error');
                    setVerifiedUsername('');
                    setHandleErrorText(t('signUpForm.couldNotReachPleaseTry', { siteLabel }));
                }
                return null;
            }
        },
        [t]
    );

    // Live debounced Chess.com / Lichess verification when user enters a handle
    useEffect(() => {
        if (!showChessConnect) return undefined;
        const trimmed = chessHandle.trim();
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
    }, [showChessConnect, chessHandle, platform, handleStatus, verifiedUsername, verifyAccount]);

    const handleEmailContinue = async (e?: FormEvent) => {
        e?.preventDefault();
        const trimmedEmail = email.trim().toLowerCase();
        if (!isValidEmail(trimmedEmail)) {
            setErrorMessage(t('signUpForm.enterAValidEmailAddress'));
            return;
        }

        setErrorMessage('');
        setEmailExistsError(false);
        setIsCheckingEmail(true);
        try {
            const res = await checkEmailAvailability(trimmedEmail);
            if (!res.available) {
                setEmailExistsError(true);
                setErrorMessage(t('signUp.emailAlreadyRegistered'));
                return;
            }
            setEmail(trimmedEmail);
            setStep('password');
        } catch (error: unknown) {
            const apiMessage =
                error && typeof error === 'object' && 'response' in error
                    ? (error as { response?: { data?: { message?: string } } }).response?.data
                          ?.message
                    : undefined;
            if (apiMessage && apiMessage.toLowerCase().includes('already taken')) {
                setEmailExistsError(true);
                setErrorMessage(t('signUp.emailAlreadyRegistered'));
                setStep('email');
            } else {
                setErrorMessage(apiMessage || t('signUp.signUpFailedPleaseTry'));
            }
        } finally {
            setIsCheckingEmail(false);
        }
    };

    const handlePasswordContinue = (e?: FormEvent) => {
        e?.preventDefault();
        if (!passwordValid) return;
        setErrorMessage('');
        setStep('name');
    };

    const handleSuggestPassword = () => {
        const suggested = generateStrongPassword();
        setPassword(suggested);
        setShowPassword(true);
        setErrorMessage('');
    };

    const handleCreateAccount = async (e?: FormEvent) => {
        e?.preventDefault();
        if (!nameValid) {
            setErrorMessage(t('signUp.enterYourPlayerName'));
            return;
        }

        setErrorMessage('');
        let resolvedHandle = '';
        const trimmedHandle = chessHandle.trim();
        if (showChessConnect && trimmedHandle) {
            if (
                handleStatus === 'valid' &&
                verifiedUsername.toLowerCase() === trimmedHandle.toLowerCase()
            ) {
                resolvedHandle = verifiedUsername;
            } else {
                const checked = await verifyAccount(trimmedHandle, platform);
                if (!checked) return;
                resolvedHandle = checked;
            }
        }

        const { firstName, lastName } = splitPlayerName(playerName);
        setIsSubmitting(true);
        try {
            await signUp({
                username: email.trim().toLowerCase(),
                password,
                firstName,
                lastName,
                phoneNumber: '',
                chessComUsername: platform === 'chess.com' ? resolvedHandle : '',
                lichessUsername: platform === 'lichess' ? resolvedHandle : '',
                preferredLanguage: languageManager.getShortLanguageCode(),
            });
            setNotConfirmedYet(false);
            setResendSuccess(false);
            setStep('verify');
        } catch (error: unknown) {
            const apiMessage =
                error && typeof error === 'object' && 'response' in error
                    ? (error as { response?: { data?: { message?: string } } }).response?.data
                          ?.message
                    : undefined;
            if (apiMessage && apiMessage.toLowerCase().includes('already taken')) {
                setEmailExistsError(true);
                setErrorMessage(t('signUp.emailAlreadyRegistered'));
                setStep('email');
            } else {
                setErrorMessage(apiMessage || t('signUp.signUpFailedPleaseTry'));
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCheckVerified = async () => {
        setIsCheckingVerified(true);
        setNotConfirmedYet(false);
        setErrorMessage('');
        try {
            const res = await checkEmailVerification({
                username: email.trim().toLowerCase(),
                password,
            });
            if (!res.verified) {
                setNotConfirmedYet(true);
                return;
            }
            if (res.accessToken && res.id && res.username && res.role && res.person) {
                SessionStorage.setJSONValue('access-token', { 'access-token': res.accessToken });
                SessionStorage.setJSONValue('current-user', {
                    userId: res.id,
                    username: res.username,
                    role: res.role,
                    person: res.person,
                });
                syncStoredLanguageFromUser();
                router.push('/dashboard');
            } else {
                router.push('/sign-in');
            }
        } catch {
            setNotConfirmedYet(true);
        } finally {
            setIsCheckingVerified(false);
        }
    };

    const handleResendEmail = async () => {
        if (resendCooldown > 0 || isResending) return;
        setIsResending(true);
        setResendSuccess(false);
        setErrorMessage('');
        try {
            await resendVerificationEmail(email.trim().toLowerCase());
            setResendSuccess(true);
            setResendCooldown(30);
        } catch {
            setErrorMessage(t('signUp.resendFailed'));
        } finally {
            setIsResending(false);
        }
    };

    const stepIndex = step === 'email' ? 1 : step === 'password' ? 2 : step === 'name' ? 3 : 4;

    const renderTermsNotice = () => (
        <Typography
            variant="caption"
            sx={{
                color: '#94a3b8',
                display: 'block',
                mt: 2.25,
                lineHeight: 1.55,
                fontSize: '0.76rem',
            }}
        >
            {t('signUp.byContinuingYouAgreeTo')}{' '}
            <Link
                component={RouterLink}
                href="/privacy"
                underline="always"
                sx={{ color: '#64748b', fontWeight: 600 }}
            >
                {t('signUp.privacyPolicy')}
            </Link>{' '}
            {t('signUp.and')}{' '}
            <Link
                component={RouterLink}
                href="/terms"
                underline="always"
                sx={{ color: '#64748b', fontWeight: 600 }}
            >
                {t('signUp.termsOfService')}
            </Link>
            .
        </Typography>
    );

    const primaryPillBtnSx = {
        py: 1.35,
        fontWeight: 800,
        fontSize: '0.95rem',
        borderRadius: 999,
        textTransform: 'none',
        background: `linear-gradient(135deg, ${BRAND_BLUE} 0%, #1d62b3 100%)`,
        boxShadow: `0 10px 24px -8px ${alpha(BRAND_BLUE, 0.45)}`,
        transition: 'background 150ms ease, box-shadow 150ms ease, opacity 150ms ease',
        '&:hover': {
            background: `linear-gradient(135deg, #13447e 0%, ${BRAND_BLUE} 100%)`,
            boxShadow: `0 12px 26px -8px ${alpha(BRAND_BLUE, 0.54)}`,
        },
        '&.Mui-disabled': {
            background: alpha(BRAND_BLUE, 0.28),
            color: alpha('#ffffff', 0.85),
            boxShadow: 'none',
        },
    };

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
            {/* Subtle Outer-Edge Chessboard Texture */}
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

            {/* Centered Borderless Multi-Step Wizard */}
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
                    pt: { xs: 1, sm: 2 },
                }}
            >
                <Box sx={{ width: '100%', maxWidth: 404 }}>
                    {/* Subtle 3-Step Progress Bar (Steps 1-3) */}
                    {step !== 'verify' && (
                        <Stack spacing={1} sx={{ mb: 3 }}>
                            <Stack direction="row" spacing={1}>
                                {[1, 2, 3].map((segment) => {
                                    const filled = segment <= stepIndex;
                                    const active = segment === stepIndex;
                                    return (
                                        <Box
                                            key={segment}
                                            sx={{
                                                flex: 1,
                                                height: 4,
                                                borderRadius: 999,
                                                transition: 'all 220ms ease',
                                                background: filled
                                                    ? active
                                                        ? `linear-gradient(90deg, ${BRAND_BLUE} 0%, ${ACCENT_ORANGE} 100%)`
                                                        : BRAND_BLUE
                                                    : '#e2e8f0',
                                            }}
                                        />
                                    );
                                })}
                            </Stack>
                            <Typography
                                variant="caption"
                                sx={{
                                    color: '#94a3b8',
                                    fontWeight: 700,
                                    fontSize: '0.72rem',
                                    letterSpacing: '0.03em',
                                }}
                            >
                                {t('signUp.stepOf', { current: stepIndex, total: 3 })}
                            </Typography>
                        </Stack>
                    )}

                    {errorMessage && (
                        <Alert
                            severity="error"
                            sx={{ mb: 2.5, borderRadius: 2.25 }}
                            action={
                                emailExistsError ? (
                                    <Button
                                        component={RouterLink}
                                        href="/sign-in"
                                        size="small"
                                        sx={{
                                            fontWeight: 800,
                                            textTransform: 'none',
                                            color: '#991b1b',
                                        }}
                                    >
                                        {t('signUp.signIn')}
                                    </Button>
                                ) : undefined
                            }
                        >
                            {errorMessage}
                        </Alert>
                    )}

                    {/* STEP 1: EMAIL & SOCIAL */}
                    {step === 'email' && (
                        <Box>
                            <Typography
                                variant="h4"
                                sx={{
                                    fontWeight: 800,
                                    fontSize: { xs: '1.55rem', sm: '1.78rem' },
                                    letterSpacing: '-0.03em',
                                    color: '#0f172a',
                                    mb: 0.9,
                                }}
                            >
                                {t('signUp.createMuleAccountTitle')}
                            </Typography>
                            <Typography
                                variant="body2"
                                sx={{
                                    color: '#64748b',
                                    fontSize: '0.92rem',
                                    lineHeight: 1.55,
                                    mb: 3,
                                }}
                            >
                                {t('signUp.createMuleAccountSubtitle')}
                            </Typography>

                            <SocialLoginButton onError={setErrorMessage} />

                            <Divider sx={{ my: 2.75 }}>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        color: '#94a3b8',
                                        fontWeight: 700,
                                        letterSpacing: '0.06em',
                                        fontSize: '0.75rem',
                                    }}
                                >
                                    {t('signUp.orDivider')}
                                </Typography>
                            </Divider>

                            <Stack component="form" onSubmit={handleEmailContinue} spacing={2}>
                                <Box>
                                    <Typography
                                        component="label"
                                        htmlFor="signup-step-email"
                                        variant="caption"
                                        sx={{
                                            fontWeight: 700,
                                            color: '#334155',
                                            display: 'block',
                                            mb: 0.75,
                                        }}
                                    >
                                        {t('signUp.emailLabel')}
                                    </Typography>
                                    <TextField
                                        id="signup-step-email"
                                        fullWidth
                                        autoFocus
                                        type="email"
                                        autoComplete="email"
                                        placeholder={t('signUpForm.youExampleCom')}
                                        value={email}
                                        error={emailExistsError}
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            if (errorMessage) setErrorMessage('');
                                            if (emailExistsError) setEmailExistsError(false);
                                        }}
                                        sx={fieldSx}
                                    />
                                </Box>

                                <Button
                                    fullWidth
                                    size="large"
                                    variant="contained"
                                    type="submit"
                                    disabled={!emailValid || isCheckingEmail}
                                    endIcon={
                                        isCheckingEmail ? undefined : (
                                            <ArrowForwardRoundedIcon sx={{ fontSize: 18 }} />
                                        )
                                    }
                                    sx={primaryPillBtnSx}
                                >
                                    {isCheckingEmail ? (
                                        <CircularProgress size={20} color="inherit" />
                                    ) : (
                                        t('signUp.continue')
                                    )}
                                </Button>
                            </Stack>

                            {renderTermsNotice()}

                            <Typography
                                variant="body2"
                                sx={{ color: '#64748b', textAlign: 'center', mt: 3 }}
                            >
                                {t('signUp.alreadyHaveAnAccount')}{' '}
                                <Link
                                    component={RouterLink}
                                    href="/sign-in"
                                    underline="hover"
                                    sx={{ fontWeight: 800, color: BRAND_BLUE }}
                                >
                                    {t('signUp.signIn')}
                                </Link>
                            </Typography>
                        </Box>
                    )}

                    {/* STEP 2: CHOOSE YOUR PASSWORD */}
                    {step === 'password' && (
                        <Box>
                            <Typography
                                variant="h4"
                                sx={{
                                    fontWeight: 800,
                                    fontSize: { xs: '1.55rem', sm: '1.78rem' },
                                    letterSpacing: '-0.03em',
                                    color: '#0f172a',
                                    mb: 0.9,
                                }}
                            >
                                {t('signUp.chooseYourPassword')}
                            </Typography>

                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1.25}
                                sx={{ mb: 3 }}
                            >
                                <Typography
                                    variant="body2"
                                    sx={{ color: '#475569', fontWeight: 500, fontSize: '0.94rem' }}
                                >
                                    {email}
                                </Typography>
                                <Link
                                    component="button"
                                    type="button"
                                    underline="hover"
                                    onClick={() => {
                                        setErrorMessage('');
                                        setStep('email');
                                    }}
                                    sx={{
                                        fontWeight: 700,
                                        fontSize: '0.9rem',
                                        color: ACCENT_ORANGE,
                                        cursor: 'pointer',
                                    }}
                                >
                                    {t('signUp.changeEmail')}
                                </Link>
                            </Stack>

                            <Stack component="form" onSubmit={handlePasswordContinue} spacing={2}>
                                <Box>
                                    <Typography
                                        component="label"
                                        htmlFor="signup-step-password"
                                        variant="caption"
                                        sx={{
                                            fontWeight: 700,
                                            color: '#334155',
                                            display: 'block',
                                            mb: 0.75,
                                        }}
                                    >
                                        {t('signUpForm.password')}
                                    </Typography>
                                    <TextField
                                        id="signup-step-password"
                                        fullWidth
                                        autoFocus
                                        autoComplete="new-password"
                                        type={showPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => {
                                            setPassword(e.target.value);
                                            if (errorMessage) setErrorMessage('');
                                        }}
                                        slotProps={{
                                            input: {
                                                endAdornment: (
                                                    <InputAdornment position="end" sx={{ gap: 0.5 }}>
                                                        <Button
                                                            type="button"
                                                            size="small"
                                                            onClick={handleSuggestPassword}
                                                            sx={{
                                                                textTransform: 'none',
                                                                fontWeight: 700,
                                                                fontSize: '0.8rem',
                                                                color: ACCENT_ORANGE,
                                                                minWidth: 'auto',
                                                                px: 1,
                                                                borderRadius: 1.5,
                                                                '&:hover': {
                                                                    bgcolor: alpha(
                                                                        ACCENT_ORANGE,
                                                                        0.08
                                                                    ),
                                                                },
                                                            }}
                                                        >
                                                            {t('signUp.suggestPassword')}
                                                        </Button>
                                                        <IconButton
                                                            onClick={() =>
                                                                setShowPassword((prev) => !prev)
                                                            }
                                                            edge="end"
                                                            aria-label={
                                                                showPassword
                                                                    ? t('signUpForm.hidePassword')
                                                                    : t('signUpForm.showPassword')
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

                                    {/* Live Password Strength Criteria */}
                                    <Stack spacing={1} sx={{ mt: 1.75 }}>
                                        {[
                                            {
                                                met: hasMinLength,
                                                label: t('signUp.passwordRuleLength'),
                                            },
                                            {
                                                met: hasCharVariety,
                                                label: t('signUp.passwordRuleVariety'),
                                            },
                                        ].map((rule) => (
                                            <Stack
                                                key={rule.label}
                                                direction="row"
                                                alignItems="center"
                                                spacing={1.1}
                                            >
                                                <Box
                                                    sx={{
                                                        width: 18,
                                                        height: 18,
                                                        borderRadius: 0.75,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        transition: 'all 180ms ease',
                                                        bgcolor: rule.met
                                                            ? SUCCESS_GREEN
                                                            : '#eef2f7',
                                                        border: '1px solid',
                                                        borderColor: rule.met
                                                            ? SUCCESS_GREEN
                                                            : '#d5dfec',
                                                        color: '#ffffff',
                                                    }}
                                                >
                                                    {rule.met && (
                                                        <CheckRoundedIcon sx={{ fontSize: 13 }} />
                                                    )}
                                                </Box>
                                                <Typography
                                                    variant="body2"
                                                    sx={{
                                                        fontSize: '0.84rem',
                                                        fontWeight: rule.met ? 600 : 500,
                                                        color: rule.met ? '#0f172a' : '#64748b',
                                                        transition: 'color 180ms ease',
                                                    }}
                                                >
                                                    {rule.label}
                                                </Typography>
                                            </Stack>
                                        ))}
                                    </Stack>
                                </Box>

                                <Button
                                    fullWidth
                                    size="large"
                                    variant="contained"
                                    type="submit"
                                    disabled={!passwordValid}
                                    endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 18 }} />}
                                    sx={{ ...primaryPillBtnSx, mt: 1 }}
                                >
                                    {t('signUp.continue')}
                                </Button>
                            </Stack>

                            {renderTermsNotice()}
                        </Box>
                    )}

                    {/* STEP 3: CHOOSE YOUR NAME (+ OPTIONAL CHESS HANDLE) */}
                    {step === 'name' && (
                        <Box>
                            <Typography
                                variant="h4"
                                sx={{
                                    fontWeight: 800,
                                    fontSize: { xs: '1.55rem', sm: '1.78rem' },
                                    letterSpacing: '-0.03em',
                                    color: '#0f172a',
                                    mb: 0.75,
                                }}
                            >
                                {t('signUp.chooseYourName')}
                            </Typography>
                            <Typography
                                variant="body2"
                                sx={{
                                    color: '#64748b',
                                    fontSize: '0.92rem',
                                    mb: 2.75,
                                }}
                            >
                                {t('signUp.otherPlayersSeeThisName')}
                            </Typography>

                            <Stack component="form" onSubmit={handleCreateAccount} spacing={2}>
                                <TextField
                                    id="signup-step-name"
                                    fullWidth
                                    autoFocus
                                    autoComplete="name"
                                    placeholder={t('signUp.playerNamePlaceholder')}
                                    value={playerName}
                                    onChange={(e) => {
                                        setPlayerName(e.target.value);
                                        if (errorMessage) setErrorMessage('');
                                    }}
                                    sx={fieldSx}
                                />

                                {/* Optional Collapsible Chess.com / Lichess Connect */}
                                <Box>
                                    <Button
                                        type="button"
                                        size="small"
                                        onClick={() => setShowChessConnect((prev) => !prev)}
                                        endIcon={
                                            showChessConnect ? (
                                                <ExpandLessRoundedIcon sx={{ fontSize: 18 }} />
                                            ) : (
                                                <ExpandMoreRoundedIcon sx={{ fontSize: 18 }} />
                                            )
                                        }
                                        sx={{
                                            px: 0,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.82rem',
                                            color: BRAND_BLUE,
                                            '&:hover': { bgcolor: 'transparent', opacity: 0.82 },
                                        }}
                                    >
                                        {t('signUp.connectChessOptional')}
                                    </Button>

                                    <Collapse in={showChessConnect}>
                                        <Stack spacing={1.5} sx={{ pt: 1.25 }}>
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
                                                            onClick={() => {
                                                                if (opt.id === platform) return;
                                                                checkSeqRef.current += 1;
                                                                setPlatform(opt.id);
                                                                setHandleStatus('idle');
                                                                setVerifiedUsername('');
                                                                setHandleErrorText('');
                                                            }}
                                                            sx={{
                                                                py: 0.6,
                                                                borderRadius: 1.75,
                                                                textTransform: 'none',
                                                                fontWeight: 800,
                                                                fontSize: '0.82rem',
                                                                bgcolor: active
                                                                    ? '#ffffff'
                                                                    : 'transparent',
                                                                color: active
                                                                    ? '#0f172a'
                                                                    : '#64748b',
                                                                boxShadow: active
                                                                    ? '0 2px 6px rgba(15, 23, 42, 0.08)'
                                                                    : 'none',
                                                            }}
                                                        >
                                                            {opt.label}
                                                        </Button>
                                                    );
                                                })}
                                            </Stack>

                                            <TextField
                                                id="signup-step-chess-handle"
                                                fullWidth
                                                placeholder={
                                                    platform === 'lichess'
                                                        ? t('signUpForm.eGDrnykterstein')
                                                        : t('signUpForm.eGHikaru')
                                                }
                                                autoComplete="off"
                                                value={chessHandle}
                                                onChange={(e) => {
                                                    setChessHandle(e.target.value);
                                                    setHandleStatus('idle');
                                                    setVerifiedUsername('');
                                                    setHandleErrorText('');
                                                }}
                                                error={
                                                    handleStatus === 'not_found' ||
                                                    handleStatus === 'error'
                                                }
                                                helperText={
                                                    handleStatus === 'checking'
                                                        ? t('signUpForm.checkingAccount', {
                                                              platform:
                                                                  platform === 'lichess'
                                                                      ? 'Lichess.org'
                                                                      : 'Chess.com',
                                                          })
                                                        : handleStatus === 'valid'
                                                          ? t('signUpForm.verified', {
                                                                verifiedUsername,
                                                            })
                                                          : handleErrorText || undefined
                                                }
                                                slotProps={{
                                                    input: {
                                                        endAdornment: (
                                                            <InputAdornment position="end">
                                                                {handleStatus === 'checking' && (
                                                                    <CircularProgress
                                                                        size={16}
                                                                        sx={{ color: BRAND_BLUE }}
                                                                    />
                                                                )}
                                                                {handleStatus === 'valid' && (
                                                                    <CheckCircleRoundedIcon
                                                                        sx={{
                                                                            fontSize: 19,
                                                                            color: SUCCESS_GREEN,
                                                                        }}
                                                                    />
                                                                )}
                                                                {(handleStatus === 'not_found' ||
                                                                    handleStatus === 'error') && (
                                                                    <ErrorOutlineRoundedIcon
                                                                        sx={{
                                                                            fontSize: 19,
                                                                            color: '#dc2626',
                                                                        }}
                                                                    />
                                                                )}
                                                            </InputAdornment>
                                                        ),
                                                    },
                                                    formHelperText: {
                                                        sx:
                                                            handleStatus === 'valid'
                                                                ? {
                                                                      color: SUCCESS_GREEN,
                                                                      fontWeight: 700,
                                                                  }
                                                                : undefined,
                                                    },
                                                }}
                                                sx={fieldSx}
                                            />
                                        </Stack>
                                    </Collapse>
                                </Box>

                                <Box>
                                    <Link
                                        component="button"
                                        type="button"
                                        underline="hover"
                                        onClick={() => {
                                            setErrorMessage('');
                                            setStep('password');
                                        }}
                                        sx={{
                                            fontWeight: 700,
                                            fontSize: '0.88rem',
                                            color: ACCENT_ORANGE,
                                            cursor: 'pointer',
                                        }}
                                    >
                                        {t('signUp.back')}
                                    </Link>
                                </Box>

                                <Button
                                    fullWidth
                                    size="large"
                                    variant="contained"
                                    type="submit"
                                    disabled={
                                        !nameValid ||
                                        isSubmitting ||
                                        handleStatus === 'checking'
                                    }
                                    endIcon={
                                        isSubmitting ? undefined : (
                                            <ArrowForwardRoundedIcon sx={{ fontSize: 18 }} />
                                        )
                                    }
                                    sx={primaryPillBtnSx}
                                >
                                    {isSubmitting ? (
                                        <CircularProgress size={20} color="inherit" />
                                    ) : (
                                        t('signUp.continue')
                                    )}
                                </Button>
                            </Stack>

                            {renderTermsNotice()}
                        </Box>
                    )}

                    {/* STEP 4: CHECK YOUR INBOX */}
                    {step === 'verify' && (
                        <Stack spacing={2.25} alignItems="center" sx={{ textAlign: 'center' }}>
                            <Box
                                sx={{
                                    position: 'relative',
                                    width: 64,
                                    height: 64,
                                    borderRadius: '50%',
                                    background: `linear-gradient(135deg, ${alpha(BRAND_BLUE, 0.12)} 0%, ${alpha(ACCENT_ORANGE, 0.14)} 100%)`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: BRAND_BLUE,
                                }}
                            >
                                <MarkEmailUnreadRoundedIcon sx={{ fontSize: 32 }} />
                            </Box>

                            <Box>
                                <Typography
                                    variant="h4"
                                    sx={{
                                        fontWeight: 800,
                                        fontSize: { xs: '1.6rem', sm: '1.85rem' },
                                        letterSpacing: '-0.03em',
                                        color: '#0f172a',
                                        mb: 1,
                                    }}
                                >
                                    {t('signUp.checkYourInbox')}
                                </Typography>
                                <Typography
                                    variant="body2"
                                    sx={{
                                        color: '#64748b',
                                        fontSize: '0.94rem',
                                        lineHeight: 1.6,
                                        maxWidth: 360,
                                        mx: 'auto',
                                    }}
                                >
                                    {t('signUp.confirmationLinkSentTo', { email })}
                                </Typography>
                            </Box>

                            {notConfirmedYet && (
                                <Typography
                                    variant="body2"
                                    sx={{
                                        color: '#dc2626',
                                        fontWeight: 600,
                                        fontSize: '0.9rem',
                                        lineHeight: 1.5,
                                        maxWidth: 340,
                                    }}
                                >
                                    {t('signUp.notConfirmedYet')}
                                </Typography>
                            )}

                            {resendSuccess && (
                                <Typography
                                    variant="body2"
                                    sx={{
                                        color: SUCCESS_GREEN,
                                        fontWeight: 600,
                                        fontSize: '0.86rem',
                                    }}
                                >
                                    {t('signUp.confirmationEmailResent')}
                                </Typography>
                            )}

                            <Button
                                fullWidth
                                size="large"
                                variant="contained"
                                disabled={isCheckingVerified}
                                onClick={handleCheckVerified}
                                sx={{
                                    mt: 0.75,
                                    py: 1.4,
                                    fontWeight: 800,
                                    fontSize: '0.96rem',
                                    borderRadius: 999,
                                    textTransform: 'none',
                                    background: `linear-gradient(135deg, ${ACCENT_ORANGE} 0%, #f97316 100%)`,
                                    boxShadow: `0 12px 26px -8px ${alpha(ACCENT_ORANGE, 0.5)}`,
                                    transition: 'background 150ms ease, box-shadow 150ms ease',
                                    '&:hover': {
                                        background: `linear-gradient(135deg, #c2410c 0%, ${ACCENT_ORANGE} 100%)`,
                                        boxShadow: `0 14px 28px -8px ${alpha(ACCENT_ORANGE, 0.58)}`,
                                    },
                                }}
                            >
                                {isCheckingVerified ? (
                                    <CircularProgress size={20} color="inherit" />
                                ) : (
                                    t('signUp.iveVerifiedIt')
                                )}
                            </Button>

                            <Stack spacing={1.25} alignItems="center" sx={{ pt: 0.5 }}>
                                <Link
                                    component="button"
                                    type="button"
                                    underline="hover"
                                    disabled={resendCooldown > 0 || isResending}
                                    onClick={handleResendEmail}
                                    sx={{
                                        fontWeight: 700,
                                        fontSize: '0.9rem',
                                        color:
                                            resendCooldown > 0 ? '#94a3b8' : ACCENT_ORANGE,
                                        cursor: resendCooldown > 0 ? 'default' : 'pointer',
                                    }}
                                >
                                    {resendCooldown > 0
                                        ? t('signUp.resendInSeconds', { seconds: resendCooldown })
                                        : t('signUp.resendEmailConfirmation')}
                                </Link>

                                <Link
                                    component="button"
                                    type="button"
                                    underline="hover"
                                    onClick={() => {
                                        setNotConfirmedYet(false);
                                        setResendSuccess(false);
                                        setErrorMessage('');
                                        setStep('email');
                                    }}
                                    sx={{
                                        fontWeight: 600,
                                        fontSize: '0.88rem',
                                        color: '#64748b',
                                        cursor: 'pointer',
                                    }}
                                >
                                    {t('signUp.useDifferentEmail')}
                                </Link>
                            </Stack>
                        </Stack>
                    )}
                </Box>
            </Box>
        </Box>
    );
}
