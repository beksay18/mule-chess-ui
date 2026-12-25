import Box from '@mui/material/Box';
import { alpha, keyframes } from '@mui/material/styles';

const BRAND_BLUE = '#175195';

const gentleFloat = keyframes`
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-3px); }
`;

type MuleMentorMascotProps = {
    /** 'full' renders a prominent emblem; 'avatar' renders a compact badge */
    variant?: 'full' | 'avatar';
    /** Preserved for caller compatibility */
    facing?: 'left' | 'right';
    /** Preserved for caller compatibility */
    pointStep?: number | null;
    /** Preserved for caller compatibility */
    greetKey?: string | number;
    width?: number | string | { xs?: number | string; sm?: number | string };
    height?: number | string | { xs?: number | string; sm?: number | string };
};

export function MuleMentorMascot({
    variant = 'full',
    width,
}: MuleMentorMascotProps) {
    const isAvatar = variant === 'avatar';
    const size = width ?? (isAvatar ? 48 : { xs: 96, sm: 112 });

    return (
        <Box
            role="img"
            aria-label="Mule Chess"
            sx={{
                position: 'relative',
                width: size,
                height: size,
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                userSelect: 'none',
                bgcolor: '#ffffff',
                border: isAvatar
                    ? `2px solid ${alpha(BRAND_BLUE, 0.2)}`
                    : `2.5px solid ${alpha(BRAND_BLUE, 0.28)}`,
                boxShadow: isAvatar
                    ? '0 3px 10px -2px rgba(15, 23, 42, 0.14)'
                    : `0 5px 0 ${alpha(BRAND_BLUE, 0.18)}, 0 12px 24px -6px rgba(15, 23, 42, 0.24)`,
                animation: isAvatar ? 'none' : `${gentleFloat} 4s ease-in-out infinite`,
                '[data-color-scheme="dark"] &': {
                    bgcolor: '#1d2f3a',
                    borderColor: alpha('#38bdf8', isAvatar ? 0.32 : 0.42),
                    boxShadow: isAvatar
                        ? '0 3px 10px rgba(0, 0, 0, 0.35)'
                        : '0 5px 0 #0f1b22, 0 12px 24px rgba(0, 0, 0, 0.45)',
                },
                '@media (prefers-reduced-motion: reduce)': {
                    animation: 'none !important',
                },
            }}
        >
            <Box
                component="img"
                src="/assets/images/mule-chess-logo.png"
                alt="Mule Chess"
                sx={{
                    width: '64%',
                    height: '64%',
                    objectFit: 'contain',
                    display: 'block',
                    '[data-color-scheme="dark"] &': {
                        filter: 'brightness(0) invert(1)',
                    },
                }}
            />
        </Box>
    );
}
