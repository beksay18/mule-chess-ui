import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PeopleOutlineOutlinedIcon from '@mui/icons-material/PeopleOutlineOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import TrackChangesOutlinedIcon from '@mui/icons-material/TrackChangesOutlined';

export type NavItem = {
    title: string;
    path: string;
    icon: React.ReactNode;
    info?: React.ReactNode;
    group?: string;
};

export const getNavData = (role?: string | null): NavItem[] => {
    const normalizedRole = (role || '').toUpperCase();
    const isAdmin = normalizedRole === 'ROLE_ADMIN';
    const isManager = normalizedRole === 'ROLE_MANAGER';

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

    return [
        {
            title: 'Dashboard',
            path: '/dashboard',
            icon: <DashboardOutlinedIcon />,
        },
        {
            title: 'Learn Chess',
            path: '/foundations',
            icon: <SchoolOutlinedIcon />,
        },
        {
            title: 'Openings',
            path: '/openings',
            icon: <MenuBookOutlinedIcon />,
        },
        {
            title: 'Middlegame',
            path: '/middlegame',
            icon: <TrackChangesOutlinedIcon />,
        },
        {
            title: 'Endgame',
            path: '/endgame',
            icon: <EmojiEventsOutlinedIcon />,
        },
        {
            title: 'Puzzles',
            path: '/puzzles',
            icon: <ExtensionOutlinedIcon />,
        },
    ];
};
