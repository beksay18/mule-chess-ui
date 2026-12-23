export interface ProfileRequest {
    firstName: string;
    lastName: string;
    phoneNumber: string;
    chessComUsername?: string;
    lichessUsername?: string;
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
}

export interface PasswordRequest {
    oldPassword: string;
    newPassword: string;
}
