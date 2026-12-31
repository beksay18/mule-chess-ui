import dayjs from 'dayjs';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CreditCardRoundedIcon from '@mui/icons-material/CreditCardRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import KeyRoundedIcon from '@mui/icons-material/KeyRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import SportsEsportsRoundedIcon from '@mui/icons-material/SportsEsportsRounded';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import TuneRoundedIcon from '@mui/icons-material/TuneRounded';

import {
    logoutSession,
    getCurrentUser,
    isUserProSubscribed,
    updateCurrentUserPerson,
    getStoredBillingInterval,
    getEffectiveLichessUsername,
    getEffectiveChessComUsername,
    getStoredSubscriptionRenewsAt,
    isSubscriptionCancelAtPeriodEnd,
} from 'src/api';
import {
    clearChessComCache,
    type ChessComStats,
    type ChessComProfile,
    verifyChessComAccount,
} from 'src/api/chess-com';
import {
    clearLichessCache,
    verifyLichessAccount,
    type LichessUserProfile,
} from 'src/api/lichess';
import { updatePersonalInfo } from 'src/api/profile';
import {
    cancelProSubscription,
    getSubscriptionStatus,
    resumeProSubscription,
    extractApiErrorMessage,
    createBillingPortalSession,
} from 'src/api/subscription';
import { LanguageSwitcher } from 'src/components/language/language-switcher';
import { CancelProSubscriptionDialog } from 'src/components/subscription/cancel-pro-subscription-dialog';
import { ProSubscriptionDialog } from 'src/components/subscription/pro-subscription-dialog';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import { useAppDarkMode } from 'src/utils/app-theme-mode';
import { useAppLanguage } from 'src/utils/i18n';
import { stripPhoneDigits, formatUsPhoneNumber } from 'src/utils/validator';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';
const ACCENT_ORANGE = '#ea580c';
const AMBER_XP = '#d97706';

type ProfileTab = 'profile' | 'chess' | 'billing' | 'preferences';

function roleLabel(role?: string) {
    if (role === 'ROLE_ADMIN') return 'Admin';
    if (role === 'ROLE_MANAGER') return 'Manager';
    return 'Player';
}

function readUser() {
    const user = getCurrentUser();
    const rawRole = (user?.role || '').toUpperCase();
    return {
        firstName: user?.person?.firstName || '',
        lastName: user?.person?.lastName || '',
        phoneNumber: user?.person?.phoneNumber ? formatUsPhoneNumber(user.person.phoneNumber) : '',
        chessComUsername: getEffectiveChessComUsername(user),
        lichessUsername: getEffectiveLichessUsername(user),
        email: user?.username || '',
        role: roleLabel(user?.role),
        isStaff: rawRole === 'ROLE_ADMIN' || rawRole === 'ROLE_MANAGER',
        userId: user?.userId,
    };
}

