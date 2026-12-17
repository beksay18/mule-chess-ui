import type { Theme, SxProps, Breakpoint } from '@mui/material/styles';

import { useEffect } from 'react';
import Box from '@mui/material/Box';
import ListItem from '@mui/material/ListItem';
import { alpha, useTheme } from '@mui/material/styles';
import ListItemButton from '@mui/material/ListItemButton';
import Drawer, { drawerClasses } from '@mui/material/Drawer';

import { usePathname } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { Logo } from 'src/components/logo';
import { Scrollbar } from 'src/components/scrollbar';

import type { NavItem } from '../nav-config-dashboard';

const BRAND_BLUE = '#175195';
const NAV_BG = '#f6f8fb';

const navSurfaceSx = {
    bgcolor: NAV_BG,
    borderRight: `1px solid ${alpha(BRAND_BLUE, 0.08)}`,
};

// ----------------------------------------------------------------------

export type NavContentProps = {
  data: NavItem[];
  slots?: {
    topArea?: React.ReactNode;
    bottomArea?: React.ReactNode;
  };
  sx?: SxProps<Theme>;
};

export function NavDesktop({
  sx,
  data,
  slots,
  layoutQuery,
}: NavContentProps & { layoutQuery: Breakpoint }) {
  const theme = useTheme();

  return (
    <Box
      sx={{
        pt: 2.5,
        px: 2.5,
        top: 0,
        left: 0,
        height: 1,
        display: 'none',
        position: 'fixed',
        flexDirection: 'column',
        zIndex: 'var(--layout-nav-zIndex)',
        width: 'var(--layout-nav-vertical-width)',
        ...navSurfaceSx,
        [theme.breakpoints.up(layoutQuery)]: {
          display: 'flex',
        },
        ...sx,
      }}
    >
      <NavContent data={data} slots={slots} />
    </Box>
  );
}

// ----------------------------------------------------------------------

export function NavMobile({
  sx,
  data,
  open,
  slots,
  onClose,
}: NavContentProps & { open: boolean; onClose: () => void }) {
  const pathname = usePathname();

  useEffect(() => {
    if (open) {
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      sx={{
        [`& .${drawerClasses.paper}`]: {
          pt: 2.5,
          px: 2.5,
          overflow: 'unset',
          width: 'var(--layout-nav-mobile-width)',
          ...navSurfaceSx,
          borderRight: 'none',
          ...sx,
        },
      }}
    >
      <NavContent data={data} slots={slots}  />
    </Drawer>
  );
}

// ----------------------------------------------------------------------

export function NavContent({ data, slots, sx }: NavContentProps) {
  const pathname = usePathname();

  return (
    <>
      <Box
        sx={{
          mb: 3,
          borderRadius: 2.5,
          overflow: 'hidden',
          background: `linear-gradient(135deg, #ffffff 0%, ${alpha(BRAND_BLUE, 0.04)} 100%)`,
          border: `1px solid ${alpha(BRAND_BLUE, 0.1)}`,
          boxShadow: `0 4px 14px ${alpha(BRAND_BLUE, 0.06)}`,
          transition: 'box-shadow 0.2s ease, border-color 0.2s ease',
          '&:hover': {
            borderColor: alpha(BRAND_BLUE, 0.2),
            boxShadow: `0 6px 18px ${alpha(BRAND_BLUE, 0.1)}`,
          },
        }}
      >
        <Logo
          href="/dashboard"
          sx={{
            width: 1,
            py: 1.5,
            px: 2,
            justifyContent: 'center',
            gap: 0.25,
            '&:hover': {
              opacity: 1,
            },
            '& img': {
              height: 44,
              width: 'auto',
              filter: `drop-shadow(0 2px 4px ${alpha(BRAND_BLUE, 0.15)})`,
            },
            '& .mule-logo-title': {
              fontSize: '1.2rem',
              letterSpacing: '-0.025em',
            },
          }}
        />
      </Box>

      {slots?.topArea}

      <Scrollbar fillContent>
        <Box
          component="nav"
          sx={[
            {
              display: 'flex',
              flex: '1 1 auto',
              flexDirection: 'column',
            },
            ...(Array.isArray(sx) ? sx : [sx]),
          ]}
        >
          <Box
            component="ul"
            sx={{
              gap: 0.5,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {data.map((item) => {
              const isActived =
                item.path === pathname ||
                (item.path === '/dashboard' && pathname.startsWith('/dashboard')) ||
                (item.path === '/openings' && pathname.startsWith('/openings')) ||
                (item.path === '/middlegame' && pathname.startsWith('/middlegame')) ||
                (item.path === '/endgame' && pathname.startsWith('/endgame')) ||
                (item.path === '/foundations' && pathname.startsWith('/foundations')) ||
                (item.path === '/puzzles' && pathname.startsWith('/puzzles')) ||
                (item.path === '/user' && pathname.startsWith('/user')) ||
                (item.path === '/admin/orders' && pathname.startsWith('/admin/orders')) ||
                (item.path === '/admin/pro-users' && pathname.startsWith('/admin/pro-users')) ||
                (item.path === '/admin/free-users' && pathname.startsWith('/admin/free-users')) ||
                (item.path === '/admin/managers' && pathname.startsWith('/admin/managers')) ||
                (item.path === '/account/profile' && pathname.startsWith('/account/'));

              return (
                <ListItem disableGutters disablePadding key={item.title}>
                  <ListItemButton
                    disableGutters
                    component={RouterLink}
                    href={item.path}
                    sx={{
                        pl: 1.75,
                        py: 1,
                        gap: 1.5,
                        pr: 1.5,
                        borderRadius: 2,
                        typography: 'body2',
                        fontWeight: isActived ? 700 : 500,
                        color: isActived ? BRAND_BLUE : 'text.secondary',
                        minHeight: 44,
                        border: '1px solid transparent',
                        transition: 'background-color 0.2s ease, box-shadow 0.2s ease',
                        ...(isActived
                            ? {
                                  bgcolor: '#ffffff',
                                  borderColor: alpha(BRAND_BLUE, 0.12),
                                  boxShadow: `0 2px 8px ${alpha(BRAND_BLUE, 0.08)}`,
                                  '&:hover': {
                                      bgcolor: '#ffffff',
                                  },
                              }
                            : {
                                  '&:hover': {
                                      bgcolor: alpha(BRAND_BLUE, 0.06),
                                  },
                              }),
                    }}
                  >
                    <Box component="span" sx={{ width: 24, height: 24 }}>
                      {item.icon}
                    </Box>

                    <Box component="span" sx={{ flexGrow: 1 }}>
                      {item.title}
                    </Box>

                    {item.info && item.info}
                  </ListItemButton>
                </ListItem>
              );
            })}
          </Box>
        </Box>
      </Scrollbar>

      {slots?.bottomArea}
    </>
  );
}
