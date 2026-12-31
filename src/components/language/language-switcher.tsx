import { useState, type MouseEvent } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import LanguageRoundedIcon from '@mui/icons-material/LanguageRounded';

import { useAppLanguage, type AppLanguage } from 'src/utils/i18n';

const BRAND_BLUE = '#175195';

type LanguageOption = {
    code: AppLanguage;
    label: string;
};

const LANGUAGE_OPTIONS: LanguageOption[] = [
    { code: 'en', label: 'English' },
    { code: 'es', label: 'Español' },
    { code: 'pt', label: 'Português' },
];

function FlagIcon({ code, width = 20, height = 14 }: { code: AppLanguage; width?: number; height?: number }) {
    if (code === 'en') {
        // USA Flag
        return (
            <Box
                component="svg"
                viewBox="0 0 28 20"
                aria-hidden="true"
                sx={{
                    width,
                    height,
                    borderRadius: '3px',
                    flexShrink: 0,
                    display: 'block',
                    boxShadow: '0 0 0 1px rgba(15, 23, 42, 0.14)',
                }}
            >
                <rect width="28" height="20" fill="#ffffff" />
                <rect y="0" width="28" height="1.54" fill="#b22234" />
                <rect y="3.08" width="28" height="1.54" fill="#b22234" />
                <rect y="6.15" width="28" height="1.54" fill="#b22234" />
                <rect y="9.23" width="28" height="1.54" fill="#b22234" />
                <rect y="12.31" width="28" height="1.54" fill="#b22234" />
                <rect y="15.38" width="28" height="1.54" fill="#b22234" />
                <rect y="18.46" width="28" height="1.54" fill="#b22234" />
                <rect width="12.5" height="10.77" fill="#3c3b6e" />
                <g fill="#ffffff">
                    <circle cx="2.2" cy="2.1" r="0.65" />
                    <circle cx="4.8" cy="2.1" r="0.65" />
                    <circle cx="7.4" cy="2.1" r="0.65" />
                    <circle cx="10.0" cy="2.1" r="0.65" />
                    <circle cx="3.5" cy="4.0" r="0.65" />
                    <circle cx="6.1" cy="4.0" r="0.65" />
                    <circle cx="8.7" cy="4.0" r="0.65" />
                    <circle cx="2.2" cy="5.9" r="0.65" />
                    <circle cx="4.8" cy="5.9" r="0.65" />
                    <circle cx="7.4" cy="5.9" r="0.65" />
                    <circle cx="10.0" cy="5.9" r="0.65" />
                    <circle cx="3.5" cy="7.8" r="0.65" />
                    <circle cx="6.1" cy="7.8" r="0.65" />
                    <circle cx="8.7" cy="7.8" r="0.65" />
                    <circle cx="2.2" cy="9.4" r="0.65" />
                    <circle cx="4.8" cy="9.4" r="0.65" />
                    <circle cx="7.4" cy="9.4" r="0.65" />
                    <circle cx="10.0" cy="9.4" r="0.65" />
                </g>
            </Box>
        );
    }

    if (code === 'es') {
        // Spain Flag
        return (
            <Box
                component="svg"
                viewBox="0 0 28 20"
                aria-hidden="true"
                sx={{
                    width,
                    height,
                    borderRadius: '3px',
                    flexShrink: 0,
                    display: 'block',
                    boxShadow: '0 0 0 1px rgba(15, 23, 42, 0.14)',
                }}
            >
                <rect width="28" height="20" fill="#aa151b" />
                <rect y="5" width="28" height="10" fill="#f1bf00" />
                {/* Simplified Spanish coat of arms */}
                <rect x="6.5" y="7.4" width="3.6" height="4.8" rx="1.2" fill="#aa151b" />
                <rect x="7.4" y="8.2" width="1.8" height="2.4" rx="0.4" fill="#f1bf00" />
                <rect x="6.8" y="6.4" width="3.0" height="0.9" rx="0.3" fill="#aa151b" />
                <rect x="5.4" y="7.8" width="0.8" height="4.2" fill="#b45309" />
                <rect x="10.4" y="7.8" width="0.8" height="4.2" fill="#b45309" />
            </Box>
        );
    }

    // Portugal Flag
    return (
        <Box
            component="svg"
            viewBox="0 0 28 20"
            aria-hidden="true"
            sx={{
                width,
                height,
                borderRadius: '3px',
                flexShrink: 0,
                display: 'block',
                boxShadow: '0 0 0 1px rgba(15, 23, 42, 0.14)',
            }}
        >
            <rect width="11.2" height="20" fill="#006600" />
            <rect x="11.2" width="16.8" height="20" fill="#ff0000" />
            {/* Golden armillary sphere + Portuguese shield */}
            <circle cx="11.2" cy="10" r="4.1" fill="#ffcc00" />
            <path
                d="M9.1 7.6h4.2v2.9c0 1.4-0.95 2.4-2.1 2.7-1.15-0.3-2.1-1.3-2.1-2.7V7.6z"
                fill="#da291c"
            />
            <path
                d="M9.9 8.4h2.6v1.9c0 0.85-0.55 1.45-1.3 1.65-0.75-0.2-1.3-0.8-1.3-1.65V8.4z"
                fill="#ffffff"
            />
            <circle cx="11.2" cy="9.9" r="0.5" fill="#003399" />
        </Box>
    );
}

