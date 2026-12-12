export interface ChessComProfile {
    username: string;
    player_id: number;
    url: string;
    name?: string;
    avatar?: string;
    title?: string;
    followers?: number;
    country?: string;
    joined?: number;
    last_online?: number;
    status?: string;
    league?: string;
}

export interface ChessComRatingBlock {
    last?: {
        rating: number;
        date: number;
        rd?: number;
    };
    best?: {
        rating: number;
        date: number;
        game?: string;
    };
    record?: {
        win: number;
        loss: number;
        draw: number;
    };
}

export interface ChessComStats {
    chess_rapid?: ChessComRatingBlock;
    chess_blitz?: ChessComRatingBlock;
    chess_bullet?: ChessComRatingBlock;
    chess_daily?: ChessComRatingBlock;
    tactics?: {
        highest?: { rating: number; date: number };
        lowest?: { rating: number; date: number };
    };
}

export interface ChessComPlayerSide {
    rating: number;
    result: string;
    username: string;
    uuid?: string;
}

export interface ChessComRawGame {
    url: string;
    pgn?: string;
    time_control: string;
    end_time: number;
    rated: boolean;
    accuracies?: {
        white: number;
        black: number;
    };
    uuid?: string;
    fen?: string;
    time_class: 'rapid' | 'blitz' | 'bullet' | 'daily' | string;
    rules: string;
    eco?: string;
    white: ChessComPlayerSide;
    black: ChessComPlayerSide;
}

export interface ChessComOverviewData {
    profile: ChessComProfile;
    stats: ChessComStats;
    games: ChessComRawGame[];
    fetchedAt: number;
    archivesCount: number;
}
