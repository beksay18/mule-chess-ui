import { useMemo, useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import InputBase from '@mui/material/InputBase';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import SpeedRoundedIcon from '@mui/icons-material/SpeedRounded';
import TrackChangesOutlinedIcon from '@mui/icons-material/TrackChangesOutlined';

import { SessionStorage } from 'src/api';
import { fetchChessComProfile } from 'src/api/chess-com';
import { ChessBoard, MiniChessBoard } from 'src/components/chess-board';
import {
    LanguageSwitcher,
    LANGUAGE_OPTIONS,
    LanguageFlagIcon,
} from 'src/components/language/language-switcher';
import { Logo } from 'src/components/logo';
import { MuleMentorMascot } from 'src/components/mentor/mule-mentor-mascot';
import { RouterLink } from 'src/routes/components';
import { useRouter } from 'src/routes/hooks';
import { useTranslation } from 'src/assets/languages/useTranslation';
import {
    parseFen,
    applyUciMove,
    type ChessPosition,
} from 'src/utils/chess-engine';
import { translateTierMeta } from 'src/utils/chess-i18n';
import { OPENING_TIERS } from 'src/utils/opening-curriculum';

const BRAND_BLUE = '#175195';
const DEEP_NAVY = '#0b1e38';
const MID_NAVY = '#102a4c';
const ACCENT_ORANGE = '#ea580c';
const SUCCESS_GREEN = '#059669';
const LOSS_RED = '#dc2626';

const fadeUp = keyframes`
    0% { opacity: 0; transform: translateY(8px); }
    100% { opacity: 1; transform: translateY(0); }
`;

// Verified 1-move & 2-move interactive hero puzzles (visitors can play live!)
const HERO_DEMO_PUZZLES_BASE = [
    {
        id: 'hero-1',
        rating: 1380,
        fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16',
        moves: ['b3b8', 'd7b8', 'd1d8'],
    },
    {
        id: 'hero-2',
        rating: 1680,
        fen: 'r5rk/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1',
        moves: ['b3g8', 'a8g8', 'h6f7'],
    },
    {
        id: 'hero-3',
        rating: 1410,
        fen: '2r3k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
        moves: ['d2d8', 'c8d8', 'd1d8'],
    },
];

const MENTOR_PREVIEW_IDS = ['m-1', 'm-2', 'm-3'] as const;

const FEATURE_CARDS_BASE = [
    {
        id: 'openings',
        icon: <MenuBookOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: BRAND_BLUE,
        boardTheme: 'walnut' as const,
        fen: 'r1bqkbnr/pp1ppppp/2n5/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
        lastMove: { from: 'g1', to: 'f3' },
        metrics: [
            { value: '62%', pct: 62, color: SUCCESS_GREEN },
            { value: '54%', pct: 54, color: BRAND_BLUE },
        ],
    },
    {
        id: 'middlegame',
        icon: <TrackChangesOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: '#0284c7',
        boardTheme: 'nordic' as const,
        fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p1N1/2B1P3/3P4/PPP2PPP/RNBQ1RK1 w - - 0 7',
        lastMove: { from: 'f3', to: 'g5' },
        chipCount: 3,
        evalBadge: '+2.4',
    },
    {
        id: 'endgame',
        icon: <EmojiEventsOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: SUCCESS_GREEN,
        boardTheme: 'emerald' as const,
        fen: '8/3k1P2/8/3K4/8/8/r7/4R3 w - - 0 50',
        lastMove: { from: 'f6', to: 'f7' },
        metrics: [{ value: '92%', pct: 92, color: SUCCESS_GREEN }],
        evalBadge: '+5.8',
    },
    {
        id: 'learn',
        icon: <SchoolOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: '#7c3aed',
        boardTheme: 'emerald' as const,
        fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4',
        lastMove: { from: 'd1', to: 'h5' },
        metrics: [{ value: '85%', pct: 85, color: '#7c3aed' }],
    },
    {
        id: 'puzzles',
        icon: <ExtensionOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: ACCENT_ORANGE,
        boardTheme: 'walnut' as const,
        fen: 'r5rk/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1',
        lastMove: { from: 'b3', to: 'g8' },
        elo: '1680',
        eloDelta: '+14',
    },
    {
        id: 'diagnostics',
        icon: <SpeedRoundedIcon sx={{ fontSize: 21 }} />,
        accent: '#0f766e',
        boardTheme: 'nordic' as const,
        fen: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQR1K1 w - - 0 10',
        lastMove: { from: 'f1', to: 'e1' },
        metrics: [
            { value: '84%', pct: 84, color: SUCCESS_GREEN },
            { value: '71%', pct: 71, color: '#0284c7' },
            { value: '58%', pct: 58, color: ACCENT_ORANGE },
        ],
    },
];

function checkLoggedIn(): boolean {
    const token = SessionStorage.getJSONValue('access-token');
    return Boolean(token?.['access-token']);
}

export function LandingView() {
    const router = useRouter();
    const { t, lang, changeLanguage: setLanguage } = useTranslation();
    const isLoggedIn = useMemo(() => checkLoggedIn(), []);
    const demoPuzzles = useMemo(
        () =>
            HERO_DEMO_PUZZLES_BASE.map((item, idx) => ({
                ...item,
                title: t(`landing.heroDemo.${idx}.title`),
                subtitle: t(`landing.heroDemo.${idx}.subtitle`),
                hint: t(`landing.heroDemo.${idx}.hint`),
                explanation: t(`landing.heroDemo.${idx}.explanation`),
            })),
        [t]
    );
    const mentorInsights = useMemo(
        () =>
            MENTOR_PREVIEW_IDS.map((id, idx) => ({
                id,
                badge: t(`landing.mentorPreview.${idx}.badge`),
                title: t(`landing.mentorPreview.${idx}.title`),
                quote: t(`landing.mentorPreview.${idx}.quote`),
                steps: [
                    t(`landing.mentorPreview.${idx}.step.0`),
                    t(`landing.mentorPreview.${idx}.step.1`),
                    t(`landing.mentorPreview.${idx}.step.2`),
                ],
                cta: t(`landing.mentorPreview.${idx}.cta`),
            })),
        [t]
    );
    const featureCards = useMemo(
        () =>
            FEATURE_CARDS_BASE.map((card) => ({
                ...card,
                title: t(`landing.feature.${card.id}.title`),
                description: t(`landing.feature.${card.id}.description`),
                tag: t(`landing.feature.${card.id}.tag`),
                cta: t(`landing.feature.${card.id}.cta`),
                previewTitle: t(`landing.feature.${card.id}.previewTitle`),
                previewMove: t(`landing.feature.${card.id}.previewMove`),
                pill: t(`landing.feature.${card.id}.pill`),
                metrics: card.metrics?.map((m, idx) => ({
                    ...m,
                    label: t(`landing.feature.${card.id}.metric.${idx}`),
                })),
                chips: card.chipCount
                    ? Array.from({ length: card.chipCount }, (_, idx) =>
                          t(`landing.feature.${card.id}.chip.${idx}`)
                      )
                    : undefined,
            })),
        [t]
    );

    const [chessComInput, setChessComInput] = useState('');
    const [checkingHeroAccount, setCheckingHeroAccount] = useState(false);
    const [heroAccountError, setHeroAccountError] = useState('');
    const [billing, setBilling] = useState<'annual' | 'monthly'>('annual');

    // Interactive Hero Mini-Puzzle state
    const [demoIdx, setDemoIdx] = useState(0);
    const activeDemo = demoPuzzles[demoIdx];
    const [pos, setPos] = useState<ChessPosition>(() => parseFen(activeDemo.fen));
    const [cursor, setCursor] = useState(0);
    const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
    const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
    const [solved, setSolved] = useState(false);
    const [showHint, setShowHint] = useState(false);

    // Mentor Showcase rotating index (every 10 seconds, matching Dashboard!)
    const [mentorIdx, setMentorIdx] = useState(0);

    useEffect(() => {
        const id = window.setInterval(() => {
            setMentorIdx((prev) => (prev + 1) % MENTOR_PREVIEW_IDS.length);
        }, 10000);
        return () => window.clearInterval(id);
    }, []);

    const loadHeroPuzzle = (idx: number) => {
        const next = HERO_DEMO_PUZZLES_BASE[idx % HERO_DEMO_PUZZLES_BASE.length];
        setDemoIdx(idx % HERO_DEMO_PUZZLES_BASE.length);
        setPos(parseFen(next.fen));
        setCursor(0);
        setLastMove(null);
        setFeedback('idle');
        setSolved(false);
        setShowHint(false);
    };

    const handleHeroMove = (uci: string) => {
        if (solved) return;
        const expected = activeDemo.moves[cursor];
        if (!expected) return;

        if (uci.toLowerCase() !== expected.toLowerCase()) {
            setFeedback('wrong');
            window.setTimeout(() => setFeedback('idle'), 850);
            return;
        }

        const nextPos = applyUciMove(pos, uci);
        if (!nextPos) return;
        setPos(nextPos);
        setLastMove({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
        setShowHint(false);

        const nextCursor = cursor + 1;
        if (nextCursor >= activeDemo.moves.length) {
            setFeedback('correct');
            setSolved(true);
            return;
        }

        setFeedback('correct');
        const reply = activeDemo.moves[nextCursor];
        window.setTimeout(() => {
            const afterReply = applyUciMove(nextPos, reply);
            if (afterReply) {
                setPos(afterReply);
                setLastMove({ from: reply.slice(0, 2), to: reply.slice(2, 4) });
            }
            setCursor(nextCursor + 1);
            setFeedback('idle');
        }, 360);
    };

    const handleStartWithUsername = async (e: React.FormEvent) => {
        e.preventDefault();
        setHeroAccountError('');
        if (isLoggedIn) {
            router.push('/dashboard');
            return;
        }
        const cleaned = chessComInput.trim();
        if (!cleaned) {
            router.push('/sign-up');
            return;
        }
        if (!/^[a-zA-Z0-9_-]{3,40}$/.test(cleaned)) {
            setHeroAccountError(
                t('landing.enterAValidChessCom')
            );
            return;
        }
        setCheckingHeroAccount(true);
        try {
            const profile = await fetchChessComProfile(cleaned);
            router.push(`/sign-up?chesscom=${encodeURIComponent(profile.username || cleaned)}`);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : '';
            setHeroAccountError(
                msg === 'CHESS_COM_NOT_FOUND'
                    ? t('landing.chessComAccountWasNot', { cleaned })
                    : t('landing.couldNotVerifyWithChess')
            );
        } finally {
            setCheckingHeroAccount(false);
        }
    };

    const hintArrow = useMemo(() => {
        if (!showHint || solved) return null;
        const u = activeDemo.moves[cursor];
        return u ? { from: u.slice(0, 2), to: u.slice(2, 4) } : null;
    }, [showHint, solved, activeDemo, cursor]);

    const activeMentor = mentorInsights[mentorIdx];

    return (
        <Box sx={{ bgcolor: '#f8fafc', minHeight: '100vh', color: '#0f172a' }}>
            {/* =======================================================
                1. STICKY FROSTED NAVBAR
               ======================================================= */}
            <Box
                component="header"
                sx={{
                    position: 'sticky',
                    top: 0,
                    zIndex: 1100,
                    bgcolor: alpha('#ffffff', 0.9),
                    backdropFilter: 'blur(12px)',
                    borderBottom: '1px solid #e5e9f0',
                }}
            >
                <Container maxWidth="lg" sx={{ px: { xs: 1.75, sm: 3 } }}>
                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={1}
                        sx={{ height: { xs: 62, sm: 70 } }}
                    >
                        <Logo
                            href="/"
                            sx={{
                                '& img': { height: { xs: 30, sm: 38 } },
                                '& .mule-logo-title': { fontSize: { xs: '0.98rem', sm: '1.1rem' } },
                            }}
                        />

                        <Stack
                            direction="row"
                            spacing={3.5}
                            sx={{ display: { xs: 'none', md: 'flex' } }}
                        >
                            {[
                                { label: t('landing.features'), href: '#features' },
                                { label: 'Mule Mentor', href: '#mentor' },
                                {
                                    label: t('landing.10TierPath'),
                                    href: '#tiers',
                                },
                                { label: t('landing.pricing'), href: '#pricing' },
                            ].map((link) => (
                                <Typography
                                    key={link.href}
                                    component="a"
                                    href={link.href}
                                    variant="body2"
                                    sx={{
                                        fontWeight: 700,
                                        color: '#475569',
                                        textDecoration: 'none',
                                        transition: 'color 150ms ease',
                                        '&:hover': { color: BRAND_BLUE },
                                    }}
                                >
                                    {link.label}
                                </Typography>
                            ))}
                        </Stack>

                        <Stack direction="row" spacing={{ xs: 1, sm: 1.5 }} alignItems="center">
                            <LanguageSwitcher variant="compact" hideLabelOnXs />
                            <Button
                                variant="contained"
                                onClick={() => router.push(isLoggedIn ? '/dashboard' : '/sign-in')}
                                sx={{
                                    position: 'relative',
                                    overflow: 'hidden',
                                    px: { xs: 2.5, sm: 3.25 },
                                    py: { xs: 0.78, sm: 0.88 },
                                    borderRadius: 3,
                                    textTransform: 'none',
                                    fontWeight: 900,
                                    fontSize: { xs: '0.88rem', sm: '0.96rem' },
                                    letterSpacing: '0.01em',
                                    whiteSpace: 'nowrap',
                                    color: '#ffffff',
                                    background:
                                        'linear-gradient(135deg, #fb923c 0%, #f97316 45%, #ea580c 100%)',
                                    border: '1.5px solid #fdba74',
                                    boxShadow:
                                        '0 4px 0 #b45309, 0 10px 22px -6px rgba(234, 88, 12, 0.55), inset 0 2px 0 rgba(255, 255, 255, 0.35)',
                                    transition: 'background-color 150ms ease, filter 150ms ease',
                                    // Subtle mini-chessboard texture on right edge
                                    '&::before': {
                                        content: '""',
                                        position: 'absolute',
                                        top: 0,
                                        right: 0,
                                        bottom: 0,
                                        width: 44,
                                        opacity: 0.16,
                                        backgroundImage:
                                            'linear-gradient(45deg, #ffffff 25%, transparent 25%), linear-gradient(-45deg, #ffffff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ffffff 75%), linear-gradient(-45deg, transparent 75%, #ffffff 75%)',
                                        backgroundSize: '12px 12px',
                                        backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
                                        maskImage:
                                            'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)',
                                        WebkitMaskImage:
                                            'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)',
                                        pointerEvents: 'none',
                                    },
                                    '&:hover': {
                                        filter: 'brightness(0.95)',
                                        boxShadow:
                                            '0 4px 0 #b45309, 0 10px 22px -6px rgba(234, 88, 12, 0.55), inset 0 2px 0 rgba(255, 255, 255, 0.35)',
                                    },
                                    '&:active': {
                                        transform: 'translateY(2px)',
                                        boxShadow:
                                            '0 2px 0 #b45309, 0 4px 10px -2px rgba(234, 88, 12, 0.45)',
                                    },
                                }}
                            >
                                <Box component="span" sx={{ position: 'relative', zIndex: 1 }}>
                                    {t('landing.learn')}
                                </Box>
                            </Button>
                        </Stack>
                    </Stack>
                </Container>
            </Box>

            {/* =======================================================
                2. HERO SECTION (Deep Navy + Live Playable Chessboard)
               ======================================================= */}
            <Box
                sx={{
                    position: 'relative',
                    overflow: 'hidden',
                    background: `linear-gradient(135deg, ${DEEP_NAVY} 0%, ${MID_NAVY} 52%, ${BRAND_BLUE} 100%)`,
                    color: '#ffffff',
                    pt: { xs: 4.5, md: 9 },
                    pb: { xs: 5.5, md: 10 },
                }}
            >
                {/* Signature Subtle Checkerboard Watermark */}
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
                            'radial-gradient(circle at 80% 25%, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 68%)',
                        WebkitMaskImage:
                            'radial-gradient(circle at 80% 25%, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 68%)',
                        pointerEvents: 'none',
                    }}
                />

                <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.08fr) minmax(380px, 0.92fr)' },
                            gap: { xs: 5, lg: 6 },
                            alignItems: 'center',
                        }}
                    >
                        {/* LEFT: Headline + Chess.com Quick-Start Input */}
                        <Box sx={{ animation: `${fadeUp} 400ms ease` }}>
                            <Chip
                                icon={
                                    <AutoAwesomeRoundedIcon
                                        sx={{ fontSize: '15px !important', color: '#fbbf24 !important' }}
                                    />
                                }
                                label={t('landing.chessComConnectedAnalyticsTraining')}
                                sx={{
                                    mb: 2.5,
                                    height: 30,
                                    fontWeight: 800,
                                    fontSize: '0.76rem',
                                    bgcolor: alpha('#ffffff', 0.12),
                                    color: '#ffffff',
                                    border: `1px solid ${alpha('#ffffff', 0.18)}`,
                                }}
                            />

                            <Typography
                                variant="h1"
                                sx={{
                                    fontSize: { xs: '2rem', sm: '3.15rem', md: '3.55rem' },
                                    fontWeight: 900,
                                    lineHeight: 1.08,
                                    letterSpacing: '-0.03em',
                                    mb: 2.25,
                                }}
                            >
                                {t('landing.turnYourGamesIntoA')}
                                <Box component="span" sx={{ color: '#fbbf24' }}>
                                    {t('landing.sharperRepertoire')}
                                </Box>
                            </Typography>

                            <Typography
                                variant="body1"
                                sx={{
                                    fontSize: { xs: '1rem', sm: '1.1rem' },
                                    color: alpha('#ffffff', 0.84),
                                    lineHeight: 1.65,
                                    maxWidth: 540,
                                    mb: 3.5,
                                }}
                            >
                                {t('landing.connectYourChessComAccount')}
                            </Typography>

                            {/* Quick-Start Chess.com Input Form */}
                            <Paper
                                component="form"
                                onSubmit={handleStartWithUsername}
                                elevation={0}
                                sx={{
                                    p: { xs: 1.15, sm: 0.75 },
                                    pl: { xs: 1.5, sm: 2 },
                                    borderRadius: 2.75,
                                    bgcolor: '#ffffff',
                                    maxWidth: 500,
                                    display: 'flex',
                                    flexDirection: { xs: 'column', sm: 'row' },
                                    alignItems: { xs: 'stretch', sm: 'center' },
                                    gap: 1,
                                    boxShadow: '0 20px 44px -16px rgba(0, 0, 0, 0.45)',
                                    mb: 2.5,
                                }}
                            >
                                <InputBase
                                    fullWidth
                                    placeholder={t('landing.enterYourChessComUsername')}
                                    value={chessComInput}
                                    onChange={(e) => {
                                        setChessComInput(e.target.value);
                                        if (heroAccountError) setHeroAccountError('');
                                    }}
                                    sx={{
                                        fontSize: '0.95rem',
                                        fontWeight: 600,
                                        color: '#0f172a',
                                        minHeight: { xs: 42, sm: 'auto' },
                                    }}
                                />
                                <Button
                                    type="submit"
                                    variant="contained"
                                    disabled={checkingHeroAccount}
                                    endIcon={
                                        checkingHeroAccount ? undefined : <ArrowForwardRoundedIcon />
                                    }
                                    sx={{
                                        px: 2.5,
                                        py: 1.2,
                                        borderRadius: 2.25,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        fontSize: '0.9rem',
                                        bgcolor: ACCENT_ORANGE,
                                        flexShrink: 0,
                                        '&:hover': { bgcolor: '#c2410c' },
                                    }}
                                >
                                    {checkingHeroAccount ? (
                                        <CircularProgress size={18} sx={{ color: '#ffffff' }} />
                                    ) : isLoggedIn ? (
                                        t('landing.dashboard')
                                    ) : (
                                        t('landing.analyzeFree')
                                    )}
                                </Button>
                            </Paper>

                            {heroAccountError && (
                                <Typography
                                    variant="caption"
                                    sx={{
                                        display: 'block',
                                        mt: -1.5,
                                        mb: 2,
                                        color: '#fca5a5',
                                        fontWeight: 700,
                                    }}
                                >
                                    {heroAccountError}
                                </Typography>
                            )}

                            {/* Trust Strip */}
                            <Stack
                                direction="row"
                                spacing={2.5}
                                flexWrap="wrap"
                                useFlexGap
                                sx={{ color: alpha('#ffffff', 0.8) }}
                            >
                                {[
                                    t('landing.freeStarterLessonsInEvery'),
                                    t('landing.noCreditCardRequired'),
                                ].map((item) => (
                                    <Stack key={item} direction="row" spacing={0.75} alignItems="center">
                                        <CheckRoundedIcon sx={{ fontSize: 16, color: '#34d399' }} />
                                        <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.78rem' }}>
                                            {item}
                                        </Typography>
                                    </Stack>
                                ))}
                            </Stack>

                            {/* Multi-Language Availability Strip */}
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                                flexWrap="wrap"
                                useFlexGap
                                sx={{
                                    mt: 2.5,
                                    pt: 2,
                                    borderTop: `1px solid ${alpha('#ffffff', 0.14)}`,
                                }}
                            >
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontWeight: 700,
                                        fontSize: '0.76rem',
                                        color: alpha('#ffffff', 0.72),
                                        mr: 0.5,
                                    }}
                                >
                                    {t('landing.availableIn')}
                                </Typography>
                                {LANGUAGE_OPTIONS.map((opt) => {
                                    const active = lang === opt.code;
                                    return (
                                        <Box
                                            key={opt.code}
                                            component="button"
                                            type="button"
                                            onClick={() => setLanguage(opt.code)}
                                            sx={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: 0.75,
                                                px: 1.25,
                                                py: 0.5,
                                                borderRadius: 999,
                                                cursor: 'pointer',
                                                border: '1px solid',
                                                borderColor: active
                                                    ? alpha('#fbbf24', 0.75)
                                                    : alpha('#ffffff', 0.2),
                                                bgcolor: active
                                                    ? alpha('#ffffff', 0.18)
                                                    : alpha('#ffffff', 0.07),
                                                color: '#ffffff',
                                                fontSize: '0.76rem',
                                                fontWeight: active ? 800 : 600,
                                                transition: 'all 140ms ease',
                                                '&:hover': {
                                                    bgcolor: alpha('#ffffff', 0.2),
                                                    borderColor: alpha('#ffffff', 0.45),
                                                },
                                            }}
                                        >
                                            <LanguageFlagIcon code={opt.code} width={18} height={13} />
                                            <span>{opt.label}</span>
                                        </Box>
                                    );
                                })}
                            </Stack>
                        </Box>

                        {/* RIGHT: LIVE INTERACTIVE TRY-IT-NOW CHESSBOARD CARD */}
                        <Paper
                            elevation={0}
                            sx={{
                                p: { xs: 2, sm: 2.5 },
                                borderRadius: 3.5,
                                bgcolor: '#ffffff',
                                color: '#0f172a',
                                boxShadow: '0 24px 60px -16px rgba(0, 0, 0, 0.45)',
                            }}
                        >
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                spacing={1}
                                mb={1.5}
                            >
                                <Box>
                                    <Stack direction="row" spacing={0.75} alignItems="center" mb={0.25}>
                                        <Chip
                                            size="small"
                                            label={t('landing.tryItLive')}
                                            sx={{
                                                height: 20,
                                                fontSize: '0.64rem',
                                                fontWeight: 900,
                                                bgcolor: '#fff7ed',
                                                color: ACCENT_ORANGE,
                                            }}
                                        />
                                        <Typography
                                            variant="caption"
                                            sx={{ fontWeight: 800, color: BRAND_BLUE }}
                                        >
                                            Elo {activeDemo.rating}
                                        </Typography>
                                    </Stack>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                        {activeDemo.title}
                                    </Typography>
                                </Box>

                                <Stack direction="row" spacing={0.5}>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        disabled={solved}
                                        onClick={() => setShowHint((h) => !h)}
                                        startIcon={<LightbulbOutlinedIcon sx={{ fontSize: 15 }} />}
                                        sx={{
                                            minWidth: 0,
                                            px: 1.25,
                                            borderRadius: 1.75,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.75rem',
                                            borderColor: '#cbd5e1',
                                            color: '#334155',
                                        }}
                                    >
                                        {t('landing.hint')}
                                    </Button>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        onClick={() => loadHeroPuzzle(demoIdx)}
                                        sx={{
                                            minWidth: 34,
                                            px: 0.75,
                                            borderRadius: 1.75,
                                            borderColor: '#cbd5e1',
                                            color: '#475569',
                                        }}
                                        aria-label="Reset demo puzzle"
                                    >
                                        <RestartAltRoundedIcon sx={{ fontSize: 16 }} />
                                    </Button>
                                </Stack>
                            </Stack>

                            {/* Sharp Square Interactive Chessboard */}
                            <ChessBoard
                                position={pos}
                                orientation="w"
                                interactive={!solved}
                                boardTheme="walnut"
                                lastMove={lastMove}
                                hintArrow={hintArrow}
                                feedback={feedback}
                                onMove={handleHeroMove}
                            />

                            {/* Compact Mule Mentor Feedback Footer */}
                            <Box
                                sx={{
                                    mt: 1.5,
                                    p: 1.35,
                                    borderRadius: 2.25,
                                    bgcolor: solved
                                        ? '#ecfdf5'
                                        : feedback === 'wrong'
                                          ? '#fff7ed'
                                          : showHint
                                            ? '#fefce8'
                                            : '#f8fafc',
                                    border: '1px solid',
                                    borderColor: solved
                                        ? '#a7f3d0'
                                        : feedback === 'wrong'
                                          ? '#fed7aa'
                                          : showHint
                                            ? '#fde68a'
                                            : '#e5e9f0',
                                }}
                            >
                                <Stack direction="row" spacing={1.25} alignItems="center">
                                    <MuleMentorMascot variant="avatar" width={48} height={64} />
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                display: 'block',
                                                fontWeight: 700,
                                                color: solved ? '#047857' : '#334155',
                                                lineHeight: 1.45,
                                            }}
                                        >
                                            {solved
                                                ? activeDemo.explanation
                                                : feedback === 'wrong'
                                                  ? t('landing.notQuiteLookForA')
                                                  : showHint
                                                    ? activeDemo.hint
                                                    : activeDemo.subtitle}
                                        </Typography>
                                    </Box>
                                    {solved && (
                                        <Button
                                            size="small"
                                            variant="contained"
                                            onClick={() => loadHeroPuzzle(demoIdx + 1)}
                                            sx={{
                                                px: 1.5,
                                                borderRadius: 1.75,
                                                textTransform: 'none',
                                                fontWeight: 800,
                                                fontSize: '0.74rem',
                                                bgcolor: SUCCESS_GREEN,
                                                flexShrink: 0,
                                                '&:hover': { bgcolor: '#047857' },
                                            }}
                                        >
                                            {t('landing.next')}
                                        </Button>
                                    )}
                                </Stack>
                            </Box>
                        </Paper>
                    </Box>
                </Container>
            </Box>

            {/* =======================================================
                3. MULE CHESS MENTOR SHOWCASE BAND
               ======================================================= */}
            <Box id="mentor" sx={{ py: { xs: 7, md: 10 }, bgcolor: '#ffffff', borderBottom: '1px solid #e5e9f0' }}>
                <Container maxWidth="lg">
                    <Box sx={{ textAlign: 'center', maxWidth: 660, mx: 'auto', mb: 5 }}>
                        <Typography
                            variant="caption"
                            sx={{
                                fontWeight: 800,
                                letterSpacing: '0.09em',
                                textTransform: 'uppercase',
                                color: BRAND_BLUE,
                            }}
                        >
                            {t('landing.personalGameDiagnostics')}
                        </Typography>
                        <Typography
                            variant="h3"
                            sx={{
                                fontWeight: 900,
                                letterSpacing: '-0.025em',
                                color: '#0f172a',
                                mt: 0.75,
                                mb: 1.25,
                                fontSize: { xs: '1.85rem', md: '2.4rem' },
                            }}
                        >
                            {t('landing.meetYourMuleChessMentor')}
                        </Typography>
                        <Typography variant="body1" sx={{ color: '#64748b', lineHeight: 1.65 }}>
                            {t('landing.insteadOfDrowningYouIn')}
                        </Typography>
                    </Box>

                    {/* Live Interactive Mentor Card Preview */}
                    <Paper
                        elevation={0}
                        sx={{
                            maxWidth: 920,
                            mx: 'auto',
                            borderRadius: 4,
                            overflow: 'hidden',
                            background: `linear-gradient(135deg, ${DEEP_NAVY} 0%, ${BRAND_BLUE} 100%)`,
                            p: { xs: 2.5, sm: 3.5 },
                            color: '#ffffff',
                            boxShadow: '0 20px 50px -20px rgba(15, 23, 42, 0.35)',
                        }}
                    >
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', sm: '170px minmax(0, 1fr)' },
                                gap: { xs: 2.5, sm: 3.5 },
                                alignItems: 'center',
                            }}
                        >
                            <Stack alignItems="center" spacing={0.75}>
                                <MuleMentorMascot
                                    variant="full"
                                    facing="right"
                                    pointStep={mentorIdx}
                                    greetKey={activeMentor.id}
                                    width={{ xs: 100, sm: 120 }}
                                />
                                <Chip
                                    size="small"
                                    label="Mule Chess Mentor"
                                    sx={{
                                        height: 22,
                                        fontSize: '0.68rem',
                                        fontWeight: 800,
                                        bgcolor: alpha('#ffffff', 0.16),
                                        color: '#fef3c7',
                                        border: `1px solid ${alpha('#fbbf24', 0.35)}`,
                                    }}
                                />
                            </Stack>

                            <Paper
                                key={activeMentor.id}
                                elevation={0}
                                sx={{
                                    p: { xs: 2.25, sm: 2.75 },
                                    borderRadius: 3,
                                    bgcolor: '#ffffff',
                                    color: '#0f172a',
                                    animation: `${fadeUp} 240ms ease`,
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    spacing={1}
                                    flexWrap="wrap"
                                    useFlexGap
                                    mb={0.75}
                                >
                                    <Typography variant="caption" sx={{ fontWeight: 800, color: BRAND_BLUE }}>
                                        {t('landing.hereSWhatISpotted')}
                                    </Typography>
                                    <Chip
                                        size="small"
                                        label={activeMentor.badge}
                                        sx={{
                                            height: 22,
                                            fontSize: '0.68rem',
                                            fontWeight: 800,
                                            bgcolor: '#fef2f2',
                                            color: LOSS_RED,
                                            border: '1px solid #fecaca',
                                        }}
                                    />
                                </Stack>

                                <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.6 }}>
                                    {activeMentor.title}
                                </Typography>
                                <Typography variant="body2" sx={{ color: '#475569', mb: 1.5, lineHeight: 1.55 }}>
                                    &ldquo;{activeMentor.quote}&rdquo;
                                </Typography>

                                <Box
                                    sx={{
                                        p: 1.5,
                                        borderRadius: 2,
                                        bgcolor: '#f8fafc',
                                        border: '1px solid #e5e9f0',
                                        mb: 1.75,
                                    }}
                                >
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 800,
                                            color: '#334155',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.06em',
                                            display: 'block',
                                            mb: 0.75,
                                        }}
                                    >
                                        {t('landing.whatYouShouldDo')}
                                    </Typography>
                                    <Stack spacing={0.65}>
                                        {activeMentor.steps.map((s) => (
                                            <Stack key={s} direction="row" spacing={0.85} alignItems="flex-start">
                                                <CheckCircleRoundedIcon
                                                    sx={{ fontSize: 16, color: SUCCESS_GREEN, mt: '2px', flexShrink: 0 }}
                                                />
                                                <Typography variant="caption" sx={{ color: '#334155', fontWeight: 500 }}>
                                                    {s}
                                                </Typography>
                                            </Stack>
                                        ))}
                                    </Stack>
                                </Box>

                                <Button
                                    size="small"
                                    variant="contained"
                                    endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
                                    onClick={() => router.push(isLoggedIn ? '/dashboard' : '/sign-up')}
                                    sx={{
                                        px: 2.25,
                                        py: 0.85,
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        bgcolor: ACCENT_ORANGE,
                                        '&:hover': { bgcolor: '#c2410c' },
                                    }}
                                >
                                    {activeMentor.cta}
                                </Button>
                            </Paper>
                        </Box>

                        {/* Interactive Switcher Pills */}
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 2.5 }}>
                            {mentorInsights.map((item, idx) => {
                                const active = idx === mentorIdx;
                                return (
                                    <Box
                                        key={item.id}
                                        component="button"
                                        type="button"
                                        onClick={() => setMentorIdx(idx)}
                                        sx={{
                                            px: 1.5,
                                            py: 0.65,
                                            borderRadius: 2,
                                            border: '1px solid',
                                            borderColor: active ? '#fbbf24' : alpha('#ffffff', 0.2),
                                            bgcolor: active ? alpha('#ffffff', 0.18) : alpha('#ffffff', 0.08),
                                            color: '#ffffff',
                                            fontWeight: active ? 800 : 600,
                                            fontSize: '0.76rem',
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 0.75,
                                        }}
                                    >
                                        <Box
                                            component="span"
                                            sx={{
                                                width: 18,
                                                height: 18,
                                                borderRadius: '50%',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '0.68rem',
                                                fontWeight: 800,
                                                bgcolor: active ? '#fbbf24' : alpha('#ffffff', 0.18),
                                                color: active ? '#0f172a' : '#ffffff',
                                            }}
                                        >
                                            {idx + 1}
                                        </Box>
                                        <span>{item.title}</span>
                                    </Box>
                                );
                            })}
                        </Stack>
                    </Paper>
                </Container>
            </Box>

            {/* =======================================================
                4. COMPLETE TRAINING SUITE (6-CARD GRID)
               ======================================================= */}
            <Box id="features" sx={{ py: { xs: 7, md: 10 } }}>
                <Container maxWidth="lg">
                    <Box sx={{ textAlign: 'center', maxWidth: 660, mx: 'auto', mb: 5.5 }}>
                        <Typography
                            variant="caption"
                            sx={{
                                fontWeight: 800,
                                letterSpacing: '0.09em',
                                textTransform: 'uppercase',
                                color: BRAND_BLUE,
                            }}
                        >
                            {t('landing.completeChessEcosystem')}
                        </Typography>
                        <Typography
                            variant="h3"
                            sx={{
                                fontWeight: 900,
                                letterSpacing: '-0.025em',
                                color: '#0f172a',
                                mt: 0.75,
                                mb: 1.25,
                                fontSize: { xs: '1.85rem', md: '2.4rem' },
                            }}
                        >
                            {t('landing.trainEveryPhaseOfThe')}
                        </Typography>
                        <Typography variant="body1" sx={{ color: '#64748b', lineHeight: 1.65 }}>
                            {t('landing.fromMove1ToCheckmate')}
                        </Typography>
                    </Box>

                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: '1fr',
                                sm: 'repeat(2, minmax(0, 1fr))',
                                lg: 'repeat(3, minmax(0, 1fr))',
                            },
                            gap: 2.75,
                        }}
                    >
                        {featureCards.map((card) => (
                            <Paper
                                key={card.id}
                                elevation={0}
                                onClick={() => router.push('/sign-in')}
                                sx={{
                                    position: 'relative',
                                    overflow: 'hidden',
                                    p: 2.75,
                                    borderRadius: 3.5,
                                    bgcolor: '#ffffff',
                                    border: '1px solid #e2e8f0',
                                    boxShadow: '0 8px 28px -12px rgba(15, 23, 42, 0.08)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    gap: 2.25,
                                    cursor: 'pointer',
                                    transition:
                                        'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), border-color 220ms ease, box-shadow 220ms ease',
                                    '&::before': {
                                        content: '""',
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        right: 0,
                                        height: 3,
                                        background: `linear-gradient(90deg, ${card.accent} 0%, ${alpha(card.accent, 0.35)} 100%)`,
                                        opacity: 0.72,
                                        transition: 'opacity 220ms ease',
                                    },
                                    '&:hover': {
                                        transform: 'translateY(-5px)',
                                        borderColor: alpha(card.accent, 0.42),
                                        boxShadow: `0 20px 40px -16px ${alpha(card.accent, 0.24)}`,
                                        '&::before': { opacity: 1 },
                                        '& .feature-board-frame': {
                                            transform: 'scale(1.035)',
                                        },
                                        '& .feature-cta-arrow': {
                                            transform: 'translateX(4px)',
                                        },
                                    },
                                }}
                            >
                                {/* Header + Copy */}
                                <Box>
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        mb={1.75}
                                    >
                                        <Box
                                            sx={{
                                                width: 44,
                                                height: 44,
                                                borderRadius: 2.5,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                bgcolor: alpha(card.accent, 0.1),
                                                border: `1px solid ${alpha(card.accent, 0.18)}`,
                                                color: card.accent,
                                            }}
                                        >
                                            {card.icon}
                                        </Box>
                                        <Chip
                                            size="small"
                                            label={card.tag}
                                            sx={{
                                                height: 24,
                                                px: 0.5,
                                                fontSize: '0.7rem',
                                                fontWeight: 800,
                                                letterSpacing: '0.01em',
                                                bgcolor: alpha(card.accent, 0.09),
                                                color: card.accent,
                                                border: `1px solid ${alpha(card.accent, 0.22)}`,
                                            }}
                                        />
                                    </Stack>

                                    <Typography
                                        variant="subtitle1"
                                        sx={{
                                            fontWeight: 800,
                                            fontSize: '1.05rem',
                                            letterSpacing: '-0.015em',
                                            color: '#0f172a',
                                            mb: 0.75,
                                        }}
                                    >
                                        {card.title}
                                    </Typography>
                                    <Typography
                                        variant="body2"
                                        sx={{ color: '#475569', lineHeight: 1.58, fontSize: '0.855rem' }}
                                    >
                                        {card.description}
                                    </Typography>
                                </Box>

                                {/* Framed Product Preview Stage */}
                                <Box>
                                    <Box
                                        sx={{
                                            p: 1.5,
                                            borderRadius: 2.75,
                                            background: `linear-gradient(145deg, ${alpha(card.accent, 0.06)} 0%, #f8fafc 65%, ${alpha(card.accent, 0.03)} 100%)`,
                                            border: `1px solid ${alpha(card.accent, 0.14)}`,
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1.75,
                                        }}
                                    >
                                        {/* Crisp Framed Mini Board with Last-Move Highlight */}
                                        <Box
                                            className="feature-board-frame"
                                            sx={{
                                                width: 122,
                                                flexShrink: 0,
                                                p: 0.5,
                                                borderRadius: 1.75,
                                                bgcolor: '#ffffff',
                                                border: '1px solid rgba(15, 23, 42, 0.09)',
                                                boxShadow: '0 8px 18px -6px rgba(15, 23, 42, 0.18)',
                                                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                                            }}
                                        >
                                            <Box sx={{ borderRadius: 1, overflow: 'hidden' }}>
                                                <MiniChessBoard
                                                    fen={card.fen}
                                                    lastMove={card.lastMove}
                                                    orientation="w"
                                                    boardTheme={card.boardTheme}
                                                    size="100%"
                                                    borderRadius={0}
                                                />
                                            </Box>
                                        </Box>

                                        {/* Feature-Specific Live UI Telemetry */}
                                        <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
                                            <Box>
                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    justifyContent="space-between"
                                                    spacing={0.5}
                                                >
                                                    <Typography
                                                        variant="caption"
                                                        noWrap
                                                        sx={{
                                                            fontWeight: 800,
                                                            color: '#0f172a',
                                                            fontSize: '0.76rem',
                                                        }}
                                                    >
                                                        {card.previewTitle}
                                                    </Typography>
                                                    {'evalBadge' in card && card.evalBadge && (
                                                        <Box
                                                            component="span"
                                                            sx={{
                                                                px: 0.65,
                                                                py: 0.15,
                                                                borderRadius: 1,
                                                                fontSize: '0.64rem',
                                                                fontWeight: 800,
                                                                bgcolor: '#0f172a',
                                                                color: '#ffffff',
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            {card.evalBadge}
                                                        </Box>
                                                    )}
                                                </Stack>
                                                <Typography
                                                    variant="caption"
                                                    noWrap
                                                    sx={{
                                                        display: 'block',
                                                        color: '#64748b',
                                                        fontSize: '0.69rem',
                                                        fontWeight: 600,
                                                        mt: 0.15,
                                                    }}
                                                >
                                                    {card.previewMove}
                                                </Typography>
                                            </Box>

                                            {'metrics' in card && card.metrics && (
                                                <Stack spacing={0.65}>
                                                    {card.metrics.map((m) => (
                                                        <Box key={m.label}>
                                                            <Stack
                                                                direction="row"
                                                                justifyContent="space-between"
                                                                alignItems="center"
                                                                mb={0.25}
                                                            >
                                                                <Typography
                                                                    sx={{
                                                                        fontSize: '0.66rem',
                                                                        fontWeight: 700,
                                                                        color: '#475569',
                                                                    }}
                                                                >
                                                                    {m.label}
                                                                </Typography>
                                                                <Typography
                                                                    sx={{
                                                                        fontSize: '0.66rem',
                                                                        fontWeight: 800,
                                                                        color: m.color,
                                                                    }}
                                                                >
                                                                    {m.value}
                                                                </Typography>
                                                            </Stack>
                                                            <Box
                                                                sx={{
                                                                    height: 5,
                                                                    borderRadius: 99,
                                                                    bgcolor: alpha('#0f172a', 0.08),
                                                                    overflow: 'hidden',
                                                                }}
                                                            >
                                                                <Box
                                                                    sx={{
                                                                        width: `${m.pct}%`,
                                                                        height: '100%',
                                                                        borderRadius: 99,
                                                                        bgcolor: m.color,
                                                                    }}
                                                                />
                                                            </Box>
                                                        </Box>
                                                    ))}
                                                </Stack>
                                            )}

                                            {'chips' in card && card.chips && (
                                                <Stack direction="row" flexWrap="wrap" gap={0.5}>
                                                    {card.chips.map((label) => (
                                                        <Box
                                                            key={label}
                                                            component="span"
                                                            sx={{
                                                                px: 0.75,
                                                                py: 0.25,
                                                                borderRadius: 1,
                                                                fontSize: '0.64rem',
                                                                fontWeight: 700,
                                                                bgcolor: '#ffffff',
                                                                color: '#334155',
                                                                border: '1px solid #e2e8f0',
                                                            }}
                                                        >
                                                            {label}
                                                        </Box>
                                                    ))}
                                                </Stack>
                                            )}

                                            {'elo' in card && card.elo && (
                                                <Box
                                                    sx={{
                                                        p: 0.9,
                                                        borderRadius: 1.5,
                                                        bgcolor: '#ffffff',
                                                        border: '1px solid #e2e8f0',
                                                        display: 'flex',
                                                        alignItems: 'baseline',
                                                        justifyContent: 'space-between',
                                                    }}
                                                >
                                                    <Box>
                                                        <Typography
                                                            sx={{
                                                                fontSize: '0.6rem',
                                                                fontWeight: 700,
                                                                color: '#64748b',
                                                                textTransform: 'uppercase',
                                                                letterSpacing: '0.04em',
                                                            }}
                                                        >
                                                            {t('landing.puzzleElo')}
                                                        </Typography>
                                                        <Typography
                                                            sx={{
                                                                fontSize: '1.1rem',
                                                                fontWeight: 900,
                                                                color: '#0f172a',
                                                                lineHeight: 1.1,
                                                            }}
                                                        >
                                                            {card.elo}
                                                        </Typography>
                                                    </Box>
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            px: 0.65,
                                                            py: 0.2,
                                                            borderRadius: 1,
                                                            fontSize: '0.68rem',
                                                            fontWeight: 800,
                                                            bgcolor: alpha(SUCCESS_GREEN, 0.12),
                                                            color: SUCCESS_GREEN,
                                                        }}
                                                    >
                                                        {card.eloDelta}
                                                    </Box>
                                                </Box>
                                            )}

                                            <Typography
                                                noWrap
                                                sx={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    alignSelf: 'flex-start',
                                                    px: 0.8,
                                                    py: 0.25,
                                                    borderRadius: 99,
                                                    fontSize: '0.64rem',
                                                    fontWeight: 800,
                                                    bgcolor: alpha(card.accent, 0.1),
                                                    color: card.accent,
                                                }}
                                            >
                                                {card.pill}
                                            </Typography>
                                        </Stack>
                                    </Box>

                                    {/* Subtle Footer Action */}
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        sx={{
                                            mt: 1.5,
                                            pt: 1.25,
                                            borderTop: '1px solid #f1f5f9',
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 800,
                                                fontSize: '0.78rem',
                                                color: card.accent,
                                            }}
                                        >
                                            {card.cta}
                                        </Typography>
                                        <ArrowForwardRoundedIcon
                                            className="feature-cta-arrow"
                                            sx={{
                                                fontSize: 16,
                                                color: card.accent,
                                                transition: 'transform 180ms ease',
                                            }}
                                        />
                                    </Stack>
                                </Box>
                            </Paper>
                        ))}
                    </Box>
                </Container>
            </Box>

            {/* =======================================================
                5. 10-TIER MASTERY ROADMAP STRIP
               ======================================================= */}
            <Box id="tiers" sx={{ py: { xs: 6, md: 8 }, bgcolor: '#ffffff', borderY: '1px solid #e5e9f0' }}>
                <Container maxWidth="lg">
                    <Stack
                        direction={{ xs: 'column', md: 'row' }}
                        alignItems={{ xs: 'flex-start', md: 'flex-end' }}
                        justifyContent="space-between"
                        spacing={2}
                        mb={3.5}
                    >
                        <Box>
                            <Typography
                                variant="caption"
                                sx={{
                                    fontWeight: 800,
                                    letterSpacing: '0.09em',
                                    textTransform: 'uppercase',
                                    color: ACCENT_ORANGE,
                                }}
                            >
                                {t('landing.structuredProgression')}
                            </Typography>
                            <Typography
                                variant="h4"
                                sx={{ fontWeight: 900, color: '#0f172a', mt: 0.5, letterSpacing: '-0.02em' }}
                            >
                                {t('landing.climbFromStarterToLegend')}
                            </Typography>
                        </Box>
                        <Typography variant="body2" sx={{ color: '#64748b', maxWidth: 420 }}>
                            {t('landing.starterLessonsAreAlwaysFree')}
                        </Typography>
                    </Stack>

                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: 'repeat(2, minmax(0, 1fr))',
                                sm: 'repeat(5, minmax(0, 1fr))',
                            },
                            gap: 1.5,
                        }}
                    >
                        {OPENING_TIERS.map((tier, idx) => {
                            const localizedTier = translateTierMeta(tier, lang);
                            return (
                                <Paper
                                    key={tier.id}
                                    elevation={0}
                                    sx={{
                                        p: 1.75,
                                        borderRadius: 2.75,
                                        bgcolor: !tier.isPro ? '#fff7ed' : '#f8fafc',
                                        border: '1px solid',
                                        borderColor: !tier.isPro ? '#fed7aa' : '#e5e9f0',
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" justifyContent="space-between" mb={0.5}>
                                        <Typography
                                            variant="caption"
                                            sx={{ fontWeight: 900, color: tier.accent, fontSize: '0.72rem' }}
                                        >
                                            {t('landing.tier', { idx: idx + 1 })}
                                        </Typography>
                                        <Chip
                                            size="small"
                                            label={tier.isPro ? 'PRO' : t('landing.free')}
                                            sx={{
                                                height: 18,
                                                fontSize: '0.6rem',
                                                fontWeight: 900,
                                                bgcolor: tier.isPro ? '#ffffff' : SUCCESS_GREEN,
                                                color: tier.isPro ? '#64748b' : '#ffffff',
                                                border: tier.isPro ? '1px solid #e2e8f0' : 'none',
                                            }}
                                        />
                                    </Stack>
                                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                        {localizedTier.name}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: '#64748b', display: 'block' }}>
                                        {localizedTier.tagline}
                                    </Typography>
                                </Paper>
                            );
                        })}
                    </Box>
                </Container>
            </Box>

            {/* =======================================================
                6. SIMPLE TRANSPARENT PRICING (Free vs All-Access Pro)
               ======================================================= */}
            <Box id="pricing" sx={{ py: { xs: 7, md: 10 } }}>
                <Container maxWidth="md">
                    <Box sx={{ textAlign: 'center', mb: 4 }}>
                        <Typography
                            variant="caption"
                            sx={{
                                fontWeight: 800,
                                letterSpacing: '0.09em',
                                textTransform: 'uppercase',
                                color: BRAND_BLUE,
                            }}
                        >
                            {t('landing.simplePricing')}
                        </Typography>
                        <Typography
                            variant="h3"
                            sx={{
                                fontWeight: 900,
                                letterSpacing: '-0.025em',
                                color: '#0f172a',
                                mt: 0.75,
                                mb: 1.5,
                                fontSize: { xs: '1.85rem', md: '2.4rem' },
                            }}
                        >
                            {t('landing.startFreeUnlockEverythingWith')}
                        </Typography>

                        {/* Monthly / Annual Billing Toggle */}
                        <Stack
                            direction="row"
                            spacing={0.5}
                            sx={{
                                display: 'inline-flex',
                                p: 0.5,
                                borderRadius: 2.5,
                                bgcolor: '#ffffff',
                                border: '1px solid #e2e8f0',
                            }}
                        >
                            {(
                                [
                                    { id: 'monthly', label: t('landing.monthly') },
                                    {
                                        id: 'annual',
                                        label: t('landing.annualSave25'),
                                    },
                                ] as const
                            ).map((opt) => {
                                const active = billing === opt.id;
                                return (
                                    <Box
                                        key={opt.id}
                                        component="button"
                                        type="button"
                                        onClick={() => setBilling(opt.id)}
                                        sx={{
                                            px: 2,
                                            py: 0.8,
                                            borderRadius: 2,
                                            border: 'none',
                                            cursor: 'pointer',
                                            bgcolor: active ? BRAND_BLUE : 'transparent',
                                            color: active ? '#ffffff' : '#475569',
                                            fontWeight: 800,
                                            fontSize: '0.82rem',
                                            transition: 'all 140ms ease',
                                        }}
                                    >
                                        {opt.label}
                                    </Box>
                                );
                            })}
                        </Stack>
                    </Box>

                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                            gap: 3,
                            alignItems: 'stretch',
                        }}
                    >
                        {/* Free Plan */}
                        <Paper
                            elevation={0}
                            sx={{
                                p: 3.5,
                                borderRadius: 3.5,
                                bgcolor: '#ffffff',
                                border: '1px solid #e5e9f0',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                            }}
                        >
                            <Box>
                                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                    {t('landing.freeStarter')}
                                </Typography>
                                <Stack direction="row" alignItems="baseline" spacing={0.75} my={1.5}>
                                    <Typography variant="h3" sx={{ fontWeight: 900, color: '#0f172a' }}>
                                        $0
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
                                        {t('landing.forever')}
                                    </Typography>
                                </Stack>
                                <Typography variant="body2" sx={{ color: '#64748b', mb: 2.5 }}>
                                    {t('landing.everythingYouNeedToConnect')}
                                </Typography>

                                <Stack spacing={1.25} mb={3}>
                                    {[
                                        t('landing.chessComGameSyncDashboard'),
                                        t('landing.muleChessMentorWeaknessDiagnostics'),
                                        t('landing.freeStarterLessonsInEvery2'),
                                        t('landing.fullLearnChessBasicsPractice'),
                                        t('landing.10RatedPuzzlesDayDaily'),
                                    ].map((f) => (
                                        <Stack key={f} direction="row" spacing={1} alignItems="flex-start">
                                            <CheckCircleRoundedIcon
                                                sx={{ fontSize: 18, color: SUCCESS_GREEN, mt: '2px', flexShrink: 0 }}
                                            />
                                            <Typography variant="body2" sx={{ color: '#334155', fontWeight: 500 }}>
                                                {f}
                                            </Typography>
                                        </Stack>
                                    ))}
                                </Stack>
                            </Box>

                            <Button
                                fullWidth
                                size="large"
                                variant="outlined"
                                onClick={() => router.push(isLoggedIn ? '/dashboard' : '/sign-up')}
                                sx={{
                                    py: 1.25,
                                    borderRadius: 2.25,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    borderColor: '#cbd5e1',
                                    color: '#0f172a',
                                    '&:hover': { borderColor: BRAND_BLUE, bgcolor: alpha(BRAND_BLUE, 0.04) },
                                }}
                            >
                                {isLoggedIn
                                    ? t('landing.goToDashboard')
                                    : t('landing.getStartedFree')}
                            </Button>
                        </Paper>

                        {/* All-Access Pro Plan */}
                        <Paper
                            elevation={0}
                            sx={{
                                p: 3.5,
                                borderRadius: 3.5,
                                bgcolor: '#ffffff',
                                border: `2px solid ${BRAND_BLUE}`,
                                boxShadow: `0 18px 40px -18px ${alpha(BRAND_BLUE, 0.35)}`,
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                            }}
                        >
                            <Box>
                                <Stack direction="row" alignItems="center" justifyContent="space-between">
                                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: BRAND_BLUE }}>
                                        Mule Chess Pro
                                    </Typography>
                                    <Chip
                                        size="small"
                                        label={
                                            billing === 'annual'
                                                ? t('landing.save25')
                                                : t('landing.allAccess')
                                        }
                                        sx={{
                                            height: 22,
                                            fontWeight: 900,
                                            fontSize: '0.66rem',
                                            bgcolor: '#fff7ed',
                                            color: ACCENT_ORANGE,
                                        }}
                                    />
                                </Stack>

                                <Stack direction="row" alignItems="baseline" spacing={0.75} my={1.5}>
                                    <Typography variant="h3" sx={{ fontWeight: 900, color: '#0f172a' }}>
                                        {billing === 'annual' ? '$4.49' : '$5.99'}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
                                        {t('landing.month')}
                                    </Typography>
                                </Stack>
                                <Typography variant="body2" sx={{ color: '#64748b', mb: 2.5 }}>
                                    {billing === 'annual'
                                        ? t('landing.billed5388YearlySave')
                                        : t('landing.billedMonthlyCancelAnytimeUnlock')}
                                </Typography>

                                <Stack spacing={1.25} mb={3}>
                                    {[
                                        t('landing.proAccessAcrossAllCourses'),
                                        t('landing.progressThroughAll10Mastery'),
                                        t('landing.personalizedLessonsBuiltDirectlyFrom'),
                                        t('landing.unlimitedRatedPuzzlesHard1600'),
                                        t('landing.fullVariationBreakdownDeepWeak'),
                                    ].map((f) => (
                                        <Stack key={f} direction="row" spacing={1} alignItems="flex-start">
                                            <CheckCircleRoundedIcon
                                                sx={{ fontSize: 18, color: BRAND_BLUE, mt: '2px', flexShrink: 0 }}
                                            />
                                            <Typography variant="body2" sx={{ color: '#0f172a', fontWeight: 600 }}>
                                                {f}
                                            </Typography>
                                        </Stack>
                                    ))}
                                </Stack>
                            </Box>

                            <Button
                                fullWidth
                                size="large"
                                variant="contained"
                                endIcon={<ArrowForwardRoundedIcon />}
                                onClick={() => router.push(isLoggedIn ? '/account/profile' : '/sign-up')}
                                sx={{
                                    py: 1.25,
                                    borderRadius: 2.25,
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    bgcolor: ACCENT_ORANGE,
                                    boxShadow: `0 10px 24px -8px ${alpha(ACCENT_ORANGE, 0.55)}`,
                                    '&:hover': { bgcolor: '#c2410c' },
                                }}
                            >
                                {isLoggedIn
                                    ? t('landing.manageProInProfile')
                                    : t('landing.startFreeUpgradeAnytime')}
                            </Button>
                        </Paper>
                    </Box>
                </Container>
            </Box>

            {/* =======================================================
                7. FINAL CTA BANNER + FOOTER
               ======================================================= */}
            <Container maxWidth="lg" sx={{ pb: 8 }}>
                <Paper
                    elevation={0}
                    sx={{
                        p: { xs: 3.5, md: 5 },
                        borderRadius: 4,
                        background: `linear-gradient(135deg, ${DEEP_NAVY} 0%, ${BRAND_BLUE} 100%)`,
                        color: '#ffffff',
                        textAlign: 'center',
                    }}
                >
                    <Typography
                        variant="h3"
                        sx={{
                            fontWeight: 900,
                            letterSpacing: '-0.025em',
                            mb: 1.25,
                            fontSize: { xs: '1.75rem', md: '2.35rem' },
                        }}
                    >
                        {t('landing.readyToPlugYourBiggest')}
                    </Typography>
                    <Typography
                        variant="body1"
                        sx={{ color: alpha('#ffffff', 0.82), maxWidth: 520, mx: 'auto', mb: 3 }}
                    >
                        {t('landing.syncYourChessComProfile')}
                    </Typography>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center">
                        <Button
                            size="large"
                            variant="contained"
                            endIcon={<ArrowForwardRoundedIcon />}
                            onClick={() => router.push(isLoggedIn ? '/dashboard' : '/sign-up')}
                            sx={{
                                px: 3.5,
                                py: 1.3,
                                borderRadius: 2.5,
                                textTransform: 'none',
                                fontWeight: 800,
                                bgcolor: ACCENT_ORANGE,
                                '&:hover': { bgcolor: '#c2410c' },
                            }}
                        >
                            {isLoggedIn
                                ? t('landing.openYourDashboard')
                                : t('landing.createFreeAccount')}
                        </Button>
                        {!isLoggedIn && (
                            <Button
                                size="large"
                                variant="outlined"
                                onClick={() => router.push('/sign-in')}
                                sx={{
                                    px: 3,
                                    py: 1.3,
                                    borderRadius: 2.5,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderColor: alpha('#ffffff', 0.35),
                                    color: '#ffffff',
                                    '&:hover': {
                                        borderColor: '#ffffff',
                                        bgcolor: alpha('#ffffff', 0.1),
                                    },
                                }}
                            >
                                {t('landing.signIn')}
                            </Button>
                        )}
                    </Stack>
                </Paper>
            </Container>

            <Box component="footer" sx={{ borderTop: '1px solid #e5e9f0', bgcolor: '#ffffff', py: 3.5 }}>
                <Container maxWidth="lg">
                    <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={2}
                    >
                        <Logo href="/" />
                        <Stack direction="row" spacing={2.5} alignItems="center">
                            <Link
                                component={RouterLink}
                                href="/privacy"
                                underline="hover"
                                sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b' }}
                            >
                                {t('landing.privacyPolicy')}
                            </Link>
                            <Link
                                component={RouterLink}
                                href="/terms"
                                underline="hover"
                                sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b' }}
                            >
                                {t('landing.termsOfService')}
                            </Link>
                        </Stack>
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                            © {new Date().getFullYear()} Mule Chess ·{' '}
                            {t('landing.builtForAmbitiousChessPlayers')}
                        </Typography>
                    </Stack>
                </Container>
            </Box>
        </Box>
    );
}
