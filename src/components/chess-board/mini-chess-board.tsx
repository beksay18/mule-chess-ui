import { useMemo } from 'react';
import Box from '@mui/material/Box';
import {
    parseFen,
    INITIAL_FEN,
    coordsToSquare,
    type PieceColor,
} from 'src/utils/chess-engine';
import { BOARD_THEMES, type BoardThemeKey } from './chess-board';
import { ChessPieceSvg } from './chess-pieces';

export type MiniChessBoardProps = {
    fen?: string | null;
    orientation?: PieceColor;
    boardTheme?: BoardThemeKey;
    lastMove?: { from: string; to: string } | null;
    size?: number | string;
    borderRadius?: number;
};

export function MiniChessBoard({
    fen,
    orientation = 'w',
    boardTheme = 'walnut',
    lastMove = null,
    size = '100%',
    borderRadius = 0,
}: MiniChessBoardProps) {
    const position = useMemo(() => parseFen(fen || INITIAL_FEN), [fen]);
    const palette = BOARD_THEMES[boardTheme] ?? BOARD_THEMES.walnut;

    const ranksOrder = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
    const filesOrder = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

    return (
        <Box
            sx={{
                width: size,
                aspectRatio: '1 / 1',
                borderRadius: borderRadius === 0 ? 0 : 0,
                overflow: 'hidden',
                display: 'grid',
                gridTemplateColumns: 'repeat(8, 1fr)',
                gridTemplateRows: 'repeat(8, 1fr)',
                flexShrink: 0,
                userSelect: 'none',
                border: '1px solid rgba(15, 23, 42, 0.1)',
            }}
        >
            {ranksOrder.map((rankIdx) =>
                filesOrder.map((fileIdx) => {
                    const square = coordsToSquare(rankIdx, fileIdx);
                    const piece = position.board[rankIdx][fileIdx];
                    const isLight = (rankIdx + fileIdx) % 2 === 0;
                    const isLastMove = lastMove?.from === square || lastMove?.to === square;

                    let bg = isLight ? palette.light : palette.dark;
                    if (isLastMove) {
                        bg = isLight ? palette.lastMoveLight : palette.lastMoveDark;
                    }

                    return (
                        <Box
                            key={square}
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                bgcolor: bg,
                            }}
                        >
                            {piece && <ChessPieceSvg piece={piece} />}
                        </Box>
                    );
                })
            )}
        </Box>
    );
}
