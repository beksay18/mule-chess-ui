import type { Breakpoint } from '@mui/material/styles';

import { useState, useEffect } from 'react';
import { merge } from 'es-toolkit';
import { useBoolean } from 'minimal-shared/hooks';

import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';

import { getCurrentUser, isUserProSubscribed, getEffectiveChessComUsername } from 'src/api';
import { hydrateAndSyncCourseProgress } from 'src/api/course-progress';
import { getFoundationsRoadmap } from 'src/api/foundations';
import { ChessComOnboardingGate } from 'src/components/chess-com/chess-com-onboarding-gate';
import { MuleGemIcon, getPlayerGemTotals } from 'src/components/gem';
import { Logo } from 'src/components/logo';
import { useRouter, usePathname } from 'src/routes/hooks';
import { useAppDarkMode } from 'src/utils/app-theme-mode';
import { useTranslation } from 'src/assets/languages/useTranslation';

import { NavMobile, NavDesktop } from './nav';
import { layoutClasses } from '../core/classes';
import { dashboardLayoutVars } from './css-vars';
import { getNavData } from '../nav-config-dashboard';
import { MainSection } from '../core/main-section';
import { MenuButton } from '../components/menu-button';
import { HeaderSection } from '../core/header-section';
import { LayoutSection } from '../core/layout-section';

import type { MainSectionProps } from '../core/main-section';
import type { HeaderSectionProps } from '../core/header-section';
import type { LayoutSectionProps } from '../core/layout-section';

// ----------------------------------------------------------------------

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#10b981';

type LayoutBaseProps = Pick<LayoutSectionProps, 'sx' | 'children' | 'cssVars'>;

export type DashboardLayoutProps = LayoutBaseProps & {
    layoutQuery?: Breakpoint;
    slotProps?: {
        header?: HeaderSectionProps;
        main?: MainSectionProps;
    };
};

