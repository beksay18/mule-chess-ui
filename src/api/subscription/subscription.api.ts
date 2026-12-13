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

export const cancelProSubscription = (): Promise<SubscriptionStatusResponse> =>
    axios
        .postWithRetries<SubscriptionStatusResponse, Record<string, never>>(
            ENDPOINTS.SUBSCRIPTION.CANCEL,
            {},
            undefined
        )
        .then(({ data }) => data);
