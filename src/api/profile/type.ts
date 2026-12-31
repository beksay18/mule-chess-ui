export interface ProfileRequest {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    chessComUsername?: string;
    lichessUsername?: string;
    preferredLanguage?: 'en' | 'es';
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
    preferredLanguage?: 'en' | 'es' | string | null;
}

export interface PasswordRequest {
    oldPassword: string;
    newPassword: string;
}