export function AccountProfileView() {
    const router = useRouter();
    const [searchParams, setSearchParams] = useSearchParams();
    const { darkMode, setDarkMode } = useAppDarkMode();
    const { pick } = useAppLanguage();
    const initial = readUser();

    const allowedTabs: ProfileTab[] = initial.isStaff
        ? ['profile', 'preferences']
        : ['profile', 'chess', 'billing', 'preferences'];
    const rawTab = searchParams.get('tab') as ProfileTab | null;
    const [activeTab, setActiveTab] = useState<ProfileTab>(
        rawTab && allowedTabs.includes(rawTab) ? rawTab : 'profile'
    );

    const handleTabChange = (next: ProfileTab) => {
        setActiveTab(next);
        setSearchParams(next === 'profile' ? {} : { tab: next }, { replace: true });
    };

    const [firstName, setFirstName] = useState(initial.firstName);
    const [lastName, setLastName] = useState(initial.lastName);
    const [phoneNumber, setPhoneNumber] = useState(initial.phoneNumber);
    const [activePlatform, setActivePlatform] = useState<'chess.com' | 'lichess'>(
        initial.lichessUsername && !initial.chessComUsername ? 'lichess' : 'chess.com'
    );
    const [chessComUsername, setChessComUsername] = useState(initial.chessComUsername);
    const [savedChessComUsername, setSavedChessComUsername] = useState(initial.chessComUsername);
    const [lichessUsername, setLichessUsername] = useState(initial.lichessUsername);
    const [savedLichessUsername, setSavedLichessUsername] = useState(initial.lichessUsername);

    const [savingProfile, setSavingProfile] = useState(false);
    const [savingChessCom, setSavingChessCom] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [savingLichess, setSavingLichess] = useState(false);
    const [verifyingLichess, setVerifyingLichess] = useState(false);

    const [profileError, setProfileError] = useState('');
    const [profileSuccess, setProfileSuccess] = useState('');
    const [chessComError, setChessComError] = useState('');
    const [chessComSuccess, setChessComSuccess] = useState('');
    const [lichessError, setLichessError] = useState('');
    const [lichessSuccess, setLichessSuccess] = useState('');

    const [chessProfile, setChessProfile] = useState<ChessComProfile | null>(null);
    const [chessStats, setChessStats] = useState<ChessComStats | null>(null);
    const [lichessProfile, setLichessProfile] = useState<LichessUserProfile | null>(null);
    const [lichessStats, setLichessStats] = useState<ChessComStats | null>(null);
    const [isPro, setIsPro] = useState<boolean>(() => isUserProSubscribed());
    const [billingInterval, setBillingInterval] = useState<'MONTHLY' | 'ANNUAL'>(() =>
        getStoredBillingInterval()
    );
    const [renewsAt, setRenewsAt] = useState<number | null>(() => getStoredSubscriptionRenewsAt());
    const [cancelAtPeriodEnd, setCancelAtPeriodEnd] = useState<boolean>(() =>
        isSubscriptionCancelAtPeriodEnd()
    );
    const [upgradeOpen, setUpgradeOpen] = useState(false);
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
    const [cancelingPro, setCancelingPro] = useState(false);
    const [resumingPro, setResumingPro] = useState(false);
    const [openingPortal, setOpeningPortal] = useState(false);
    const [hasStripeSubscription, setHasStripeSubscription] = useState(false);

    useEffect(() => {
        const sync = () => {
            setIsPro(isUserProSubscribed());
            setBillingInterval(getStoredBillingInterval());
            setRenewsAt(getStoredSubscriptionRenewsAt());
            setCancelAtPeriodEnd(isSubscriptionCancelAtPeriodEnd());
        };
        window.addEventListener('current-user-updated', sync);
        return () => window.removeEventListener('current-user-updated', sync);
    }, []);

    // Fetch fresh subscription status from backend (players only)
    useEffect(() => {
        if (initial.isStaff) return undefined;
        let cancelled = false;
        getSubscriptionStatus()
            .then((status) => {
                if (cancelled) return;
                const nextPlan = status.plan === 'PRO' && status.active ? 'PRO' : 'FREE';
                const nextInterval =
                    status.billingInterval === 'ANNUAL' || status.billingInterval === 'MONTHLY'
                        ? status.billingInterval
                        : null;
                const nextRenewsAt = status.renewsAt ?? null;
                const nextCancelAtPeriodEnd = Boolean(status.cancelAtPeriodEnd);
                setHasStripeSubscription(Boolean(status.hasStripeSubscription));
                updateCurrentUserPerson({
                    subscriptionPlan: nextPlan,
                    billingInterval: nextInterval,
                    subscriptionRenewsAt: nextRenewsAt,
                    subscriptionCancelAtPeriodEnd: nextCancelAtPeriodEnd,
                });
            })
            .catch(() => {
                // Keep cached subscription state if backend is unreachable
            });
        return () => {
            cancelled = true;
        };
    }, [initial.isStaff]);

    const handleCancelPro = async (reason?: string) => {
        setCancelingPro(true);
        try {
            const res = await cancelProSubscription(reason);
            const fallbackDate = new Date();
            if (billingInterval === 'ANNUAL') {
                fallbackDate.setFullYear(fallbackDate.getFullYear() + 1);
            } else {
                fallbackDate.setMonth(fallbackDate.getMonth() + 1);
            }
            const nextRenewsAt = res?.renewsAt ?? renewsAt ?? fallbackDate.getTime();
            const nextPlan = res ? (res.plan === 'PRO' && res.active ? 'PRO' : 'FREE') : 'PRO';
            const nextCancelAtPeriodEnd = res ? Boolean(res.cancelAtPeriodEnd) : true;
            updateCurrentUserPerson({
                subscriptionPlan: nextPlan,
                billingInterval: res?.billingInterval ?? billingInterval,
                subscriptionRenewsAt: nextRenewsAt,
                subscriptionCancelAtPeriodEnd: nextCancelAtPeriodEnd,
            });
            setCancelDialogOpen(false);
            toast.info(
                pick(
                    `Pro subscription canceled. You can keep using Pro until ${dayjs(nextRenewsAt).format('MMM D, YYYY')}.`,
                    `Suscripción Pro cancelada. Puedes seguir usando Pro hasta el ${dayjs(nextRenewsAt).format('MMM D, YYYY')}.`,
                    `Assinatura Pro cancelada. Você poderá continuar usando o Pro até ${dayjs(nextRenewsAt).format('MMM D, YYYY')}.`
                )
            );
        } catch (err) {
            toast.error(
                extractApiErrorMessage(
                    err,
                    pick(
                        'Could not cancel Pro subscription. Please try again.',
                        'No se pudo cancelar la suscripción Pro. Inténtalo de nuevo.',
                        'Não foi possível cancelar a assinatura Pro. Tente novamente.'
                    )
                )
            );
        } finally {
            setCancelingPro(false);
        }
    };

    const handleResumePro = async () => {
        setResumingPro(true);
        try {
            const res = await resumeProSubscription();
            const nextRenewsAt = res?.renewsAt ?? renewsAt;
            updateCurrentUserPerson({
                subscriptionPlan: 'PRO',
                billingInterval: res?.billingInterval ?? billingInterval,
                subscriptionRenewsAt: nextRenewsAt,
                subscriptionCancelAtPeriodEnd: false,
            });
            toast.success(
                pick(
                    'Pro subscription resumed. Auto-renewal is active again.',
                    'Suscripción Pro reactivada. La renovación automática vuelve a estar activa.',
                    'Assinatura Pro reativada. A renovação automática está ativa novamente.'
                )
            );
        } catch (err) {
            toast.error(
                extractApiErrorMessage(
                    err,
                    pick(
                        'Could not resume Pro subscription. Please try again.',
                        'No se pudo reactivar la suscripción Pro. Inténtalo de nuevo.',
                        'Não foi possível reativar a assinatura Pro. Tente novamente.'
                    )
                )
            );
        } finally {
            setResumingPro(false);
        }
    };

    const handleOpenBillingPortal = async () => {
        setOpeningPortal(true);
        try {
            const res = await createBillingPortalSession(window.location.href);
            if (res?.portalUrl) {
                window.location.assign(res.portalUrl);
                return;
            }
            toast.error(
                pick(
                    'Unable to open Stripe Billing Portal. Please try again.',
                    'No se pudo abrir el portal de facturación de Stripe. Inténtalo de nuevo.',
                    'Não foi possível abrir o portal de cobrança do Stripe. Tente novamente.'
                )
            );
            setOpeningPortal(false);
        } catch (err) {
            toast.error(
                extractApiErrorMessage(
                    err,
                    pick(
                        'Unable to open Stripe Billing Portal. Please try again.',
                        'No se pudo abrir el portal de facturación de Stripe. Inténtalo de nuevo.',
                        'Não foi possível abrir o portal de cobrança do Stripe. Tente novamente.'
                    )
                )
            );
            setOpeningPortal(false);
        }
    };

    // Load live preview for already-connected Chess.com account (players only)
    useEffect(() => {
        if (initial.isStaff || !savedChessComUsername) return undefined;
        let cancelled = false;
        verifyChessComAccount(savedChessComUsername)
            .then(({ profile, stats }) => {
                if (!cancelled) {
                    setChessProfile(profile);
                    setChessStats(stats);
                }
            })
            .catch(() => {
                // Keep UI graceful if Chess.com is unreachable
            });
        return () => {
            cancelled = true;
        };
    }, [initial.isStaff, savedChessComUsername]);

    // Load live preview for already-connected Lichess.org account (players only)
    useEffect(() => {
        if (initial.isStaff || !savedLichessUsername) return undefined;
        let cancelled = false;
        verifyLichessAccount(savedLichessUsername)
            .then(({ profile, stats }) => {
                if (!cancelled) {
                    setLichessProfile(profile);
                    setLichessStats(stats);
                }
            })
            .catch(() => {
                // Keep UI graceful if Lichess is unreachable
            });
        return () => {
            cancelled = true;
        };
    }, [initial.isStaff, savedLichessUsername]);

    const handleVerifyChessCom = async (): Promise<{
        profile: ChessComProfile;
        stats: ChessComStats;
    } | null> => {
        const trimmed = chessComUsername.trim();
        if (!trimmed) {
            setChessComError(
                pick(
                    'Enter your Chess.com username.',
                    'Ingresa tu usuario de Chess.com.',
                    'Digite seu usuário do Chess.com.'
                )
            );
            return null;
        }
        if (!/^[a-zA-Z0-9_-]{3,40}$/.test(trimmed)) {
            setChessComError(
                pick(
                    'Chess.com usernames can only contain letters, numbers, underscores, and hyphens.',
                    'Los usuarios de Chess.com solo pueden incluir letras, números, guiones bajos y guiones.',
                    'Os usuários do Chess.com podem conter apenas letras, números, sublinhados e hífens.'
                )
            );
            return null;
        }

        setVerifying(true);
        setChessComError('');
        setChessComSuccess('');
        try {
            const result = await verifyChessComAccount(trimmed);
            setChessProfile(result.profile);
            setChessStats(result.stats);
            return result;
        } catch (err: unknown) {
            setChessProfile(null);
            setChessStats(null);
            if (err instanceof Error && err.message === 'CHESS_COM_NOT_FOUND') {
                setChessComError(
                    pick(
                        `No Chess.com account found for "${trimmed}".`,
                        `No se encontró ninguna cuenta de Chess.com para "${trimmed}".`,
                        `Nenhuma conta do Chess.com encontrada para "${trimmed}".`
                    )
                );
            } else {
                setChessComError(
                    pick(
                        'Could not reach Chess.com right now. Please try again.',
                        'No se pudo conectar con Chess.com ahora mismo. Inténtalo de nuevo.',
                        'Não foi possível conectar ao Chess.com agora. Tente novamente.'
                    )
                );
            }
            return null;
        } finally {
            setVerifying(false);
        }
    };

    const handleSaveChessCom = async () => {
        if (!initial.userId) {
            setChessComError(
                pick(
                    'Sign in again to update your Chess.com account.',
                    'Inicia sesión de nuevo para actualizar tu cuenta de Chess.com.',
                    'Entre novamente para atualizar sua conta do Chess.com.'
                )
            );
            return;
        }
        const verified = await handleVerifyChessCom();
        if (!verified) return;

        const canonical = verified.profile.username || chessComUsername.trim();
        setSavingChessCom(true);
        setChessComError('');
        setChessComSuccess('');
        try {
            const digits = stripPhoneDigits(phoneNumber);
            await updatePersonalInfo(initial.userId, {
                firstName: firstName.trim() || initial.firstName,
                lastName: lastName.trim() || initial.lastName,
                phoneNumber: digits,
                chessComUsername: canonical,
                lichessUsername: '',
            }).catch(() => null);

            clearChessComCache();
            clearLichessCache();
            updateCurrentUserPerson({ chessComUsername: canonical, lichessUsername: '' });
            setChessComUsername(canonical);
            setSavedChessComUsername(canonical);
            setLichessUsername('');
            setSavedLichessUsername('');
            setLichessProfile(null);
            setLichessStats(null);
            setChessComSuccess(
                pick(
                    `Connected Chess.com account "${canonical}". Your Dashboard and Openings will sync automatically.`,
                    `Cuenta de Chess.com "${canonical}" conectada. Tu Panel y Aperturas se sincronizarán automáticamente.`,
                    `Conta do Chess.com "${canonical}" conectada. Seu Painel e suas Aberturas serão sincronizados automaticamente.`
                )
            );
        } catch {
            setChessComError(
                pick(
                    'Could not save your Chess.com username. Try again.',
                    'No se pudo guardar tu usuario de Chess.com. Inténtalo de nuevo.',
                    'Não foi possível salvar seu usuário do Chess.com. Tente novamente.'
                )
            );
        } finally {
            setSavingChessCom(false);
        }
    };

    const handleVerifyLichess = async (): Promise<{
        profile: LichessUserProfile;
        stats: ChessComStats;
    } | null> => {
        const trimmed = lichessUsername.trim();
        if (!trimmed) {
            setLichessError(
                pick(
                    'Enter your Lichess.org username.',
                    'Ingresa tu usuario de Lichess.org.',
                    'Digite seu usuário do Lichess.org.'
                )
            );
            return null;
        }
        if (!/^[a-zA-Z0-9_-]{2,30}$/.test(trimmed)) {
            setLichessError(
                pick(
                    'Lichess.org usernames can only contain letters, numbers, underscores, and hyphens.',
                    'Los usuarios de Lichess.org solo pueden incluir letras, números, guiones bajos y guiones.',
                    'Os usuários do Lichess.org podem conter apenas letras, números, sublinhados e hífens.'
                )
            );
            return null;
        }

        setVerifyingLichess(true);
        setLichessError('');
        setLichessSuccess('');
        try {
            const result = await verifyLichessAccount(trimmed);
            setLichessProfile(result.profile);
            setLichessStats(result.stats);
            return result;
        } catch (err: unknown) {
            setLichessProfile(null);
            setLichessStats(null);
            if (err instanceof Error && err.message === 'LICHESS_NOT_FOUND') {
                setLichessError(
                    pick(
                        `No Lichess.org account found for "${trimmed}".`,
                        `No se encontró ninguna cuenta de Lichess.org para "${trimmed}".`,
                        `Nenhuma conta do Lichess.org encontrada para "${trimmed}".`
                    )
                );
            } else if (err instanceof Error && err.message === 'LICHESS_RATE_LIMITED') {
                setLichessError(
                    pick(
                        'Lichess.org is busy right now. Wait a moment and try again.',
                        'Lichess.org está ocupado en este momento. Espera un segundo e inténtalo de nuevo.',
                        'O Lichess.org está sobrecarregado no momento. Aguarde um instante e tente novamente.'
                    )
                );
            } else {
                setLichessError(
                    pick(
                        'Could not reach Lichess.org right now. Please try again.',
                        'No se pudo conectar con Lichess.org ahora mismo. Inténtalo de nuevo.',
                        'Não foi possível conectar ao Lichess.org agora. Tente novamente.'
                    )
                );
            }
            return null;
        } finally {
            setVerifyingLichess(false);
        }
    };

    const handleSaveLichess = async () => {
        if (!initial.userId) {
            setLichessError(
                pick(
                    'Sign in again to update your Lichess.org account.',
                    'Inicia sesión de nuevo para actualizar tu cuenta de Lichess.org.',
                    'Entre novamente para atualizar sua conta do Lichess.org.'
                )
            );
            return;
        }
        const verified = await handleVerifyLichess();
        if (!verified) return;

        const canonical = verified.profile.username || lichessUsername.trim();
        setSavingLichess(true);
        setLichessError('');
        setLichessSuccess('');
        try {
            const digits = stripPhoneDigits(phoneNumber);
            await updatePersonalInfo(initial.userId, {
                firstName: firstName.trim() || initial.firstName,
                lastName: lastName.trim() || initial.lastName,
                phoneNumber: digits,
                chessComUsername: '',
                lichessUsername: canonical,
            }).catch(() => null);

            clearChessComCache();
            clearLichessCache();
            updateCurrentUserPerson({ chessComUsername: '', lichessUsername: canonical });
            setChessComUsername('');
            setSavedChessComUsername('');
            setChessProfile(null);
            setChessStats(null);
            setLichessUsername(canonical);
            setSavedLichessUsername(canonical);
            setLichessSuccess(
                pick(
                    `Connected Lichess.org account "${canonical}". Your Dashboard and Openings will sync games from Lichess automatically.`,
                    `Cuenta de Lichess.org "${canonical}" conectada. Tu Panel y Aperturas sincronizarán tus partidas automáticamente.`,
                    `Conta do Lichess.org "${canonical}" conectada. Seu Painel e suas Aberturas sincronizarão suas partidas automaticamente.`
                )
            );
        } catch {
            setLichessError(
                pick(
                    'Could not save your Lichess.org username. Try again.',
                    'No se pudo guardar tu usuario de Lichess.org. Inténtalo de nuevo.',
                    'Não foi possível salvar seu usuário do Lichess.org. Tente novamente.'
                )
            );
        } finally {
            setSavingLichess(false);
        }
    };

    const handleSaveProfile = async () => {
        if (!initial.userId) {
            setProfileError(
                pick(
                    'Sign in again to update your profile.',
                    'Inicia sesión de nuevo para actualizar tu perfil.',
                    'Entre novamente para atualizar seu perfil.'
                )
            );
            return;
        }
        const trimmedFirst = firstName.trim();
        const trimmedLast = lastName.trim();
        const digits = stripPhoneDigits(phoneNumber);
        if (!trimmedFirst || !trimmedLast) {
            setProfileError(
                pick(
                    'First and last name are required.',
                    'El nombre y el apellido son obligatorios.',
                    'Nome e sobrenome são obrigatórios.'
                )
            );
            return;
        }
        if (digits && digits.length !== 10) {
            setProfileError(
                pick(
                    'Enter a 10-digit phone number.',
                    'Ingresa un número de teléfono de 10 dígitos.',
                    'Digite um número de telefone com 10 dígitos.'
                )
            );
            return;
        }

        setSavingProfile(true);
        setProfileError('');
        setProfileSuccess('');
        try {
            const saved = await updatePersonalInfo(initial.userId, {
                firstName: trimmedFirst,
                lastName: trimmedLast,
                phoneNumber: digits,
                chessComUsername: savedChessComUsername || chessComUsername.trim() || undefined,
                lichessUsername: savedLichessUsername || lichessUsername.trim() || undefined,
            });
            updateCurrentUserPerson({
                firstName: saved.firstName,
                lastName: saved.lastName,
                phoneNumber: saved.phoneNumber,
                chessComUsername:
                    saved.chessComUsername || savedChessComUsername || chessComUsername.trim(),
                lichessUsername:
                    saved.lichessUsername ?? savedLichessUsername ?? lichessUsername.trim(),
            });
            setFirstName(saved.firstName || '');
            setLastName(saved.lastName || '');
            setPhoneNumber(saved.phoneNumber ? formatUsPhoneNumber(saved.phoneNumber) : '');
            setProfileSuccess(
                pick(
                    'Personal information saved.',
                    'Información personal guardada.',
                    'Informações pessoais salvas.'
                )
            );
        } catch {
            setProfileError(
                pick(
                    'The profile could not be saved. Try again.',
                    'No se pudo guardar el perfil. Inténtalo de nuevo.',
                    'Não foi possível salvar o perfil. Tente novamente.'
                )
            );
        } finally {
            setSavingProfile(false);
        }
    };

    const handleLogout = () => {
        void logoutSession().finally(() => router.push('/sign-in'));
    };

    const fullName = `${firstName} ${lastName}`.trim() || initial.email;
    const initials = `${firstName[0] || ''}${lastName[0] || ''}`.toUpperCase() || 'MC';
    const formattedRenewalDate = renewsAt ? dayjs(renewsAt).format('MMM D, YYYY') : null;

    const connectedPlatformLabel = savedChessComUsername
        ? 'Chess.com'
        : savedLichessUsername
          ? 'Lichess.org'
          : null;
    const connectedHandle = savedChessComUsername || savedLichessUsername || null;
    const connectedUrl = savedChessComUsername
        ? chessProfile?.url
        : savedLichessUsername
          ? lichessProfile?.url || `https://lichess.org/@/${encodeURIComponent(savedLichessUsername)}`
          : undefined;

    const ratingSourceIsLichess =
        activePlatform === 'lichess' ? Boolean(lichessStats) : !chessStats && Boolean(lichessStats);
    const ratingSourceStats = ratingSourceIsLichess ? lichessStats : chessStats;
    const ratingCards = [
        {
            label: 'Blitz',
            value: ratingSourceStats?.chess_blitz?.last?.rating,
            best: ratingSourceStats?.chess_blitz?.best?.rating,
            color: AMBER_XP,
            icon: <BoltRoundedIcon sx={{ fontSize: 16, color: AMBER_XP }} />,
        },
        {
            label: pick('Rapid', 'Rápida', 'Rápidas'),
            value: ratingSourceStats?.chess_rapid?.last?.rating,
            best: ratingSourceStats?.chess_rapid?.best?.rating,
            color: SUCCESS_GREEN,
            icon: <TimerOutlinedIcon sx={{ fontSize: 16, color: SUCCESS_GREEN }} />,
        },
        {
            label: 'Bullet',
            value: ratingSourceStats?.chess_bullet?.last?.rating,
            best: ratingSourceStats?.chess_bullet?.best?.rating,
            color: ACCENT_ORANGE,
            icon: <BoltRoundedIcon sx={{ fontSize: 16, color: ACCENT_ORANGE }} />,
        },
    ];

    const cardSx = {
        p: { xs: 2.5, sm: 3 },
        borderRadius: 3,
        bgcolor: 'background.paper',
        border: '1px solid var(--palette-divider)',
        boxShadow: '0 4px 20px -10px rgba(15, 23, 42, 0.06)',
    } as const;

    return (
        <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
            <Box sx={{ maxWidth: 960, mx: 'auto', width: '100%' }}>
                {/* Unified Header + Navigation Shell */}
                <Paper
                    elevation={0}
                    sx={{
                        mb: 3,
                        borderRadius: 3.5,
                        overflow: 'hidden',
                        bgcolor: 'background.paper',
                        border: '1px solid var(--palette-divider)',
                        boxShadow: '0 8px 28px -12px rgba(15, 23, 42, 0.1)',
                    }}
                >
                    {/* Compact Brand Banner */}
                    <Box
                        sx={{
                            position: 'relative',
                            background: `linear-gradient(135deg, #0f294a 0%, ${BRAND_BLUE} 58%, #1d5fa8 100%)`,
                            color: '#ffffff',
                            px: { xs: 2.5, sm: 3.5 },
                            py: { xs: 2.5, sm: 3 },
                        }}
                    >
                        <Box
                            aria-hidden="true"
                            sx={{
                                position: 'absolute',
                                inset: 0,
                                opacity: 0.09,
                                backgroundImage:
                                    'linear-gradient(45deg, #ffffff 25%, transparent 25%), linear-gradient(-45deg, #ffffff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ffffff 75%), linear-gradient(-45deg, transparent 75%, #ffffff 75%)',
                                backgroundSize: '26px 26px',
                                backgroundPosition: '0 0, 0 13px, 13px -13px, -13px 0',
                                maskImage:
                                    'radial-gradient(circle at 92% 35%, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 50%)',
                                WebkitMaskImage:
                                    'radial-gradient(circle at 92% 35%, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 50%)',
                                pointerEvents: 'none',
                            }}
                        />

                        <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            alignItems={{ xs: 'flex-start', sm: 'center' }}
                            justifyContent="space-between"
                            spacing={2}
                            sx={{ position: 'relative', zIndex: 1 }}
                        >
                            <Stack direction="row" alignItems="center" spacing={2} sx={{ minWidth: 0 }}>
                                <Avatar
                                    src={initial.isStaff ? undefined : chessProfile?.avatar}
                                    sx={{
                                        width: 62,
                                        height: 62,
                                        bgcolor: alpha('#ffffff', 0.16),
                                        color: '#ffffff',
                                        fontWeight: 800,
                                        fontSize: '1.25rem',
                                        border: `2.5px solid ${alpha('#ffffff', 0.3)}`,
                                        boxShadow: '0 8px 20px rgba(15, 23, 42, 0.25)',
                                        flexShrink: 0,
                                    }}
                                >
                                    {initials}
                                </Avatar>

                                <Box sx={{ minWidth: 0 }}>
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={0.85}
                                        flexWrap="wrap"
                                        useFlexGap
                                    >
                                        <Typography
                                            variant="h5"
                                            sx={{
                                                fontWeight: 800,
                                                color: '#ffffff',
                                                letterSpacing: '-0.02em',
                                                lineHeight: 1.2,
                                            }}
                                        >
                                            {fullName}
                                        </Typography>
                                        <Chip
                                            size="small"
                                            label={
                                                initial.role === 'Player'
                                                    ? pick('Player', 'Jugador', 'Jogador')
                                                    : initial.role
                                            }
                                            sx={{
                                                fontWeight: 700,
                                                fontSize: '0.7rem',
                                                height: 22,
                                                bgcolor: alpha('#ffffff', 0.16),
                                                color: '#ffffff',
                                                border: `1px solid ${alpha('#ffffff', 0.22)}`,
                                            }}
                                        />
                                        {!initial.isStaff && isPro && (
                                            <Chip
                                                size="small"
                                                icon={
                                                    <AutoAwesomeRoundedIcon
                                                        sx={{ fontSize: '13px !important', color: '#ffffff !important' }}
                                                    />
                                                }
                                                label="PRO"
                                                sx={{
                                                    fontWeight: 800,
                                                    fontSize: '0.68rem',
                                                    height: 22,
                                                    bgcolor: ACCENT_ORANGE,
                                                    color: '#ffffff',
                                                }}
                                            />
                                        )}
                                    </Stack>

                                    <Typography
                                        variant="body2"
                                        noWrap
                                        sx={{ color: alpha('#ffffff', 0.78), mt: 0.35 }}
                                    >
                                        {initial.email}
                                    </Typography>
                                </Box>
                            </Stack>

                            {/* Connected Platform Status Pill */}
                            {!initial.isStaff &&
                                (connectedHandle && connectedPlatformLabel ? (
                                    <Box
                                        component={connectedUrl ? 'a' : 'div'}
                                        href={connectedUrl}
                                        target={connectedUrl ? '_blank' : undefined}
                                        rel={connectedUrl ? 'noopener noreferrer' : undefined}
                                        sx={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 1,
                                            px: 1.6,
                                            py: 0.75,
                                            borderRadius: 2.25,
                                            bgcolor: alpha('#ffffff', 0.12),
                                            border: `1px solid ${alpha('#ffffff', 0.22)}`,
                                            backdropFilter: 'blur(8px)',
                                            textDecoration: 'none',
                                            color: '#ffffff',
                                            flexShrink: 0,
                                            transition: 'background-color 150ms ease',
                                            ...(connectedUrl && {
                                                '&:hover': { bgcolor: alpha('#ffffff', 0.2) },
                                            }),
                                        }}
                                    >
                                        <CheckCircleRoundedIcon sx={{ fontSize: 17, color: '#34d399' }} />
                                        <Box>
                                            <Typography
                                                variant="caption"
                                                sx={{
                                                    display: 'block',
                                                    fontSize: '0.63rem',
                                                    fontWeight: 700,
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.06em',
                                                    color: alpha('#ffffff', 0.72),
                                                    lineHeight: 1.1,
                                                }}
                                            >
                                                {connectedPlatformLabel}
                                            </Typography>
                                            <Typography
                                                variant="subtitle2"
                                                sx={{ fontWeight: 800, color: '#ffffff', lineHeight: 1.2 }}
                                            >
                                                {connectedHandle}
                                            </Typography>
                                        </Box>
                                        {connectedUrl && (
                                            <OpenInNewRoundedIcon
                                                sx={{ fontSize: 14, color: alpha('#ffffff', 0.75), ml: 0.25 }}
                                            />
                                        )}
                                    </Box>
                                ) : (
                                    <Button
                                        size="small"
                                        onClick={() => handleTabChange('chess')}
                                        sx={{
                                            px: 1.6,
                                            py: 0.65,
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.78rem',
                                            bgcolor: alpha('#f59e0b', 0.22),
                                            color: '#fef3c7',
                                            border: `1px solid ${alpha('#fbbf24', 0.45)}`,
                                            '&:hover': { bgcolor: alpha('#f59e0b', 0.32) },
                                        }}
                                    >
                                        {pick(
                                            'Link Chess Account',
                                            'Vincular cuenta de ajedrez',
                                            'Vincular conta de xadrez'
                                        )}
                                    </Button>
                                ))}
                        </Stack>
                    </Box>

                    {/* Clean Horizontal Tab Bar */}
                    <Box
                        sx={{
                            px: { xs: 1.5, sm: 2.5 },
                            borderTop: '1px solid var(--palette-divider)',
                            bgcolor: 'background.paper',
                        }}
                    >
                        <Tabs
                            value={activeTab}
                            onChange={(_, val: ProfileTab) => handleTabChange(val)}
                            variant="scrollable"
                            scrollButtons="auto"
                            sx={{
                                minHeight: 50,
                                '& .MuiTabs-indicator': {
                                    height: 3,
                                    borderRadius: '3px 3px 0 0',
                                    bgcolor: BRAND_BLUE,
                                },
                                '& .MuiTab-root': {
                                    minHeight: 50,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    fontSize: '0.86rem',
                                    color: 'text.secondary',
                                    gap: 0.85,
                                    px: { xs: 1.5, sm: 2.25 },
                                    '&.Mui-selected': {
                                        color: BRAND_BLUE,
                                        fontWeight: 800,
                                    },
                                },
                            }}
                        >
                            <Tab
                                value="profile"
                                icon={<PersonOutlineRoundedIcon sx={{ fontSize: 18 }} />}
                                iconPosition="start"
                                label={pick('Profile', 'Perfil', 'Perfil')}
                            />
                            {!initial.isStaff && (
                                <Tab
                                    value="chess"
                                    icon={<SportsEsportsRoundedIcon sx={{ fontSize: 18 }} />}
                                    iconPosition="start"
                                    label={pick('Chess Accounts', 'Cuentas de ajedrez', 'Contas de xadrez')}
                                />
                            )}
                            {!initial.isStaff && (
                                <Tab
                                    value="billing"
                                    icon={<CreditCardRoundedIcon sx={{ fontSize: 18 }} />}
                                    iconPosition="start"
                                    label={pick('Plan & Billing', 'Plan y facturación', 'Plano e cobrança')}
                                />
                            )}
                            <Tab
                                value="preferences"
                                icon={<TuneRoundedIcon sx={{ fontSize: 18 }} />}
                                iconPosition="start"
                                label={pick(
                                    'Preferences & Security',
                                    'Preferencias y seguridad',
                                    'Preferências e segurança'
                                )}
                            />
                        </Tabs>
                    </Box>
                </Paper>

                {/* TAB 1: PROFILE */}
                {activeTab === 'profile' && (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: '1fr',
                                md: initial.isStaff ? '1fr' : 'minmax(0, 1.5fr) minmax(260px, 0.85fr)',
                            },
                            gap: 2.5,
                            alignItems: 'start',
                        }}
                    >
                        <Paper elevation={0} sx={cardSx}>
                            <Stack direction="row" alignItems="center" spacing={1.5} mb={2.5}>
                                <Box
                                    sx={{
                                        width: 38,
                                        height: 38,
                                        borderRadius: 2,
                                        bgcolor: alpha(BRAND_BLUE, 0.1),
                                        color: BRAND_BLUE,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <PersonOutlineRoundedIcon sx={{ fontSize: 20 }} />
                                </Box>
                                <Box>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                        {pick(
                                            'Personal Information',
                                            'Información personal',
                                            'Informações pessoais'
                                        )}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        {pick(
                                            'Manage your Mule Chess contact details and identity.',
                                            'Administra tus datos de contacto e identidad en Mule Chess.',
                                            'Gerencie seus dados de contato e perfil no Mule Chess.'
                                        )}
                                    </Typography>
                                </Box>
                            </Stack>

                            <Stack spacing={2.25}>
                                {profileError && (
                                    <Alert severity="error" sx={{ borderRadius: 2 }}>
                                        {profileError}
                                    </Alert>
                                )}
                                {profileSuccess && (
                                    <Alert severity="success" sx={{ borderRadius: 2 }}>
                                        {profileSuccess}
                                    </Alert>
                                )}

                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField
                                        label={pick('First name', 'Nombre', 'Nome')}
                                        value={firstName}
                                        onChange={(event) => setFirstName(event.target.value)}
                                        fullWidth
                                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.25 } }}
                                    />
                                    <TextField
                                        label={pick('Last name', 'Apellido', 'Sobrenome')}
                                        value={lastName}
                                        onChange={(event) => setLastName(event.target.value)}
                                        fullWidth
                                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.25 } }}
                                    />
                                </Stack>

                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField
                                        label={pick('Email', 'Correo electrónico', 'E-mail')}
                                        value={initial.email}
                                        fullWidth
                                        disabled
                                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.25 } }}
                                    />
                                    <TextField
                                        label={pick('Phone', 'Teléfono', 'Telefone')}
                                        value={phoneNumber}
                                        onChange={(event) =>
                                            setPhoneNumber(formatUsPhoneNumber(event.target.value))
                                        }
                                        fullWidth
                                        placeholder="(555) 555-5555"
                                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.25 } }}
                                    />
                                </Stack>

                                <Box sx={{ pt: 0.5, display: 'flex', justifyContent: 'flex-end' }}>
                                    <Button
                                        variant="contained"
                                        onClick={handleSaveProfile}
                                        disabled={savingProfile}
                                        sx={{
                                            px: 3.5,
                                            py: 1.05,
                                            borderRadius: 2.25,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            bgcolor: BRAND_BLUE,
                                            boxShadow: `0 6px 16px ${alpha(BRAND_BLUE, 0.22)}`,
                                            '&:hover': { bgcolor: '#124578' },
                                        }}
                                    >
                                        {savingProfile
                                            ? pick('Saving…', 'Guardando…', 'Salvando…')
                                            : pick('Save Changes', 'Guardar cambios', 'Salvar alterações')}
                                    </Button>
                                </Box>
                            </Stack>
                        </Paper>

                        {/* Quick Account Overview Sidebar (Players only) */}
                        {!initial.isStaff && (
                            <Paper elevation={0} sx={cardSx}>
                                <Typography
                                    variant="subtitle2"
                                    sx={{ fontWeight: 800, color: 'text.primary', mb: 2 }}
                                >
                                    {pick('Account Overview', 'Resumen de cuenta', 'Resumo da conta')}
                                </Typography>

                                <Stack spacing={1.75} divider={<Divider />}>
                                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                                        <Box>
                                            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                                                {pick('Linked Platform', 'Plataforma vinculada', 'Plataforma vinculada')}
                                            </Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                                                {connectedHandle
                                                    ? `${connectedPlatformLabel} · ${connectedHandle}`
                                                    : pick('Not connected', 'Sin conectar', 'Não conectado')}
                                            </Typography>
                                        </Box>
                                        <Button
                                            size="small"
                                            onClick={() => handleTabChange('chess')}
                                            sx={{ textTransform: 'none', fontWeight: 700, color: BRAND_BLUE, minWidth: 0 }}
                                        >
                                            {pick('Manage', 'Gestionar', 'Gerenciar')}
                                        </Button>
                                    </Stack>

                                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                                        <Box>
                                            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                                                {pick('Current Plan', 'Plan actual', 'Plano atual')}
                                            </Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                                                {isPro
                                                    ? billingInterval === 'ANNUAL'
                                                        ? pick('Mule Chess Pro (Annual)', 'Mule Chess Pro (Anual)', 'Mule Chess Pro (Anual)')
                                                        : pick('Mule Chess Pro (Monthly)', 'Mule Chess Pro (Mensual)', 'Mule Chess Pro (Mensal)')
                                                    : pick('Free Starter', 'Inicial gratis', 'Inicial gratuito')}
                                            </Typography>
                                        </Box>
                                        <Button
                                            size="small"
                                            onClick={() => handleTabChange('billing')}
                                            sx={{ textTransform: 'none', fontWeight: 700, color: BRAND_BLUE, minWidth: 0 }}
                                        >
                                            {isPro
                                                ? pick('Details', 'Detalles', 'Detalhes')
                                                : pick('Upgrade', 'Mejorar', 'Assinar')}
                                        </Button>
                                    </Stack>

                                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                                        <Box>
                                            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                                                {pick('Appearance & Language', 'Apariencia e idioma', 'Aparência e idioma')}
                                            </Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                                                {darkMode
                                                    ? pick('Dark Mode', 'Modo oscuro', 'Modo escuro')
                                                    : pick('Light Mode', 'Modo claro', 'Modo claro')}
                                            </Typography>
                                        </Box>
                                        <Button
                                            size="small"
                                            onClick={() => handleTabChange('preferences')}
                                            sx={{ textTransform: 'none', fontWeight: 700, color: BRAND_BLUE, minWidth: 0 }}
                                        >
                                            {pick('Edit', 'Editar', 'Editar')}
                                        </Button>
                                    </Stack>
                                </Stack>
                            </Paper>
                        )}
                    </Box>
                )}

                {/* TAB 2: CHESS ACCOUNTS & LIVE RATINGS (Players only) */}
                {activeTab === 'chess' && !initial.isStaff && (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.35fr) minmax(280px, 0.9fr)' },
                            gap: 2.5,
                            alignItems: 'start',
                        }}
                    >
                        <Paper elevation={0} sx={cardSx}>
                            <Stack direction="row" alignItems="center" spacing={1.5} mb={2}>
                                <Box
                                    sx={{
                                        width: 38,
                                        height: 38,
                                        borderRadius: 2,
                                        bgcolor:
                                            activePlatform === 'lichess'
                                                ? '#0f172a'
                                                : alpha(SUCCESS_GREEN, 0.12),
                                        color: activePlatform === 'lichess' ? '#ffffff' : SUCCESS_GREEN,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontWeight: 900,
                                        fontSize: '1.15rem',
                                        lineHeight: 1,
                                    }}
                                >
                                    {activePlatform === 'lichess' ? (
                                        '♞'
                                    ) : (
                                        <SportsEsportsRoundedIcon sx={{ fontSize: 20 }} />
                                    )}
                                </Box>
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                        {activePlatform === 'lichess'
                                            ? pick(
                                                  'Lichess.org Account',
                                                  'Cuenta de Lichess.org',
                                                  'Conta do Lichess.org'
                                              )
                                            : pick(
                                                  'Chess.com Account',
                                                  'Cuenta de Chess.com',
                                                  'Conta do Chess.com'
                                              )}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        {pick(
                                            'Powers your live Dashboard games, weakness analysis, and White/Black Openings stats.',
                                            'Alimenta tus partidas en el Panel, el análisis de debilidades y tus estadísticas de aperturas.',
                                            'Alimenta suas partidas no Painel, a análise de pontos fracos e suas estatísticas de Aberturas de Brancas e Pretas.'
                                        )}
                                    </Typography>
                                </Box>
                            </Stack>

                            {/* Choose Chess.com or Lichess.org */}
                            <Stack
                                direction="row"
                                spacing={0.75}
                                sx={{
                                    p: 0.45,
                                    mb: 2.25,
                                    borderRadius: 2.25,
                                    bgcolor: 'background.neutral',
                                    border: '1px solid var(--palette-divider)',
                                }}
                            >
                                {(
                                    [
                                        {
                                            id: 'chess.com' as const,
                                            label: 'Chess.com',
                                            connected: Boolean(savedChessComUsername),
                                        },
                                        {
                                            id: 'lichess' as const,
                                            label: 'Lichess.org',
                                            connected: Boolean(savedLichessUsername),
                                        },
                                    ]
                                ).map((opt) => {
                                    const selected = activePlatform === opt.id;
                                    return (
                                        <Button
                                            key={opt.id}
                                            fullWidth
                                            size="small"
                                            onClick={() => {
                                                setActivePlatform(opt.id);
                                                setChessComError('');
                                                setChessComSuccess('');
                                                setLichessError('');
                                                setLichessSuccess('');
                                            }}
                                            sx={{
                                                py: 0.7,
                                                borderRadius: 1.75,
                                                textTransform: 'none',
                                                fontWeight: 800,
                                                fontSize: '0.82rem',
                                                bgcolor: selected ? 'background.paper' : 'transparent',
                                                color: selected ? 'text.primary' : 'text.secondary',
                                                boxShadow: selected
                                                    ? '0 2px 6px rgba(15, 23, 42, 0.12)'
                                                    : 'none',
                                                '&:hover': {
                                                    bgcolor: selected
                                                        ? 'background.paper'
                                                        : alpha('#94a3b8', 0.1),
                                                },
                                            }}
                                        >
                                            <Stack direction="row" alignItems="center" spacing={0.75}>
                                                <span>{opt.label}</span>
                                                {opt.connected && (
                                                    <CheckCircleRoundedIcon
                                                        sx={{ fontSize: 15, color: SUCCESS_GREEN }}
                                                    />
                                                )}
                                            </Stack>
                                        </Button>
                                    );
                                })}
                            </Stack>

                            {activePlatform === 'chess.com' ? (
                                <Stack spacing={2}>
                                    {chessComError && (
                                        <Alert severity="error" sx={{ borderRadius: 2 }}>
                                            {chessComError}
                                        </Alert>
                                    )}
                                    {chessComSuccess && (
                                        <Alert severity="success" sx={{ borderRadius: 2 }}>
                                            {chessComSuccess}
                                        </Alert>
                                    )}

                                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                                        <TextField
                                            fullWidth
                                            label={pick(
                                                'Chess.com username',
                                                'Usuario de Chess.com',
                                                'Usuário do Chess.com'
                                            )}
                                            placeholder={pick('e.g. hikaru', 'ej. hikaru', 'ex.: hikaru')}
                                            value={chessComUsername}
                                            onChange={(e) => {
                                                setChessComUsername(e.target.value);
                                                setChessComError('');
                                                setChessComSuccess('');
                                            }}
                                            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.25 } }}
                                        />

                                        <Button
                                            variant="contained"
                                            disabled={verifying || savingChessCom || !chessComUsername.trim()}
                                            onClick={handleSaveChessCom}
                                            sx={{
                                                px: 3,
                                                minWidth: 155,
                                                borderRadius: 2.25,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                flexShrink: 0,
                                                bgcolor: SUCCESS_GREEN,
                                                boxShadow: `0 6px 16px ${alpha(SUCCESS_GREEN, 0.24)}`,
                                                '&:hover': { bgcolor: '#047857' },
                                            }}
                                        >
                                            {verifying || savingChessCom ? (
                                                <CircularProgress size={18} color="inherit" />
                                            ) : savedChessComUsername ? (
                                                pick(
                                                    'Verify & Update',
                                                    'Verificar y actualizar',
                                                    'Verificar e atualizar'
                                                )
                                            ) : (
                                                pick('Connect Account', 'Conectar cuenta', 'Conectar conta')
                                            )}
                                        </Button>
                                    </Stack>

                                    {chessProfile && (
                                        <Box
                                            sx={{
                                                p: 2,
                                                borderRadius: 2.5,
                                                bgcolor: 'background.neutral',
                                                border: '1px solid var(--palette-divider)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                gap: 2,
                                                flexWrap: 'wrap',
                                            }}
                                        >
                                            <Stack direction="row" alignItems="center" spacing={1.5}>
                                                <Avatar
                                                    src={chessProfile.avatar}
                                                    sx={{ width: 42, height: 42, bgcolor: BRAND_BLUE }}
                                                >
                                                    {chessProfile.username.slice(0, 2).toUpperCase()}
                                                </Avatar>
                                                <Box>
                                                    <Stack direction="row" alignItems="center" spacing={0.75}>
                                                        <Typography
                                                            variant="subtitle2"
                                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                                        >
                                                            {chessProfile.username}
                                                        </Typography>
                                                        {chessProfile.title && (
                                                            <Chip
                                                                size="small"
                                                                label={chessProfile.title}
                                                                sx={{
                                                                    height: 18,
                                                                    fontSize: '0.65rem',
                                                                    fontWeight: 800,
                                                                    bgcolor: alpha('#ef4444', 0.16),
                                                                    color: '#f87171',
                                                                }}
                                                            />
                                                        )}
                                                    </Stack>
                                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                        {chessProfile.name ||
                                                            pick(
                                                                'Chess.com Member',
                                                                'Miembro de Chess.com',
                                                                'Membro do Chess.com'
                                                            )}
                                                        {chessProfile.league
                                                            ? ` · ${chessProfile.league} League`
                                                            : ''}
                                                    </Typography>
                                                </Box>
                                            </Stack>

                                            {chessProfile.url && (
                                                <Button
                                                    size="small"
                                                    component="a"
                                                    href={chessProfile.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    endIcon={<OpenInNewRoundedIcon sx={{ fontSize: 14 }} />}
                                                    sx={{
                                                        textTransform: 'none',
                                                        fontWeight: 700,
                                                        color: BRAND_BLUE,
                                                        borderRadius: 2,
                                                    }}
                                                >
                                                    {pick(
                                                        'View on Chess.com',
                                                        'Ver en Chess.com',
                                                        'Ver no Chess.com'
                                                    )}
                                                </Button>
                                            )}
                                        </Box>
                                    )}
                                </Stack>
                            ) : (
                                <Stack spacing={2}>
                                    {lichessError && (
                                        <Alert severity="error" sx={{ borderRadius: 2 }}>
                                            {lichessError}
                                        </Alert>
                                    )}
                                    {lichessSuccess && (
                                        <Alert severity="success" sx={{ borderRadius: 2 }}>
                                            {lichessSuccess}
                                        </Alert>
                                    )}

                                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                                        <TextField
                                            fullWidth
                                            label={pick(
                                                'Lichess.org username',
                                                'Usuario de Lichess.org',
                                                'Usuário do Lichess.org'
                                            )}
                                            placeholder={pick(
                                                'e.g. DrNykterstein',
                                                'ej. DrNykterstein',
                                                'ex.: DrNykterstein'
                                            )}
                                            value={lichessUsername}
                                            onChange={(e) => {
                                                setLichessUsername(e.target.value);
                                                setLichessError('');
                                                setLichessSuccess('');
                                            }}
                                            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.25 } }}
                                        />

                                        <Button
                                            variant="contained"
                                            disabled={
                                                verifyingLichess ||
                                                savingLichess ||
                                                !lichessUsername.trim()
                                            }
                                            onClick={handleSaveLichess}
                                            sx={{
                                                px: 3,
                                                minWidth: 155,
                                                borderRadius: 2.25,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                flexShrink: 0,
                                                bgcolor: '#0f172a',
                                                boxShadow: '0 6px 16px rgba(15, 23, 42, 0.2)',
                                                '&:hover': { bgcolor: '#1e293b' },
                                            }}
                                        >
                                            {verifyingLichess || savingLichess ? (
                                                <CircularProgress size={18} color="inherit" />
                                            ) : savedLichessUsername ? (
                                                pick(
                                                    'Verify & Update',
                                                    'Verificar y actualizar',
                                                    'Verificar e atualizar'
                                                )
                                            ) : (
                                                pick('Connect Account', 'Conectar cuenta', 'Conectar conta')
                                            )}
                                        </Button>
                                    </Stack>

                                    {lichessProfile && (
                                        <Box
                                            sx={{
                                                p: 2,
                                                borderRadius: 2.5,
                                                bgcolor: 'background.neutral',
                                                border: '1px solid var(--palette-divider)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                gap: 2,
                                                flexWrap: 'wrap',
                                            }}
                                        >
                                            <Stack direction="row" alignItems="center" spacing={1.5}>
                                                <Avatar
                                                    sx={{
                                                        width: 42,
                                                        height: 42,
                                                        bgcolor: '#0f172a',
                                                        color: '#ffffff',
                                                        fontWeight: 800,
                                                    }}
                                                >
                                                    {lichessProfile.username.slice(0, 2).toUpperCase()}
                                                </Avatar>
                                                <Box>
                                                    <Stack direction="row" alignItems="center" spacing={0.75}>
                                                        <Typography
                                                            variant="subtitle2"
                                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                                        >
                                                            {lichessProfile.username}
                                                        </Typography>
                                                        {lichessProfile.title && (
                                                            <Chip
                                                                size="small"
                                                                label={lichessProfile.title}
                                                                sx={{
                                                                    height: 18,
                                                                    fontSize: '0.65rem',
                                                                    fontWeight: 800,
                                                                    bgcolor: alpha('#f59e0b', 0.16),
                                                                    color: '#f59e0b',
                                                                }}
                                                            />
                                                        )}
                                                    </Stack>
                                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                        {lichessProfile.profile?.realName ||
                                                            pick(
                                                                'Lichess.org Player',
                                                                'Jugador de Lichess.org',
                                                                'Jogador do Lichess.org'
                                                            )}
                                                        {lichessStats?.chess_blitz?.last?.rating
                                                            ? ` · Blitz ${lichessStats.chess_blitz.last.rating}`
                                                            : ''}
                                                        {lichessStats?.chess_rapid?.last?.rating
                                                            ? ` · ${pick('Rapid', 'Rápida', 'Rápidas')} ${lichessStats.chess_rapid.last.rating}`
                                                            : ''}
                                                    </Typography>
                                                </Box>
                                            </Stack>

                                            <Button
                                                size="small"
                                                component="a"
                                                href={
                                                    lichessProfile.url ||
                                                    `https://lichess.org/@/${encodeURIComponent(lichessProfile.username)}`
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                endIcon={<OpenInNewRoundedIcon sx={{ fontSize: 14 }} />}
                                                sx={{
                                                    textTransform: 'none',
                                                    fontWeight: 700,
                                                    color: BRAND_BLUE,
                                                    borderRadius: 2,
                                                }}
                                            >
                                                {pick(
                                                    'View on Lichess.org',
                                                    'Ver en Lichess.org',
                                                    'Ver no Lichess.org'
                                                )}
                                            </Button>
                                        </Box>
                                    )}
                                </Stack>
                            )}
                        </Paper>

                        {/* Live Ratings Card */}
                        <Paper elevation={0} sx={cardSx}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', mb: 1.75 }}>
                                {ratingSourceIsLichess
                                    ? pick(
                                          'Live Lichess.org Ratings',
                                          'Rating de Lichess.org en vivo',
                                          'Ratings do Lichess.org ao vivo'
                                      )
                                    : pick(
                                          'Live Chess.com Ratings',
                                          'Rating de Chess.com en vivo',
                                          'Ratings do Chess.com ao vivo'
                                      )}
                            </Typography>

                            <Stack direction="row" spacing={1.25} mb={2.25}>
                                {ratingCards.map((item) => (
                                    <Box
                                        key={item.label}
                                        sx={{
                                            flex: 1,
                                            p: 1.25,
                                            borderRadius: 2.25,
                                            bgcolor: 'background.neutral',
                                            border: '1px solid var(--palette-divider)',
                                        }}
                                    >
                                        <Stack direction="row" alignItems="center" spacing={0.5}>
                                            {item.icon}
                                            <Typography
                                                variant="caption"
                                                sx={{ fontWeight: 700, color: 'text.secondary' }}
                                            >
                                                {item.label}
                                            </Typography>
                                        </Stack>
                                        <Typography
                                            variant="h6"
                                            sx={{ fontWeight: 800, color: 'text.primary', mt: 0.25 }}
                                        >
                                            {item.value ?? '—'}
                                        </Typography>
                                        {item.best && (
                                            <Typography
                                                variant="caption"
                                                sx={{ color: 'text.disabled', fontSize: '0.675rem' }}
                                            >
                                                {pick('Peak', 'Máx.', 'Máx.')} {item.best}
                                            </Typography>
                                        )}
                                    </Box>
                                ))}
                            </Stack>

                            <Stack spacing={1}>
                                <Button
                                    fullWidth
                                    variant="contained"
                                    endIcon={<ArrowForwardRoundedIcon />}
                                    onClick={() => router.push('/dashboard')}
                                    sx={{
                                        py: 1,
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        bgcolor: BRAND_BLUE,
                                        '&:hover': { bgcolor: '#124578' },
                                    }}
                                >
                                    {pick(
                                        'Open Game Dashboard',
                                        'Abrir Panel de partidas',
                                        'Abrir Painel de partidas'
                                    )}
                                </Button>
                                <Button
                                    fullWidth
                                    variant="outlined"
                                    onClick={() => router.push('/openings')}
                                    sx={{
                                        py: 0.9,
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        borderColor: 'divider',
                                        color: 'text.primary',
                                        '&:hover': { bgcolor: 'background.neutral', borderColor: 'text.secondary' },
                                    }}
                                >
                                    {pick(
                                        'Explore My Openings',
                                        'Explorar mis aperturas',
                                        'Explorar minhas aberturas'
                                    )}
                                </Button>
                            </Stack>
                        </Paper>
                    </Box>
                )}

                {/* TAB 3: PLAN & BILLING (Players only) */}
                {activeTab === 'billing' && !initial.isStaff && (
                    <Paper
                        elevation={0}
                        sx={{
                            ...cardSx,
                            bgcolor: isPro ? alpha(ACCENT_ORANGE, 0.04) : 'background.paper',
                            borderColor: isPro ? alpha(ACCENT_ORANGE, 0.35) : 'var(--palette-divider)',
                        }}
                    >
                        <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            alignItems={{ xs: 'flex-start', sm: 'center' }}
                            justifyContent="space-between"
                            spacing={1.5}
                            mb={2}
                        >
                            <Stack direction="row" alignItems="center" spacing={1.5}>
                                <Box
                                    sx={{
                                        width: 40,
                                        height: 40,
                                        borderRadius: 2,
                                        bgcolor: isPro
                                            ? alpha(ACCENT_ORANGE, 0.14)
                                            : alpha(BRAND_BLUE, 0.1),
                                        color: isPro ? ACCENT_ORANGE : BRAND_BLUE,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <AutoAwesomeRoundedIcon sx={{ fontSize: 21 }} />
                                </Box>
                                <Box>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                        {pick('Subscription Plan', 'Plan de suscripción', 'Plano de assinatura')}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        {pick(
                                            'Manage your Mule Chess membership, billing cycle, and invoices.',
                                            'Administra tu membresía de Mule Chess, ciclo de facturación y facturas.',
                                            'Gerencie sua assinatura Mule Chess, ciclo de cobrança e faturas.'
                                        )}
                                    </Typography>
                                </Box>
                            </Stack>

                            <Chip
                                size="small"
                                label={
                                    isPro
                                        ? cancelAtPeriodEnd
                                            ? pick('PRO · EXPIRING', 'PRO · POR VENCER', 'PRO · A VENCER')
                                            : billingInterval === 'ANNUAL'
                                              ? pick('PRO · $53.88/yr', 'PRO · $53.88/año', 'PRO · $53.88/ano')
                                              : pick('PRO · $5.99/mo', 'PRO · $5.99/mes', 'PRO · $5.99/mês')
                                        : pick('FREE', 'GRATIS', 'GRÁTIS')
                                }
                                sx={{
                                    height: 26,
                                    px: 0.75,
                                    fontWeight: 800,
                                    fontSize: '0.72rem',
                                    bgcolor: isPro
                                        ? cancelAtPeriodEnd
                                            ? alpha('#f59e0b', 0.16)
                                            : ACCENT_ORANGE
                                        : 'background.neutral',
                                    color: isPro
                                        ? cancelAtPeriodEnd
                                            ? '#f59e0b'
                                            : '#ffffff'
                                        : 'text.secondary',
                                    border:
                                        isPro && cancelAtPeriodEnd
                                            ? `1px solid ${alpha('#f59e0b', 0.4)}`
                                            : 'none',
                                }}
                            />
                        </Stack>

                        <Divider sx={{ mb: 2.5 }} />

                        {isPro && cancelAtPeriodEnd ? (
                            <Stack spacing={2}>
                                <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
                                    {pick(
                                        'Your Pro subscription is canceled, but you still have full Pro access until the end of your current billing period.',
                                        'Tu suscripción Pro está cancelada, pero mantendrás acceso completo hasta el final de tu período actual.',
                                        'Sua assinatura Pro foi cancelada, mas você ainda tem acesso completo até o fim do período atual.'
                                    )}
                                </Typography>
                                <Box
                                    sx={{
                                        px: 1.75,
                                        py: 1.25,
                                        borderRadius: 2,
                                        bgcolor: alpha('#f59e0b', 0.14),
                                        border: `1px solid ${alpha('#f59e0b', 0.35)}`,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 1,
                                    }}
                                >
                                    <TimerOutlinedIcon sx={{ fontSize: 18, color: '#f59e0b', flexShrink: 0 }} />
                                    <Typography variant="body2" sx={{ color: '#d97706', fontWeight: 700 }}>
                                        {formattedRenewalDate
                                            ? pick(
                                                  `Pro access expires on ${formattedRenewalDate}`,
                                                  `El acceso Pro vence el ${formattedRenewalDate}`,
                                                  `O acesso Pro expira em ${formattedRenewalDate}`
                                              )
                                            : pick(
                                                  'Pro access ends after your current period',
                                                  'El acceso Pro finaliza al terminar tu período actual',
                                                  'O acesso Pro termina após o período atual'
                                              )}
                                    </Typography>
                                </Box>
                                <Box>
                                    <Button
                                        variant="contained"
                                        disabled={resumingPro}
                                        onClick={handleResumePro}
                                        sx={{
                                            px: 3,
                                            py: 1.05,
                                            borderRadius: 2.25,
                                            textTransform: 'none',
                                            fontWeight: 800,
                                            bgcolor: ACCENT_ORANGE,
                                            boxShadow: `0 6px 16px ${alpha(ACCENT_ORANGE, 0.28)}`,
                                            '&:hover': { bgcolor: '#c2410c' },
                                        }}
                                    >
                                        {resumingPro
                                            ? pick('Resuming…', 'Reactivando…', 'Reativando…')
                                            : pick(
                                                  'Resume Subscription',
                                                  'Reactivar suscripción',
                                                  'Reativar assinatura'
                                              )}
                                    </Button>
                                </Box>
                            </Stack>
                        ) : isPro ? (
                            <Stack spacing={2.25}>
                                <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
                                    {pick(
                                        `Mule Chess Pro (${billingInterval === 'ANNUAL' ? 'Annual — 25% off' : 'Monthly'}) is active — full Pro features are unlocked, and you can advance through all 10 tiers with Mule Chess Gems.`,
                                        `Mule Chess Pro (${billingInterval === 'ANNUAL' ? 'Anual — 25% dto.' : 'Mensual'}) está activo: todas las funciones Pro están desbloqueadas y puedes avanzar por los 10 niveles con Gemas Mule.`,
                                        `Mule Chess Pro (${billingInterval === 'ANNUAL' ? 'Anual — 25% off' : 'Mensal'}) está ativo — todos os recursos Pro estão liberados e você pode avançar pelos 10 níveis com Mule Gems.`
                                    )}
                                </Typography>
                                {formattedRenewalDate && (
                                    <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 700 }}>
                                        {pick(
                                            `Renews on ${formattedRenewalDate}`,
                                            `Se renueva el ${formattedRenewalDate}`,
                                            `Renova em ${formattedRenewalDate}`
                                        )}
                                    </Typography>
                                )}
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
                                    {hasStripeSubscription && (
                                        <Button
                                            variant="contained"
                                            disabled={openingPortal}
                                            onClick={handleOpenBillingPortal}
                                            sx={{
                                                px: 2.75,
                                                py: 1,
                                                borderRadius: 2.25,
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                bgcolor: BRAND_BLUE,
                                                '&:hover': { bgcolor: '#124578' },
                                            }}
                                        >
                                            {openingPortal
                                                ? pick(
                                                      'Opening Billing Portal…',
                                                      'Abriendo portal de facturación…',
                                                      'Abrindo portal de cobrança…'
                                                  )
                                                : pick(
                                                      'Manage Billing & Invoices',
                                                      'Gestionar facturación y facturas',
                                                      'Gerenciar cobrança e faturas'
                                                  )}
                                        </Button>
                                    )}
                                    <Button
                                        variant="outlined"
                                        disabled={cancelingPro}
                                        onClick={() => setCancelDialogOpen(true)}
                                        sx={{
                                            px: 2.5,
                                            py: 1,
                                            borderRadius: 2.25,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            borderColor: 'divider',
                                            color: 'text.secondary',
                                            '&:hover': {
                                                borderColor: '#ef4444',
                                                color: '#ef4444',
                                                bgcolor: alpha('#ef4444', 0.08),
                                            },
                                        }}
                                    >
                                        {cancelingPro
                                            ? pick('Canceling…', 'Cancelando…', 'Cancelando…')
                                            : pick(
                                                  'Cancel Pro Subscription',
                                                  'Cancelar suscripción Pro',
                                                  'Cancelar assinatura Pro'
                                              )}
                                    </Button>
                                </Stack>
                            </Stack>
                        ) : (
                            <Stack spacing={2.25}>
                                <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
                                    {pick(
                                        'Starter lessons are free. Upgrade to Pro ($5.99/mo or $53.88/yr — save 25%) for Pro features and higher-tier progression with Mule Chess Gems.',
                                        'Las lecciones iniciales son gratis. Pasa a Pro ($5.99/mes o $53.88/año — ahorra 25%) para funciones Pro y progreso en niveles avanzados con Gemas Mule.',
                                        'As lições iniciais são gratuitas. Faça upgrade para o Pro ($5.99/mês ou $53.88/ano — economize 25%) para recursos Pro e progressão nos níveis avançados com Mule Gems.'
                                    )}
                                </Typography>
                                <Box>
                                    <Button
                                        variant="contained"
                                        onClick={() => setUpgradeOpen(true)}
                                        sx={{
                                            px: 3,
                                            py: 1.1,
                                            borderRadius: 2.25,
                                            textTransform: 'none',
                                            fontWeight: 800,
                                            bgcolor: ACCENT_ORANGE,
                                            boxShadow: `0 6px 16px ${alpha(ACCENT_ORANGE, 0.28)}`,
                                            '&:hover': { bgcolor: '#c2410c' },
                                        }}
                                    >
                                        {pick(
                                            'Upgrade to Pro — $5.99/mo',
                                            'Mejorar a Pro — $5.99/mes',
                                            'Assinar Pro — $5.99/mês'
                                        )}
                                    </Button>
                                </Box>
                            </Stack>
                        )}
                    </Paper>
                )}

                {/* TAB 4: PREFERENCES & SECURITY */}
                {activeTab === 'preferences' && (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                            gap: 2.5,
                            alignItems: 'start',
                        }}
                    >
                        <Stack spacing={2.5}>
                            {/* Appearance Card */}
                            <Paper elevation={0} sx={cardSx}>
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    mb={1.5}
                                >
                                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                        {pick('Appearance', 'Apariencia', 'Aparência')}
                                    </Typography>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                        {darkMode
                                            ? pick('Dark Mode', 'Modo oscuro', 'Modo escuro')
                                            : pick('Light Mode', 'Modo claro', 'Modo claro')}
                                    </Typography>
                                </Stack>

                                <Stack
                                    direction="row"
                                    spacing={0.75}
                                    sx={{
                                        p: 0.5,
                                        borderRadius: 2.25,
                                        bgcolor: 'background.neutral',
                                        border: '1px solid var(--palette-divider)',
                                    }}
                                >
                                    <Button
                                        fullWidth
                                        size="small"
                                        startIcon={<LightModeRoundedIcon sx={{ fontSize: 17 }} />}
                                        onClick={() => setDarkMode(false)}
                                        sx={{
                                            py: 0.85,
                                            borderRadius: 1.75,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.82rem',
                                            bgcolor: !darkMode ? 'background.paper' : 'transparent',
                                            color: !darkMode ? 'text.primary' : 'text.secondary',
                                            boxShadow: !darkMode
                                                ? '0 2px 8px rgba(15, 23, 42, 0.08)'
                                                : 'none',
                                            '&:hover': {
                                                bgcolor: !darkMode
                                                    ? 'background.paper'
                                                    : alpha(BRAND_BLUE, 0.06),
                                            },
                                        }}
                                    >
                                        {pick('Light', 'Claro', 'Claro')}
                                    </Button>
                                    <Button
                                        fullWidth
                                        size="small"
                                        startIcon={
                                            <DarkModeRoundedIcon
                                                sx={{
                                                    fontSize: 17,
                                                    color: darkMode ? '#fbbf24' : 'inherit',
                                                }}
                                            />
                                        }
                                        onClick={() => setDarkMode(true)}
                                        sx={{
                                            py: 0.85,
                                            borderRadius: 1.75,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.82rem',
                                            bgcolor: darkMode ? 'background.paper' : 'transparent',
                                            color: darkMode ? 'text.primary' : 'text.secondary',
                                            boxShadow: darkMode
                                                ? '0 2px 10px rgba(0, 0, 0, 0.35)'
                                                : 'none',
                                            '&:hover': {
                                                bgcolor: darkMode
                                                    ? 'background.paper'
                                                    : alpha(BRAND_BLUE, 0.06),
                                            },
                                        }}
                                    >
                                        {pick('Dark', 'Oscuro', 'Escuro')}
                                    </Button>
                                </Stack>
                            </Paper>

                            {/* Language Preference Card (players only — Manager View stays English-only) */}
                            {!initial.isStaff && <LanguageSwitcher variant="card" />}
                        </Stack>

                        {/* Security & Session Card */}
                        <Paper elevation={0} sx={cardSx}>
                            <Stack direction="row" alignItems="center" spacing={1.5} mb={2}>
                                <Box
                                    sx={{
                                        width: 38,
                                        height: 38,
                                        borderRadius: 2,
                                        bgcolor: alpha(BRAND_BLUE, 0.1),
                                        color: BRAND_BLUE,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <ShieldOutlinedIcon sx={{ fontSize: 20 }} />
                                </Box>
                                <Box>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                        {pick('Security & Session', 'Seguridad y sesión', 'Segurança e sessão')}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        {pick(
                                            'Update your password or sign out of your current session.',
                                            'Actualiza tu contraseña o cierra tu sesión actual.',
                                            'Atualize sua senha ou encerre sua sessão atual.'
                                        )}
                                    </Typography>
                                </Box>
                            </Stack>

                            <Stack spacing={1.5}>
                                <Button
                                    fullWidth
                                    variant="outlined"
                                    startIcon={<KeyRoundedIcon />}
                                    onClick={() => router.push('/account/settings')}
                                    sx={{
                                        justifyContent: 'flex-start',
                                        py: 1.15,
                                        px: 2,
                                        borderRadius: 2.25,
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        color: 'text.primary',
                                        borderColor: 'divider',
                                        '&:hover': {
                                            bgcolor: 'background.neutral',
                                            borderColor: 'text.secondary',
                                        },
                                    }}
                                >
                                    {pick('Change Password', 'Cambiar contraseña', 'Alterar senha')}
                                </Button>

                                <Divider />

                                <Button
                                    fullWidth
                                    variant="outlined"
                                    color="error"
                                    startIcon={<LogoutRoundedIcon />}
                                    onClick={handleLogout}
                                    sx={{
                                        justifyContent: 'flex-start',
                                        py: 1.15,
                                        px: 2,
                                        borderRadius: 2.25,
                                        textTransform: 'none',
                                        fontWeight: 700,
                                    }}
                                >
                                    {pick('Sign Out', 'Cerrar sesión', 'Sair')}
                                </Button>
                            </Stack>
                        </Paper>
                    </Box>
                )}
            </Box>

            {!initial.isStaff && (
                <>
                    <ProSubscriptionDialog
                        open={upgradeOpen}
                        onClose={() => setUpgradeOpen(false)}
                        onUpgraded={() => setIsPro(true)}
                    />
                    <CancelProSubscriptionDialog
                        open={cancelDialogOpen}
                        expiresAtLabel={formattedRenewalDate}
                        canceling={cancelingPro}
                        onClose={() => setCancelDialogOpen(false)}
                        onConfirmCancel={handleCancelPro}
                    />
                </>
            )}
        </DashboardContent>
    );
}