export function DashboardLayout({
    sx,
    cssVars,
    children,
    slotProps,
    layoutQuery = 'lg',
}: DashboardLayoutProps) {
    const theme = useTheme();
    const router = useRouter();
    const pathname = usePathname();
    const { darkMode } = useAppDarkMode();

    const { value: open, onFalse: onClose, onTrue: onOpen } = useBoolean();

    const [userSnapshot, setUserSnapshot] = useState(() => ({
        user: getCurrentUser(),
        chessCom: getEffectiveChessComUsername(),
        isPro: isUserProSubscribed(),
    }));
    const [roadmapXp, setRoadmapXp] = useState(0);
    const [gemTick, setGemTick] = useState(0);

    useEffect(() => {
        const sync = () => {
            setUserSnapshot({
                user: getCurrentUser(),
                chessCom: getEffectiveChessComUsername(),
                isPro: isUserProSubscribed(),
            });
            setGemTick((t) => t + 1);
        };
        const syncGems = () => setGemTick((t) => t + 1);
        window.addEventListener('current-user-updated', sync);
        window.addEventListener('mule-gems-updated', syncGems);
        return () => {
            window.removeEventListener('current-user-updated', sync);
            window.removeEventListener('mule-gems-updated', syncGems);
        };
    }, []);

    const { lang, t } = useTranslation(pathname);
    const navData = getNavData(userSnapshot.user?.role, lang);
    const roleUpper = (userSnapshot.user?.role || '').toUpperCase();
    const isStaff = roleUpper === 'ROLE_ADMIN' || roleUpper === 'ROLE_MANAGER';
    const roleBadgeLabel =
        roleUpper === 'ROLE_ADMIN' ? 'ADMIN' : roleUpper === 'ROLE_MANAGER' ? 'MANAGER' : null;

    useEffect(() => {
        if (isStaff || !userSnapshot.user) return undefined;
        let active = true;
        getFoundationsRoadmap()
            .then((data) => {
                if (active) setRoadmapXp(data?.totalXp ?? 0);
            })
            .catch(() => null);
        return () => {
            active = false;
        };
    }, [isStaff, userSnapshot.user, pathname]);

    useEffect(() => {
        if (isStaff || !userSnapshot.user?.userId) return undefined;
        const uid = userSnapshot.user.userId;
        let lastSyncAt = Date.now();
        void hydrateAndSyncCourseProgress(uid, true);

        const triggerSync = () => {
            const now = Date.now();
            if (now - lastSyncAt < 2500) return;
            lastSyncAt = now;
            void hydrateAndSyncCourseProgress(uid, true);
        };
        const onVisibility = () => {
            if (document.visibilityState === 'visible') triggerSync();
        };

        window.addEventListener('focus', triggerSync);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            window.removeEventListener('focus', triggerSync);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [isStaff, userSnapshot.user?.userId, pathname]);

    const totalGems = isStaff
        ? 0
        : getPlayerGemTotals(userSnapshot.user?.userId, roadmapXp).totalGems;
    void gemTick;

    const firstName = userSnapshot.user?.person?.firstName || '';
    const lastName = userSnapshot.user?.person?.lastName || '';
    const displayName =
        `${firstName} ${lastName}`.trim() ||
        userSnapshot.user?.username ||
        t('layout.player');
    const initials = `${firstName[0] || ''}${lastName[0] || ''}`.toUpperCase() || 'MC';

    const isProfileRoute = pathname.startsWith('/account/');
    const isGemsRoute = pathname.startsWith('/gems');

    const renderSidebarProfile = (closeDrawer?: () => void) => (
        <Box
            sx={{
                pt: 1.5,
                pb: 2,
                mt: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
                borderTop: darkMode ? '1px solid #243642' : `1px solid ${alpha(BRAND_BLUE, 0.08)}`,
            }}
        >
            {!isStaff && (
                <Box
                    component="button"
                    type="button"
                    onClick={() => {
                        closeDrawer?.();
                        router.push('/gems');
                    }}
                    sx={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                        px: 1.35,
                        py: 0.9,
                        borderRadius: 2.5,
                        border: isGemsRoute
                            ? darkMode
                                ? '1.5px solid #38bdf8'
                                : '1.5px solid #38bdf8'
                            : darkMode
                              ? '1.5px solid #2b4454'
                              : '1.5px solid #bae6fd',
                        background: darkMode
                            ? 'linear-gradient(135deg, #1a2b34 0%, #14242d 100%)'
                            : 'linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%)',
                        color: darkMode ? '#38bdf8' : '#0c4a6e',
                        cursor: 'pointer',
                        textAlign: 'left',
                        boxShadow: darkMode
                            ? '0 2px 10px rgba(0, 0, 0, 0.28)'
                            : '0 2px 8px -2px rgba(2, 132, 199, 0.14)',
                        transition: 'all 150ms ease',
                        '&:hover': {
                            borderColor: darkMode ? '#38bdf8' : '#7dd3fc',
                            background: darkMode
                                ? 'linear-gradient(135deg, #213642 0%, #192b35 100%)'
                                : 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
                            boxShadow: '0 4px 12px -2px rgba(2, 132, 199, 0.24)',
                            transform: 'translateY(-1px)',
                        },
                    }}
                >
                    <Stack direction="row" alignItems="center" spacing={0.9} sx={{ minWidth: 0 }}>
                        <MuleGemIcon size={22} />
                        <Typography
                            variant="caption"
                            noWrap
                            sx={{
                                fontWeight: 800,
                                fontSize: '0.78rem',
                                color: darkMode ? '#e0f2fe' : '#0c4a6e',
                                letterSpacing: '-0.01em',
                            }}
                        >
                            {t('layout.muleGems')}
                        </Typography>
                    </Stack>
                    <Typography
                        component="span"
                        sx={{
                            fontWeight: 900,
                            fontSize: '0.86rem',
                            color: darkMode ? '#38bdf8' : '#0284c7',
                            fontVariantNumeric: 'tabular-nums',
                            flexShrink: 0,
                        }}
                    >
                        {totalGems.toLocaleString()}
                    </Typography>
                </Box>
            )}

            <Box
                component="button"
                type="button"
                onClick={() => {
                    closeDrawer?.();
                    router.push('/account/profile');
                }}
                sx={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.25,
                    px: 1.25,
                    py: 1,
                    borderRadius: 2.5,
                    border: isProfileRoute
                        ? darkMode
                            ? `1px solid ${alpha('#38bdf8', 0.45)}`
                            : `1px solid ${alpha(BRAND_BLUE, 0.25)}`
                        : darkMode
                          ? '1px solid #2b3f4b'
                          : '1px solid #e2e8f0',
                    bgcolor: darkMode ? '#1a2b34' : '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'left',
                    boxShadow: darkMode
                        ? '0 2px 10px rgba(0, 0, 0, 0.28)'
                        : '0 2px 8px rgba(15, 23, 42, 0.05)',
                    transition: 'all 150ms ease',
                    '&:hover': {
                        borderColor: darkMode ? '#38bdf8' : alpha(BRAND_BLUE, 0.35),
                        boxShadow: darkMode
                            ? '0 4px 14px rgba(0, 0, 0, 0.38)'
                            : '0 4px 12px rgba(15, 23, 42, 0.1)',
                    },
                }}
            >
                <Avatar
                    sx={{
                        width: 36,
                        height: 36,
                        fontSize: '0.8rem',
                        fontWeight: 800,
                        bgcolor: BRAND_BLUE,
                        color: '#ffffff',
                        flexShrink: 0,
                    }}
                >
                    {initials}
                </Avatar>
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        minWidth: 0,
                        flex: 1,
                    }}
                >
                    <Typography
                        variant="subtitle2"
                        noWrap
                        sx={{
                            fontWeight: 700,
                            fontSize: '0.84rem',
                            color: darkMode ? '#f8fafc' : '#0f172a',
                            lineHeight: 1.2,
                            width: '100%',
                        }}
                    >
                        {displayName}
                    </Typography>
                    {!isStaff && userSnapshot.chessCom ? (
                        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mt: 0.25 }}>
                            <Box
                                component="span"
                                sx={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: '50%',
                                    bgcolor: SUCCESS_GREEN,
                                    flexShrink: 0,
                                }}
                            />
                            <Typography
                                variant="caption"
                                noWrap
                                sx={{
                                    fontSize: '0.7rem',
                                    fontWeight: 600,
                                    color: darkMode ? '#94a3b8' : '#64748b',
                                    lineHeight: 1.1,
                                }}
                            >
                                {userSnapshot.chessCom}
                            </Typography>
                        </Stack>
                    ) : (
                        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.2, width: '100%' }}>
                            <Typography
                                variant="caption"
                                noWrap
                                sx={{
                                    fontSize: '0.7rem',
                                    fontWeight: 600,
                                    color: darkMode ? '#94a3b8' : '#64748b',
                                    lineHeight: 1.1,
                                    flex: 1,
                                    minWidth: 0,
                                }}
                            >
                                {isStaff
                                    ? 'Profile & Settings'
                                    : t('layout.profileSettings')}
                            </Typography>
                            {roleBadgeLabel && (
                                <Box
                                    component="span"
                                    sx={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        px: 0.7,
                                        py: 0.15,
                                        borderRadius: 999,
                                        border: darkMode
                                            ? `1px solid ${alpha('#38bdf8', 0.35)}`
                                            : `1px solid ${alpha(BRAND_BLUE, 0.25)}`,
                                        bgcolor: darkMode
                                            ? alpha('#38bdf8', 0.14)
                                            : alpha(BRAND_BLUE, 0.08),
                                        color: darkMode ? '#38bdf8' : BRAND_BLUE,
                                        fontWeight: 800,
                                        fontSize: '0.58rem',
                                        lineHeight: 1.2,
                                        letterSpacing: '0.06em',
                                        flexShrink: 0,
                                    }}
                                >
                                    {roleBadgeLabel}
                                </Box>
                            )}
                        </Stack>
                    )}
                </Box>
            </Box>
        </Box>
    );

    const renderHeader = () => {
        const headerSlotProps: HeaderSectionProps['slotProps'] = {
            container: {
                maxWidth: false,
                sx: {
                    px: { xs: 2, sm: 3 },
                },
            },
        };

        const headerSlots: HeaderSectionProps['slots'] = {
            leftArea: (
                <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
                    <MenuButton onClick={onOpen} sx={{ ml: -0.5 }} />
                    <Logo
                        href="/dashboard"
                        showProBadge={!isStaff && userSnapshot.isPro}
                        sx={{
                            '& img': {
                                height: 30,
                                filter: darkMode ? 'brightness(0) invert(1)' : 'none',
                            },
                            '& .mule-logo-title': {
                                fontSize: '1rem',
                                ...(darkMode ? { color: '#f8fafc' } : {}),
                            },
                        }}
                    />
                    <NavMobile
                        data={navData}
                        open={open}
                        onClose={onClose}
                        darkMode={darkMode}
                        isPro={!isStaff && userSnapshot.isPro}
                        slots={{ bottomArea: renderSidebarProfile(onClose) }}
                    />
                </Stack>
            ),
            rightArea: !isStaff ? (
                <Stack direction="row" alignItems="center" spacing={1}>
                    <Box
                        component="button"
                        type="button"
                        onClick={() => router.push('/gems')}
                        aria-label="Mule Gems"
                        sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 0.6,
                            px: 1.15,
                            py: 0.55,
                            borderRadius: 999,
                            cursor: 'pointer',
                            border: darkMode ? '1px solid #2b3f4b' : '1px solid #bae6fd',
                            bgcolor: darkMode ? '#1a2b34' : '#f0f9ff',
                            color: darkMode ? '#38bdf8' : '#0369a1',
                            fontWeight: 800,
                            fontSize: '0.78rem',
                            lineHeight: 1,
                        }}
                    >
                        <MuleGemIcon size={16} />
                        <span>{totalGems}</span>
                    </Box>

                    <Box
                        component="button"
                        type="button"
                        onClick={() => router.push('/account/profile')}
                        aria-label={t('layout.profile')}
                        sx={{
                            p: 0,
                            border: 'none',
                            bgcolor: 'transparent',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            borderRadius: '50%',
                        }}
                    >
                        <Avatar
                            sx={{
                                width: 32,
                                height: 32,
                                fontSize: '0.74rem',
                                fontWeight: 800,
                                bgcolor: isProfileRoute
                                    ? BRAND_BLUE
                                    : darkMode
                                      ? '#243642'
                                      : alpha(BRAND_BLUE, 0.14),
                                color: isProfileRoute
                                    ? '#ffffff'
                                    : darkMode
                                      ? '#f8fafc'
                                      : BRAND_BLUE,
                                border: isProfileRoute
                                    ? `2px solid ${alpha(BRAND_BLUE, 0.35)}`
                                    : 'none',
                            }}
                        >
                            {initials}
                        </Avatar>
                    </Box>
                </Stack>
            ) : undefined,
        };

        return (
            <HeaderSection
                disableElevation
                layoutQuery={layoutQuery}
                {...slotProps?.header}
                slots={{ ...headerSlots, ...slotProps?.header?.slots }}
                slotProps={merge(headerSlotProps, slotProps?.header?.slotProps ?? {})}
                sx={[
                    {
                        borderBottom: darkMode ? '1px solid #243642' : '1px solid #e5e9f0',
                        bgcolor: darkMode ? alpha('#131f24', 0.92) : alpha('#ffffff', 0.88),
                        backdropFilter: 'blur(12px)',
                        zIndex: theme.zIndex.appBar,
                        mb: 2,
                        transition: 'background-color 200ms ease, border-color 200ms ease',
                        [theme.breakpoints.up(layoutQuery)]: {
                            display: 'none',
                        },
                    },
                    ...(Array.isArray(slotProps?.header?.sx)
                        ? slotProps.header.sx
                        : [slotProps?.header?.sx]),
                ]}
            />
        );
    };

    const mobileNavItems = !isStaff
        ? [
              {
                  path: '/dashboard',
                  match: (p: string) => p.startsWith('/dashboard'),
                  label: t('layout.home'),
                  icon: <DashboardOutlinedIcon sx={{ fontSize: 21 }} />,
              },
              {
                  path: '/foundations',
                  match: (p: string) => p.startsWith('/foundations'),
                  label: t('layout.learn'),
                  icon: <SchoolOutlinedIcon sx={{ fontSize: 21 }} />,
              },
              {
                  path: '/openings',
                  match: (p: string) =>
                      p.startsWith('/openings') ||
                      p.startsWith('/middlegame') ||
                      p.startsWith('/endgame'),
                  label: t('layout.courses'),
                  icon: <MenuBookOutlinedIcon sx={{ fontSize: 21 }} />,
              },
              {
                  path: '/puzzles',
                  match: (p: string) => p.startsWith('/puzzles'),
                  label: t('layout.puzzles'),
                  icon: <ExtensionOutlinedIcon sx={{ fontSize: 21 }} />,
              },
              {
                  path: '/account/profile',
                  match: (p: string) => p.startsWith('/account/'),
                  label: t('layout.profile'),
                  icon: <PersonOutlineRoundedIcon sx={{ fontSize: 21 }} />,
              },
          ]
        : [];

    const renderFooter = () =>
        !isStaff ? (
            <Box
                component="nav"
                aria-label={t('layout.mobileNavigation')}
                sx={{
                    position: 'fixed',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    zIndex: theme.zIndex.appBar,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, 1fr)',
                    bgcolor: darkMode ? alpha('#131f24', 0.96) : alpha('#ffffff', 0.96),
                    backdropFilter: 'blur(14px)',
                    borderTop: darkMode ? '1px solid #243642' : '1px solid #e5e9f0',
                    boxShadow: darkMode
                        ? '0 -6px 20px rgba(0, 0, 0, 0.35)'
                        : '0 -4px 18px rgba(15, 23, 42, 0.06)',
                    pb: 'env(safe-area-inset-bottom, 0px)',
                    [theme.breakpoints.up(layoutQuery)]: {
                        display: 'none',
                    },
                }}
            >
                {mobileNavItems.map((item) => {
                    const active = item.match(pathname);
                    return (
                        <Box
                            key={item.path}
                            component="button"
                            type="button"
                            onClick={() => router.push(item.path)}
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 0.3,
                                py: 0.9,
                                px: 0.5,
                                border: 'none',
                                bgcolor: 'transparent',
                                cursor: 'pointer',
                                color: active
                                    ? darkMode
                                        ? '#38bdf8'
                                        : BRAND_BLUE
                                    : darkMode
                                      ? '#94a3b8'
                                      : '#64748b',
                                transition: 'color 140ms ease',
                            }}
                        >
                            {item.icon}
                            <Typography
                                component="span"
                                noWrap
                                sx={{
                                    fontSize: '0.66rem',
                                    fontWeight: active ? 800 : 600,
                                    lineHeight: 1.1,
                                    maxWidth: '100%',
                                }}
                            >
                                {item.label}
                            </Typography>
                        </Box>
                    );
                })}
            </Box>
        ) : null;

    const renderMain = () => (
        <MainSection
            {...slotProps?.main}
            sx={[
                {
                    ...(!isStaff && {
                        pb: 'calc(68px + env(safe-area-inset-bottom, 0px))',
                    }),
                    [theme.breakpoints.up(layoutQuery)]: {
                        pt: 3,
                        pb: 0,
                    },
                },
                ...(Array.isArray(slotProps?.main?.sx)
                    ? slotProps.main.sx
                    : [slotProps?.main?.sx]),
            ]}
        >
            {children}
        </MainSection>
    );

    return (
        <LayoutSection
            headerSection={renderHeader()}
            sidebarSection={
                <NavDesktop
                    data={navData}
                    layoutQuery={layoutQuery}
                    darkMode={darkMode}
                    isPro={!isStaff && userSnapshot.isPro}
                    slots={{ bottomArea: renderSidebarProfile() }}
                />
            }
            footerSection={renderFooter()}
            cssVars={{ ...dashboardLayoutVars(theme), ...cssVars }}
            sx={[
                {
                    [`& .${layoutClasses.sidebarContainer}`]: {
                        position: 'relative',
                        bgcolor: darkMode ? '#0f191e' : '#f8fafc',
                        transition: 'background-color 200ms ease',
                        [theme.breakpoints.up(layoutQuery)]: {
                            pl: 'var(--layout-nav-vertical-width)',
                            transition: theme.transitions.create(['padding-left', 'background-color'], {
                                easing: 'var(--layout-transition-easing)',
                                duration: 'var(--layout-transition-duration)',
                            }),
                        },
                    },
                },
                ...(Array.isArray(sx) ? sx : [sx]),
            ]}
        >
            {renderMain()}
            <ChessComOnboardingGate />
        </LayoutSection>
    );
}
