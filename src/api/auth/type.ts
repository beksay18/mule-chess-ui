export interface SignInRequest {
    username: string;
    password: string;
}

export interface SignInResponse {
    message: string | null;
    id: number;
    username: string;
    role: string;
    person: {
        firstName: string;
        lastName: string;
        phoneNumber: string | null;
        chessComUsername?: string | null;
        lichessUsername?: string | null;
        subscriptionPlan?: 'FREE' | 'PRO' | string | null;
        billingInterval?: 'MONTHLY' | 'ANNUAL' | string | null;
        subscriptionRenewsAt?: number | string | null;
        subscriptionCancelAtPeriodEnd?: boolean | null;
        preferredLanguage?: 'en' | 'es' | 'pt' | string | null;
    };
    accessToken: string;
    tokenType: string;
}

export interface CurrentUser {
    userId: number;
    username: string;
    role: string;
    person: {
        firstName: string;
        lastName: string;
        phoneNumber: string | null;
        chessComUsername?: string | null;
        lichessUsername?: string | null;
        subscriptionPlan?: 'FREE' | 'PRO' | string | null;
        billingInterval?: 'MONTHLY' | 'ANNUAL' | string | null;
        subscriptionRenewsAt?: number | string | null;
        subscriptionCancelAtPeriodEnd?: boolean | null;
        preferredLanguage?: 'en' | 'es' | 'pt' | string | null;
    };
}

export interface SignUpRequest {
    username: string;
    password: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    chessComUsername?: string;
    lichessUsername?: string;
    preferredLanguage?: string;
}

export interface CheckEmailResponse {
    available: boolean;
    pendingVerification: boolean;
    message?: string;
}

export interface VerificationCheckResponse {
    verified: boolean;
    message?: string;
    accessToken?: string;
    tokenType?: string;
    id?: number;
    username?: string;
    role?: string;
    person?: SignInResponse['person'];
}

export interface MessageResponse {
    message: string;
}

export type GoogleSignInRequest = {
    idToken: string;
};

export type GoogleClientIdResponse = {
    googleClientId: string;
};

export type AppleSignInRequest = {
    idToken: string;
    firstName?: string;
    lastName?: string;
    preferredLanguage?: string;
};

export type AppleConfigResponse = {
    clientId: string;
    redirectUri: string;
    enabled: boolean;
};