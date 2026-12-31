import { useMemo } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import GavelRoundedIcon from '@mui/icons-material/GavelRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';

import { SessionStorage } from 'src/api';
import { LanguageSwitcher } from 'src/components/language/language-switcher';
import { Logo } from 'src/components/logo';
import { RouterLink } from 'src/routes/components';
import { useRouter } from 'src/routes/hooks';
import { useTranslation } from 'src/assets/languages/useTranslation';

const BRAND_BLUE = '#175195';
const DEEP_NAVY = '#0b1e38';
const MID_NAVY = '#102a4c';

type LegalSectionMeta = {
    id: string;
    paragraphCount: number;
    bulletCount?: number;
};

type LegalSection = {
    id: string;
    heading: string;
    paragraphs: string[];
    bullets?: string[];
};

const PRIVACY_META: LegalSectionMeta[] = [
    { id: 'overview', paragraphCount: 2 },
    { id: 'data-collected', paragraphCount: 1, bulletCount: 5 },
    { id: 'how-we-use', paragraphCount: 1, bulletCount: 5 },
    { id: 'third-parties', paragraphCount: 2 },
    { id: 'storage-security', paragraphCount: 2 },
    { id: 'your-rights', paragraphCount: 2 },
    { id: 'updates', paragraphCount: 1 },
];

const TERMS_META: LegalSectionMeta[] = [
    { id: 'acceptance', paragraphCount: 1 },
    { id: 'accounts', paragraphCount: 2 },
    { id: 'subscriptions', paragraphCount: 1, bulletCount: 3 },
    { id: 'acceptable-use', paragraphCount: 1, bulletCount: 4 },
    { id: 'intellectual-property', paragraphCount: 2 },
    { id: 'disclaimers', paragraphCount: 2 },
    { id: 'contact', paragraphCount: 2 },
];

type LegalDocumentViewProps = {
    kind: 'privacy' | 'terms';
};

