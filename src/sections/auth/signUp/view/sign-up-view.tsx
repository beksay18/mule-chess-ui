import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoGraphRoundedIcon from '@mui/icons-material/AutoGraphRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';

import { MiniChessBoard } from 'src/components/chess-board';
import { Logo } from 'src/components/logo';
import { RouterLink } from 'src/routes/components';
import { useRouter } from 'src/routes/hooks';
import { signUp } from '../../../../api/auth';
import { SignUpForm } from '../sign-up-form';

const BRAND_BLUE = '#175195';
const DEEP_NAVY = '#0b1e38';
const SUCCESS_GREEN = '#059669';
const SAMPLE_OPENING_FEN = 'rnbqk2r/pppp1ppp/5n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';

const HIGHLIGHTS = [
    {
        icon: <AutoGraphRoundedIcon sx={{ fontSize: 18, color: '#38bdf8' }} />,
        title: 'Instant Chess.com & Lichess Sync',
        desc: 'Connect your Chess.com or Lichess.org username once for automatic game, phase, and weakness diagnostics.',
    },
    {
        icon: <MenuBookOutlinedIcon sx={{ fontSize: 18, color: '#fbbf24' }} />,
        title: 'Openings, Middlegame & Endgame',
        desc: 'Track White & Black win rates and climb 10 personalized mastery tiers in every phase.',
    },
    {
        icon: <SchoolOutlinedIcon sx={{ fontSize: 18, color: '#34d399' }} />,
        title: 'Learn Chess & Rated Puzzles',
        desc: 'Sharpen your board vision with 85 interactive stages, rated tactical puzzles, and daily streaks.',
    },
];

