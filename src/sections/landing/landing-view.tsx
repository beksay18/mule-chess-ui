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
import { useAppLanguage } from 'src/utils/i18n';
import {
    parseFen,
    applyUciMove,
    type ChessPosition,
} from 'src/utils/chess-engine';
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
const HERO_DEMO_PUZZLES = [
    {
        id: 'hero-1',
        title: 'Morphy’s Opera Mate in 2',
        subtitle: 'White to move · Sacrifice the queen to open the d-file!',
        rating: 1380,
        fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16',
        moves: ['b3b8', 'd7b8', 'd1d8'],
        hint: 'Give up your queen on b8 to deflect the d7 knight, then mate on d8!',
        explanation: '1. Qb8+!! Nxb8 2. Rd8# — Paul Morphy’s immortal checkmate!',
    },
    {
        id: 'hero-2',
        title: 'Philidor’s Smothered Mate',
        subtitle: 'White to move · Seal Black’s king inside the corner!',
        rating: 1680,
        fen: 'r5rk/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1',
        moves: ['b3g8', 'a8g8', 'h6f7'],
        hint: 'Sacrifice your queen on g8 so Black’s rook blocks the final escape square!',
        explanation: '1. Qg8+!! Rxg8 2. Nf7# — textbook smothered checkmate!',
    },
    {
        id: 'hero-3',
        title: 'Back-Rank Deflection',
        subtitle: 'White to move · Overload Black’s sole back-rank rook!',
        rating: 1410,
        fen: '2r3k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
        moves: ['d2d8', 'c8d8', 'd1d8'],
        hint: 'Sacrifice your queen on d8 to drag Black’s c8 rook off guard!',
        explanation: '1. Qd8+! Rxd8 2. Rxd8# finishes cleanly on the 8th rank.',
    },
];

const MENTOR_PREVIEW_INSIGHTS = [
    {
        id: 'm-1',
        badge: '34% win · 18 games',
        title: 'Struggling vs French Defense as White',
        quote:
            'You are dropping central space on move 5 in the French Defense. Tighten your e5 Advance setup and attack d5 early.',
        steps: [
            'Run the free Starter lessons in your French Defense (White) course.',
            'Inspect your 11 losses in the Weak Lines tab to spot the turning move.',
            'Play 2 focused Chess.com games applying the corrected first 6 moves.',
        ],
        cta: 'Train French Defense',
    },
    {
        id: 'm-2',
        badge: '41% win · 24 games',
        title: 'Leaky Rook & Pawn Endgames',
        quote:
            'You enter endgames equal or better, but passive rooks and late king activation are costing you half-points.',
        steps: [
            'Place your rook behind passed pawns in every rook endgame.',
            'Activate your king immediately once queens leave the board.',
            'Complete Starter & Beginner drills in the Endgame section.',
        ],
        cta: 'Train Endgames',
    },
    {
        id: 'm-3',
        badge: '39% win · moves 12–24',
        title: 'Tactical Oversights in Sharp Middlegames',
        quote:
            'Most quick losses come from missed knight forks and undefended back ranks during moves 12 to 24.',
        steps: [
            'Scan Checks, Captures, and Threats before every middlegame move.',
            'Warm up with 5 Rated Puzzles before playing rated Blitz or Rapid.',
            'Drill Tactical Skirmishes inside the Middlegame section.',
        ],
        cta: 'Train Tactics',
    },
];

