export interface ProfileRequest {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    chessComUsername?: string;
    lichessUsername?: string;
    preferredLanguage?: 'en' | 'es' | 'pt';
}

export interface MessageResponse {
    message: string;
}

export interface PersonResponse {
    firstName: string;
    lastName: string;
    phoneNumber: string;
    chessComUsername?: string | null;
    lichessUsername?: string | null;
    preferredLanguage?: 'en' | 'es' | 'pt' | string | null;
}

export interface PasswordRequest {
    oldPassword: string;
    newPassword: string;
}