export function SignUpView() {
    const router = useRouter();
    const [errorMessage, setErrorMessage] = useState('');
    const [createdEmail, setCreatedEmail] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSignUp = async (form: {
        firstName: string;
        lastName: string;
        phoneNumber: string;
        username: string;
        password: string;
        chessComUsername?: string;
        lichessUsername?: string;
    }) => {
        setErrorMessage('');
        setIsSubmitting(true);
        try {
            await signUp(form);
            setCreatedEmail(form.username);
        } catch (error: unknown) {
            const apiMessage =
                error && typeof error === 'object' && 'response' in error
                    ? (error as { response?: { data?: { message?: string } } }).response?.data
                          ?.message
                    : undefined;
            setErrorMessage(apiMessage || 'Sign-up failed. Please try again.');
            console.error('Sign-up failed:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Box
            sx={{
                minHeight: '100dvh',
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', lg: 'minmax(440px, 47%) 1fr' },
                bgcolor: '#f8fafc',
            }}
        >
            {/* LEFT BRAND & PRODUCT SHOWCASE PANEL (Desktop) */}
            <Box
                sx={{
                    display: { xs: 'none', lg: 'flex' },
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                    overflow: 'hidden',
                    p: { lg: 5, xl: 6.5 },
                    background: `linear-gradient(155deg, ${DEEP_NAVY} 0%, #123361 52%, ${BRAND_BLUE} 100%)`,
                    color: '#ffffff',
                }}
            >
                {/* Subtle Faded Checkerboard Texture */}
                <Box
                    aria-hidden="true"
                    sx={{
                        position: 'absolute',
                        inset: 0,
                        opacity: 0.08,
                        backgroundImage:
                            'linear-gradient(45deg, #ffffff 25%, transparent 25%), linear-gradient(-45deg, #ffffff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ffffff 75%), linear-gradient(-45deg, transparent 75%, #ffffff 75%)',
                        backgroundSize: '36px 36px',
                        backgroundPosition: '0 0, 0 18px, 18px -18px, -18px 0',
                        maskImage:
                            'radial-gradient(circle at 88% 18%, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 58%)',
                        WebkitMaskImage:
                            'radial-gradient(circle at 88% 18%, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 58%)',
                        pointerEvents: 'none',
                    }}
                />

                {/* Top Inverted White Brand Lockup -> Public Landing Page */}
                <Stack
                    component="button"
                    type="button"
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                    onClick={() => router.push('/')}
                    aria-label="Go to Mule Chess home"
                    sx={{
                        position: 'relative',
                        zIndex: 1,
                        alignSelf: 'flex-start',
                        p: 0,
                        border: 'none',
                        bgcolor: 'transparent',
                        cursor: 'pointer',
                        transition: 'opacity 160ms ease',
                        '&:hover': { opacity: 0.85 },
                    }}
                >
                    <Box
                        component="img"
                        src="/assets/images/mule-chess-logo.png"
                        alt="Mule Chess"
                        sx={{
                            width: 38,
                            height: 38,
                            objectFit: 'contain',
                            filter: 'brightness(0) invert(1)',
                        }}
                    />
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                        <Typography
                            variant="h6"
                            sx={{
                                fontWeight: 800,
                                letterSpacing: '-0.025em',
                                lineHeight: 1.05,
                                color: '#ffffff',
                            }}
                        >
                            Mule Chess
                        </Typography>
                        <Box
                            component="span"
                            sx={{
                                mt: 0.25,
                                color: 'rgba(255, 255, 255, 0.72)',
                                fontSize: '0.55rem',
                                fontWeight: 700,
                                letterSpacing: '0.14em',
                                lineHeight: 1,
                                textTransform: 'uppercase',
                            }}
                        >
                            Beta
                        </Box>
                    </Box>
                </Stack>

                {/* Center Editorial Copy + Live Board Preview Card */}
                <Stack spacing={4} sx={{ position: 'relative', zIndex: 1, maxWidth: 460 }}>
                    <Box>
                        <Chip
                            size="small"
                            label="Free Personal Chess Coach"
                            sx={{
                                mb: 2,
                                fontWeight: 700,
                                fontSize: '0.72rem',
                                bgcolor: alpha('#ffffff', 0.12),
                                color: '#e2e8f0',
                                border: `1px solid ${alpha('#ffffff', 0.18)}`,
                            }}
                        />
                        <Typography
                            variant="h3"
                            sx={{
                                fontWeight: 800,
                                letterSpacing: '-0.03em',
                                lineHeight: 1.15,
                                color: '#ffffff',
                                fontSize: { lg: '2.15rem', xl: '2.45rem' },
                            }}
                        >
                            Start playing smarter from game one.
                        </Typography>
                    </Box>

                    {/* Frosted Mini Board Insight Preview */}
                    <Box
                        sx={{
                            p: 2,
                            borderRadius: 3,
                            bgcolor: alpha('#ffffff', 0.08),
                            border: `1px solid ${alpha('#ffffff', 0.15)}`,
                            backdropFilter: 'blur(10px)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 2.25,
                        }}
                    >
                        <MiniChessBoard
                            fen={SAMPLE_OPENING_FEN}
                            orientation="w"
                            boardTheme="walnut"
                            size={104}
                            borderRadius={1.75}
                        />
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                            <Stack direction="row" alignItems="center" spacing={1} mb={0.5}>
                                <Typography
                                    variant="subtitle2"
                                    sx={{ fontWeight: 800, color: '#ffffff' }}
                                >
                                    Italian Game
                                </Typography>
                                <Chip
                                    size="small"
                                    label="64% win"
                                    sx={{
                                        height: 20,
                                        fontSize: '0.68rem',
                                        fontWeight: 800,
                                        bgcolor: alpha('#10b981', 0.24),
                                        color: '#6ee7b7',
                                    }}
                                />
                            </Stack>
                            <Typography
                                variant="caption"
                                sx={{ color: alpha('#ffffff', 0.78), display: 'block', lineHeight: 1.5 }}
                            >
                                Connect your Chess.com username during sign-up to unlock your
                                personalized Dashboard and Opening stats immediately.
                            </Typography>
                        </Box>
                    </Box>

                    {/* Feature Highlights */}
                    <Stack spacing={2}>
                        {HIGHLIGHTS.map((item) => (
                            <Stack key={item.title} direction="row" spacing={1.75} alignItems="flex-start">
                                <Box
                                    sx={{
                                        width: 34,
                                        height: 34,
                                        borderRadius: 2,
                                        bgcolor: alpha('#ffffff', 0.1),
                                        border: `1px solid ${alpha('#ffffff', 0.14)}`,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0,
                                        mt: 0.2,
                                    }}
                                >
                                    {item.icon}
                                </Box>
                                <Box>
                                    <Typography
                                        variant="subtitle2"
                                        sx={{ fontWeight: 700, color: '#ffffff', lineHeight: 1.3 }}
                                    >
                                        {item.title}
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        sx={{ color: alpha('#ffffff', 0.72), lineHeight: 1.45 }}
                                    >
                                        {item.desc}
                                    </Typography>
                                </Box>
                            </Stack>
                        ))}
                    </Stack>
                </Stack>

                {/* Bottom Subtle Caption */}
                <Typography
                    variant="caption"
                    sx={{ position: 'relative', zIndex: 1, color: alpha('#ffffff', 0.55) }}
                >
                    © {new Date().getFullYear()} Mule Chess · Built for ambitious players
                </Typography>
            </Box>

            {/* RIGHT SIGN-UP FORM COLUMN */}
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    px: { xs: 2.5, sm: 4, md: 6 },
                    py: { xs: 5, sm: 6 },
                    bgcolor: '#ffffff',
                }}
            >
                <Box sx={{ width: '100%', maxWidth: 440 }}>
                    {/* Mobile Brand Header */}
                    <Box sx={{ display: { xs: 'flex', lg: 'none' }, justifyContent: 'center', mb: 4 }}>
                        <Logo />
                    </Box>

                    {createdEmail ? (
                        <Stack spacing={2.5} alignItems="center" sx={{ textAlign: 'center', py: 2 }}>
                            <Box
                                sx={{
                                    width: 68,
                                    height: 68,
                                    borderRadius: '50%',
                                    bgcolor: '#ecfdf5',
                                    border: '1px solid #a7f3d0',
                                    color: SUCCESS_GREEN,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <CheckCircleRoundedIcon sx={{ fontSize: 38 }} />
                            </Box>
                            <Box>
                                <Typography
                                    variant="h4"
                                    sx={{ fontWeight: 800, color: '#0f172a', mb: 0.75 }}
                                >
                                    Your account is ready
                                </Typography>
                                <Typography variant="body2" sx={{ color: '#64748b', lineHeight: 1.6 }}>
                                    We created an account for{' '}
                                    <strong style={{ color: '#0f172a' }}>{createdEmail}</strong>. Sign
                                    in to explore your Dashboard and Openings.
                                </Typography>
                            </Box>
                            <Button
                                fullWidth
                                size="large"
                                variant="contained"
                                endIcon={<ArrowForwardRoundedIcon />}
                                onClick={() => router.push('/sign-in')}
                                sx={{
                                    mt: 1,
                                    py: 1.35,
                                    borderRadius: 2.25,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    bgcolor: BRAND_BLUE,
                                    '&:hover': { bgcolor: '#124578' },
                                }}
                            >
                                Continue to Sign in
                            </Button>
                        </Stack>
                    ) : (
                        <>
                            <Box sx={{ mb: 3 }}>
                                <Typography
                                    variant="h4"
                                    sx={{
                                        fontWeight: 800,
                                        letterSpacing: '-0.03em',
                                        color: '#0f172a',
                                        mb: 0.75,
                                    }}
                                >
                                    Create your account
                                </Typography>
                                <Typography variant="body2" sx={{ color: '#64748b', lineHeight: 1.6 }}>
                                    Connect your Chess.com username to analyze your games and train
                                    openings, middlegame, endgame, puzzles, and lessons.
                                </Typography>
                            </Box>

                            {errorMessage && (
                                <Alert severity="error" sx={{ mb: 2.25, borderRadius: 2.25 }}>
                                    {errorMessage}
                                </Alert>
                            )}

                            <SignUpForm onSubmit={handleSignUp} isSubmitting={isSubmitting} />

                            <Typography
                                variant="caption"
                                sx={{
                                    color: '#94a3b8',
                                    textAlign: 'center',
                                    display: 'block',
                                    mt: 2,
                                    lineHeight: 1.5,
                                }}
                            >
                                By creating an account, you agree to our{' '}
                                <Link
                                    component={RouterLink}
                                    href="/terms"
                                    underline="hover"
                                    sx={{ fontWeight: 700, color: '#64748b' }}
                                >
                                    Terms of Service
                                </Link>{' '}
                                and{' '}
                                <Link
                                    component={RouterLink}
                                    href="/privacy"
                                    underline="hover"
                                    sx={{ fontWeight: 700, color: '#64748b' }}
                                >
                                    Privacy Policy
                                </Link>
                                .
                            </Typography>

                            <Typography
                                variant="body2"
                                sx={{ color: '#64748b', textAlign: 'center', mt: 2.5 }}
                            >
                                Already have an account?{' '}
                                <Link
                                    component={RouterLink}
                                    href="/sign-in"
                                    underline="hover"
                                    sx={{ fontWeight: 800, color: BRAND_BLUE }}
                                >
                                    Sign in
                                </Link>
                            </Typography>
                        </>
                    )}
                </Box>
            </Box>
        </Box>
    );
}