const FEATURE_CARDS = [
    {
        id: 'openings',
        icon: <MenuBookOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: BRAND_BLUE,
        boardTheme: 'walnut' as const,
        title: 'Openings (White & Black)',
        description:
            'Auto-maps every opening from your Chess.com history with real win rates, total games, and personalized 10-tier courses.',
        fen: 'r1bqkbnr/pp1ppppp/2n5/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
        lastMove: { from: 'g1', to: 'f3' },
        tag: '10 Tiers',
        cta: 'Explore Openings',
        previewTitle: 'Sicilian Defense',
        previewMove: '1. e4 c5 2. Nf3 Nc6',
        metrics: [
            { label: 'White', value: '62%', pct: 62, color: SUCCESS_GREEN },
            { label: 'Black', value: '54%', pct: 54, color: BRAND_BLUE },
        ],
        pill: '+14% win rate lift',
    },
    {
        id: 'middlegame',
        icon: <TrackChangesOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: '#0284c7',
        boardTheme: 'nordic' as const,
        title: 'Middlegame Mastery',
        description:
            'Analyzes Kingside Attacks, Pawn Breaks, Outposts, Rook Lifts, and Opposite-Side Castling directly from your games.',
        fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p1N1/2B1P3/3P4/PPP2PPP/RNBQ1RK1 w - - 0 7',
        lastMove: { from: 'f3', to: 'g5' },
        tag: '8 Themes',
        cta: 'Explore Middlegame',
        previewTitle: 'Kingside Attack',
        previewMove: '7. Ng5! · Attack f7',
        chips: ['Outposts', 'Pawn Breaks', 'Rook Lifts'],
        evalBadge: '+2.4',
        pill: 'Game-matched drills',
    },
    {
        id: 'endgame',
        icon: <EmojiEventsOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: SUCCESS_GREEN,
        boardTheme: 'emerald' as const,
        title: 'Endgame Conversions',
        description:
            'Turn winning advantages into full points across Rook, Pawn, Queen, Bishop, and Knight endgames.',
        fen: '8/3k1P2/8/3K4/8/8/r7/4R3 w - - 0 50',
        lastMove: { from: 'f6', to: 'f7' },
        tag: '8 Endgames',
        cta: 'Explore Endgames',
        previewTitle: 'Lucena Bridge',
        previewMove: '50. f7! · Winning',
        metrics: [{ label: 'Conversion', value: '92%', pct: 92, color: SUCCESS_GREEN }],
        evalBadge: '+5.8',
        pill: 'Rook & Pawn technique',
    },
    {
        id: 'learn',
        icon: <SchoolOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: '#7c3aed',
        boardTheme: 'emerald' as const,
        title: 'Learn Chess & Practice',
        description:
            '25 interactive modules & 85 stages covering piece movement, tactical motifs, and checkmate patterns with Mule Gems.',
        fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4',
        lastMove: { from: 'd1', to: 'h5' },
        tag: '85 Stages',
        cta: 'Start Learning',
        previewTitle: 'Checkmate Motifs',
        previewMove: 'Stage 14 / 85',
        metrics: [{ label: 'Module', value: '85%', pct: 85, color: '#7c3aed' }],
        pill: '+30 Mule Gems',
    },
    {
        id: 'puzzles',
        icon: <ExtensionOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: ACCENT_ORANGE,
        boardTheme: 'walnut' as const,
        title: 'Rated Tactical Puzzles',
        description:
            'Climb your live Puzzle Elo with adaptive Rated Mix, Daily Puzzle challenges, and 7 focused tactical themes.',
        fen: 'r5rk/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1',
        lastMove: { from: 'b3', to: 'g8' },
        tag: 'Live Elo',
        cta: 'Solve Puzzles',
        previewTitle: 'Smothered Mate',
        previewMove: '1. Qg8+!! Rxg8 2. Nf7#',
        elo: '1680',
        eloDelta: '+14',
        pill: 'Daily Streak · 6d',
    },
    {
        id: 'diagnostics',
        icon: <SpeedRoundedIcon sx={{ fontSize: 21 }} />,
        accent: '#0f766e',
        boardTheme: 'nordic' as const,
        title: 'Weaker Sides Diagnostics',
        description:
            'Instant Chess.com game review showing color splits, Opening/Middlegame/Endgame accuracy, and timeout leaks.',
        fen: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQR1K1 w - - 0 10',
        lastMove: { from: 'f1', to: 'e1' },
        tag: 'Chess.com Sync',
        cta: 'Run Diagnostics',
        previewTitle: 'Phase Accuracy',
        previewMove: 'Last 50 games',
        metrics: [
            { label: 'Opening', value: '84%', pct: 84, color: SUCCESS_GREEN },
            { label: 'Middlegame', value: '71%', pct: 71, color: '#0284c7' },
            { label: 'Endgame', value: '58%', pct: 58, color: ACCENT_ORANGE },
        ],
        pill: 'Leak spotted: Endgame',
    },
];

const HERO_DEMO_PUZZLES_ES = [
    {
        id: 'hero-1',
        title: 'Mate de la Ópera de Morphy en 2',
        subtitle: 'Juegan Blancas · ¡Sacrifica la dama para abrir la columna d!',
        rating: 1380,
        fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16',
        moves: ['b3b8', 'd7b8', 'd1d8'],
        hint: '¡Sacrifica tu dama en b8 para desviar al caballo de d7 y dar mate en d8!',
        explanation: '1. Db8+!! Cxb8 2. Td8# — ¡el jaque mate inmortal de Paul Morphy!',
    },
    {
        id: 'hero-2',
        title: 'Mate de la Coz de Philidor',
        subtitle: 'Juegan Blancas · ¡Encierra al rey negro en la esquina!',
        rating: 1680,
        fen: 'r5rk/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1',
        moves: ['b3g8', 'a8g8', 'h6f7'],
        hint: '¡Sacrifica tu dama en g8 para que la torre negra bloquee su propia casilla de escape!',
        explanation: '1. Dg8+!! Txg8 2. Cf7# — ¡un mate de la coz de manual!',
    },
    {
        id: 'hero-3',
        title: 'Desviación en la Última Fila',
        subtitle: 'Juegan Blancas · ¡Sobrecarga la única torre negra en la octava fila!',
        rating: 1410,
        fen: '2r3k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
        moves: ['d2d8', 'c8d8', 'd1d8'],
        hint: '¡Sacrifica tu dama en d8 para desviar la torre negra de c8!',
        explanation: '1. Dd8+! Txd8 2. Txd8# remata limpiamente en la octava fila.',
    },
];

const MENTOR_PREVIEW_INSIGHTS_ES = [
    {
        id: 'm-1',
        badge: '34% victorias · 18 partidas',
        title: 'Dificultades contra la Defensa Francesa con Blancas',
        quote:
            'Estás perdiendo espacio central en la jugada 5 contra la Defensa Francesa. Refuerza tu variante del Avance con e5 y presiona d5 temprano.',
        steps: [
            'Completa las lecciones Starter gratuitas en tu curso de Defensa Francesa (Blancas).',
            'Revisa tus 11 derrotas en Líneas Débiles para detectar la jugada clave.',
            'Juega 2 partidas en Chess.com aplicando las primeras 6 jugadas corregidas.',
        ],
        cta: 'Entrenar Defensa Francesa',
    },
    {
        id: 'm-2',
        badge: '41% victorias · 24 partidas',
        title: 'Finales de Torres y Peones Irregulares',
        quote:
            'Llegas a los finales igualado o mejor, pero las torres pasivas y activar tarde el rey te están costando medios puntos.',
        steps: [
            'Coloca tu torre detrás de los peones pasados en cada final de torres.',
            'Activa tu rey de inmediato en cuanto se cambien las damas.',
            'Completa los ejercicios Starter y Principiante en la sección Finales.',
        ],
        cta: 'Entrenar Finales',
    },
    {
        id: 'm-3',
        badge: '39% victorias · jugadas 12–24',
        title: 'Despistes Tácticos en Medios Juegos Agudos',
        quote:
            'La mayoría de las derrotas rápidas vienen de tenedores de caballo omitidos y la última fila indefensa entre las jugadas 12 y 24.',
        steps: [
            'Revisa Jaques, Capturas y Amenazas antes de cada jugada del medio juego.',
            'Calienta con 5 Problemas con Elo antes de jugar Blitz o Rápidas.',
            'Practica Escaramuzas Tácticas en la sección de Medio Juego.',
        ],
        cta: 'Entrenar Táctica',
    },
];

