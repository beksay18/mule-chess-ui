import type { Breakpoint } from '@mui/material/styles';

import { useState, useEffect } from 'react';
import { merge } from 'es-toolkit';
import { useBoolean } from 'minimal-shared/hooks';

import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PeopleOutlineOutlinedIcon from '@mui/icons-material/PeopleOutlineOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import TrackChangesOutlinedIcon from '@mui/icons-material/TrackChangesOutlined';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';

import { getCurrentUser, isUserProSubscribed, getEffectiveChessComUsername } from 'src/api';
import { hydrateAndSyncCourseProgress } from 'src/api/course-progress';
import { getFoundationsRoadmap } from 'src/api/foundations';
import { ChessComOnboardingGate } from 'src/components/chess-com/chess-com-onboarding-gate';
import { MuleGemIcon, getPlayerGemTotals } from 'src/components/gem';
import { useRouter, usePathname } from 'src/routes/hooks';
import { useAppDarkMode } from 'src/utils/app-theme-mode';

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

type PageMeta = {
    title: string;
    subtitle: string;
    icon: React.ReactNode;
};

function getPageMeta(path: string, role?: string | null): PageMeta | null {
    const roleUpper = (role || '').toUpperCase();
    if (path.startsWith('/dashboard')) {
        if (roleUpper === 'ROLE_ADMIN') {
            return {
                title: 'Admin Dashboard',
                subtitle: 'Revenue, Pro & Free users, orders & manager overview',
                icon: <DashboardOutlinedIcon sx={{ fontSize: 19 }} />,
            };
        }
        if (roleUpper === 'ROLE_MANAGER') {
            return {
                title: 'Manager Dashboard',
                subtitle: 'Revenue, Pro & Free users & subscription orders overview',
                icon: <DashboardOutlinedIcon sx={{ fontSize: 19 }} />,
            };
        }
        return {
            title: 'Dashboard',
            subtitle: 'Recent games, ratings & weaker sides analysis',
            icon: <DashboardOutlinedIcon sx={{ fontSize: 19 }} />,
        };
    }
    if (path.startsWith('/openings')) {
        return {
            title: 'Openings',
            subtitle: 'White & Black repertoire win rates',
            icon: <MenuBookOutlinedIcon sx={{ fontSize: 19 }} />,
        };
    }
    if (path.startsWith('/middlegame')) {
        return {
            title: 'Middlegame',
            subtitle: 'White & Black middlegame plans, tactics & win rates',
            icon: <TrackChangesOutlinedIcon sx={{ fontSize: 19 }} />,
        };
    }
    if (path.startsWith('/endgame')) {
        return {
            title: 'Endgame',
            subtitle: 'White & Black endgame conversions & technique',
            icon: <EmojiEventsOutlinedIcon sx={{ fontSize: 19 }} />,
        };
    }
    if (path.startsWith('/foundations')) {
        return {
            title: 'Learn Chess',
            subtitle: 'Interactive lessons, drills & daily streak',
            icon: <SchoolOutlinedIcon sx={{ fontSize: 19 }} />,
        };
    }
    if (path.startsWith('/puzzles')) {
        return {
            title: 'Puzzles',
            subtitle: 'Rated tactical puzzles, Daily Puzzle & theme drills',
            icon: <ExtensionOutlinedIcon sx={{ fontSize: 19 }} />,
        };
    }
    if (path.startsWith('/gems')) {
        return {
            title: 'Mule Chess Gems',
            subtitle: 'Top up your Mule Chess Gem balance',
            icon: <MuleGemIcon size={24} />,
        };
    }
    if (path.startsWith('/account/profile')) {
        const isStaff = roleUpper === 'ROLE_ADMIN' || roleUpper === 'ROLE_MANAGER';
        return {
            title: 'Profile',
            subtitle: isStaff
                ? 'Personal information & security settings'
                : 'Personal info & Chess.com integration',
            icon: <AccountCircleOutlinedIcon sx={{ fontSize: 19 }} />,
        };
    }
    if (path.startsWith('/account/settings')) {
        return {
            title: 'Security Settings',
            subtitle: 'Manage your password and account access',
            icon: <SettingsOutlinedIcon sx={{ fontSize: 19 }} />,
        };
    }
    if (path.startsWith('/admin/orders')) {
        return {
            title: 'Orders',
            subtitle: 'Pro subscriptions & Mule Chess Gem purchases, amounts paid & customer info',
            icon: <ReceiptLongOutlinedIcon sx={{ fontSize: 19 }} />,
        };
    }
    if (path.startsWith('/admin/pro-users')) {
        return {
            title: 'Mule Chess Pro Users',
            subtitle: 'Active Pro subscribers, Monthly & Annual plans & spend',
            icon: <WorkspacePremiumOutlinedIcon sx={{ fontSize: 19 }} />,
        };
    }
    if (path.startsWith('/admin/free-users')) {
        return {
            title: 'Mule Chess Free Users',
            subtitle: 'Registered Free plan players & account status',
            icon: <PeopleOutlineOutlinedIcon sx={{ fontSize: 19 }} />,
        };
    }
    if (path.startsWith('/admin/managers')) {
        return {
            title: 'Managers',
            subtitle: 'Manage manager accounts and toggle Active / Inactive access',
            icon: <ManageAccountsOutlinedIcon sx={{ fontSize: 19 }} />,
        };
    }
    return null;
}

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
    const { darkMode, toggleDarkMode } = useAppDarkMode();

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

    const pageMeta = getPageMeta(pathname, userSnapshot.user?.role);
    const navData = getNavData(userSnapshot.user?.role);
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
        if (isStaff || !userSnapshot.user?.userId) return;
        void hydrateAndSyncCourseProgress(userSnapshot.user.userId);
    }, [isStaff, userSnapshot.user?.userId]);

    const totalGems = isStaff
        ? 0
        : getPlayerGemTotals(userSnapshot.user?.userId, roadmapXp).totalGems;
    void gemTick;

    const firstName = userSnapshot.user?.person?.firstName || '';
    const lastName = userSnapshot.user?.person?.lastName || '';
    const displayName = `${firstName} ${lastName}`.trim() || userSnapshot.user?.username || 'Player';
    const initials = `${firstName[0] || ''}${lastName[0] || ''}`.toUpperCase() || 'MC';

    const isProfileRoute = pathname.startsWith('/account/');

    const renderSidebarProfile = () => (
        <Box
            sx={{
                pt: 1.75,
                pb: 2.25,
                mt: 1,
                borderTop: darkMode ? '1px solid #243642' : `1px solid ${alpha(BRAND_BLUE, 0.08)}`,
            }}
        >
            <Box
                component="button"
                type="button"
                onClick={() => router.push('/account/profile')}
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
                        <Typography
                            variant="caption"
                            noWrap
                            sx={{
                                fontSize: '0.7rem',
                                fontWeight: 600,
                                color: darkMode ? '#94a3b8' : '#64748b',
                                lineHeight: 1.1,
                                mt: 0.2,
                                width: '100%',
                            }}
                        >
                            Profile &amp; Settings
                        </Typography>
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
                    px: { xs: 2, sm: 3, lg: 4 },
                },
            },
        };

        const headerSlots: HeaderSectionProps['slots'] = {
            leftArea: (
                <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
                    <MenuButton
                        onClick={onOpen}
                        sx={{ ml: -0.5, [theme.breakpoints.up(layoutQuery)]: { display: 'none' } }}
                    />

                    {pageMeta && (
                        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
                            <Box
                                sx={{
                                    width: 38,
                                    height: 38,
                                    borderRadius: 2.25,
                                    display: { xs: 'none', sm: 'flex' },
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    bgcolor: darkMode
                                        ? alpha('#38bdf8', 0.14)
                                        : alpha(BRAND_BLUE, 0.08),
                                    color: darkMode ? '#38bdf8' : BRAND_BLUE,
                                    border: `1px solid ${
                                        darkMode
                                            ? alpha('#38bdf8', 0.25)
                                            : alpha(BRAND_BLUE, 0.12)
                                    }`,
                                    flexShrink: 0,
                                }}
                            >
                                {pageMeta.icon}
                            </Box>

                            <Box sx={{ minWidth: 0 }}>
                                <Typography
                                    variant="subtitle1"
                                    noWrap
                                    sx={{
                                        fontWeight: 800,
                                        fontSize: '1.1rem',
                                        letterSpacing: '-0.015em',
                                        color: darkMode ? '#f8fafc' : '#0f172a',
                                        lineHeight: 1.2,
                                    }}
                                >
                                    {pageMeta.title}
                                </Typography>
                                <Typography
                                    variant="caption"
                                    noWrap
                                    sx={{
                                        display: { xs: 'none', md: 'block' },
                                        color: darkMode ? '#94a3b8' : '#64748b',
                                        fontWeight: 500,
                                        lineHeight: 1.3,
                                    }}
                                >
                                    {pageMeta.subtitle}
                                </Typography>
                            </Box>
                        </Stack>
                    )}

                    <NavMobile
                        data={navData}
                        open={open}
                        onClose={onClose}
                        darkMode={darkMode}
                        slots={{ bottomArea: renderSidebarProfile() }}
                    />
                </Stack>
            ),
            rightArea: (
                <Stack direction="row" alignItems="center" spacing={1.25} sx={{ flexShrink: 0 }}>
                    {roleBadgeLabel && (
                        <Box
                            sx={{
                                display: { xs: 'none', sm: 'inline-flex' },
                                alignItems: 'center',
                                px: 1.25,
                                py: 0.5,
                                borderRadius: 999,
                                border: darkMode
                                    ? `1px solid ${alpha('#38bdf8', 0.35)}`
                                    : `1px solid ${alpha(BRAND_BLUE, 0.25)}`,
                                bgcolor: darkMode
                                    ? alpha('#38bdf8', 0.14)
                                    : alpha(BRAND_BLUE, 0.08),
                                color: darkMode ? '#38bdf8' : BRAND_BLUE,
                                fontWeight: 800,
                                fontSize: '0.7rem',
                                letterSpacing: '0.06em',
                            }}
                        >
                            {roleBadgeLabel}
                        </Box>
                    )}

                    {!isStaff && (
                        <Box
                            component="button"
                            type="button"
                            onClick={() => router.push('/gems')}
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.85,
                                px: 1.65,
                                py: 0.65,
                                borderRadius: 999,
                                border: darkMode ? '1.5px solid #2b4454' : '1.5px solid #bae6fd',
                                background: darkMode
                                    ? 'linear-gradient(135deg, #1a2b34 0%, #14242d 100%)'
                                    : 'linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%)',
                                color: darkMode ? '#38bdf8' : '#0c4a6e',
                                fontWeight: 800,
                                fontSize: '0.88rem',
                                letterSpacing: '-0.01em',
                                fontVariantNumeric: 'tabular-nums',
                                boxShadow: '0 2px 8px -2px rgba(2, 132, 199, 0.16)',
                                cursor: 'pointer',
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
                            <MuleGemIcon size={24} />
                            <span>{totalGems.toLocaleString()}</span>
                        </Box>
                    )}

                    {!isStaff && userSnapshot.isPro && (
                        <Box
                            component="button"
                            type="button"
                            onClick={() => router.push('/account/profile')}
                            sx={{
                                display: { xs: 'none', sm: 'inline-flex' },
                                alignItems: 'center',
                                px: 1.25,
                                py: 0.5,
                                borderRadius: 999,
                                border: darkMode
                                    ? `1px solid ${alpha('#ea580c', 0.42)}`
                                    : '1px solid #fed7aa',
                                bgcolor: darkMode ? alpha('#ea580c', 0.16) : '#fff7ed',
                                color: darkMode ? '#fb923c' : '#ea580c',
                                fontWeight: 800,
                                fontSize: '0.7rem',
                                letterSpacing: '0.06em',
                                cursor: 'pointer',
                            }}
                        >
                            PRO
                        </Box>
                    )}

                    {/* Light / Dark Mode Switcher */}
                    <Tooltip
                        title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                        arrow
                    >
                        <IconButton
                            onClick={toggleDarkMode}
                            aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                            sx={{
                                width: 38,
                                height: 38,
                                borderRadius: '50%',
                                border: darkMode ? '1px solid #2b3f4b' : '1px solid #e2e8f0',
                                bgcolor: darkMode ? '#1a2b34' : '#ffffff',
                                color: darkMode ? '#fbbf24' : '#334155',
                                boxShadow: darkMode
                                    ? '0 2px 8px rgba(0, 0, 0, 0.3)'
                                    : '0 1px 4px rgba(15, 23, 42, 0.05)',
                                transition: 'all 150ms ease',
                                '&:hover': {
                                    bgcolor: darkMode ? '#243a47' : '#f8fafc',
                                    borderColor: darkMode ? '#38bdf8' : alpha(BRAND_BLUE, 0.35),
                                    transform: 'translateY(-1px)',
                                },
                            }}
                        >
                            {darkMode ? (
                                <LightModeRoundedIcon sx={{ fontSize: 19 }} />
                            ) : (
                                <DarkModeRoundedIcon sx={{ fontSize: 19 }} />
                            )}
                        </IconButton>
                    </Tooltip>
                </Stack>
            ),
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
                        mb: 3,
                        transition: 'background-color 200ms ease, border-color 200ms ease',
                    },
                    ...(Array.isArray(slotProps?.header?.sx)
                        ? slotProps.header.sx
                        : [slotProps?.header?.sx]),
                ]}
            />
        );
    };

    const renderFooter = () => null;

    const renderMain = () => <MainSection {...slotProps?.main}>{children}</MainSection>;

    return (
        <LayoutSection
            headerSection={renderHeader()}
            sidebarSection={
                <NavDesktop
                    data={navData}
                    layoutQuery={layoutQuery}
                    darkMode={darkMode}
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
