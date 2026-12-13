import { axios } from '../http';
import { ENDPOINTS } from '../constant';

export interface AdminOrderItem {
    id: number;
    orderNumber: string;
    userId: number | null;
    customerName: string;
    customerEmail: string;
    phoneNumber?: string | null;
    chessComUsername: string | null;
    plan: string;
    billingInterval: 'MONTHLY' | 'ANNUAL' | 'ONE_TIME' | string;
    gemsPurchased?: number | null;
    itemName?: string | null;
    amountUsd: number;
    discountPercent: number;
    currency: string;
    status: string;
    purchasedAt: number | null;
    renewsAt: number | null;
    currentlyPro: boolean;
    cancelAtPeriodEnd?: boolean;
    cancelReason?: string | null;
    canceledAt?: number | null;
    userActive?: boolean;
}

export interface AdminOrdersResponse {
    selectedMonth?: string;
    availableMonths?: string[];
    summary: {
        totalRevenueUsd: number;
        gemRevenueUsd?: number;
        totalOrders: number;
        monthlyOrders: number;
        annualOrders: number;
        gemOrders?: number;
        totalGemsSold?: number;
        activeProUsers: number;
        freeUsers: number;
        estimatedMrrUsd: number;
    };
    orders: AdminOrderItem[];
}

export interface AdminMemberItem {
    id: number;
    firstName: string;
    lastName: string;
    fullName: string;
    email: string;
    phoneNumber: string | null;
    chessComUsername: string | null;
    role: string;
    active: boolean;
    subscriptionPlan: 'PRO' | 'FREE';
    billingInterval: 'MONTHLY' | 'ANNUAL' | null;
    subscriptionRenewsAt: number | null;
    subscriptionCancelAtPeriodEnd?: boolean;
    subscriptionCancelReason?: string | null;
    subscriptionCanceledAt?: number | null;
    dateCreated: number | null;
    lastActivity: number | null;
    totalPaidUsd: number;
    orderCount: number;
    lastOrderNumber?: string | null;
    lastPurchasedAt?: number | null;
    lastAmountPaidUsd?: number | null;
}

export interface AdminMembersResponse {
    plan: 'PRO' | 'FREE';
    summary: {
        total: number;
        activeCount: number;
        monthlyCount: number;
        annualCount: number;
        chessComConnectedCount: number;
        totalPaidUsd: number;
    };
    members: AdminMemberItem[];
}

export interface AdminManagerItem {
    id: number;
    firstName: string;
    lastName: string;
    fullName: string;
    email: string;
    phoneNumber: string | null;
    active: boolean;
    role: string;
    dateCreated: number | null;
    lastActivity: number | null;
}

export interface AdminManagersResponse {
    summary: {
        total: number;
        active: number;
        inactive: number;
    };
    managers: AdminManagerItem[];
}

export interface CreateManagerPayload {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phoneNumber?: string;
}

export const getAdminOrders = (params?: {
    search?: string;
    interval?: 'ALL' | 'MONTHLY' | 'ANNUAL' | 'GEMS';
    month?: string;
}): Promise<AdminOrdersResponse> => {
    const qs = new URLSearchParams();
    if (params?.search?.trim()) qs.set('search', params.search.trim());
    if (params?.interval && params.interval !== 'ALL') qs.set('interval', params.interval);
    if (params?.month && params.month !== 'ALL') qs.set('month', params.month);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return axios
        .getWithRetries<AdminOrdersResponse>(`${ENDPOINTS.ADMIN.ORDERS}${suffix}`)
        .then(({ data }) => data);
};

export const getAdminMembers = (params: {
    plan: 'PRO' | 'FREE';
    search?: string;
    interval?: 'ALL' | 'MONTHLY' | 'ANNUAL';
}): Promise<AdminMembersResponse> => {
    const qs = new URLSearchParams();
    qs.set('plan', params.plan);
    if (params.search?.trim()) qs.set('search', params.search.trim());
    if (params.interval && params.interval !== 'ALL') qs.set('interval', params.interval);
    return axios
        .getWithRetries<AdminMembersResponse>(`${ENDPOINTS.ADMIN.MEMBERS}?${qs.toString()}`)
        .then(({ data }) => data);
};

export const getAdminManagers = (params?: {
    search?: string;
    status?: 'ALL' | 'ACTIVE' | 'INACTIVE';
}): Promise<AdminManagersResponse> => {
    const qs = new URLSearchParams();
    if (params?.search?.trim()) qs.set('search', params.search.trim());
    if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return axios
        .getWithRetries<AdminManagersResponse>(`${ENDPOINTS.ADMIN.MANAGERS}${suffix}`)
        .then(({ data }) => data);
};

export const updateAdminManagerStatus = (
    userId: number,
    active: boolean
): Promise<AdminManagerItem> =>
    axios
        .putWithRetries<AdminManagerItem, { active: boolean }>(
            ENDPOINTS.ADMIN.MANAGER_STATUS(userId),
            { active }
        )
        .then(({ data }) => data);

export const createAdminManager = (
    payload: CreateManagerPayload
): Promise<AdminManagerItem> =>
    axios
        .postWithRetries<AdminManagerItem, CreateManagerPayload>(
            ENDPOINTS.ADMIN.MANAGERS,
            payload,
            undefined
        )
        .then(({ data }) => data);