const FEATURE_CARDS_ES = [
    {
        id: 'openings',
        icon: <MenuBookOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: BRAND_BLUE,
        boardTheme: 'walnut' as const,
        title: 'Aperturas (Blancas y Negras)',
        description:
            'Mapea automáticamente cada apertura de tu historial en Chess.com con porcentajes reales y cursos personalizados en 10 niveles.',
        fen: 'r1bqkbnr/pp1ppppp/2n5/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
        lastMove: { from: 'g1', to: 'f3' },
        tag: '10 Niveles',
        cta: 'Explorar Aperturas',
        previewTitle: 'Defensa Siciliana',
        previewMove: '1. e4 c5 2. Cf3 Cc6',
        metrics: [
            { label: 'Blancas', value: '62%', pct: 62, color: SUCCESS_GREEN },
            { label: 'Negras', value: '54%', pct: 54, color: BRAND_BLUE },
        ],
        pill: '+14% mejora en victorias',
    },
    {
        id: 'middlegame',
        icon: <TrackChangesOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: '#0284c7',
        boardTheme: 'nordic' as const,
        title: 'Dominio del Medio Juego',
        description:
            'Analiza Ataques al Flanco de Rey, Rupturas de Peón, Casillas Fuertes, Elevaciones de Torre y Enroques Opuestos desde tus partidas.',
        fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p1N1/2B1P3/3P4/PPP2PPP/RNBQ1RK1 w - - 0 7',
        lastMove: { from: 'f3', to: 'g5' },
        tag: '8 Temas',
        cta: 'Explorar Medio Juego',
        previewTitle: 'Ataque al Flanco de Rey',
        previewMove: '7. Cg5! · Ataque en f7',
        chips: ['Casillas Fuertes', 'Rupturas', 'Torres'],
        evalBadge: '+2.4',
        pill: 'Ejercicios de tus partidas',
    },
    {
        id: 'endgame',
        icon: <EmojiEventsOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: SUCCESS_GREEN,
        boardTheme: 'emerald' as const,
        title: 'Conversión de Finales',
        description:
            'Convierte ventajas ganadoras en puntos completos en finales de Torres, Peones, Damas, Alfiles y Caballos.',
        fen: '8/3k1P2/8/3K4/8/8/r7/4R3 w - - 0 50',
        lastMove: { from: 'f6', to: 'f7' },
        tag: '8 Finales',
        cta: 'Explorar Finales',
        previewTitle: 'Puente de Lucena',
        previewMove: '50. f7! · Ganador',
        metrics: [{ label: 'Conversión', value: '92%', pct: 92, color: SUCCESS_GREEN }],
        evalBadge: '+5.8',
        pill: 'Técnica de Torre y Peón',
    },
    {
        id: 'learn',
        icon: <SchoolOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: '#7c3aed',
        boardTheme: 'emerald' as const,
        title: 'Aprende Ajedrez y Práctica',
        description:
            '25 módulos interactivos y 85 etapas sobre movimiento de piezas, motivos tácticos y patrones de mate con Gemas Mule.',
        fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4',
        lastMove: { from: 'd1', to: 'h5' },
        tag: '85 Etapas',
        cta: 'Empezar a Aprender',
        previewTitle: 'Motivos de Jaque Mate',
        previewMove: 'Etapa 14 / 85',
        metrics: [{ label: 'Módulo', value: '85%', pct: 85, color: '#7c3aed' }],
        pill: '+30 Gemas Mule',
    },
    {
        id: 'puzzles',
        icon: <ExtensionOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: ACCENT_ORANGE,
        boardTheme: 'walnut' as const,
        title: 'Problemas Tácticos con Elo',
        description:
            'Sube tu Elo de Táctica en vivo con Mezcla Adaptativa, el Problema Diario y 7 temas tácticos enfocados.',
        fen: 'r5rk/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1',
        lastMove: { from: 'b3', to: 'g8' },
        tag: 'Elo en Vivo',
        cta: 'Resolver Problemas',
        previewTitle: 'Mate de la Coz',
        previewMove: '1. Dg8+!! Txg8 2. Cf7#',
        elo: '1680',
        eloDelta: '+14',
        pill: 'Racha Diaria · 6d',
    },
    {
        id: 'diagnostics',
        icon: <SpeedRoundedIcon sx={{ fontSize: 21 }} />,
        accent: '#0f766e',
        boardTheme: 'nordic' as const,
        title: 'Diagnóstico de Puntos Débiles',
        description:
            'Revisión instantánea de Chess.com con resultados por color, precisión en Apertura/Medio Juego/Final y pérdidas por tiempo.',
        fen: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQR1K1 w - - 0 10',
        lastMove: { from: 'f1', to: 'e1' },
        tag: 'Sincro Chess.com',
        cta: 'Ver Diagnóstico',
        previewTitle: 'Precisión por Fase',
        previewMove: 'Últimas 50 partidas',
        metrics: [
            { label: 'Apertura', value: '84%', pct: 84, color: SUCCESS_GREEN },
            { label: 'Medio Juego', value: '71%', pct: 71, color: '#0284c7' },
            { label: 'Final', value: '58%', pct: 58, color: ACCENT_ORANGE },
        ],
        pill: 'Fuga detectada: Finales',
    },
];

