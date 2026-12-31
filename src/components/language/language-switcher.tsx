import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import { alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import LanguageRoundedIcon from '@mui/icons-material/LanguageRounded';

import { useAppLanguage, type AppLanguage } from 'src/utils/i18n';

const BRAND_BLUE = '#175195';

type LanguageSwitcherProps = {
    variant?: 'compact' | 'card';
    onDarkSurface?: boolean;
};

export function LanguageSwitcher({
    variant = 'compact',
    onDarkSurface = false,
}: LanguageSwitcherProps) {
    const { lang, setLanguage, pick } = useAppLanguage();

    if (variant === 'card') {
        const options: Array<{ code: AppLanguage; label: string }> = [
            { code: 'en', label: 'English' },
            { code: 'es', label: 'Español' },
        ];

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
                            {pick('Language', 'Idioma')}
                        </Typography>
                    </Stack>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                        {lang === 'es' ? 'Español' : 'English'}
                    </Typography>
                </Stack>

                <Stack
                    direction="row"
                    spacing={0.75}
                    sx={{
                        p: 0.5,
                        borderRadius: 2.25,
                        bgcolor: 'background.neutral',
                        border: '1px solid var(--palette-divider)',
                    }}
                >
                    {options.map((opt) => {
                        const active = lang === opt.code;
                        return (
                            <Button
                                key={opt.code}
                                fullWidth
                                size="small"
                                onClick={() => setLanguage(opt.code)}
                                sx={{
                                    py: 0.85,
                                    borderRadius: 1.75,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    fontSize: '0.8rem',
                                    bgcolor: active ? 'background.paper' : 'transparent',
                                    color: active ? 'text.primary' : 'text.secondary',
                                    boxShadow: active
                                        ? '0 2px 8px rgba(15, 23, 42, 0.08)'
                                        : 'none',
                                    '&:hover': {
                                        bgcolor: active
                                            ? 'background.paper'
                                            : alpha(BRAND_BLUE, 0.06),
                                    },
                                }}
                            >
                                {opt.label}
                            </Button>
                        );
                    })}
                </Stack>

                <Typography
                    variant="caption"
                    sx={{ color: 'text.secondary', display: 'block', mt: 1.25, lineHeight: 1.45 }}
                >
                    {pick(
                        'Applies across public pages and your Player View. Your preference is saved to your account.',
                        'Se aplica en las páginas públicas y en tu Vista de Jugador. Tu preferencia se guarda en tu cuenta.'
                    )}
                </Typography>
            </Paper>
        );
    }

    return (
        <Box
            role="group"
            aria-label={pick('Language selector', 'Selector de idioma')}
            sx={{
                display: 'inline-flex',
                alignItems: 'center',
                p: 0.35,
                borderRadius: 2,
                bgcolor: onDarkSurface ? alpha('#ffffff', 0.12) : '#f1f5f9',
                border: onDarkSurface
                    ? `1px solid ${alpha('#ffffff', 0.2)}`
                    : '1px solid #e2e8f0',
            }}
        >
            {(['en', 'es'] as const).map((code) => {
                const active = lang === code;
                return (
                    <Box
                        key={code}
                        component="button"
                        type="button"
                        onClick={() => setLanguage(code)}
                        sx={{
                            border: 'none',
                            cursor: 'pointer',
                            px: 1,
                            py: 0.4,
                            borderRadius: 1.5,
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            letterSpacing: '0.03em',
                            bgcolor: active
                                ? onDarkSurface
                                    ? '#ffffff'
                                    : BRAND_BLUE
                                : 'transparent',
                            color: active
                                ? onDarkSurface
                                    ? '#0f172a'
                                    : '#ffffff'
                                : onDarkSurface
                                  ? alpha('#ffffff', 0.85)
                                  : '#475569',
                            transition: 'all 140ms ease',
                            '&:hover': {
                                color: active
                                    ? onDarkSurface
                                        ? '#0f172a'
                                        : '#ffffff'
                                    : onDarkSurface
                                      ? '#ffffff'
                                      : '#0f172a',
                            },
                        }}
                    >
                        {code.toUpperCase()}
                    </Box>
                );
            })}
        </Box>
    );
}
