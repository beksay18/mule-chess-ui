import type { ChessComStats, ChessComOverviewData } from '../chess-com';

export interface LichessPerf {
    games?: number;
    rating?: number;
    rd?: number;
    prog?: number;
    prov?: boolean;
}

export interface LichessUserProfile {
    id: string;
    username: string;
    title?: string;
    url?: string;
    disabled?: boolean;
    tosViolation?: boolean;
    createdAt?: number;
    seenAt?: number;
    profile?: {
        realName?: string;
        bio?: string;
        location?: string;
        flag?: string;
    };
    perfs?: {
        bullet?: LichessPerf;
        blitz?: LichessPerf;
        rapid?: LichessPerf;
        classical?: LichessPerf;
        correspondence?: LichessPerf;
    };
    count?: {
        all?: number;
        rated?: number;
        win?: number;
        loss?: number;
        draw?: number;
    };
}

export interface LichessVerifiedAccount {
    profile: LichessUserProfile;
    stats: ChessComStats;
}

export type LichessOverviewData = ChessComOverviewData & {
    lichessProfile: LichessUserProfile;
};