const HERO_DEMO_PUZZLES_PT = [
    {
        id: 'hero-1',
        title: 'Mate da Ópera de Morphy em 2',
        subtitle: 'Jogam as Brancas · Sacrifique a dama para abrir a coluna d!',
        rating: 1380,
        fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16',
        moves: ['b3b8', 'd7b8', 'd1d8'],
        hint: 'Sacrifique sua dama em b8 para desviar o cavalo de d7 e dar xeque-mate em d8!',
        explanation: '1. Qb8+!! Nxb8 2. Rd8# — o xeque-mate imortal de Paul Morphy!',
    },
    {
        id: 'hero-2',
        title: 'Mate Sufocado de Philidor',
        subtitle: 'Jogam as Brancas · Tranque o rei preto no canto!',
        rating: 1680,
        fen: 'r5rk/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1',
        moves: ['b3g8', 'a8g8', 'h6f7'],
        hint: 'Sacrifique sua dama em g8 para que a torre preta bloqueie a última casa de fuga!',
        explanation: '1. Qg8+!! Rxg8 2. Nf7# — um mate sufocado de manual!',
    },
    {
        id: 'hero-3',
        title: 'Desvio na Oitava Fileira',
        subtitle: 'Jogam as Brancas · Sobrecarregue a única torre preta da última fileira!',
        rating: 1410,
        fen: '2r3k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
        moves: ['d2d8', 'c8d8', 'd1d8'],
        hint: 'Sacrifique sua dama em d8 para tirar a torre preta de c8 da defesa!',
        explanation: '1. Qd8+! Rxd8 2. Rxd8# finaliza com precisão na oitava fileira.',
    },
];

const MENTOR_PREVIEW_INSIGHTS_PT = [
    {
        id: 'm-1',
        badge: '34% vitórias · 18 partidas',
        title: 'Dificuldades contra a Defesa Francesa de Brancas',
        quote:
            'Você está perdendo espaço central no lance 5 contra a Defesa Francesa. Ajuste sua Variante do Avanço com e5 e pressione d5 cedo.',
        steps: [
            'Faça as lições Starter gratuitas no seu curso de Defesa Francesa (Brancas).',
            'Analise suas 11 derrotas na aba Variantes Fracas para achar o lance decisivo.',
            'Jogue 2 partidas focadas no Chess.com aplicando os primeiros 6 lances corrigidos.',
        ],
        cta: 'Treinar Defesa Francesa',
    },
    {
        id: 'm-2',
        badge: '41% vitórias · 24 partidas',
        title: 'Finais de Torres e Peões Irregulares',
        quote:
            'Você chega aos finais igualado ou melhor, mas torres passivas e ativação tardia do rei estão custando meios pontos.',
        steps: [
            'Coloque sua torre atrás dos peões passados em todo final de torres.',
            'Ative seu rei imediatamente assim que as damas saírem do tabuleiro.',
            'Complete os treinos Starter e Iniciante na seção de Finais.',
        ],
        cta: 'Treinar Finais',
    },
    {
        id: 'm-3',
        badge: '39% vitórias · lances 12–24',
        title: 'Deslizes Táticos em Meio-Jogos Agudos',
        quote:
            'A maioria das derrotas rápidas vem de garfos de cavalo não vistos e última fileira indefesa entre os lances 12 e 24.',
        steps: [
            'Cheque Xeques, Capturas e Ameaças antes de cada lance no meio-jogo.',
            'Aqueça com 5 Exercícios Ranqueados antes de jogar Blitz ou Rápidas.',
            'Treine Escaramuças Táticas na seção de Meio-Jogo.',
        ],
        cta: 'Treinar Tática',
    },
];

