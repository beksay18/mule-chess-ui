import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import TrackChangesOutlinedIcon from '@mui/icons-material/TrackChangesOutlined';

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
        title: 'Learn Chess',
        path: '/foundations',
        icon: <SchoolOutlinedIcon />,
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
