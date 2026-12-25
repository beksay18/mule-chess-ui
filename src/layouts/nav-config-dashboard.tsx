import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PeopleOutlineOutlinedIcon from '@mui/icons-material/PeopleOutlineOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import TrackChangesOutlinedIcon from '@mui/icons-material/TrackChangesOutlined';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';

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
                title: 'Mule Chess Pro Users',
                path: '/admin/pro-users',
                icon: <WorkspacePremiumOutlinedIcon />,
            },
            {
                title: 'Mule Chess Free Users',
                path: '/admin/free-users',
                icon: <PeopleOutlineOutlinedIcon />,
            },
        ];

        if (isAdmin) {
            items.push({
                title: 'Managers',
                path: '/admin/managers',
                icon: <ManageAccountsOutlinedIcon />,
            });
        }

        items.push({
            title: 'Profile',
            path: '/account/profile',
            icon: <AccountCircleOutlinedIcon />,
        });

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
        {
            title: 'Profile',
            path: '/account/profile',
            icon: <AccountCircleOutlinedIcon />,
        },
    ];
};
