import { useState, useCallback } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AutoGraphRoundedIcon from '@mui/icons-material/AutoGraphRounded';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';

import { MiniChessBoard } from 'src/components/chess-board';
import { LanguageSwitcher } from 'src/components/language/language-switcher';
import { Logo } from 'src/components/logo';
import { RouterLink } from 'src/routes/components';
import { useRouter } from 'src/routes/hooks';
import { useAppLanguage, syncStoredLanguageFromUser } from 'src/utils/i18n';
import { SessionStorage } from '../../../api';
import { signIn } from '../../../api/auth';
import { SignInForm } from '../sign-in-form';
import { SocialLoginButton } from '../social-login-button';

const BRAND_BLUE = '#175195';
const DEEP_NAVY = '#0b1e38';
const SAMPLE_OPENING_FEN = 'r1bqkb1r/pp2pppp/2np1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 1 6';

export function SignInView() {
    const router = useRouter();
    const { pick } = useAppLanguage();
    const [errorMessage, setErrorMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const highlights = [
        {
            icon: <AutoGraphRoundedIcon sx={{ fontSize: 18, color: '#38bdf8' }} />,
            title: pick(
                'Weaker Sides Diagnostics',
                'Diagnóstico de Puntos Débiles',
                'Diagnóstico de Pontos Fracos'
            ),
            desc: pick(
                'Your Mule Chess Mentor pinpoints the openings, middlegame leaks, and endgame slips costing you rating.',
                'Tu Mule Chess Mentor detecta las aperturas, errores en el medio juego y fallos en finales que te cuestan puntos de Elo.',
                'Seu Mule Mentor identifica as aberturas, erros no meio-jogo e deslizes nos finais que estão custando seu rating.'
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
                'Sync your Chess.com games for White & Black win rates and personalized 10-tier mastery courses.',
                'Sincroniza tus partidas de Chess.com para ver tus porcentajes con Blancas y Negras y cursos personalizados en 10 niveles.',
                'Sincronize suas partidas do Chess.com para ver seu aproveitamento de Brancas e Pretas e cursos personalizados em 10 níveis.'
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
                'Master 85 interactive stages, climb your live Puzzle Elo, and build a daily streak.',
                'Domina 85 etapas interactivas, sube tu Elo de táctica en vivo y mantén tu racha diaria.',
                'Domine 85 etapas interativas, suba seu Elo de tática ao vivo e mantenha sua sequência diária.'
            ),
        },
    ];

    const handleSignIn = useCallback(
        async (username: string, password: string) => {
            setErrorMessage('');
            setIsSubmitting(true);
            try {
                const res = await signIn({ username, password });

                SessionStorage.setJSONValue('access-token', { 'access-token': res.accessToken });
                SessionStorage.setJSONValue('current-user', {
                    userId: res.id,
                    username: res.username,
                    role: res.role,
                    person: res.person,
                });
                syncStoredLanguageFromUser();

                router.push('/dashboard');
            } catch (error: unknown) {
                const apiMessage =
                    error && typeof error === 'object' && 'response' in error
                        ? (error as { response?: { data?: { message?: string } } }).response?.data
                              ?.message
                        : undefined;
                const invalidCredsMsg = pick(
                    'Incorrect email or password. Please try again.',
                    'Correo o contraseña incorrectos. Inténtalo de nuevo.',
                    'E-mail ou senha incorretos. Tente novamente.'
                );
                const message =
                    apiMessage === 'Bad credentials' || apiMessage === 'User not found'
                        ? invalidCredsMsg
                        : apiMessage || invalidCredsMsg;
                setErrorMessage(message);
                console.error('Sign-in failed:', error);
            } finally {
                setIsSubmitting(false);
            }
        },
        [router, pick]
    );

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
                                'Chess.com Analytics & Training',
                                'Análisis de Chess.com y Entrenamiento',
                                'Análise e Treino do Chess.com'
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
                                'Turn your games into a sharper repertoire.',
                                'Convierte tus partidas en un repertorio más preciso.',
                                'Transforme suas partidas em um repertório mais afiado.'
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
                                    {pick('Sicilian Defense', 'Defensa Siciliana', 'Defesa Siciliana')}
                                </Typography>
                                <Chip
                                    size="small"
                                    label={pick('59% win', '59% victorias', '59% vitórias')}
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
                                    'Automatically maps every opening you play as White & Black and flags your weaker lines in seconds.',
                                    'Mapea automáticamente cada apertura que juegas con Blancas y Negras y detecta tus líneas más débiles en segundos.',
                                    'Mapeia automaticamente cada abertura que você joga de Brancas e Pretas e aponta suas variantes mais fracas em segundos.'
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

            {/* RIGHT SIGN-IN FORM COLUMN */}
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
                <Box sx={{ width: '100%', maxWidth: 400 }}>
                    {/* Mobile Brand Header */}
                    <Box sx={{ display: { xs: 'flex', lg: 'none' }, justifyContent: 'center', mb: 4 }}>
                        <Logo />
                    </Box>

                    {/* Heading */}
                    <Box sx={{ mb: 3.5 }}>
                        <Typography
                            variant="h4"
                            sx={{
                                fontWeight: 800,
                                letterSpacing: '-0.03em',
                                color: '#0f172a',
                                mb: 0.75,
                            }}
                        >
                            {pick('Welcome back', 'Bienvenido de nuevo', 'Bem-vindo de volta')}
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#64748b', lineHeight: 1.6 }}>
                            {pick(
                                'Sign in to continue training openings, middlegame, endgame, puzzles, and interactive lessons.',
                                'Inicia sesión para seguir entrenando aperturas, medio juego, finales, táctica y lecciones interactivas.',
                                'Entre para continuar treinando aberturas, meio-jogo, finais, tática e lições interativas.'
                            )}
                        </Typography>
                    </Box>

                    {errorMessage && (
                        <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2.25 }}>
                            {errorMessage}
                        </Alert>
                    )}

                    <SignInForm
                        onSubmit={handleSignIn}
                        isSubmitting={isSubmitting}
                        onClearError={() => setErrorMessage('')}
                    />

                    <Divider sx={{ my: 3 }}>
                        <Typography
                            variant="caption"
                            sx={{
                                color: '#94a3b8',
                                fontWeight: 700,
                                letterSpacing: '0.06em',
                                textTransform: 'uppercase',
                            }}
                        >
                            {pick('or continue with', 'o continúa con', 'ou continue com')}
                        </Typography>
                    </Divider>

                    <SocialLoginButton onError={setErrorMessage} />

                    <Typography
                        variant="body2"
                        sx={{ color: '#64748b', textAlign: 'center', mt: 3.5 }}
                    >
                        {pick("Don't have an account?", '¿No tienes una cuenta?', 'Não tem uma conta?')}{' '}
                        <Link
                            component={RouterLink}
                            href="/sign-up"
                            underline="hover"
                            sx={{ fontWeight: 800, color: BRAND_BLUE }}
                        >
                            {pick('Create one', 'Crear una', 'Criar uma')}
                        </Link>
                    </Typography>

                    <Stack
                        direction="row"
                        spacing={1.5}
                        justifyContent="center"
                        alignItems="center"
                        sx={{ mt: 2.5 }}
                    >
                        <Link
                            component={RouterLink}
                            href="/privacy"
                            underline="hover"
                            sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8' }}
                        >
                            {pick('Privacy Policy', 'Política de Privacidad', 'Política de Privacidade')}
                        </Link>
                        <Typography variant="caption" sx={{ color: '#cbd5e1' }}>
                            ·
                        </Typography>
                        <Link
                            component={RouterLink}
                            href="/terms"
                            underline="hover"
                            sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8' }}
                        >
                            {pick('Terms of Service', 'Términos de Servicio', 'Termos de Serviço')}
                        </Link>
                    </Stack>
                </Box>
            </Box>
        </Box>
    );
}
