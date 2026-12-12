export interface ProfileRequest {
    firstName: string;
    lastName: string;
    phoneNumber: string;
    chessComUsername?: string;
}

export interface MessageResponse {
    message: string;
}

export interface PersonResponse {
    firstName: string;
    lastName: string;
    phoneNumber: string;
    chessComUsername?: string | null;
}

export interface PasswordRequest {
    oldPassword: string;
    newPassword: string;
}
