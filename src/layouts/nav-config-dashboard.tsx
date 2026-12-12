import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import { SvgColor } from 'src/components/svg-color';

const icon = (name: string) => <SvgColor src={`/assets/icons/navbar/${name}.svg`} />;

export type NavItem = {
  title: string;
  path: string;
  icon: React.ReactNode;
  info?: React.ReactNode;
};

export const getNavData = (role?: string): NavItem[] => {
  const items: NavItem[] = [
    {
      title: 'Foundations',
      path: '/foundations',
      icon: <SchoolOutlinedIcon />,
    },
    ...(role === 'ROLE_ADMIN' || role === 'ROLE_MANAGER'
      ? [
          {
            title: 'User',
            path: '/user',
            icon: icon('ic-user'),
          },
        ]
      : []),
    {
      title: 'Profile',
      path: '/account/profile',
      icon: <AccountCircleOutlinedIcon />,
    },
  ];

  return items;
};
