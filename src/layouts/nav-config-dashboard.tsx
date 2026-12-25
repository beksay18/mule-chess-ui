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
            },
            {
                title: 'Orders',
                path: '/admin/orders',
                icon: <ReceiptLongOutlinedIcon />,
            },
            {
                title: 'Users',
                path: '/admin/users',
                icon: <PeopleOutlineOutlinedIcon />,
            },
            {
                title: 'Openings',
                path: '/admin/openings',
                icon: <MenuBookOutlinedIcon />,
            },
            {
                title: 'Middlegame',
                path: '/admin/middlegame',
                icon: <TrackChangesOutlinedIcon />,
            },
            {
                title: 'Endgame',
                path: '/admin/endgame',
                icon: <EmojiEventsOutlinedIcon />,
            },
            {
                title: 'Puzzles',
                path: '/admin/puzzles',
                icon: <ExtensionOutlinedIcon />,
            },
        ];

        if (isAdmin) {
            items.push({
                title: 'Managers',
                path: '/admin/managers',
                icon: <ManageAccountsOutlinedIcon />,
            });
        }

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