const FEATURE_CARDS_PT = [
    {
        id: 'openings',
        icon: <MenuBookOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: BRAND_BLUE,
        boardTheme: 'walnut' as const,
        title: 'Aberturas (Brancas e Pretas)',
        description:
            'Mapeia automaticamente cada abertura do seu histórico no Chess.com com taxas reais de vitória, total de partidas e cursos em 10 níveis.',
        fen: 'r1bqkbnr/pp1ppppp/2n5/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
        lastMove: { from: 'g1', to: 'f3' },
        tag: '10 Níveis',
        cta: 'Explorar Aberturas',
        previewTitle: 'Defesa Siciliana',
        previewMove: '1. e4 c5 2. Nf3 Nc6',
        metrics: [
            { label: 'Brancas', value: '62%', pct: 62, color: SUCCESS_GREEN },
            { label: 'Pretas', value: '54%', pct: 54, color: BRAND_BLUE },
        ],
        pill: '+14% ganho de vitórias',
    },
    {
        id: 'middlegame',
        icon: <TrackChangesOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: '#0284c7',
        boardTheme: 'nordic' as const,
        title: 'Domínio do Meio-Jogo',
        description:
            'Analisa Ataques na Ala do Rei, Rupturas de Peão, Postos Avançados, Elevações de Torre e Roques Opostos direto das suas partidas.',
        fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p1N1/2B1P3/3P4/PPP2PPP/RNBQ1RK1 w - - 0 7',
        lastMove: { from: 'f3', to: 'g5' },
        tag: '8 Temas',
        cta: 'Explorar Meio-Jogo',
        previewTitle: 'Ataque na Ala do Rei',
        previewMove: '7. Ng5! · Ataque em f7',
        chips: ['Postos Avançados', 'Rupturas', 'Torres'],
        evalBadge: '+2.4',
        pill: 'Treinos das suas partidas',
    },
    {
        id: 'endgame',
        icon: <EmojiEventsOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: SUCCESS_GREEN,
        boardTheme: 'emerald' as const,
        title: 'Conversão de Finais',
        description:
            'Converta vantagens ganhas em pontos inteiros em finais de Torres, Peões, Damas, Bispos e Cavalos.',
        fen: '8/3k1P2/8/3K4/8/8/r7/4R3 w - - 0 50',
        lastMove: { from: 'f6', to: 'f7' },
        tag: '8 Finais',
        cta: 'Explorar Finais',
        previewTitle: 'Ponte de Lucena',
        previewMove: '50. f7! · Vencedor',
        metrics: [{ label: 'Conversão', value: '92%', pct: 92, color: SUCCESS_GREEN }],
        evalBadge: '+5.8',
        pill: 'Técnica de Torre e Peão',
    },
    {
        id: 'learn',
        icon: <SchoolOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: '#7c3aed',
        boardTheme: 'emerald' as const,
        title: 'Aprenda Xadrez e Pratique',
        description:
            '25 módulos interativos e 85 etapas cobrindo movimento das peças, motivos táticos e padrões de xeque-mate com Mule Gems.',
        fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4',
        lastMove: { from: 'd1', to: 'h5' },
        tag: '85 Etapas',
        cta: 'Começar a Aprender',
        previewTitle: 'Motivos de Xeque-Mate',
        previewMove: 'Etapa 14 / 85',
        metrics: [{ label: 'Módulo', value: '85%', pct: 85, color: '#7c3aed' }],
        pill: '+30 Mule Gems',
    },
    {
        id: 'puzzles',
        icon: <ExtensionOutlinedIcon sx={{ fontSize: 21 }} />,
        accent: ACCENT_ORANGE,
        boardTheme: 'walnut' as const,
        title: 'Exercícios Táticos Ranqueados',
        description:
            'Suba seu Elo de Tática ao vivo com Mix Ranqueado adaptativo, Desafio Diário e 7 temas táticos focados.',
        fen: 'r5rk/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1',
        lastMove: { from: 'b3', to: 'g8' },
        tag: 'Elo ao Vivo',
        cta: 'Resolver Exercícios',
        previewTitle: 'Mate Sufocado',
        previewMove: '1. Qg8+!! Rxg8 2. Nf7#',
        elo: '1680',
        eloDelta: '+14',
        pill: 'Sequência Diária · 6d',
    },
    {
        id: 'diagnostics',
        icon: <SpeedRoundedIcon sx={{ fontSize: 21 }} />,
        accent: '#0f766e',
        boardTheme: 'nordic' as const,
        title: 'Diagnóstico de Pontos Fracos',
        description:
            'Revisão instantânea do Chess.com com resultados por cor, precisão em Abertura/Meio-Jogo/Final e derrotas no tempo.',
        fen: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQR1K1 w - - 0 10',
        lastMove: { from: 'f1', to: 'e1' },
        tag: 'Sincro Chess.com',
        cta: 'Rodar Diagnóstico',
        previewTitle: 'Precisão por Fase',
        previewMove: 'Últimas 50 partidas',
        metrics: [
            { label: 'Abertura', value: '84%', pct: 84, color: SUCCESS_GREEN },
            { label: 'Meio-Jogo', value: '71%', pct: 71, color: '#0284c7' },
            { label: 'Final', value: '58%', pct: 58, color: ACCENT_ORANGE },
        ],
        pill: 'Falha detectada: Final',
    },
];

function checkLoggedIn(): boolean {
    const token = SessionStorage.getJSONValue('access-token');
    return Boolean(token?.['access-token']);
}

