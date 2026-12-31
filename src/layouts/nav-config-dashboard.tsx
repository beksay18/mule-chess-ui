import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PeopleOutlineOutlinedIcon from '@mui/icons-material/PeopleOutlineOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import TrackChangesOutlinedIcon from '@mui/icons-material/TrackChangesOutlined';

import type { AppLanguage } from 'src/utils/i18n';

export type NavItem = {
    title: string;
    path: string;
    icon: React.ReactNode;
    info?: React.ReactNode;
    group?: string;
};

export const getNavData = (role?: string | null, lang: AppLanguage = 'en'): NavItem[] => {
    const normalizedRole = (role || '').toUpperCase();
    const isAdmin = normalizedRole === 'ROLE_ADMIN';
    const isManager = normalizedRole === 'ROLE_MANAGER';

    // Manager / Admin view remains English-only
    if (isAdmin || isManager) {
        const items: NavItem[] = [
            {
                title: 'Dashboard',
                path: '/dashboard',
                icon: <DashboardOutlinedIcon />,
                group: 'Management',
            },
            {
                title: 'Orders',
                path: '/admin/orders',
                icon: <ReceiptLongOutlinedIcon />,
                group: 'Management',
            },
            {
                title: 'Users',
                path: '/admin/users',
                icon: <PeopleOutlineOutlinedIcon />,
                group: 'Management',
            },
            ...(isAdmin
                ? [
                      {
                          title: 'Managers',
                          path: '/admin/managers',
                          icon: <ManageAccountsOutlinedIcon />,
                          group: 'Management',
                      },
                  ]
                : []),
            {
                title: 'Openings',
                path: '/admin/openings',
                icon: <MenuBookOutlinedIcon />,
                group: 'Curriculum',
            },
            {
                title: 'Middlegame',
                path: '/admin/middlegame',
                icon: <TrackChangesOutlinedIcon />,
                group: 'Curriculum',
            },
            {
                title: 'Endgame',
                path: '/admin/endgame',
                icon: <EmojiEventsOutlinedIcon />,
                group: 'Curriculum',
            },
            {
                title: 'Puzzles',
                path: '/admin/puzzles',
                icon: <ExtensionOutlinedIcon />,
                group: 'Curriculum',
            },
        ];

        return items;
    }

    const isEs = lang === 'es';
    return [
        {
            title: isEs ? 'Panel' : 'Dashboard',
            path: '/dashboard',
            icon: <DashboardOutlinedIcon />,
        },
        {
            title: isEs ? 'Aprender Ajedrez' : 'Learn Chess',
            path: '/foundations',
            icon: <SchoolOutlinedIcon />,
        },
        {
            title: isEs ? 'Aperturas' : 'Openings',
            path: '/openings',
            icon: <MenuBookOutlinedIcon />,
        },
        {
            title: isEs ? 'Medio Juego' : 'Middlegame',
            path: '/middlegame',
            icon: <TrackChangesOutlinedIcon />,
        },
        {
            title: isEs ? 'Finales' : 'Endgame',
            path: '/endgame',
            icon: <EmojiEventsOutlinedIcon />,
        },
        {
            title: isEs ? 'Táctica' : 'Puzzles',
            path: '/puzzles',
            icon: <ExtensionOutlinedIcon />,
        },
    ];
};
