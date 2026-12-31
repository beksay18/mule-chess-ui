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
import { LanguageSwitcher } from 'src/components/language/language-switcher';
import { Logo } from 'src/components/logo';
import { RouterLink } from 'src/routes/components';
import { useRouter } from 'src/routes/hooks';
import { useAppLanguage } from 'src/utils/i18n';
import { signUp } from '../../../../api/auth';
import { SignUpForm } from '../sign-up-form';

const BRAND_BLUE = '#175195';
const DEEP_NAVY = '#0b1e38';
const SUCCESS_GREEN = '#059669';
const SAMPLE_OPENING_FEN = 'rnbqk2r/pppp1ppp/5n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';

export function SignUpView() {
    const router = useRouter();
    const { pick } = useAppLanguage();
    const [errorMessage, setErrorMessage] = useState('');
    const [createdEmail, setCreatedEmail] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const highlights = [
        {
            icon: <AutoGraphRoundedIcon sx={{ fontSize: 18, color: '#38bdf8' }} />,
            title: pick(
                'Instant Chess.com & Lichess Sync',
                'Sincronización instantánea con Chess.com y Lichess',
                'Sincronização instantânea com Chess.com e Lichess'
            ),
            desc: pick(
                'Connect your Chess.com or Lichess.org username once for automatic game, phase, and weakness diagnostics.',
                'Conecta tu usuario de Chess.com o Lichess.org una sola vez para diagnosticar partidas, fases y puntos débiles.',
                'Conecte seu usuário do Chess.com ou Lichess.org uma única vez para diagnosticar partidas, fases e pontos fracos.'
            ),
        },
        {
            icon: <MenuBookOutlinedIcon sx={{ fontSize: 18, color: '#fbbf24' }} />,
            title: pick(
                'Openings, Middlegame & Endgame',
                'Aperturas, Medio Juego y Finales',
                'Aberturas, Meio-Jogo e Finais'
            ),
            desc: pick(
                'Track White & Black win rates and climb 10 personalized mastery tiers in every phase.',
                'Analiza tu rendimiento con Blancas y Negras y avanza por 10 niveles personalizados en cada fase.',
                'Acompanhe seu desempenho de Brancas e Pretas e avance por 10 níveis personalizados em cada fase.'
            ),
        },
        {
            icon: <SchoolOutlinedIcon sx={{ fontSize: 18, color: '#34d399' }} />,
            title: pick(
                'Learn Chess & Rated Puzzles',
                'Aprende Ajedrez y Táctica con Elo',
                'Aprenda Xadrez e Exercícios Ranqueados'
            ),
            desc: pick(
                'Sharpen your board vision with 85 interactive stages, rated tactical puzzles, and daily streaks.',
                'Mejora tu visión de tablero con 85 etapas interactivas, problemas tácticos con Elo y rachas diarias.',
                'Aprimore sua visão de tabuleiro com 85 etapas interativas, exercícios táticos com Elo e sequências diárias.'
            ),
        },
    ];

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
            setErrorMessage(
                apiMessage ||
                    pick(
                        'Sign-up failed. Please try again.',
                        'Error al crear la cuenta. Inténtalo de nuevo.',
                        'Falha ao criar a conta. Tente novamente.'
                    )
            );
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
                            label={pick(
                                'Free Personal Chess Coach',
                                'Entrenador Personal de Ajedrez Gratis',
                                'Treinador Pessoal de Xadrez Grátis'
                            )}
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
                            {pick(
                                'Start playing smarter from game one.',
                                'Empieza a jugar con más inteligencia desde la primera partida.',
                                'Comece a jogar de forma mais inteligente desde a primeira partida.'
                            )}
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
                                    {pick('Italian Game', 'Apertura Italiana', 'Abertura Italiana')}
                                </Typography>
                                <Chip
                                    size="small"
                                    label={pick('64% win', '64% victorias', '64% vitórias')}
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
                                {pick(
                                    'Connect your Chess.com username during sign-up to unlock your personalized Dashboard and Opening stats immediately.',
                                    'Conecta tu usuario de Chess.com al registrarte para desbloquear tu Panel personalizado y estadísticas de Aperturas al instante.',
                                    'Conecte seu usuário do Chess.com no cadastro para liberar seu Painel personalizado e estatísticas de Aberturas na hora.'
                                )}
                            </Typography>
                        </Box>
                    </Box>

                    {/* Feature Highlights */}
                    <Stack spacing={2}>
                        {highlights.map((item) => (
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
                    © {new Date().getFullYear()} Mule Chess ·{' '}
                    {pick(
                        'Built for ambitious players',
                        'Creado para jugadores ambiciosos',
                        'Feito para jogadores ambiciosos'
                    )}
                </Typography>
            </Box>

            {/* RIGHT SIGN-UP FORM COLUMN */}
            <Box
                sx={{
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    px: { xs: 2.5, sm: 4, md: 6 },
                    py: { xs: 5, sm: 6 },
                    bgcolor: '#ffffff',
                }}
            >
                <Box sx={{ position: 'absolute', top: 20, right: 24 }}>
                    <LanguageSwitcher variant="compact" />
                </Box>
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
                                    {pick('Your account is ready', 'Tu cuenta está lista', 'Sua conta está pronta')}
                                </Typography>
                                <Typography variant="body2" sx={{ color: '#64748b', lineHeight: 1.6 }}>
                                    {pick(
                                        'We created an account for ',
                                        'Creamos una cuenta para ',
                                        'Criamos uma conta para '
                                    )}
                                    <strong style={{ color: '#0f172a' }}>{createdEmail}</strong>
                                    {pick(
                                        '. Sign in to explore your Dashboard and Openings.',
                                        '. Inicia sesión para explorar tu Panel y Aperturas.',
                                        '. Entre para explorar seu Painel e suas Aberturas.'
                                    )}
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
                                {pick(
                                    'Continue to Sign in',
                                    'Continuar a Iniciar sesión',
                                    'Continuar para Entrar'
                                )}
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
                                    {pick('Create your account', 'Crea tu cuenta', 'Crie sua conta')}
                                </Typography>
                                <Typography variant="body2" sx={{ color: '#64748b', lineHeight: 1.6 }}>
                                    {pick(
                                        'Connect your Chess.com username to analyze your games and train openings, middlegame, endgame, puzzles, and lessons.',
                                        'Conecta tu usuario de Chess.com para analizar tus partidas y entrenar aperturas, medio juego, finales, táctica y lecciones.',
                                        'Conecte seu usuário do Chess.com para analisar suas partidas e treinar aberturas, meio-jogo, finais, tática e lições.'
                                    )}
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
                                {pick(
                                    'By creating an account, you agree to our ',
                                    'Al crear una cuenta, aceptas nuestros ',
                                    'Ao criar uma conta, você concorda com nossos '
                                )}
                                <Link
                                    component={RouterLink}
                                    href="/terms"
                                    underline="hover"
                                    sx={{ fontWeight: 700, color: '#64748b' }}
                                >
                                    {pick('Terms of Service', 'Términos de Servicio', 'Termos de Serviço')}
                                </Link>{' '}
                                {pick('and', 'y', 'e')}{' '}
                                <Link
                                    component={RouterLink}
                                    href="/privacy"
                                    underline="hover"
                                    sx={{ fontWeight: 700, color: '#64748b' }}
                                >
                                    {pick('Privacy Policy', 'Política de Privacidad', 'Política de Privacidade')}
                                </Link>
                                .
                            </Typography>

                            <Typography
                                variant="body2"
                                sx={{ color: '#64748b', textAlign: 'center', mt: 2.5 }}
                            >
                                {pick('Already have an account?', '¿Ya tienes una cuenta?', 'Já tem uma conta?')}{' '}
                                <Link
                                    component={RouterLink}
                                    href="/sign-in"
                                    underline="hover"
                                    sx={{ fontWeight: 800, color: BRAND_BLUE }}
                                >
                                    {pick('Sign in', 'Iniciar sesión', 'Entrar')}
                                </Link>
                            </Typography>
                        </>
                    )}
                </Box>
            </Box>
        </Box>
    );
}
