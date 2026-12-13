import BalanceRoundedIcon from '@mui/icons-material/BalanceRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CallSplitRoundedIcon from '@mui/icons-material/CallSplitRounded';
import CastleRoundedIcon from '@mui/icons-material/CastleRounded';
import CrisisAlertRoundedIcon from '@mui/icons-material/CrisisAlertRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import FlagRoundedIcon from '@mui/icons-material/FlagRounded';
import FlashOnRoundedIcon from '@mui/icons-material/FlashOnRounded';
import GpsFixedRoundedIcon from '@mui/icons-material/GpsFixedRounded';
import GridOnRoundedIcon from '@mui/icons-material/GridOnRounded';
import MilitaryTechRoundedIcon from '@mui/icons-material/MilitaryTechRounded';
import PushPinRoundedIcon from '@mui/icons-material/PushPinRounded';
import SecurityRoundedIcon from '@mui/icons-material/SecurityRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';

import type { LearnIconId } from 'src/utils/learn-chess-data';

function PieceGlyph({ path, size }: { path: string; size: number }) {
    return (
        <svg viewBox="0 0 45 45" width={size} height={size} fill="currentColor" aria-hidden="true">
            <path d={path} />
        </svg>
    );
}

export function LearnModuleIcon({ icon, size = 24 }: { icon: LearnIconId; size?: number }) {
    switch (icon) {
        case 'rook':
            return (
                <PieceGlyph
                    size={size}
                    path="M11 9h4v3h5V9h5v3h5V9h4v6l-3 3v12l2 3v3H12v-3l2-3V18l-3-3V9zm-2 29h27v3H9v-3z"
                />
            );
        case 'bishop':
            return (
                <PieceGlyph
                    size={size}
                    path="M22.5 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm0 7c7.5 3.5 8 11.5 4 15.5 0 0 2 1.5 2 3.5H16.5c0-2 2-3.5 2-3.5-4-4-3.5-12 4-15.5zM10 36c4-1 9.5.5 12.5-1.5C25.5 36.5 31 35 35 36l2 2c-1 1-2.5 1-4 .5-3.5-1-8 .5-10.5-1-2.5 1.5-7 0-10.5 1-1.5.5-3 .5-4-.5l2-2z"
                />
            );
        case 'queen':
            return (
                <PieceGlyph
                    size={size}
                    path="M7 14a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5zm7.5-3a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5zM22.5 10a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5zm8 1a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5zm7.5 3a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5zM9 28l-2-12 7 10 1-13 5 12 2.5-13L25 25l5-12 1 13 7-10-2 12c0 2 1.5 3 1.5 5 0 1.5-1 2.5-2.5 3-7 1-18 1-25 0-1.5-.5-2.5-1.5-2.5-3 0-2 1.5-3 1.5-5z"
                />
            );
        case 'king':
            return (
                <PieceGlyph
                    size={size}
                    path="M21 5h3v3h3v3h-3v2.5c3.5.6 6 2.7 6 5.5 0 2.5-1.5 4.8-3.5 6.5l1.5 3.5c2.5-2 6-3 8.5-.5 2.5 2.5 1 6.5-2.5 8.5v2H11v-2c-3.5-2-5-6-2.5-8.5 2.5-2.5 6-1.5 8.5.5l1.5-3.5C16.5 23.8 15 21.5 15 19c0-2.8 2.5-4.9 6-5.5V11h-3V8h3V5z"
                />
            );
        case 'knight':
            return (
                <PieceGlyph
                    size={size}
                    path="M22 9c10 1 15 7.5 15 28H14c0-8.5 9-6.5 7.5-19.5-1.5 3.5-5 6.5-7.5 8-2.5 1.5-3 3.5-5 3-1-.5.5-2.5-1-2.5-1 0-3 1-3-3.5 0-2.5 5.5-11 6-12 .5-1 1.5-1.5 2-3 .5-1.5 1-2.5 2.5-2.5 1 0 2 1.5 2.5 2.5h1.5s1-2 2.5-2.5z"
                />
            );
        case 'pawn':
            return (
                <PieceGlyph
                    size={size}
                    path="M22.5 9a4.5 4.5 0 0 1 3.3 7.5c2.2 1.2 3.7 3.4 3.7 6 0 2.1-1 4-2.5 5.2 3.1 1.3 7.2 5.2 7.2 11.3H10.8c0-6.1 4.1-10 7.2-11.3-1.5-1.2-2.5-3.1-2.5-5.2 0-2.6 1.5-4.8 3.7-6A4.5 4.5 0 0 1 22.5 9z"
                />
            );
        case 'capture':
            return <GpsFixedRoundedIcon sx={{ fontSize: size }} />;
        case 'protection':
            return <ShieldRoundedIcon sx={{ fontSize: size }} />;
        case 'combat':
            return <SecurityRoundedIcon sx={{ fontSize: size }} />;
        case 'check':
            return <CrisisAlertRoundedIcon sx={{ fontSize: size }} />;
        case 'escape':
            return <FlashOnRoundedIcon sx={{ fontSize: size }} />;
        case 'mate':
            return <EmojiEventsRoundedIcon sx={{ fontSize: size }} />;
        case 'setup':
            return <GridOnRoundedIcon sx={{ fontSize: size }} />;
        case 'castling':
            return <CastleRoundedIcon sx={{ fontSize: size }} />;
        case 'enpassant':
            return <SwapHorizRoundedIcon sx={{ fontSize: size }} />;
        case 'stalemate':
            return <BalanceRoundedIcon sx={{ fontSize: size }} />;
        case 'value':
            return <BoltRoundedIcon sx={{ fontSize: size }} />;
        case 'check2':
            return <MilitaryTechRoundedIcon sx={{ fontSize: size }} />;
        case 'fork':
            return <CallSplitRoundedIcon sx={{ fontSize: size }} />;
        case 'pin':
            return <PushPinRoundedIcon sx={{ fontSize: size }} />;
        case 'skewer':
            return <FlagRoundedIcon sx={{ fontSize: size }} />;
        case 'discovered':
            return <VisibilityRoundedIcon sx={{ fontSize: size }} />;
        case 'endgame':
            return <EmojiEventsRoundedIcon sx={{ fontSize: size }} />;
        case 'patterns':
            return <MilitaryTechRoundedIcon sx={{ fontSize: size }} />;
        default:
            return <EmojiEventsRoundedIcon sx={{ fontSize: size }} />;
    }
}
