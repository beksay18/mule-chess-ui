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
    cancelReason?: string | null;
    stripeConfigured?: boolean;
    hasStripeSubscription?: boolean;
    stripeSubscriptionStatus?: string | null;
}

export interface StripeCheckoutResponse {
    requiresCheckout?: boolean;
    sessionId: string;
    checkoutUrl: string;
    plan: 'PRO' | 'GEMS';
    billingInterval?: BillingInterval;
    packId?: string;
    itemName?: string;
    gemsPurchased?: number;
    amountUsd: number;
    discountPercent?: number;
    currency: string;
}

export interface VerifyCheckoutSessionResponse {
    sessionId: string;
    status: string;
    paymentStatus: string;
    paid: boolean;
    mode: string;
    orderNumber?: string;
    plan?: 'PRO' | 'GEMS';
    billingInterval?: BillingInterval | 'ONE_TIME';
    amountPaidUsd?: number;
    gemsPurchased?: number;
    itemName?: string;
    subscriptionPlan?: 'FREE' | 'PRO';
    renewsAt?: number | null;
    cancelAtPeriodEnd?: boolean;
}

export interface BillingPortalResponse {
    portalUrl: string;
}

export interface GemPurchaseResponse {
    orderNumber?: string;
    plan: 'GEMS';
    itemName: string;
    gemsPurchased: number;
    amountPaidUsd?: number;
    amountUsd?: number;
    currency: string;
    purchasedAt?: number;
    requiresCheckout?: boolean;
    sessionId?: string;
    checkoutUrl?: string;
}

export function buildCheckoutReturnUrls(kind: 'pro' | 'gems'): {
    successUrl: string;
    cancelUrl: string;
} {
    const base = `${window.location.origin}${window.location.pathname}`;
    return {
        successUrl: `${base}?stripe_checkout=success&stripe_type=${kind}`,
        cancelUrl: `${base}?stripe_checkout=canceled&stripe_type=${kind}`,
    };
}

export function extractApiErrorMessage(err: unknown, fallback: string): string {
    if (err && typeof err === 'object') {
        const maybeErr = err as {
            response?: { data?: { message?: string } };
            message?: string;
        };
        const serverMessage = maybeErr.response?.data?.message;
        if (typeof serverMessage === 'string' && serverMessage.trim()) {
            return serverMessage.trim();
        }
    }
    return fallback;
}

export const getSubscriptionStatus = (): Promise<SubscriptionStatusResponse> =>
    axios
        .getWithRetries<SubscriptionStatusResponse>(ENDPOINTS.SUBSCRIPTION.STATUS)
        .then(({ data }) => data);

export const createProCheckoutSession = (
    billingInterval: BillingInterval = 'MONTHLY',
    urls?: { successUrl?: string; cancelUrl?: string }
): Promise<StripeCheckoutResponse> =>
    axios
        .post<StripeCheckoutResponse>(ENDPOINTS.SUBSCRIPTION.CHECKOUT_PRO, {
            billingInterval,
            ...(urls?.successUrl ? { successUrl: urls.successUrl } : {}),
            ...(urls?.cancelUrl ? { cancelUrl: urls.cancelUrl } : {}),
        })
        .then(({ data }) => data);

export const createGemCheckoutSession = (
    packId: string,
    urls?: { successUrl?: string; cancelUrl?: string }
): Promise<StripeCheckoutResponse> =>
    axios
        .post<StripeCheckoutResponse>(ENDPOINTS.SUBSCRIPTION.CHECKOUT_GEMS, {
            packId,
            ...(urls?.successUrl ? { successUrl: urls.successUrl } : {}),
            ...(urls?.cancelUrl ? { cancelUrl: urls.cancelUrl } : {}),
        })
        .then(({ data }) => data);

export const verifyCheckoutSession = (
    sessionId: string
): Promise<VerifyCheckoutSessionResponse> =>
    axios
        .post<VerifyCheckoutSessionResponse>(ENDPOINTS.SUBSCRIPTION.CHECKOUT_VERIFY, {
            sessionId,
        })
        .then(({ data }) => data);

export const createBillingPortalSession = (
    returnUrl?: string
): Promise<BillingPortalResponse> =>
    axios
        .post<BillingPortalResponse>(
            ENDPOINTS.SUBSCRIPTION.BILLING_PORTAL,
            returnUrl ? { returnUrl } : {}
        )
        .then(({ data }) => data);

export const upgradeToProSubscription = (
    billingInterval: BillingInterval = 'MONTHLY'
): Promise<SubscriptionStatusResponse & Partial<StripeCheckoutResponse>> =>
    axios
        .postWithRetries<
            SubscriptionStatusResponse & Partial<StripeCheckoutResponse>,
            { billingInterval: BillingInterval }
        >(ENDPOINTS.SUBSCRIPTION.UPGRADE, { billingInterval }, undefined)
        .then(({ data }) => data);

export const cancelProSubscription = (reason?: string): Promise<SubscriptionStatusResponse> =>
    axios
        .postWithRetries<SubscriptionStatusResponse, { reason?: string }>(
            ENDPOINTS.SUBSCRIPTION.CANCEL,
            reason ? { reason } : {},
            undefined
        )
        .then(({ data }) => data);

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