export function LegalDocumentView({ kind }: LegalDocumentViewProps) {
    const router = useRouter();
    const { t } = useTranslation();
    const isLoggedIn = useMemo(() => {
        const token = SessionStorage.getJSONValue('access-token');
        return Boolean(token?.['access-token']);
    }, []);

    const isPrivacy = kind === 'privacy';
    const title = isPrivacy
        ? t('legal.privacyPolicy')
        : t('legal.termsOfService');
    const subtitle = isPrivacy
        ? t('legal.howMuleChessCollectsUses')
        : t('legal.theRulesSubscriptionTermsAnd');
    const sections: LegalSection[] = useMemo(() => {
        const meta = isPrivacy ? PRIVACY_META : TERMS_META;
        return meta.map((sec) => ({
            id: sec.id,
            heading: t(`legal.${kind}.${sec.id}.heading`),
            paragraphs: Array.from({ length: sec.paragraphCount }, (_, idx) =>
                t(`legal.${kind}.${sec.id}.p.${idx}`)
            ),
            bullets: sec.bulletCount
                ? Array.from({ length: sec.bulletCount }, (_, idx) =>
                      t(`legal.${kind}.${sec.id}.b.${idx}`)
                  )
                : undefined,
        }));
    }, [isPrivacy, kind, t]);

    return (
        <Box sx={{ bgcolor: '#f8fafc', minHeight: '100vh', color: '#0f172a' }}>
            {/* Sticky Top Navbar */}
            <Box
                component="header"
                sx={{
                    position: 'sticky',
                    top: 0,
                    zIndex: 1100,
                    bgcolor: alpha('#ffffff', 0.92),
                    backdropFilter: 'blur(12px)',
                    borderBottom: '1px solid #e5e9f0',
                }}
            >
                <Container maxWidth="lg">
                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        sx={{ height: 68 }}
                    >
                        <Logo href="/" />

                        <Stack direction="row" spacing={1} alignItems="center">
                            <LanguageSwitcher variant="compact" />
                            <Button
                                size="small"
                                startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 16 }} />}
                                onClick={() => router.push('/')}
                                sx={{
                                    px: 1.5,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    color: '#475569',
                                }}
                            >
                                {t('legal.home')}
                            </Button>
                            <Button
                                size="small"
                                variant="contained"
                                endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
                                onClick={() => router.push(isLoggedIn ? '/dashboard' : '/sign-up')}
                                sx={{
                                    px: 2,
                                    py: 0.75,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    bgcolor: BRAND_BLUE,
                                    '&:hover': { bgcolor: '#124578' },
                                }}
                            >
                                {isLoggedIn
                                    ? t('legal.dashboard')
                                    : t('legal.startFree')}
                            </Button>
                        </Stack>
                    </Stack>
                </Container>
            </Box>

            {/* Editorial Navy Hero Banner */}
            <Box
                sx={{
                    background: `linear-gradient(135deg, ${DEEP_NAVY} 0%, ${MID_NAVY} 55%, ${BRAND_BLUE} 100%)`,
                    color: '#ffffff',
                    py: { xs: 5, md: 6.5 },
                }}
            >
                <Container maxWidth="md">
                    <Stack direction="row" spacing={1} alignItems="center" mb={1.75}>
                        <Chip
                            size="small"
                            icon={
                                isPrivacy ? (
                                    <ShieldOutlinedIcon
                                        sx={{ fontSize: '15px !important', color: '#34d399 !important' }}
                                    />
                                ) : (
                                    <GavelRoundedIcon
                                        sx={{ fontSize: '15px !important', color: '#fbbf24 !important' }}
                                    />
                                )
                            }
                            label={t('legal.effectiveDate')}
                            sx={{
                                height: 26,
                                fontWeight: 800,
                                fontSize: '0.72rem',
                                bgcolor: alpha('#ffffff', 0.14),
                                color: '#ffffff',
                                border: `1px solid ${alpha('#ffffff', 0.2)}`,
                            }}
                        />
                    </Stack>

                    <Typography
                        variant="h2"
                        sx={{
                            fontWeight: 900,
                            letterSpacing: '-0.03em',
                            fontSize: { xs: '2rem', md: '2.65rem' },
                            mb: 1,
                        }}
                    >
                        {title}
                    </Typography>
                    <Typography variant="body1" sx={{ color: alpha('#ffffff', 0.84), maxWidth: 620 }}>
                        {subtitle}
                    </Typography>

                    {/* Quick Document Switcher */}
                    <Stack direction="row" spacing={1} mt={3}>
                        <Button
                            component={RouterLink}
                            href="/privacy"
                            size="small"
                            sx={{
                                px: 2,
                                py: 0.7,
                                borderRadius: 2,
                                textTransform: 'none',
                                fontWeight: 800,
                                bgcolor: isPrivacy ? '#ffffff' : alpha('#ffffff', 0.12),
                                color: isPrivacy ? DEEP_NAVY : '#ffffff',
                                '&:hover': {
                                    bgcolor: isPrivacy ? '#f8fafc' : alpha('#ffffff', 0.2),
                                },
                            }}
                        >
                            {t('legal.privacyPolicy')}
                        </Button>
                        <Button
                            component={RouterLink}
                            href="/terms"
                            size="small"
                            sx={{
                                px: 2,
                                py: 0.7,
                                borderRadius: 2,
                                textTransform: 'none',
                                fontWeight: 800,
                                bgcolor: !isPrivacy ? '#ffffff' : alpha('#ffffff', 0.12),
                                color: !isPrivacy ? DEEP_NAVY : '#ffffff',
                                '&:hover': {
                                    bgcolor: !isPrivacy ? '#f8fafc' : alpha('#ffffff', 0.2),
                                },
                            }}
                        >
                            {t('legal.termsOfService')}
                        </Button>
                    </Stack>
                </Container>
            </Box>

            {/* Legal Document Body */}
            <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
                <Paper
                    elevation={0}
                    sx={{
                        p: { xs: 3, sm: 4.5 },
                        borderRadius: 3.5,
                        bgcolor: '#ffffff',
                        border: '1px solid #e5e9f0',
                        boxShadow: '0 8px 28px -12px rgba(15, 23, 42, 0.06)',
                    }}
                >
                    <Stack spacing={4} divider={<Divider sx={{ borderColor: '#f1f5f9' }} />}>
                        {sections.map((sec) => (
                            <Box key={sec.id} id={sec.id}>
                                <Typography
                                    variant="h6"
                                    sx={{ fontWeight: 800, color: '#0f172a', mb: 1.25 }}
                                >
                                    {sec.heading}
                                </Typography>
                                <Stack spacing={1.25}>
                                    {sec.paragraphs.map((p, idx) => (
                                        <Typography
                                            key={idx}
                                            variant="body2"
                                            sx={{
                                                color: '#475569',
                                                lineHeight: 1.75,
                                                fontSize: '0.94rem',
                                            }}
                                        >
                                            {p}
                                        </Typography>
                                    ))}
                                    {sec.bullets && (
                                        <Box
                                            component="ul"
                                            sx={{
                                                m: 0,
                                                pl: 2.5,
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 0.85,
                                            }}
                                        >
                                            {sec.bullets.map((b) => (
                                                <Typography
                                                    key={b}
                                                    component="li"
                                                    variant="body2"
                                                    sx={{
                                                        color: '#334155',
                                                        lineHeight: 1.65,
                                                        fontSize: '0.92rem',
                                                    }}
                                                >
                                                    {b}
                                                </Typography>
                                            ))}
                                        </Box>
                                    )}
                                </Stack>
                            </Box>
                        ))}
                    </Stack>
                </Paper>
            </Container>

            {/* Footer */}
            <Box component="footer" sx={{ borderTop: '1px solid #e5e9f0', bgcolor: '#ffffff', py: 3.5 }}>
                <Container maxWidth="md">
                    <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={2}
                    >
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                            © {new Date().getFullYear()} Mule Chess ·{' '}
                            {t('legal.allRightsReserved')}
                        </Typography>
                        <Stack direction="row" spacing={2.5}>
                            <Link
                                component={RouterLink}
                                href="/privacy"
                                underline="hover"
                                sx={{
                                    fontSize: '0.78rem',
                                    fontWeight: isPrivacy ? 800 : 600,
                                    color: isPrivacy ? BRAND_BLUE : '#64748b',
                                }}
                            >
                                {t('legal.privacyPolicy')}
                            </Link>
                            <Link
                                component={RouterLink}
                                href="/terms"
                                underline="hover"
                                sx={{
                                    fontSize: '0.78rem',
                                    fontWeight: !isPrivacy ? 800 : 600,
                                    color: !isPrivacy ? BRAND_BLUE : '#64748b',
                                }}
                            >
                                {t('legal.termsOfService')}
                            </Link>
                        </Stack>
                    </Stack>
                </Container>
            </Box>
        </Box>
    );
}
