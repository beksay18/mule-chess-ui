import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';

export type NavItem = {
    title: string;
    path: string;
    icon: React.ReactNode;
    info?: React.ReactNode;
};

export const getNavData = (): NavItem[] => [
    {
        title: 'Dashboard',
        path: '/dashboard',
        icon: <DashboardOutlinedIcon />,
    },
    {
        title: 'Openings',
        path: '/openings',
        icon: <MenuBookOutlinedIcon />,
    },
    {
        title: 'Learn Chess',
        path: '/foundations',
        icon: <SchoolOutlinedIcon />,
    },
    {
        title: 'Profile',
        path: '/account/profile',
        icon: <AccountCircleOutlinedIcon />,
    },
];
