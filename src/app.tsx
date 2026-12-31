import 'src/global.css';
import 'react-toastify/dist/ReactToastify.css';

import { useState, useEffect } from 'react';
import { toast, ToastContainer } from 'react-toastify';

import { usePathname } from 'src/routes/hooks';
import { ThemeProvider } from 'src/theme/theme-provider';
import { getPlayerGemTotals } from 'src/components/gem';
import { getFoundationsRoadmap } from 'src/api/foundations';
import { getCurrentUser, updateCurrentUserPerson } from 'src/api';
import { hydrateAndSyncCourseProgress } from 'src/api/course-progress';
import { useAppLanguage, resolveEffectiveLanguage } from 'src/utils/i18n';
import { useAppDarkMode, isDashboardRoute } from 'src/utils/app-theme-mode';
import {
  getSubscriptionStatus,
  verifyCheckoutSession,
  extractApiErrorMessage,
} from 'src/api/subscription';
import {
  PaymentSuccessDialog,
  type PaymentSuccessModalState,
} from 'src/components/subscription/payment-success-dialog';
import {
  hasPendingAppUpdate,
  checkForNewDeployment,
  triggerChunkRecoveryReload,
} from 'src/utils/chunk-reload';

// ----------------------------------------------------------------------

type AppProps = {
  children: React.ReactNode;
};

export default function App({ children }: AppProps) {
  useScrollToTop();
  const [paymentSuccess, setPaymentSuccess] = useState<PaymentSuccessModalState | null>(null);
  useStripeCheckoutReturn(setPaymentSuccess);
  const pathname = usePathname();
  useAppLanguage(pathname);
  const { darkMode } = useAppDarkMode();
  const effectiveDark = darkMode && isDashboardRoute(pathname);

  return (
    <ThemeProvider>
      {children}
      <PaymentSuccessDialog
        data={paymentSuccess}
        onClose={() => setPaymentSuccess(null)}
      />
      <ToastContainer
        position="top-right"
        autoClose={3500}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme={effectiveDark ? 'dark' : 'light'}
        style={{ zIndex: 9999 }}
      />
    </ThemeProvider>
  );
}

// ----------------------------------------------------------------------

function useScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo(0, 0);
    if (hasPendingAppUpdate()) {
      triggerChunkRecoveryReload();
      return;
    }
    void checkForNewDeployment();
  }, [pathname]);

  return null;
}

const handledCheckoutSessions = new Set<string>();

function useStripeCheckoutReturn(
  onSuccess: (modalState: PaymentSuccessModalState) => void
) {
  const pathname = usePathname();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutState = params.get('stripe_checkout') || params.get('checkout');
    const sessionId = params.get('session_id');
    if (!checkoutState && !sessionId) {
      return;
    }

    const cleanStripeQueryParams = () => {
      const nextParams = new URLSearchParams(window.location.search);
      nextParams.delete('stripe_checkout');
      nextParams.delete('stripe_type');
      nextParams.delete('checkout');
      nextParams.delete('session_id');
      const query = nextParams.toString();
      const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    };

    const effectiveLang = resolveEffectiveLanguage(pathname);
    const pickToast = (en: string, es: string, pt: string) =>
      effectiveLang === 'pt' ? pt : effectiveLang === 'es' ? es : en;
    if (checkoutState === 'canceled') {
      cleanStripeQueryParams();
      toast.info(
        pickToast(
          'Checkout canceled — no charge was made.',
          'Pago cancelado — no se realizó ningún cargo.',
          'Pagamento cancelado — nenhuma cobrança foi realizada.'
        )
      );
      return;
    }

    if (!sessionId || handledCheckoutSessions.has(sessionId)) {
      return;
    }
    handledCheckoutSessions.add(sessionId);

    void verifyCheckoutSession(sessionId)
      .then(async (result) => {
        cleanStripeQueryParams();
        if (!result?.paid) {
          toast.info(
            pickToast(
              'Payment is still processing. Your account will update automatically once confirmed.',
              'El pago aún se está procesando. Tu cuenta se actualizará automáticamente al confirmarse.',
              'O pagamento ainda está sendo processado. Sua conta será atualizada automaticamente assim que confirmado.'
            )
          );
          return;
        }

        if (result.plan === 'PRO' || result.mode === 'subscription') {
          const status = await getSubscriptionStatus().catch(() => null);
          const resolvedInterval =
            status?.billingInterval ??
            (result.billingInterval === 'ANNUAL' || result.billingInterval === 'MONTHLY'
              ? result.billingInterval
              : 'MONTHLY');
          const resolvedRenewsAt = status?.renewsAt ?? result.renewsAt ?? null;
          updateCurrentUserPerson({
            subscriptionPlan: 'PRO',
            billingInterval: resolvedInterval,
            subscriptionRenewsAt: resolvedRenewsAt,
            subscriptionCancelAtPeriodEnd: Boolean(status?.cancelAtPeriodEnd ?? result.cancelAtPeriodEnd),
          });
          onSuccess({
            type: 'PRO',
            billingInterval: resolvedInterval,
            renewsAt: resolvedRenewsAt,
            amountPaidUsd: result.amountPaidUsd,
            orderNumber: result.orderNumber,
          });
        } else if (result.plan === 'GEMS' || result.mode === 'payment') {
          const user = getCurrentUser();
          const [, roadmap] = await Promise.all([
            hydrateAndSyncCourseProgress(user?.userId, true),
            getFoundationsRoadmap().catch(() => null),
          ]);
          const totals = getPlayerGemTotals(user?.userId, roadmap?.totalXp ?? 0);
          onSuccess({
            type: 'GEMS',
            gemsReceived: result.gemsPurchased ?? 0,
            itemName: result.itemName,
            newTotalGems: totals.totalGems,
            amountPaidUsd: result.amountPaidUsd,
            orderNumber: result.orderNumber,
          });
        } else {
          toast.success(
            pickToast('Payment confirmed!', '¡Pago confirmado!', 'Pagamento confirmado!')
          );
        }
      })
      .catch((err) => {
        cleanStripeQueryParams();
        toast.error(
          extractApiErrorMessage(
            err,
            pickToast(
              'Could not verify Stripe payment session. Please refresh.',
              'No se pudo verificar la sesión de pago de Stripe. Por favor actualiza la página.',
              'Não foi possível verificar a sessão de pagamento do Stripe. Atualize a página.'
            )
          )
        );
      });
  }, [pathname, onSuccess]);
}