type LanguageSwitcherProps = {
    variant?: 'compact' | 'card';
    onDarkSurface?: boolean;
};

export function LanguageSwitcher({
    variant = 'compact',
    onDarkSurface = false,
}: LanguageSwitcherProps) {
    const { lang, setLanguage, pick } = useAppLanguage();
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
    const open = Boolean(anchorEl);

    const activeOption =
        LANGUAGE_OPTIONS.find((opt) => opt.code === lang) ?? LANGUAGE_OPTIONS[0];

    const handleOpen = (event: MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleSelect = (code: AppLanguage) => {
        setLanguage(code);
        handleClose();
    };

    const renderMenu = (matchTriggerWidth = false) => (
        <Menu
            anchorEl={anchorEl}
            open={open}
            onClose={handleClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            slotProps={{
                paper: {
                    elevation: 0,
                    sx: {
                        mt: 0.75,
                        minWidth: matchTriggerWidth && anchorEl ? anchorEl.offsetWidth : 168,
                        borderRadius: 2.5,
                        border: '1px solid var(--palette-divider)',
                        boxShadow: '0 14px 32px -10px rgba(15, 23, 42, 0.22)',
                        p: 0.5,
                    },
                },
            }}
        >
            {LANGUAGE_OPTIONS.map((opt) => {
                const selected = opt.code === lang;
                return (
                    <MenuItem
                        key={opt.code}
                        selected={selected}
                        onClick={() => handleSelect(opt.code)}
                        sx={{
                            borderRadius: 1.75,
                            px: 1.25,
                            py: 0.9,
                            gap: 1.25,
                            justifyContent: 'space-between',
                            '&.Mui-selected': {
                                bgcolor: alpha(BRAND_BLUE, 0.1),
                                '&:hover': { bgcolor: alpha(BRAND_BLUE, 0.14) },
                            },
                        }}
                    >
                        <Stack direction="row" alignItems="center" spacing={1.25}>
                            <FlagIcon code={opt.code} width={22} height={15} />
                            <Typography
                                variant="body2"
                                sx={{
                                    fontWeight: selected ? 800 : 600,
                                    color: selected ? BRAND_BLUE : 'text.primary',
                                }}
                            >
                                {opt.label}
                            </Typography>
                        </Stack>
                        {selected && (
                            <CheckRoundedIcon sx={{ fontSize: 17, color: BRAND_BLUE }} />
                        )}
                    </MenuItem>
                );
            })}
        </Menu>
    );

    if (variant === 'card') {
        return (
            <Paper
                elevation={0}
                sx={{
                    p: 2.5,
                    borderRadius: 3.5,
                    bgcolor: 'background.paper',
                    border: '1px solid var(--palette-divider)',
                    boxShadow: '0 6px 24px -8px rgba(15, 23, 42, 0.05)',
                }}
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    mb={1.5}
                >
                    <Stack direction="row" alignItems="center" spacing={0.75}>
                        <LanguageRoundedIcon sx={{ fontSize: 18, color: BRAND_BLUE }} />
                        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                            {pick('Language', 'Idioma', 'Idioma')}
                        </Typography>
                    </Stack>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                        {activeOption.label}
                    </Typography>
                </Stack>

                <Button
                    fullWidth
                    variant="outlined"
                    onClick={handleOpen}
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-label={pick('Language selector', 'Selector de idioma', 'Seletor de idioma')}
                    endIcon={
                        <KeyboardArrowDownRoundedIcon
                            sx={{
                                fontSize: 20,
                                color: 'text.secondary',
                                transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                                transition: 'transform 160ms ease',
                            }}
                        />
                    }
                    sx={{
                        justifyContent: 'space-between',
                        px: 1.75,
                        py: 1.1,
                        borderRadius: 2.25,
                        textTransform: 'none',
                        bgcolor: 'background.neutral',
                        borderColor: open ? BRAND_BLUE : 'var(--palette-divider)',
                        color: 'text.primary',
                        fontWeight: 700,
                        '&:hover': {
                            borderColor: BRAND_BLUE,
                            bgcolor: alpha(BRAND_BLUE, 0.04),
                        },
                    }}
                >
                    <Stack direction="row" alignItems="center" spacing={1.25}>
                        <FlagIcon code={activeOption.code} width={22} height={15} />
                        <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                            {activeOption.label}
                        </Typography>
                    </Stack>
                </Button>

                {renderMenu(true)}

                <Typography
                    variant="caption"
                    sx={{ color: 'text.secondary', display: 'block', mt: 1.25, lineHeight: 1.45 }}
                >
                    {pick(
                        'Applies across public pages and your Player View. Your preference is saved to your account.',
                        'Se aplica en las páginas públicas y en tu Vista de Jugador. Tu preferencia se guarda en tu cuenta.',
                        'Aplica-se às páginas públicas e à sua Visão do Jogador. Sua preferência é salva na sua conta.'
                    )}
                </Typography>
            </Paper>
        );
    }

    return (
        <>
            <Box
                component="button"
                type="button"
                onClick={handleOpen}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={pick('Language selector', 'Selector de idioma', 'Seletor de idioma')}
                sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.85,
                    pl: 1.25,
                    pr: 0.85,
                    py: 0.55,
                    borderRadius: 999,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    bgcolor: onDarkSurface ? alpha('#ffffff', 0.14) : '#ffffff',
                    color: onDarkSurface ? '#ffffff' : '#0f172a',
                    border: onDarkSurface
                        ? `1px solid ${alpha('#ffffff', open ? 0.55 : 0.25)}`
                        : `1px solid ${open ? BRAND_BLUE : '#e2e8f0'}`,
                    boxShadow: onDarkSurface
                        ? 'none'
                        : '0 1px 3px rgba(15, 23, 42, 0.06)',
                    transition: 'all 140ms ease',
                    '&:hover': {
                        borderColor: onDarkSurface ? alpha('#ffffff', 0.5) : BRAND_BLUE,
                        bgcolor: onDarkSurface
                            ? alpha('#ffffff', 0.2)
                            : alpha(BRAND_BLUE, 0.04),
                    },
                }}
            >
                <FlagIcon code={activeOption.code} width={20} height={14} />
                <Typography
                    component="span"
                    sx={{
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        lineHeight: 1,
                    }}
                >
                    {activeOption.label}
                </Typography>
                <KeyboardArrowDownRoundedIcon
                    sx={{
                        fontSize: 16,
                        opacity: 0.8,
                        transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 160ms ease',
                    }}
                />
            </Box>
            {renderMenu(false)}
        </>
    );
}
