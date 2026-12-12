export interface PaginatedResponse<T> {
    content: T[];
    totalElements: number;
    totalPages: number;
    size: number;
    number: number;
}

export type UserResponsePage = PaginatedResponse<UserContent>;

export interface UserContent {
    userId: number;
    username: string;
    dateCreated: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    role: string;
    active: boolean;
    provider: string;
}

export interface RoleOption {
    id: number;
    name: string;
}

export interface UpdateUserAccessRequest {
    role: string;
    active: boolean;
}
