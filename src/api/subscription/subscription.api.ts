import { axios } from '../http';
import { ENDPOINTS } from '../constant';

export interface SubscriptionStatusResponse {
    plan: 'FREE' | 'PRO';
    monthlyPriceUsd: number;
    renewsAt: number | null;
    active: boolean;
}

export const getSubscriptionStatus = (): Promise<SubscriptionStatusResponse> =>
    axios
        .getWithRetries<SubscriptionStatusResponse>(ENDPOINTS.SUBSCRIPTION.STATUS)
        .then(({ data }) => data);

export const upgradeToProSubscription = (): Promise<SubscriptionStatusResponse> =>
    axios
        .postWithRetries<SubscriptionStatusResponse, Record<string, never>>(
            ENDPOINTS.SUBSCRIPTION.UPGRADE,
            {},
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
