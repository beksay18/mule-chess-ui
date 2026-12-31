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
import { useTranslation } from 'src/assets/languages/useTranslation';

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

function readUser() {
    const user = getCurrentUser();
    const rawRole = (user?.role || '').toUpperCase();
    const first = (user?.person?.firstName || '').trim();
    const last = (user?.person?.lastName || '').trim();
    return {
        playerName: [first, last].filter(Boolean).join(' '),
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
    const { t } = useTranslation();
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

    const [playerName, setPlayerName] = useState(initial.playerName);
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
                t('profile.proSubscriptionCanceledYouCan', { dayjs: dayjs(nextRenewsAt).format('MMM D, YYYY') })
            );
        } catch (err) {
            toast.error(
                extractApiErrorMessage(
                    err,
                    t('profile.couldNotCancelProSubscription')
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
                t('profile.proSubscriptionResumedAutoRenewal')
            );
        } catch (err) {
            toast.error(
                extractApiErrorMessage(
                    err,
                    t('profile.couldNotResumeProSubscription')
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
                t('profile.unableToOpenStripeBilling')
            );
            setOpeningPortal(false);
        } catch (err) {
            toast.error(
                extractApiErrorMessage(
                    err,
                    t('profile.unableToOpenStripeBilling')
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
                t('profile.enterYourChessComUsername')
            );
            return null;
        }
        if (!/^[a-zA-Z0-9_-]{3,40}$/.test(trimmed)) {
            setChessComError(
                t('profile.chessComUsernamesCanOnly')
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
                    t('profile.noChessComAccountFound', { trimmed })
                );
            } else {
                setChessComError(
                    t('profile.couldNotReachChessCom')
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
                t('profile.signInAgainToUpdate')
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
            const { firstName: parsedFirst, lastName: parsedLast } = splitPlayerName(
                playerName || initial.playerName
            );
            await updatePersonalInfo(initial.userId, {
                firstName: parsedFirst,
                lastName: parsedLast,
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
                t('profile.connectedChessComAccountYour', { canonical })
            );
        } catch {
            setChessComError(
                t('profile.couldNotSaveYourChess')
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
                t('profile.enterYourLichessOrgUsername')
            );
            return null;
        }
        if (!/^[a-zA-Z0-9_-]{2,30}$/.test(trimmed)) {
            setLichessError(
                t('profile.lichessOrgUsernamesCanOnly')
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
                    t('profile.noLichessOrgAccountFound', { trimmed })
                );
            } else if (err instanceof Error && err.message === 'LICHESS_RATE_LIMITED') {
                setLichessError(
                    t('profile.lichessOrgIsBusyRight')
                );
            } else {
                setLichessError(
                    t('profile.couldNotReachLichessOrg')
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
                t('profile.signInAgainToUpdate2')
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
            const { firstName: parsedFirst, lastName: parsedLast } = splitPlayerName(
                playerName || initial.playerName
            );
            await updatePersonalInfo(initial.userId, {
                firstName: parsedFirst,
                lastName: parsedLast,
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
                t('profile.connectedLichessOrgAccountYour', { canonical })
            );
        } catch {
            setLichessError(
                t('profile.couldNotSaveYourLichess')
            );
        } finally {
            setSavingLichess(false);
        }
    };

    const handleSaveProfile = async () => {
        if (!initial.userId) {
            setProfileError(
                t('profile.signInAgainToUpdate3')
            );
            return;
        }
        const trimmedName = playerName.trim().replace(/\s+/g, ' ');
        if (trimmedName.length < 2) {
            setProfileError(t('signUp.enterYourPlayerName'));
            return;
        }
        const { firstName: parsedFirst, lastName: parsedLast } = splitPlayerName(trimmedName);

        setSavingProfile(true);
        setProfileError('');
        setProfileSuccess('');
        try {
            const saved = await updatePersonalInfo(initial.userId, {
                firstName: parsedFirst,
                lastName: parsedLast,
                chessComUsername: savedChessComUsername || chessComUsername.trim() || undefined,
                lichessUsername: savedLichessUsername || lichessUsername.trim() || undefined,
            });
            updateCurrentUserPerson({
                firstName: saved.firstName,
                lastName: saved.lastName,
                chessComUsername:
                    saved.chessComUsername || savedChessComUsername || chessComUsername.trim(),
                lichessUsername:
                    saved.lichessUsername ?? savedLichessUsername ?? lichessUsername.trim(),
            });
            setPlayerName([saved.firstName, saved.lastName].filter(Boolean).join(' ').trim());
            setProfileSuccess(
                t('profile.personalInformationSaved')
            );
        } catch {
            setProfileError(
                t('profile.theProfileCouldNotBe')
            );
        } finally {
            setSavingProfile(false);
        }
    };

    const handleLogout = () => {
        void logoutSession().finally(() => router.push('/sign-in'));
    };

    const fullName = playerName.trim() || initial.email;
    const nameParts = playerName.trim().split(/\s+/).filter(Boolean);
    const initials =
        nameParts.length >= 2
            ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
            : (nameParts[0]?.slice(0, 2) || 'MC').toUpperCase();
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
            label: t('profile.rapid'),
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
        p: { xs: 2, sm: 3 },
        borderRadius: { xs: 2.5, sm: 3 },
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
                        mb: { xs: 2, sm: 3 },
                        borderRadius: { xs: 3, sm: 3.5 },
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
                            px: { xs: 2, sm: 3.5 },
                            py: { xs: 2, sm: 3 },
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
                            alignItems={{ xs: 'stretch', sm: 'center' }}
                            justifyContent="space-between"
                            spacing={{ xs: 1.5, sm: 2 }}
                            sx={{ position: 'relative', zIndex: 1 }}
                        >
                            <Stack direction="row" alignItems="center" spacing={{ xs: 1.5, sm: 2 }} sx={{ minWidth: 0 }}>
                                <Avatar
                                    src={initial.isStaff ? undefined : chessProfile?.avatar}
                                    sx={{
                                        width: { xs: 48, sm: 62 },
                                        height: { xs: 48, sm: 62 },
                                        bgcolor: alpha('#ffffff', 0.16),
                                        color: '#ffffff',
                                        fontWeight: 800,
                                        fontSize: { xs: '1.05rem', sm: '1.25rem' },
                                        border: `2px solid ${alpha('#ffffff', 0.3)}`,
                                        boxShadow: '0 8px 20px rgba(15, 23, 42, 0.25)',
                                        flexShrink: 0,
                                    }}
                                >
                                    {initials}
                                </Avatar>

                                <Box sx={{ minWidth: 0, flex: 1 }}>
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={0.75}
                                        flexWrap="wrap"
                                        useFlexGap
                                    >
                                        <Typography
                                            variant="h5"
                                            sx={{
                                                fontWeight: 800,
                                                fontSize: { xs: '1.15rem', sm: '1.45rem' },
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
                                                    ? t('profile.player')
                                                    : initial.role
                                            }
                                            sx={{
                                                fontWeight: 700,
                                                fontSize: '0.68rem',
                                                height: 20,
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
                                                        sx={{ fontSize: '12px !important', color: '#ffffff !important' }}
                                                    />
                                                }
                                                label="PRO"
                                                sx={{
                                                    fontWeight: 800,
                                                    fontSize: '0.66rem',
                                                    height: 20,
                                                    bgcolor: ACCENT_ORANGE,
                                                    color: '#ffffff',
                                                }}
                                            />
                                        )}
                                    </Stack>

                                    <Typography
                                        variant="body2"
                                        noWrap
                                        sx={{
                                            color: alpha('#ffffff', 0.78),
                                            mt: 0.3,
                                            fontSize: { xs: '0.78rem', sm: '0.875rem' },
                                        }}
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
                                            justifyContent: { xs: 'space-between', sm: 'flex-start' },
                                            width: { xs: '100%', sm: 'auto' },
                                            gap: 1,
                                            px: { xs: 1.4, sm: 1.6 },
                                            py: { xs: 0.7, sm: 0.75 },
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
                                        <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
                                            <CheckCircleRoundedIcon sx={{ fontSize: 17, color: '#34d399', flexShrink: 0 }} />
                                            <Box sx={{ minWidth: 0 }}>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        display: 'block',
                                                        fontSize: '0.62rem',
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
                                                    noWrap
                                                    sx={{ fontWeight: 800, color: '#ffffff', lineHeight: 1.2 }}
                                                >
                                                    {connectedHandle}
                                                </Typography>
                                            </Box>
                                        </Stack>
                                        {connectedUrl && (
                                            <OpenInNewRoundedIcon
                                                sx={{ fontSize: 14, color: alpha('#ffffff', 0.75), ml: 0.25, flexShrink: 0 }}
                                            />
                                        )}
                                    </Box>
                                ) : (
                                    <Button
                                        size="small"
                                        onClick={() => handleTabChange('chess')}
                                        sx={{
                                            width: { xs: '100%', sm: 'auto' },
                                            px: 1.6,
                                            py: 0.7,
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
                                        {t('profile.linkChessAccount')}
                                    </Button>
                                ))}
                        </Stack>
                    </Box>

                    {/* Mobile Equal-Width Icon+Label Tab Bar (all tabs visible at once, zero cut-off) */}
                    <Box
                        sx={{
                            display: { xs: 'grid', sm: 'none' },
                            gridTemplateColumns: initial.isStaff ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
                            gap: 0.5,
                            p: 0.75,
                            borderTop: '1px solid var(--palette-divider)',
                            bgcolor: 'background.paper',
                        }}
                    >
                        {(
                            [
                                {
                                    value: 'profile' as ProfileTab,
                                    label: t('profile.profile'),
                                    icon: <PersonOutlineRoundedIcon sx={{ fontSize: 19 }} />,
                                    show: true,
                                },
                                {
                                    value: 'chess' as ProfileTab,
                                    label: t('profile.chessAccounts'),
                                    icon: <SportsEsportsRoundedIcon sx={{ fontSize: 19 }} />,
                                    show: !initial.isStaff,
                                },
                                {
                                    value: 'billing' as ProfileTab,
                                    label: t('profile.planBilling'),
                                    icon: <CreditCardRoundedIcon sx={{ fontSize: 19 }} />,
                                    show: !initial.isStaff,
                                },
                                {
                                    value: 'preferences' as ProfileTab,
                                    label: t('profile.preferencesSecurity'),
                                    icon: <TuneRoundedIcon sx={{ fontSize: 19 }} />,
                                    show: true,
                                },
                            ]
                        )
                            .filter((tab) => tab.show)
                            .map((tab) => {
                                const selected = activeTab === tab.value;
                                return (
                                    <Box
                                        key={tab.value}
                                        component="button"
                                        type="button"
                                        onClick={() => handleTabChange(tab.value)}
                                        sx={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: 0.35,
                                            py: 0.85,
                                            px: 0.5,
                                            minWidth: 0,
                                            border: 'none',
                                            borderRadius: 2,
                                            cursor: 'pointer',
                                            bgcolor: selected ? alpha(BRAND_BLUE, 0.1) : 'transparent',
                                            color: selected ? BRAND_BLUE : 'text.secondary',
                                            transition: 'background-color 140ms ease, color 140ms ease',
                                        }}
                                    >
                                        {tab.icon}
                                        <Typography
                                            variant="caption"
                                            noWrap
                                            sx={{
                                                maxWidth: '100%',
                                                fontSize: '0.66rem',
                                                fontWeight: selected ? 800 : 600,
                                                lineHeight: 1.15,
                                                color: 'inherit',
                                            }}
                                        >
                                            {tab.label}
                                        </Typography>
                                    </Box>
                                );
                            })}
                    </Box>

                    {/* Desktop Horizontal Tab Bar */}
                    <Box
                        sx={{
                            display: { xs: 'none', sm: 'block' },
                            px: 2.5,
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
                                label={t('profile.profile')}
                            />
                            {!initial.isStaff && (
                                <Tab
                                    value="chess"
                                    icon={<SportsEsportsRoundedIcon sx={{ fontSize: 18 }} />}
                                    iconPosition="start"
                                    label={t('profile.chessAccounts')}
                                />
                            )}
                            {!initial.isStaff && (
                                <Tab
                                    value="billing"
                                    icon={<CreditCardRoundedIcon sx={{ fontSize: 18 }} />}
                                    iconPosition="start"
                                    label={t('profile.planBilling')}
                                />
                            )}
                            <Tab
                                value="preferences"
                                icon={<TuneRoundedIcon sx={{ fontSize: 18 }} />}
                                iconPosition="start"
                                label={t('profile.preferencesSecurity')}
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
                                        {t('profile.personalInformation')}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        {t('profile.manageYourMuleChessContact')}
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

                                <TextField
                                    label={t('signUp.playerNamePlaceholder')}
                                    value={playerName}
                                    onChange={(event) => {
                                        setPlayerName(event.target.value);
                                        if (profileError) setProfileError('');
                                        if (profileSuccess) setProfileSuccess('');
                                    }}
                                    fullWidth
                                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.25 } }}
                                />

                                <TextField
                                    label={t('profile.email')}
                                    value={initial.email}
                                    fullWidth
                                    disabled
                                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.25 } }}
                                />

                                <Box sx={{ pt: 0.5, display: 'flex', justifyContent: 'flex-end' }}>
                                    <Button
                                        variant="contained"
                                        onClick={handleSaveProfile}
                                        disabled={savingProfile}
                                        sx={{
                                            width: { xs: '100%', sm: 'auto' },
                                            px: 3.5,
                                            py: 1.1,
                                            borderRadius: 2.25,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            bgcolor: BRAND_BLUE,
                                            boxShadow: `0 6px 16px ${alpha(BRAND_BLUE, 0.22)}`,
                                            '&:hover': { bgcolor: '#124578' },
                                        }}
                                    >
                                        {savingProfile
                                            ? t('profile.saving')
                                            : t('profile.saveChanges')}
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
                                    {t('profile.accountOverview')}
                                </Typography>

                                <Stack spacing={1.75} divider={<Divider />}>
                                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                                        <Box sx={{ minWidth: 0 }}>
                                            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                                                {t('profile.linkedPlatform')}
                                            </Typography>
                                            <Typography variant="body2" noWrap sx={{ fontWeight: 700, color: 'text.primary' }}>
                                                {connectedHandle
                                                    ? `${connectedPlatformLabel} · ${connectedHandle}`
                                                    : t('profile.notConnected')}
                                            </Typography>
                                        </Box>
                                        <Button
                                            size="small"
                                            onClick={() => handleTabChange('chess')}
                                            sx={{ textTransform: 'none', fontWeight: 700, color: BRAND_BLUE, minWidth: 0, flexShrink: 0 }}
                                        >
                                            {t('profile.manage')}
                                        </Button>
                                    </Stack>

                                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                                        <Box sx={{ minWidth: 0 }}>
                                            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                                                {t('profile.currentPlan')}
                                            </Typography>
                                            <Typography variant="body2" noWrap sx={{ fontWeight: 700, color: 'text.primary' }}>
                                                {isPro
                                                    ? billingInterval === 'ANNUAL'
                                                        ? t('profile.muleChessProAnnual')
                                                        : t('profile.muleChessProMonthly')
                                                    : t('profile.freeStarter')}
                                            </Typography>
                                        </Box>
                                        <Button
                                            size="small"
                                            onClick={() => handleTabChange('billing')}
                                            sx={{ textTransform: 'none', fontWeight: 700, color: BRAND_BLUE, minWidth: 0, flexShrink: 0 }}
                                        >
                                            {isPro
                                                ? t('profile.details')
                                                : t('profile.upgrade')}
                                        </Button>
                                    </Stack>

                                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                                        <Box sx={{ minWidth: 0 }}>
                                            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                                                {t('profile.appearanceLanguage')}
                                            </Typography>
                                            <Typography variant="body2" noWrap sx={{ fontWeight: 700, color: 'text.primary' }}>
                                                {darkMode
                                                    ? t('profile.darkMode')
                                                    : t('profile.lightMode')}
                                            </Typography>
                                        </Box>
                                        <Button
                                            size="small"
                                            onClick={() => handleTabChange('preferences')}
                                            sx={{ textTransform: 'none', fontWeight: 700, color: BRAND_BLUE, minWidth: 0, flexShrink: 0 }}
                                        >
                                            {t('profile.edit')}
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
                                            ? t('profile.lichessOrgAccount')
                                            : t('profile.chessComAccount')}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        {t('profile.powersYourLiveDashboardGames')}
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
                                            label={t('profile.chessComUsername')}
                                            placeholder={t('profile.eGHikaru')}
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
                                                t('profile.verifyUpdate')
                                            ) : (
                                                t('profile.connectAccount')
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
                                                            t('profile.chessComMember')}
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
                                                    {t('profile.viewOnChessCom')}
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
                                            label={t('profile.lichessOrgUsername')}
                                            placeholder={t('profile.eGDrnykterstein')}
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
                                                t('profile.verifyUpdate')
                                            ) : (
                                                t('profile.connectAccount')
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
                                                            t('profile.lichessOrgPlayer')}
                                                        {lichessStats?.chess_blitz?.last?.rating
                                                            ? ` · Blitz ${lichessStats.chess_blitz.last.rating}`
                                                            : ''}
                                                        {lichessStats?.chess_rapid?.last?.rating
                                                            ? ` · ${t('profile.rapid')} ${lichessStats.chess_rapid.last.rating}`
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
                                                {t('profile.viewOnLichessOrg')}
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
                                    ? t('profile.liveLichessOrgRatings')
                                    : t('profile.liveChessComRatings')}
                            </Typography>

                            <Box
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                                    gap: { xs: 1, sm: 1.25 },
                                    mb: 2.25,
                                }}
                            >
                                {ratingCards.map((item) => (
                                    <Box
                                        key={item.label}
                                        sx={{
                                            p: { xs: 1, sm: 1.25 },
                                            borderRadius: 2.25,
                                            bgcolor: 'background.neutral',
                                            border: '1px solid var(--palette-divider)',
                                            minWidth: 0,
                                        }}
                                    >
                                        <Stack direction="row" alignItems="center" spacing={0.4} sx={{ minWidth: 0 }}>
                                            {item.icon}
                                            <Typography
                                                variant="caption"
                                                noWrap
                                                sx={{
                                                    fontWeight: 700,
                                                    color: 'text.secondary',
                                                    fontSize: { xs: '0.68rem', sm: '0.75rem' },
                                                }}
                                            >
                                                {item.label}
                                            </Typography>
                                        </Stack>
                                        <Typography
                                            variant="h6"
                                            sx={{
                                                fontWeight: 800,
                                                color: 'text.primary',
                                                mt: 0.25,
                                                fontSize: { xs: '1.05rem', sm: '1.25rem' },
                                            }}
                                        >
                                            {item.value ?? '—'}
                                        </Typography>
                                        {item.best && (
                                            <Typography
                                                variant="caption"
                                                noWrap
                                                sx={{
                                                    color: 'text.disabled',
                                                    fontSize: { xs: '0.62rem', sm: '0.675rem' },
                                                    display: 'block',
                                                }}
                                            >
                                                {t('profile.peak')} {item.best}
                                            </Typography>
                                        )}
                                    </Box>
                                ))}
                            </Box>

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
                                    {t('profile.openGameDashboard')}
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
                                    {t('profile.exploreMyOpenings')}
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
                                        {t('profile.subscriptionPlan')}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        {t('profile.manageYourMuleChessMembership')}
                                    </Typography>
                                </Box>
                            </Stack>

                            <Chip
                                size="small"
                                label={
                                    isPro
                                        ? cancelAtPeriodEnd
                                            ? t('profile.proExpiring')
                                            : billingInterval === 'ANNUAL'
                                              ? t('profile.pro5388Yr')
                                              : t('profile.pro599Mo')
                                        : t('profile.free')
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
                                    {t('profile.yourProSubscriptionIsCanceled')}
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
                                            ? t('profile.proAccessExpiresOn', { formattedRenewalDate })
                                            : t('profile.proAccessEndsAfterYour')}
                                    </Typography>
                                </Box>
                                <Box>
                                    <Button
                                        variant="contained"
                                        disabled={resumingPro}
                                        onClick={handleResumePro}
                                        sx={{
                                            width: { xs: '100%', sm: 'auto' },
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
                                            ? t('profile.resuming')
                                            : t('profile.resumeSubscription')}
                                    </Button>
                                </Box>
                            </Stack>
                        ) : isPro ? (
                            <Stack spacing={2.25}>
                                <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
                                    {billingInterval === 'ANNUAL'
                                        ? t('profile.proActiveAnnual')
                                        : t('profile.proActiveMonthly')}
                                </Typography>
                                {formattedRenewalDate && (
                                    <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 700 }}>
                                        {t('profile.renewsOn', { formattedRenewalDate })}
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
                                                ? t('profile.openingBillingPortal')
                                                : t('profile.manageBillingInvoices')}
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
                                            ? t('profile.canceling')
                                            : t('profile.cancelProSubscription')}
                                    </Button>
                                </Stack>
                            </Stack>
                        ) : (
                            <Stack spacing={2.25}>
                                <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
                                    {t('profile.starterLessonsAreFreeUpgrade')}
                                </Typography>
                                <Box>
                                    <Button
                                        variant="contained"
                                        onClick={() => setUpgradeOpen(true)}
                                        sx={{
                                            width: { xs: '100%', sm: 'auto' },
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
                                        {t('profile.upgradeToPro599')}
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
                                        {t('profile.appearance')}
                                    </Typography>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                        {darkMode
                                            ? t('profile.darkMode')
                                            : t('profile.lightMode')}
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
                                        {t('profile.light')}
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
                                        {t('profile.dark')}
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
                                        {t('profile.securitySession')}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        {t('profile.updateYourPasswordOrSign')}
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
                                    {t('profile.changePassword')}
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
                                    {t('profile.signOut')}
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
