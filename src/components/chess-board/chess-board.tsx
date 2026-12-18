import { useRef, useMemo, useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import { alpha, keyframes } from '@mui/material/styles';
import {
    isKingInCheck,
    coordsToSquare,
    squareToCoords,
    findKingSquare,
    type PieceColor,
    type ChessPosition,
    getStarModeLegalMoves,
    getLegalMovesForSquare,
} from 'src/utils/chess-engine';
import { playChessSound } from 'src/utils/chess-sounds';
import { MuleGemIcon } from 'src/components/gem';
import { ChessPieceSvg } from './chess-pieces';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export type BoardThemeKey = 'nordic' | 'walnut' | 'emerald';

export type BoardThemePalette = {
    label: string;
    swatch: string;
    frame: string;
    light: string;
    dark: string;
    lightLabel: string;
    darkLabel: string;
    selectedLight: string;
    selectedDark: string;
    lastMoveLight: string;
    lastMoveDark: string;
    hintRing: string;
    arrowColor: string;
};

export const BOARD_THEMES: Record<BoardThemeKey, BoardThemePalette> = {
    nordic: {
        label: 'Nordic Slate',
        swatch: '#7b99b6',
        frame: '#243547',
        light: '#eff3f7',
        dark: '#7b99b6',
        lightLabel: '#5e7c9b',
        darkLabel: '#eff3f7',
        selectedLight: '#bfdbfe',
        selectedDark: '#4f83bd',
        lastMoveLight: '#fef08a',
        lastMoveDark: '#d4b23c',
        hintRing: '#10b981',
        arrowColor: '#10b981',
    },
    walnut: {
        label: 'Warm Walnut',
        swatch: '#b0825a',
        frame: '#4a3322',
        light: '#f3e6d3',
        dark: '#b0825a',
        lightLabel: '#8d623e',
        darkLabel: '#f3e6d3',
        selectedLight: '#fde68a',
        selectedDark: '#c58c3c',
        lastMoveLight: '#fef08a',
        lastMoveDark: '#cfa13b',
        hintRing: '#10b981',
        arrowColor: '#10b981',
    },
    emerald: {
        label: 'Club Emerald',
        swatch: '#6d935c',
        frame: '#2d4229',
        light: '#eeeed2',
        dark: '#6d935c',
        lightLabel: '#567847',
        darkLabel: '#eeeed2',
        selectedLight: '#fef08a',
        selectedDark: '#9cb83d',
        lastMoveLight: '#f6f682',
        lastMoveDark: '#baca44',
        hintRing: '#2563eb',
        arrowColor: '#2563eb',
    },
};

const shakeAnimation = keyframes`
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-5px); }
    45% { transform: translateX(5px); }
    70% { transform: translateX(-3px); }
    85% { transform: translateX(3px); }
`;

const pulseHintAnimation = keyframes`
    0%, 100% { transform: scale(0.92); opacity: 0.92; }
    50% { transform: scale(1.01); opacity: 0.45; }
`;

export type BoardArrowColor = 'orange' | 'red' | 'green' | 'blue';

export type BoardArrow = {
    from: string;
    to: string;
    color?: BoardArrowColor;
};

export type SquareHighlight = {
    square: string;
    color?: BoardArrowColor;
};

const ARROW_COLOR_HEX: Record<BoardArrowColor, string> = {
    orange: '#f97316',
    red: '#ef4444',
    green: '#22c55e',
    blue: '#2563eb',
};

export type ChessBoardProps = {
    position: ChessPosition;
    orientation?: PieceColor;
    interactive?: boolean;
    lastMove?: { from: string; to: string } | null;
    hintSquares?: string[];
    hintArrow?: { from: string; to: string } | null;
    arrows?: BoardArrow[];
    squareHighlights?: SquareHighlight[];
    starSquares?: string[];
    starMode?: boolean;
    feedback?: 'idle' | 'correct' | 'wrong';
    boardTheme?: BoardThemeKey;
    maxWidth?: number | string;
    soundEnabled?: boolean;
    onMove?: (uci: string) => void;
    onSelectionChange?: (square: string | null) => void;
};

function countBoardPieces(pos: ChessPosition): { total: number; pawns: number } {
    let total = 0;
    let pawns = 0;
    for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
            const p = pos.board[r][f];
            if (p) {
                total += 1;
                if (p.type === 'p') pawns += 1;
            }
        }
    }
    return { total, pawns };
}