export function LandingView() {
    const router = useRouter();
    const { lang, setLanguage, pick } = useAppLanguage();
    const isLoggedIn = useMemo(() => checkLoggedIn(), []);
    const demoPuzzles = pick(HERO_DEMO_PUZZLES, HERO_DEMO_PUZZLES_ES, HERO_DEMO_PUZZLES_PT);
    const mentorInsights = pick(
        MENTOR_PREVIEW_INSIGHTS,
        MENTOR_PREVIEW_INSIGHTS_ES,
        MENTOR_PREVIEW_INSIGHTS_PT
    );
    const featureCards = pick(FEATURE_CARDS, FEATURE_CARDS_ES, FEATURE_CARDS_PT);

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
            setMentorIdx((prev) => (prev + 1) % MENTOR_PREVIEW_INSIGHTS.length);
        }, 10000);
        return () => window.clearInterval(id);
    }, []);

    const loadHeroPuzzle = (idx: number) => {
        const next = HERO_DEMO_PUZZLES[idx % HERO_DEMO_PUZZLES.length];
        setDemoIdx(idx % HERO_DEMO_PUZZLES.length);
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
                pick(
                    'Enter a valid Chess.com username (3–40 letters, numbers, _ or -).',
                    'Ingresa un usuario válido de Chess.com (3–40 letras, números, _ o -).',
                    'Digite um usuário válido do Chess.com (3–40 letras, números, _ ou -).'
                )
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
                    ? pick(
                          `Chess.com account "${cleaned}" was not found. Please check the spelling.`,
                          `No se encontró la cuenta "${cleaned}" en Chess.com. Revisa cómo está escrita.`,
                          `A conta "${cleaned}" não foi encontrada no Chess.com. Verifique a grafia.`
                      )
                    : pick(
                          'Could not verify with Chess.com right now. Please try again.',
                          'No se pudo verificar con Chess.com en este momento. Inténtalo de nuevo.',
                          'Não foi possível verificar no Chess.com agora. Tente novamente.'
                      )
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
                                { label: pick('Features', 'Funciones', 'Recursos'), href: '#features' },
                                { label: 'Mule Mentor', href: '#mentor' },
                                {
                                    label: pick('10-Tier Path', 'Ruta de 10 Niveles', 'Trilha de 10 Níveis'),
                                    href: '#tiers',
                                },
                                { label: pick('Pricing', 'Precios', 'Preços'), href: '#pricing' },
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
                                    {pick('Learn', 'Aprender', 'Aprender')}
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
                                label={pick(
                                    'Chess.com Connected Analytics & Training',
                                    'Análisis y Entrenamiento Conectados con Chess.com',
                                    'Análise e Treinamento Conectados ao Chess.com'
                                )}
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
                                {pick(
                                    'Turn your games into a ',
                                    'Convierte tus partidas en un ',
                                    'Transforme suas partidas em um '
                                )}
                                <Box component="span" sx={{ color: '#fbbf24' }}>
                                    {pick(
                                        'sharper repertoire.',
                                        'repertorio más preciso.',
                                        'repertório mais afiado.'
                                    )}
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
                                {pick(
                                    'Connect your Chess.com account in seconds. Your Mule Chess Mentor pinpoints your weaker openings, middlegame leaks, and endgame slips — then builds interactive 10-tier lessons straight from your own games.',
                                    'Conecta tu cuenta de Chess.com en segundos. Tu Mule Chess Mentor detecta tus aperturas más débiles, errores de medio juego y fallos en finales, y crea lecciones interactivas en 10 niveles directo desde tus propias partidas.',
                                    'Conecte sua conta do Chess.com em segundos. Seu Mule Mentor identifica suas aberturas mais fracas, falhas no meio-jogo e deslizes nos finais — e cria lições interativas em 10 níveis direto das suas próprias partidas.'
                                )}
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
                                    placeholder={pick(
                                        'Enter your Chess.com username…',
                                        'Ingresa tu usuario de Chess.com…',
                                        'Digite seu usuário do Chess.com…'
                                    )}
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
                                        pick('Dashboard', 'Panel', 'Painel')
                                    ) : (
                                        pick('Analyze Free', 'Analizar Gratis', 'Analisar Grátis')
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
                                    pick(
                                        'Free Starter lessons in every opening',
                                        'Lecciones Starter gratis en cada apertura',
                                        'Lições Starter grátis em cada abertura'
                                    ),
                                    pick(
                                        'No credit card required',
                                        'Sin tarjeta de crédito',
                                        'Sem cartão de crédito'
                                    ),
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
                                    {pick('Available in:', 'Disponible en:', 'Disponível em:')}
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
                                            label={pick('TRY IT LIVE', 'PRUÉBALO EN VIVO', 'TESTE AO VIVO')}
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
                                        {pick('Hint', 'Pista', 'Dica')}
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
                                                  ? pick(
                                                        'Not quite! Look for a forcing check — or press Hint.',
                                                        '¡Casi! Busca un jaque forzado o pulsa Pista.',
                                                        'Quase lá! Procure um xeque forçado — ou clique em Dica.'
                                                    )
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
                                            {pick('Next →', 'Siguiente →', 'Próximo →')}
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
                            {pick(
                                'Personal Game Diagnostics',
                                'Diagnóstico Personal de Partidas',
                                'Diagnóstico Pessoal de Partidas'
                            )}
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
                            {pick(
                                'Meet your Mule Chess Mentor',
                                'Conoce a tu Mule Chess Mentor',
                                'Conheça o seu Mule Mentor'
                            )}
                        </Typography>
                        <Typography variant="body1" sx={{ color: '#64748b', lineHeight: 1.65 }}>
                            {pick(
                                'Instead of drowning you in raw engine lines, your mentor scans your recent Chess.com games, points straight to your biggest rating leaks, and tells you exactly what to train next.',
                                'En lugar de abrumarte con líneas crudas de módulo, tu mentor analiza tus partidas recientes de Chess.com, señala tus mayores fugas de Elo y te indica exactamente qué entrenar después.',
                                'Em vez de sobrecarregar você com variantes brutas de engine, seu mentor analisa suas partidas recentes no Chess.com, aponta exatamente onde você perde rating e mostra o que treinar em seguida.'
                            )}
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
                                        {pick(
                                            'Here’s what I spotted in your last 60 Chess.com games:',
                                            'Esto es lo que detecté en tus últimas 60 partidas de Chess.com:',
                                            'Veja o que identifiquei nas suas últimas 60 partidas no Chess.com:'
                                        )}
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
                                        {pick('What You Should Do', 'Qué Deberías Hacer', 'O Que Você Deve Fazer')}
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
                            {pick(
                                'Complete Chess Ecosystem',
                                'Ecosistema Completo de Ajedrez',
                                'Ecossistema Completo de Xadrez'
                            )}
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
                            {pick(
                                'Train every phase of the game',
                                'Entrena cada fase de la partida',
                                'Treine todas as fases da partida'
                            )}
                        </Typography>
                        <Typography variant="body1" sx={{ color: '#64748b', lineHeight: 1.65 }}>
                            {pick(
                                'From move 1 to checkmate, Mule Chess turns your real games into structured, bite-sized board drills.',
                                'Desde la jugada 1 hasta el jaque mate, Mule Chess convierte tus partidas reales en ejercicios claros y estructurados.',
                                'Do lance 1 ao xeque-mate, o Mule Chess transforma suas partidas reais em treinos práticos e estruturados no tabuleiro.'
                            )}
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
                                                            {pick('Puzzle Elo', 'Elo de Táctica', 'Elo de Tática')}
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
                                {pick(
                                    'Structured Progression',
                                    'Progresión Estructurada',
                                    'Progressão Estruturada'
                                )}
                            </Typography>
                            <Typography
                                variant="h4"
                                sx={{ fontWeight: 900, color: '#0f172a', mt: 0.5, letterSpacing: '-0.02em' }}
                            >
                                {pick(
                                    'Climb from Starter to Legend in every course',
                                    'Sube de Starter a Leyenda en cada curso',
                                    'Evolua de Starter a Lenda em cada curso'
                                )}
                            </Typography>
                        </Box>
                        <Typography variant="body2" sx={{ color: '#64748b', maxWidth: 420 }}>
                            {pick(
                                'Starter lessons are always free in every Opening, Middlegame, and Endgame course. Unlock Beginner through Legend with All-Access Pro.',
                                'Las lecciones Starter son siempre gratis en cada curso de Apertura, Medio Juego y Finales. Desbloquea desde Principiante hasta Leyenda con Pro.',
                                'As lições Starter são sempre gratuitas em cada curso de Abertura, Meio-Jogo e Final. Desbloqueie do Iniciante à Lenda com o Pro.'
                            )}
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
                        {OPENING_TIERS.map((tier, idx) => (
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
                                        {pick(`TIER ${idx + 1}`, `NIVEL ${idx + 1}`, `NÍVEL ${idx + 1}`)}
                                    </Typography>
                                    <Chip
                                        size="small"
                                        label={tier.isPro ? 'PRO' : pick('FREE', 'GRATIS', 'GRÁTIS')}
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
                                    {tier.name}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#64748b', display: 'block' }}>
                                    {tier.tagline}
                                </Typography>
                            </Paper>
                        ))}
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
                            {pick('Simple Pricing', 'Precios Simples', 'Preços Simples')}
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
                            {pick(
                                'Start free. Unlock everything with Pro.',
                                'Empieza gratis. Desbloquea todo con Pro.',
                                'Comece grátis. Desbloqueie tudo com o Pro.'
                            )}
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
                                    { id: 'monthly', label: pick('Monthly', 'Mensual', 'Mensal') },
                                    {
                                        id: 'annual',
                                        label: pick(
                                            'Annual · Save 25%',
                                            'Anual · Ahorra 25%',
                                            'Anual · Economize 25%'
                                        ),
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
                                    {pick('Free Starter', 'Starter Gratis', 'Starter Grátis')}
                                </Typography>
                                <Stack direction="row" alignItems="baseline" spacing={0.75} my={1.5}>
                                    <Typography variant="h3" sx={{ fontWeight: 900, color: '#0f172a' }}>
                                        $0
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
                                        {pick('/ forever', '/ para siempre', '/ para sempre')}
                                    </Typography>
                                </Stack>
                                <Typography variant="body2" sx={{ color: '#64748b', mb: 2.5 }}>
                                    {pick(
                                        'Everything you need to connect Chess.com and start improving today.',
                                        'Todo lo que necesitas para conectar Chess.com y empezar a mejorar hoy.',
                                        'Tudo o que você precisa para conectar o Chess.com e começar a evoluir hoje.'
                                    )}
                                </Typography>

                                <Stack spacing={1.25} mb={3}>
                                    {[
                                        pick(
                                            'Chess.com game sync & Dashboard',
                                            'Sincronización con Chess.com y Panel',
                                            'Sincronização com Chess.com e Painel'
                                        ),
                                        pick(
                                            'Mule Chess Mentor weakness diagnostics',
                                            'Diagnóstico de debilidades con Mule Chess Mentor',
                                            'Diagnóstico de pontos fracos com o Mule Mentor'
                                        ),
                                        pick(
                                            'Free Starter lessons in every Opening, Middlegame & Endgame',
                                            'Lecciones Starter gratis en cada Apertura, Medio Juego y Final',
                                            'Lições Starter grátis em cada Abertura, Meio-Jogo e Final'
                                        ),
                                        pick(
                                            'Full Learn Chess Basics & Practice (85 stages)',
                                            'Aprende Ajedrez completo y práctica (85 etapas)',
                                            'Aprenda Xadrez completo e prática (85 etapas)'
                                        ),
                                        pick(
                                            '10 rated puzzles/day + Daily Puzzle',
                                            '10 problemas con Elo al día + Problema Diario',
                                            '10 exercícios ranqueados/dia + Desafio Diário'
                                        ),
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
                                    ? pick('Go to Dashboard', 'Ir al Panel', 'Ir para o Painel')
                                    : pick('Get Started Free', 'Empezar Gratis', 'Começar Grátis')}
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
                                                ? pick('SAVE 25%', 'AHORRA 25%', 'ECONOMIZE 25%')
                                                : pick('ALL-ACCESS', 'ACCESO TOTAL', 'ACESSO TOTAL')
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
                                        {pick('/ month', '/ mes', '/ mês')}
                                    </Typography>
                                </Stack>
                                <Typography variant="body2" sx={{ color: '#64748b', mb: 2.5 }}>
                                    {billing === 'annual'
                                        ? pick(
                                              'Billed $53.88 yearly (save $18/yr). Unlock Pro features & advance through all 10 tiers with Mule Gems.',
                                              'Cobro anual de $53.88 (ahorra $18/año). Desbloquea funciones Pro y avanza por los 10 niveles con Gemas Mule.',
                                              'Cobrança anual de $53.88 (economize $18/ano). Desbloqueie recursos Pro e avance pelos 10 níveis com Mule Gems.'
                                          )
                                        : pick(
                                              'Billed monthly. Cancel anytime. Unlock Pro features & advance through all 10 tiers with Mule Gems.',
                                              'Cobro mensual. Cancela cuando quieras. Desbloquea funciones Pro y avanza por los 10 niveles con Gemas Mule.',
                                              'Cobrança mensal. Cancele quando quiser. Desbloqueie recursos Pro e avance pelos 10 níveis com Mule Gems.'
                                          )}
                                </Typography>

                                <Stack spacing={1.25} mb={3}>
                                    {[
                                        pick(
                                            'Pro access across all courses & features — earn or buy Mule Chess Gems to unlock higher tiers',
                                            'Acceso Pro en todos los cursos y funciones — gana o compra Gemas Mule para desbloquear niveles superiores',
                                            'Acesso Pro em todos os cursos e recursos — ganhe ou compre Mule Gems para desbloquear níveis mais altos'
                                        ),
                                        pick(
                                            'Progress through all 10 mastery tiers (Starter → Legend) in Openings, Middlegame & Endgame',
                                            'Avanza por los 10 niveles de dominio (Starter → Leyenda) en Aperturas, Medio Juego y Finales',
                                            'Avance por todos os 10 níveis de domínio (Starter → Lenda) em Aberturas, Meio-Jogo e Finais'
                                        ),
                                        pick(
                                            'Personalized lessons built directly from your Chess.com losses',
                                            'Lecciones personalizadas creadas directamente a partir de tus derrotas en Chess.com',
                                            'Lições personalizadas criadas diretamente a partir das suas derrotas no Chess.com'
                                        ),
                                        pick(
                                            'Unlimited Rated Puzzles + Hard (1600+) tactical bank',
                                            'Problemas con Elo ilimitados + banco táctico Difícil (1600+)',
                                            'Exercícios Ranqueados ilimitados + banco tático Difícil (1600+)'
                                        ),
                                        pick(
                                            'Full variation breakdown & deep weak-line recovery drills',
                                            'Desglose completo de variantes y ejercicios profundos para tus líneas débiles',
                                            'Análise completa de variantes e treinos profundos para recuperar suas linhas mais fracas'
                                        ),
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
                                    ? pick(
                                          'Manage Pro in Profile',
                                          'Administrar Pro en Perfil',
                                          'Gerenciar Pro no Perfil'
                                      )
                                    : pick(
                                          'Start Free & Upgrade Anytime',
                                          'Empieza Gratis y Mejora Cuando Quieras',
                                          'Comece Grátis e Faça Upgrade Quando Quiser'
                                      )}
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
                        {pick(
                            'Ready to plug your biggest chess leaks?',
                            '¿Listo para corregir tus mayores errores en ajedrez?',
                            'Pronto para corrigir suas maiores falhas no xadrez?'
                        )}
                    </Typography>
                    <Typography
                        variant="body1"
                        sx={{ color: alpha('#ffffff', 0.82), maxWidth: 520, mx: 'auto', mb: 3 }}
                    >
                        {pick(
                            'Sync your Chess.com profile in 10 seconds and let Mule Chess build your personal training roadmap.',
                            'Sincroniza tu perfil de Chess.com en 10 segundos y deja que Mule Chess cree tu plan de entrenamiento personal.',
                            'Sincronize seu perfil do Chess.com em 10 segundos e deixe o Mule Chess montar seu plano pessoal de treinamento.'
                        )}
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
                                ? pick('Open Your Dashboard', 'Abrir tu Panel', 'Abrir seu Painel')
                                : pick('Create Free Account', 'Crear Cuenta Gratis', 'Criar Conta Grátis')}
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
                                {pick('Sign in', 'Iniciar sesión', 'Entrar')}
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
                                {pick(
                                    'Privacy Policy',
                                    'Política de Privacidad',
                                    'Política de Privacidade'
                                )}
                            </Link>
                            <Link
                                component={RouterLink}
                                href="/terms"
                                underline="hover"
                                sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b' }}
                            >
                                {pick('Terms of Service', 'Términos de Servicio', 'Termos de Serviço')}
                            </Link>
                        </Stack>
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                            © {new Date().getFullYear()} Mule Chess ·{' '}
                            {pick(
                                'Built for ambitious chess players.',
                                'Creado para jugadores de ajedrez ambiciosos.',
                                'Feito para jogadores de xadrez ambiciosos.'
                            )}
                        </Typography>
                    </Stack>
                </Container>
            </Box>
        </Box>
    );
}
