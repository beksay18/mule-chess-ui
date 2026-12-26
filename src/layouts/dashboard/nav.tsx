import type { Theme, SxProps, Breakpoint } from '@mui/material/styles';

import { useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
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
const NAV_BG_DARK = '#131f24';

function getNavSurfaceSx(darkMode?: boolean) {
    return darkMode
        ? {
              bgcolor: NAV_BG_DARK,
              borderRight: '1px solid #243642',
          }
        : {
              bgcolor: NAV_BG,
              borderRight: `1px solid ${alpha(BRAND_BLUE, 0.08)}`,
          };
}

// ----------------------------------------------------------------------

export type NavContentProps = {
  data: NavItem[];
  darkMode?: boolean;
  isPro?: boolean;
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
  darkMode,
  isPro,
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
        transition: 'background-color 200ms ease, border-color 200ms ease',
        ...getNavSurfaceSx(darkMode),
        [theme.breakpoints.up(layoutQuery)]: {
          display: 'flex',
        },
        ...sx,
      }}
    >
      <NavContent data={data} slots={slots} darkMode={darkMode} isPro={isPro} />
    </Box>
  );
}

// ----------------------------------------------------------------------

export function NavMobile({
  sx,
  data,
  open,
  slots,
  darkMode,
  isPro,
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
          ...getNavSurfaceSx(darkMode),
          borderRight: 'none',
          ...sx,
        },
      }}
    >
      <NavContent data={data} slots={slots} darkMode={darkMode} isPro={isPro} />
    </Drawer>
  );
}

// ----------------------------------------------------------------------

export function NavContent({ data, slots, darkMode, isPro, sx }: NavContentProps) {
  const pathname = usePathname();
  const [searchParams] = useSearchParams();
  const isMemberAchievements = pathname.startsWith('/admin/members/');
  const achievementsFrom = isMemberAchievements ? searchParams.get('from') : null;
  const hasGroups = data.some((item) => Boolean(item.group));

  const groupedSections = useMemo(() => {
    if (!hasGroups) {
      return [{ name: '', items: data }];
    }
    const orderNames: string[] = [];
    const byGroup = new Map<string, NavItem[]>();
    for (const item of data) {
      const g = item.group || 'General';
      if (!byGroup.has(g)) {
        orderNames.push(g);
        byGroup.set(g, []);
      }
      byGroup.get(g)!.push(item);
    }
    return orderNames.map((groupName) => ({
      name: groupName,
      items: byGroup.get(groupName) ?? [],
    }));
  }, [data, hasGroups]);

  return (
    <>
      <Box
        sx={{
          mb: 3,
          borderRadius: 2.5,
          overflow: 'hidden',
          background: darkMode
              ? 'linear-gradient(135deg, #1a2b34 0%, #15242c 100%)'
              : `linear-gradient(135deg, #ffffff 0%, ${alpha(BRAND_BLUE, 0.04)} 100%)`,
          border: darkMode
              ? '1px solid #2b3f4b'
              : `1px solid ${alpha(BRAND_BLUE, 0.1)}`,
          boxShadow: darkMode
              ? '0 4px 14px rgba(0, 0, 0, 0.28)'
              : `0 4px 14px ${alpha(BRAND_BLUE, 0.06)}`,
          transition: 'box-shadow 0.2s ease, border-color 0.2s ease',
          '&:hover': {
            borderColor: darkMode ? '#38bdf8' : alpha(BRAND_BLUE, 0.2),
            boxShadow: darkMode
                ? '0 6px 18px rgba(0, 0, 0, 0.38)'
                : `0 6px 18px ${alpha(BRAND_BLUE, 0.1)}`,
          },
        }}
      >
        <Logo
          href="/dashboard"
          showProBadge={isPro}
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
              filter: darkMode
                ? 'brightness(0) invert(1)'
                : `drop-shadow(0 2px 4px ${alpha(BRAND_BLUE, 0.15)})`,
            },
            '& .mule-logo-title': {
              fontSize: '1.2rem',
              letterSpacing: '-0.025em',
              ...(darkMode ? { color: '#f8fafc' } : {}),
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
          <Stack spacing={hasGroups ? 2 : 0}>
            {groupedSections.map((section) => (
              <Box key={section.name || 'default'}>
                {hasGroups && section.name && (
                  <Typography
                    variant="caption"
                    sx={{
                      display: 'block',
                      px: 1.5,
                      mb: 0.75,
                      fontWeight: 800,
                      fontSize: '0.66rem',
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: darkMode ? '#64748b' : '#94a3b8',
                    }}
                  >
                    {section.name}
                  </Typography>
                )}

                <Box
                  component="ul"
                  sx={{
                    gap: 0.5,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {section.items.map((item) => {
                    const isActived =
                      item.path === pathname ||
                      (item.path === '/dashboard' &&
                        (pathname.startsWith('/dashboard') || achievementsFrom === 'dashboard')) ||
                      (item.path === '/openings' && pathname.startsWith('/openings')) ||
                      (item.path === '/middlegame' && pathname.startsWith('/middlegame')) ||
                      (item.path === '/endgame' && pathname.startsWith('/endgame')) ||
                      (item.path === '/foundations' && pathname.startsWith('/foundations')) ||
                      (item.path === '/puzzles' && pathname.startsWith('/puzzles')) ||
                      (item.path === '/user' && pathname.startsWith('/user')) ||
                      (item.path === '/admin/orders' && pathname.startsWith('/admin/orders')) ||
                      (item.path === '/admin/openings' && pathname.startsWith('/admin/openings')) ||
                      (item.path === '/admin/middlegame' && pathname.startsWith('/admin/middlegame')) ||
                      (item.path === '/admin/endgame' && pathname.startsWith('/admin/endgame')) ||
                      (item.path === '/admin/puzzles' && pathname.startsWith('/admin/puzzles')) ||
                      (item.path === '/admin/users' &&
                        (pathname.startsWith('/admin/users') ||
                          pathname.startsWith('/admin/pro-users') ||
                          pathname.startsWith('/admin/free-users') ||
                          (isMemberAchievements && achievementsFrom !== 'dashboard'))) ||
                      (item.path === '/admin/managers' && pathname.startsWith('/admin/managers')) ||
                      (item.path === '/account/profile' && pathname.startsWith('/account/'));

                    return (
                      <ListItem disableGutters disablePadding key={item.path}>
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
                            color: isActived
                              ? darkMode
                                ? '#38bdf8'
                                : BRAND_BLUE
                              : darkMode
                                ? '#94a3b8'
                                : 'text.secondary',
                            minHeight: 44,
                            border: '1px solid transparent',
                            transition: 'background-color 0.2s ease, box-shadow 0.2s ease',
                            ...(isActived
                              ? {
                                  bgcolor: darkMode ? '#1a2b34' : '#ffffff',
                                  borderColor: darkMode
                                    ? alpha('#38bdf8', 0.35)
                                    : alpha(BRAND_BLUE, 0.12),
                                  boxShadow: darkMode
                                    ? '0 2px 10px rgba(0, 0, 0, 0.3)'
                                    : `0 2px 8px ${alpha(BRAND_BLUE, 0.08)}`,
                                  '&:hover': {
                                    bgcolor: darkMode ? '#1f333e' : '#ffffff',
                                  },
                                }
                              : {
                                  '&:hover': {
                                    bgcolor: darkMode
                                      ? alpha('#ffffff', 0.05)
                                      : alpha(BRAND_BLUE, 0.06),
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
            ))}
          </Stack>
        </Box>
      </Scrollbar>

      {slots?.bottomArea}
    </>
  );
}