function squareToSvgCenter(square: string, orientation: PieceColor): { x: number; y: number } | null {
    if (!square || square.length < 2) return null;
    const [rankIdx, fileIdx] = squareToCoords(square);
    if (rankIdx < 0 || rankIdx > 7 || fileIdx < 0 || fileIdx > 7) return null;
    const visualRow = orientation === 'w' ? rankIdx : 7 - rankIdx;
    const visualCol = orientation === 'w' ? fileIdx : 7 - fileIdx;
    return {
        x: visualCol * 100 + 50,
        y: visualRow * 100 + 50,
    };
}

export function ChessBoard({
    position,
    orientation = 'w',
    interactive = true,
    lastMove = null,
    hintSquares = [],
    hintArrow = null,
    arrows = [],
    squareHighlights = [],
    starSquares = [],
    starMode = false,
    feedback = 'idle',
    boardTheme = 'nordic',
    maxWidth = 680,
    soundEnabled = true,
    onMove,
    onSelectionChange,
}: ChessBoardProps) {
    const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
    const [dragFrom, setDragFrom] = useState<string | null>(null);
    const prevSnapshotRef = useRef<{
        position: ChessPosition;
        lastMoveKey: string;
        starCount: number;
    } | null>(null);
    const prevFeedbackRef = useRef<'idle' | 'correct' | 'wrong'>(feedback);

    const palette = BOARD_THEMES[boardTheme] ?? BOARD_THEMES.nordic;

    // Play Chess.com-style sounds automatically whenever a move is made on the board
    useEffect(() => {
        const lastMoveKey = lastMove ? `${lastMove.from}-${lastMove.to}` : '';
        const prev = prevSnapshotRef.current;
        prevSnapshotRef.current = {
            position,
            lastMoveKey,
            starCount: starSquares.length,
        };

        if (!soundEnabled || !prev || prev.position === position) {
            return;
        }
        // Only play sound when an actual move occurred (avoid sounding on pure board resets with no lastMove)
        if (!lastMove || lastMoveKey === prev.lastMoveKey) {
            return;
        }

        const prevCounts = countBoardPieces(prev.position);
        const curCounts = countBoardPieces(position);
        const [toRank, toFile] = squareToCoords(lastMove.to);
        const [, fromFile] = squareToCoords(lastMove.from);
        const movedPiece =
            toRank >= 0 && toRank < 8 && toFile >= 0 && toFile < 8
                ? position.board[toRank][toFile]
                : null;

        const isCheck = isKingInCheck(position, position.turn);
        const isCastle = Boolean(movedPiece && movedPiece.type === 'k' && Math.abs(toFile - fromFile) === 2);
        const isPromote =
            prevCounts.pawns > curCounts.pawns &&
            curCounts.total - curCounts.pawns > prevCounts.total - prevCounts.pawns;
        const isCapture =
            curCounts.total < prevCounts.total || starSquares.length < prev.starCount;

        if (isCheck) {
            playChessSound('check');
        } else if (isCastle) {
            playChessSound('castle');
        } else if (isPromote) {
            playChessSound('promote');
        } else if (isCapture) {
            playChessSound('capture');
        } else {
            playChessSound('move');
        }
    }, [position, lastMove, starSquares.length, soundEnabled]);

    useEffect(() => {
        const prev = prevFeedbackRef.current;
        prevFeedbackRef.current = feedback;
        if (soundEnabled && feedback === 'wrong' && prev !== 'wrong') {
            playChessSound('illegal');
        }
    }, [feedback, soundEnabled]);

    useEffect(() => {
        setSelectedSquare(null);
        setDragFrom(null);
        onSelectionChange?.(null);
    }, [position, onSelectionChange]);

    const updateSelection = (sq: string | null) => {
        setSelectedSquare(sq);
        onSelectionChange?.(sq);
    };

    const legalMoves = useMemo(() => {
        const activeSquare = selectedSquare || dragFrom;
        if (!interactive || !activeSquare) return [];
        return starMode
            ? getStarModeLegalMoves(position, activeSquare, starSquares)
            : getLegalMovesForSquare(position, activeSquare);
    }, [interactive, position, selectedSquare, dragFrom, starMode, starSquares]);

    const legalTargetSet = useMemo(() => new Set(legalMoves.map((m) => m.to)), [legalMoves]);

    const starSet = useMemo(() => new Set(starSquares), [starSquares]);

    const checkedKingSquare = useMemo(() => {
        if (!isKingInCheck(position, position.turn)) return null;
        return findKingSquare(position.board, position.turn);
    }, [position]);

    const hintSet = useMemo(() => new Set(hintSquares), [hintSquares]);

    const squareHighlightMap = useMemo(() => {
        const map = new Map<string, string>();
        squareHighlights.forEach((h) => {
            const colorKey: BoardArrowColor = h.color ?? 'orange';
            map.set(h.square, ARROW_COLOR_HEX[colorKey]);
        });
        return map;
    }, [squareHighlights]);

    const ranksOrder = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
    const filesOrder = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

    const attemptMove = (from: string, to: string) => {
        const moves = starMode
            ? getStarModeLegalMoves(position, from, starSquares)
            : getLegalMovesForSquare(position, from);
        const match = moves.find((m) => m.to === to);
        if (!match) return false;
        updateSelection(null);
        setDragFrom(null);
        onMove?.(match.uci);
        return true;
    };

    const handleSquareClick = (square: string, rank: number, file: number) => {
        if (!interactive) return;
        const piece = position.board[rank][file];

        if (selectedSquare) {
            if (selectedSquare === square) {
                updateSelection(null);
                return;
            }
            if (legalTargetSet.has(square)) {
                attemptMove(selectedSquare, square);
                return;
            }
        }

        if (piece && piece.color === position.turn) {
            updateSelection(square);
        } else {
            updateSelection(null);
        }
    };

    const renderedArrows = useMemo(() => {
        const list: Array<{
            key: string;
            x1: number;
            y1: number;
            x2: number;
            y2: number;
            stroke: string;
            markerId: string;
        }> = [];

        const pushArrow = (
            from: string,
            to: string,
            stroke: string,
            markerId: string,
            key: string
        ) => {
            const fromPt = squareToSvgCenter(from, orientation);
            const toPt = squareToSvgCenter(to, orientation);
            if (!fromPt || !toPt) return;
            const dx = toPt.x - fromPt.x;
            const dy = toPt.y - fromPt.y;
            const len = Math.hypot(dx, dy);
            if (len < 1) return;
            const ux = dx / len;
            const uy = dy / len;
            list.push({
                key,
                x1: fromPt.x + ux * 16,
                y1: fromPt.y + uy * 16,
                x2: toPt.x - ux * 28,
                y2: toPt.y - uy * 28,
                stroke,
                markerId,
            });
        };

        arrows.forEach((arrow, idx) => {
            const colorKey: BoardArrowColor = arrow.color ?? 'orange';
            pushArrow(
                arrow.from,
                arrow.to,
                ARROW_COLOR_HEX[colorKey],
                `chess-arrowhead-${colorKey}`,
                `arrow-${idx}-${arrow.from}-${arrow.to}-${colorKey}`
            );
        });

        if (hintArrow) {
            pushArrow(
                hintArrow.from,
                hintArrow.to,
                palette.arrowColor,
                'chess-hint-arrowhead',
                `hint-${hintArrow.from}-${hintArrow.to}`
            );
        }

        return list;
    }, [arrows, hintArrow, orientation, palette.arrowColor]);

    const frameRing =
        feedback === 'correct'
            ? `0 0 0 3px ${alpha('#10b981', 0.45)}, 0 18px 38px -12px ${alpha('#059669', 0.28)}`
            : feedback === 'wrong'
              ? `0 0 0 3px ${alpha('#ef4444', 0.48)}, 0 18px 38px -12px ${alpha('#dc2626', 0.24)}`
              : '0 16px 36px -14px rgba(15, 23, 42, 0.22), 0 4px 12px rgba(15, 23, 42, 0.08)';

    return (
        <Box
            sx={{
                width: '100%',
                maxWidth,
                p: { xs: 0.6, sm: 0.85 },
                borderRadius: 1,
                bgcolor: palette.frame,
                boxShadow: frameRing,
                transition: 'box-shadow 0.22s ease, background-color 0.22s ease',
                animation: feedback === 'wrong' ? `${shakeAnimation} 340ms ease` : 'none',
            }}
        >
            <Box
                sx={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '1 / 1',
                    borderRadius: 0,
                    overflow: 'hidden',
                    userSelect: 'none',
                }}
            >
                <Box
                    sx={{
                        width: '100%',
                        height: '100%',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(8, 1fr)',
                        gridTemplateRows: 'repeat(8, 1fr)',
                    }}
                >
                    {ranksOrder.map((rankIdx, visualRow) =>
                        filesOrder.map((fileIdx, visualCol) => {
                            const square = coordsToSquare(rankIdx, fileIdx);
                            const piece = position.board[rankIdx][fileIdx];
                            const isLight = (rankIdx + fileIdx) % 2 === 0;
                            const isSelected = selectedSquare === square;
                            const isLastMove = lastMove?.from === square || lastMove?.to === square;
                            const isLegalTarget = legalTargetSet.has(square);
                            const isHint = hintSet.has(square);
                            const highlightOutlineColor = squareHighlightMap.get(square);
                            const isCheck = checkedKingSquare === square;
                            const isClickable =
                                interactive && ((piece && piece.color === position.turn) || isLegalTarget);

                            let bg = isLight ? palette.light : palette.dark;
                            if (isLastMove) {
                                bg = isLight ? palette.lastMoveLight : palette.lastMoveDark;
                            }
                            if (isSelected) {
                                bg = isLight ? palette.selectedLight : palette.selectedDark;
                            }
                            if (isCheck) {
                                bg = '#fca5a5';
                            }

                            const showRankLabel = visualCol === 0;
                            const showFileLabel = visualRow === 7;
                            const labelColor = isLight ? palette.lightLabel : palette.darkLabel;

                            return (
                                <Box
                                    key={square}
                                    onClick={() => handleSquareClick(square, rankIdx, fileIdx)}
                                    onDragOver={(e) => {
                                        if (interactive) e.preventDefault();
                                    }}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        if (!interactive) return;
                                        const source = e.dataTransfer.getData('text/plain') || dragFrom;
                                        if (source && source !== square) {
                                            attemptMove(source, square);
                                        }
                                        setDragFrom(null);
                                    }}
                                    sx={{
                                        position: 'relative',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        bgcolor: bg,
                                        cursor: isClickable ? 'pointer' : 'default',
                                        transition: 'background-color 0.14s ease, filter 0.12s ease',
                                        ...(isClickable && {
                                            '&:hover': {
                                                filter: 'brightness(1.035)',
                                            },
                                        }),
                                        '&:hover .legal-dot': {
                                            transform: 'scale(1.2)',
                                            bgcolor: alpha('#0f172a', 0.34),
                                        },
                                        '&:hover .capture-ring': {
                                            transform: 'scale(1.04)',
                                            borderColor: alpha('#0f172a', 0.38),
                                        },
                                    }}
                                >
                                    {showRankLabel && (
                                        <Box
                                            component="span"
                                            sx={{
                                                position: 'absolute',
                                                top: 4,
                                                left: 5,
                                                fontSize: '0.75rem',
                                                fontWeight: 800,
                                                lineHeight: 1,
                                                color: labelColor,
                                                opacity: 0.92,
                                                pointerEvents: 'none',
                                            }}
                                        >
                                            {8 - rankIdx}
                                        </Box>
                                    )}

                                    {showFileLabel && (
                                        <Box
                                            component="span"
                                            sx={{
                                                position: 'absolute',
                                                bottom: 4,
                                                right: 5,
                                                fontSize: '0.75rem',
                                                fontWeight: 800,
                                                lineHeight: 1,
                                                color: labelColor,
                                                opacity: 0.92,
                                                pointerEvents: 'none',
                                            }}
                                        >
                                            {FILES[fileIdx]}
                                        </Box>
                                    )}

                                    {highlightOutlineColor && (
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                inset: '3%',
                                                borderRadius: '14%',
                                                border: `4px solid ${highlightOutlineColor}`,
                                                boxShadow: `inset 0 0 0 1px ${alpha('#ffffff', 0.25)}`,
                                                pointerEvents: 'none',
                                                zIndex: 3,
                                            }}
                                        />
                                    )}

                                    {isHint && (
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                inset: '9%',
                                                borderRadius: 1,
                                                border: `2px solid ${palette.hintRing}`,
                                                animation: `${pulseHintAnimation} 1.4s ease-in-out infinite`,
                                                pointerEvents: 'none',
                                                zIndex: 1,
                                            }}
                                        />
                                    )}

                                    {piece && (
                                        <Box
                                            draggable={interactive && piece.color === position.turn}
                                            onDragStart={(e) => {
                                                if (!interactive || piece.color !== position.turn) {
                                                    e.preventDefault();
                                                    return;
                                                }
                                                e.dataTransfer.setData('text/plain', square);
                                                setDragFrom(square);
                                                updateSelection(square);
                                            }}
                                            onDragEnd={() => setDragFrom(null)}
                                            sx={{
                                                width: '100%',
                                                height: '100%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                position: 'relative',
                                                zIndex: 2,
                                                transform: isSelected
                                                    ? 'translateY(-2px) scale(1.06)'
                                                    : 'translateY(0) scale(1)',
                                                filter: isSelected
                                                    ? 'drop-shadow(0 6px 8px rgba(15, 23, 42, 0.3))'
                                                    : 'drop-shadow(0 2px 3px rgba(15, 23, 42, 0.2))',
                                                transition:
                                                    'transform 170ms cubic-bezier(0.22, 1, 0.36, 1), filter 150ms ease',
                                            }}
                                        >
                                            <ChessPieceSvg piece={piece} />
                                        </Box>
                                    )}

                                    {starSet.has(square) && !piece && (
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                inset: 0,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                pointerEvents: 'none',
                                                zIndex: 2,
                                            }}
                                        >
                                            {isLegalTarget && (
                                                <Box
                                                    sx={{
                                                        position: 'absolute',
                                                        width: '78%',
                                                        height: '78%',
                                                        borderRadius: '50%',
                                                        bgcolor: 'rgba(255, 255, 255, 0.32)',
                                                    }}
                                                />
                                            )}
                                            {/* Signature Mule Chess Gem Collectible */}
                                            <MuleGemIcon
                                                size="72%"
                                                sx={{
                                                    filter: 'drop-shadow(0 3px 6px rgba(15, 23, 42, 0.32))',
                                                    position: 'relative',
                                                    zIndex: 1,
                                                }}
                                            />
                                        </Box>
                                    )}

                                    {isLegalTarget && !piece && !starSet.has(square) && (
                                        <Box
                                            className="legal-dot"
                                            sx={{
                                                width: '28%',
                                                height: '28%',
                                                borderRadius: '50%',
                                                bgcolor: alpha('#0f172a', 0.22),
                                                pointerEvents: 'none',
                                                zIndex: 3,
                                                transition: 'transform 120ms ease, background-color 120ms ease',
                                            }}
                                        />
                                    )}

                                    {isLegalTarget && piece && (
                                        <Box
                                            className="capture-ring"
                                            sx={{
                                                position: 'absolute',
                                                inset: '6%',
                                                borderRadius: '50%',
                                                border: `4px solid ${alpha('#0f172a', 0.26)}`,
                                                pointerEvents: 'none',
                                                zIndex: 3,
                                                transition: 'transform 120ms ease, border-color 120ms ease',
                                            }}
                                        />
                                    )}
                                </Box>
                            );
                        })
                    )}
                </Box>

                {renderedArrows.length > 0 && (
                    <Box
                        component="svg"
                        viewBox="0 0 800 800"
                        sx={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            pointerEvents: 'none',
                            zIndex: 4,
                        }}
                    >
                        <defs>
                            <marker
                                id="chess-hint-arrowhead"
                                markerWidth="4.4"
                                markerHeight="4.4"
                                refX="2.1"
                                refY="2.2"
                                orient="auto"
                            >
                                <polygon
                                    points="0 0.35, 4.2 2.2, 0 4.05"
                                    fill={palette.arrowColor}
                                    fillOpacity="0.9"
                                />
                            </marker>
                            {(Object.keys(ARROW_COLOR_HEX) as BoardArrowColor[]).map((colorKey) => (
                                <marker
                                    key={colorKey}
                                    id={`chess-arrowhead-${colorKey}`}
                                    markerWidth="4.4"
                                    markerHeight="4.4"
                                    refX="2.1"
                                    refY="2.2"
                                    orient="auto"
                                >
                                    <polygon
                                        points="0 0.35, 4.2 2.2, 0 4.05"
                                        fill={ARROW_COLOR_HEX[colorKey]}
                                        fillOpacity="0.94"
                                    />
                                </marker>
                            ))}
                        </defs>
                        {renderedArrows.map((arrow) => (
                            <line
                                key={arrow.key}
                                x1={arrow.x1}
                                y1={arrow.y1}
                                x2={arrow.x2}
                                y2={arrow.y2}
                                stroke={arrow.stroke}
                                strokeWidth="12"
                                strokeLinecap="round"
                                strokeOpacity="0.9"
                                markerEnd={`url(#${arrow.markerId})`}
                            />
                        ))}
                    </Box>
                )}
            </Box>
        </Box>
    );
}
