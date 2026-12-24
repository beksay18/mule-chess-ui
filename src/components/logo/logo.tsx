import type { LinkProps } from '@mui/material/Link';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import { styled } from '@mui/material/styles';
import { mergeClasses } from 'minimal-shared/utils';

import { RouterLink } from 'src/routes/components';
import { logoClasses } from './classes';

const LOGO_SRC = '/assets/images/mule-chess-logo.png';

export type LogoProps = LinkProps & {
    isSingle?: boolean;
    disabled?: boolean;
};

export function Logo({
    sx,
    href = '/',
    disabled,
    className,
    isSingle = true,
    ...other
}: LogoProps) {
    return (
        <LogoRoot
            component={RouterLink}
            href={href}
            aria-label="Mule Chess home"
            underline="none"
            className={mergeClasses([logoClasses.root, className])}
            sx={[
                {
                    width: 'auto',
                    ...(disabled && { pointerEvents: 'none', opacity: 0.5 }),
                },
                ...(Array.isArray(sx) ? sx : [sx]),
            ]}
            {...other}
        >
            <Box
                component="img"
                src={LOGO_SRC}
                alt=""
                className="mule-logo-img"
                sx={{
                    height: isSingle ? 38 : 46,
                    width: 'auto',
                    objectFit: 'contain',
                    display: 'block',
                    '[data-color-scheme="dark"] &': {
                        filter: 'brightness(0) invert(1)',
                    },
                }}
            />
            <Box
                component="span"
                sx={{
                    ml: 1.25,
                    display: 'inline-flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                }}
            >
                <Box
                    component="span"
                    className="mule-logo-title"
                    sx={{
                        color: '#0f294a',
                        fontWeight: 800,
                        fontSize: isSingle ? '1.1rem' : '1.2rem',
                        letterSpacing: '-0.03em',
                        lineHeight: 1.05,
                        whiteSpace: 'nowrap',
                        '[data-color-scheme="dark"] &': {
                            color: '#f8fafc',
                        },
                    }}
                >
                    Mule Chess
                </Box>
                <Box
                    component="small"
                    className="mule-logo-beta"
                    sx={{
                        mt: '2px',
                        color: '#64748b',
                        fontSize: '7px',
                        fontWeight: 700,
                        letterSpacing: '0.14em',
                        lineHeight: 1,
                        textTransform: 'uppercase',
                        whiteSpace: 'nowrap',
                        '[data-color-scheme="dark"] &': {
                            color: '#94a3b8',
                        },
                    }}
                >
                    Beta
                </Box>
            </Box>
        </LogoRoot>
    );
}

const LogoRoot = styled(Link)({
    flexShrink: 0,
    display: 'inline-flex',
    alignItems: 'center',
    textDecoration: 'none',
    transition: 'opacity 0.2s ease',
    '&:hover': {
        opacity: 0.88,
    },
});
