import type { Breakpoint } from '@mui/material/styles';

import { useState, useEffect } from 'react';
import { merge } from 'es-toolkit';
import { useBoolean } from 'minimal-shared/hooks';

import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PeopleOutlineOutlinedIcon from '@mui/icons-material/PeopleOutlineOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import TrackChangesOutlinedIcon from '@mui/icons-material/TrackChangesOutlined';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';

import { getCurrentUser, isUserProSubscribed, getEffectiveChessComUsername } from 'src/api';
import { ChessComOnboardingGate } from 'src/components/chess-com/chess-com-onboarding-gate';
import { useRouter, usePathname } from 'src/routes/hooks';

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
            subtitle: 'Pro subscription purchases, amounts paid & customer info',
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

    const { value: open, onFalse: onClose, onTrue: onOpen } = useBoolean();

    const [userSnapshot, setUserSnapshot] = useState(() => ({
        user: getCurrentUser(),
        chessCom: getEffectiveChessComUsername(),
        isPro: isUserProSubscribed(),
    }));

    useEffect(() => {
        const sync = () => {
            setUserSnapshot({
                user: getCurrentUser(),
                chessCom: getEffectiveChessComUsername(),
                isPro: isUserProSubscribed(),
            });
        };
        window.addEventListener('current-user-updated', sync);
        return () => window.removeEventListener('current-user-updated', sync);
    }, []);

    const pageMeta = getPageMeta(pathname, userSnapshot.user?.role);
    const navData = getNavData(userSnapshot.user?.role);
    const roleUpper = (userSnapshot.user?.role || '').toUpperCase();
    const isStaff = roleUpper === 'ROLE_ADMIN' || roleUpper === 'ROLE_MANAGER';
    const roleBadgeLabel =
        roleUpper === 'ROLE_ADMIN' ? 'ADMIN' : roleUpper === 'ROLE_MANAGER' ? 'MANAGER' : null;

    const firstName = userSnapshot.user?.person?.firstName || '';
    const lastName = userSnapshot.user?.person?.lastName || '';
    const displayName = `${firstName} ${lastName}`.trim() || userSnapshot.user?.username || 'Player';
    const initials = `${firstName[0] || ''}${lastName[0] || ''}`.toUpperCase() || 'MC';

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
                                    bgcolor: alpha(BRAND_BLUE, 0.08),
                                    color: BRAND_BLUE,
                                    border: `1px solid ${alpha(BRAND_BLUE, 0.12)}`,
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
                                        color: '#0f172a',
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
                                        color: '#64748b',
                                        fontWeight: 500,
                                        lineHeight: 1.3,
                                    }}
                                >
                                    {pageMeta.subtitle}
                                </Typography>
                            </Box>
                        </Stack>
                    )}

                    <NavMobile data={navData} open={open} onClose={onClose} />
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
                                border: `1px solid ${alpha(BRAND_BLUE, 0.25)}`,
                                bgcolor: alpha(BRAND_BLUE, 0.08),
                                color: BRAND_BLUE,
                                fontWeight: 800,
                                fontSize: '0.7rem',
                                letterSpacing: '0.06em',
                            }}
                        >
                            {roleBadgeLabel}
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
                                border: '1px solid #fed7aa',
                                bgcolor: '#fff7ed',
                                color: '#ea580c',
                                fontWeight: 800,
                                fontSize: '0.7rem',
                                letterSpacing: '0.06em',
                                cursor: 'pointer',
                            }}
                        >
                            PRO
                        </Box>
                    )}

                    {/* Connected Chess.com Status Pill (players only) */}
                    {!isStaff && userSnapshot.chessCom && (
                        <Box
                            component="button"
                            type="button"
                            onClick={() => router.push('/account/profile')}
                            sx={{
                                display: { xs: 'none', sm: 'inline-flex' },
                                alignItems: 'center',
                                gap: 0.85,
                                px: 1.5,
                                py: 0.65,
                                borderRadius: 999,
                                border: '1px solid #e2e8f0',
                                bgcolor: '#f8fafc',
                                color: '#334155',
                                cursor: 'pointer',
                                transition: 'all 150ms ease',
                                '&:hover': {
                                    borderColor: alpha(BRAND_BLUE, 0.3),
                                    bgcolor: '#ffffff',
                                },
                            }}
                        >
                            <Box
                                component="span"
                                sx={{
                                    width: 7,
                                    height: 7,
                                    borderRadius: '50%',
                                    bgcolor: SUCCESS_GREEN,
                                    boxShadow: `0 0 0 3px ${alpha(SUCCESS_GREEN, 0.2)}`,
                                }}
                            />
                            <Typography
                                variant="caption"
                                sx={{ fontWeight: 700, color: '#0f172a', lineHeight: 1 }}
                            >
                                {userSnapshot.chessCom}
                            </Typography>
                        </Box>
                    )}

                    {/* Compact User Profile Pill */}
                    <Box
                        component="button"
                        type="button"
                        onClick={() => router.push('/account/profile')}
                        sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 1,
                            pl: 0.6,
                            pr: { xs: 0.6, sm: 1.5 },
                            py: 0.5,
                            borderRadius: 999,
                            border: '1px solid #e2e8f0',
                            bgcolor: '#ffffff',
                            cursor: 'pointer',
                            boxShadow: '0 1px 4px rgba(15, 23, 42, 0.04)',
                            transition: 'all 150ms ease',
                            '&:hover': {
                                borderColor: alpha(BRAND_BLUE, 0.35),
                                boxShadow: '0 3px 10px rgba(15, 23, 42, 0.08)',
                            },
                        }}
                    >
                        <Avatar
                            sx={{
                                width: 30,
                                height: 30,
                                fontSize: '0.75rem',
                                fontWeight: 800,
                                bgcolor: BRAND_BLUE,
                                color: '#ffffff',
                            }}
                        >
                            {initials}
                        </Avatar>
                        <Typography
                            variant="caption"
                            noWrap
                            sx={{
                                display: { xs: 'none', sm: 'block' },
                                fontWeight: 700,
                                color: '#0f172a',
                                maxWidth: 130,
                            }}
                        >
                            {displayName}
                        </Typography>
                    </Box>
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
                        borderBottom: '1px solid #e5e9f0',
                        bgcolor: alpha('#ffffff', 0.88),
                        backdropFilter: 'blur(12px)',
                        zIndex: theme.zIndex.appBar,
                        mb: 3,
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
            sidebarSection={<NavDesktop data={navData} layoutQuery={layoutQuery} />}
            footerSection={renderFooter()}
            cssVars={{ ...dashboardLayoutVars(theme), ...cssVars }}
            sx={[
                {
                    [`& .${layoutClasses.sidebarContainer}`]: {
                        position: 'relative',
                        bgcolor: '#f8fafc',
                        [theme.breakpoints.up(layoutQuery)]: {
                            pl: 'var(--layout-nav-vertical-width)',
                            transition: theme.transitions.create(['padding-left'], {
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
