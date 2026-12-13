import { axios } from '../http';
import { ENDPOINTS } from '../constant';

export type BillingInterval = 'MONTHLY' | 'ANNUAL';

export interface SubscriptionStatusResponse {
    plan: 'FREE' | 'PRO';
    billingInterval?: BillingInterval | null;
    monthlyPriceUsd: number;
    annualPriceUsd: number;
    annualDiscountPercent: number;
    renewsAt: number | null;
    active: boolean;
    cancelAtPeriodEnd?: boolean;
}

export const getSubscriptionStatus = (): Promise<SubscriptionStatusResponse> =>
    axios
        .getWithRetries<SubscriptionStatusResponse>(ENDPOINTS.SUBSCRIPTION.STATUS)
        .then(({ data }) => data);

export const upgradeToProSubscription = (
    billingInterval: BillingInterval = 'MONTHLY'
): Promise<SubscriptionStatusResponse> =>
    axios
        .postWithRetries<SubscriptionStatusResponse, { billingInterval: BillingInterval }>(
            ENDPOINTS.SUBSCRIPTION.UPGRADE,
            { billingInterval },
            undefined
        )
        .then(({ data }) => data);

export const cancelProSubscription = (reason?: string): Promise<SubscriptionStatusResponse> =>
    axios
        .postWithRetries<SubscriptionStatusResponse, { reason?: string }>(
            ENDPOINTS.SUBSCRIPTION.CANCEL,
            reason ? { reason } : {},
            undefined
        )
        .then(({ data }) => data);

export interface GemPurchaseResponse {
    orderNumber: string;
    plan: 'GEMS';
    itemName: string;
    gemsPurchased: number;
    amountPaidUsd: number;
    currency: string;
    purchasedAt: number;
}

export const resumeProSubscription = (): Promise<SubscriptionStatusResponse> =>
    axios
        .postWithRetries<SubscriptionStatusResponse, Record<string, never>>(
            ENDPOINTS.SUBSCRIPTION.RESUME,
            {},
            undefined
        )
        .then(({ data }) => data);

export const purchaseMuleGems = (packId: string): Promise<GemPurchaseResponse> =>
    axios
        .postWithRetries<GemPurchaseResponse, { packId: string }>(
            ENDPOINTS.SUBSCRIPTION.PURCHASE_GEMS,
            { packId },
            undefined
        )
        .then(({ data }) => data);
