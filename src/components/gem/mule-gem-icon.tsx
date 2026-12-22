import type { Theme, SxProps } from '@mui/material/styles';

import Box from '@mui/material/Box';

export const MULE_GEM_SRC = '/assets/images/mule-chess-gem.png';

type MuleGemIconProps = {
    size?: number | string;
    dimmed?: boolean;
    className?: string;
    sx?: SxProps<Theme>;
};

export function MuleGemIcon({
    size = 20,
    dimmed = false,
    className,
    sx,
}: MuleGemIconProps) {
    return (
        <Box
            component="img"
            src={MULE_GEM_SRC}
            alt="Mule Chess Gem"
            draggable={false}
            className={className}
            sx={[
                {
                    width: size,
                    height: size,
                    objectFit: 'contain',
                    display: 'inline-block',
                    flexShrink: 0,
                    userSelect: 'none',
                    filter: dimmed
                        ? 'grayscale(1) opacity(0.32)'
                        : 'drop-shadow(0 1px 2px rgba(15, 23, 42, 0.24)) saturate(1.14) contrast(1.06)',
                },
                ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
            ]}
        />
    );
}
