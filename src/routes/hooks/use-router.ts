import { useMemo } from 'react';
import { useNavigate } from 'react-router';

import { navigateWithUpdateCheck } from 'src/utils/chunk-reload';

// ----------------------------------------------------------------------

export function useRouter() {
  const navigate = useNavigate();

  const router = useMemo(
    () => ({
      back: () => navigate(-1),
      forward: () => navigate(1),
      refresh: () => navigate(0),
      push: (href: string) => {
        if (navigateWithUpdateCheck(href)) return;
        navigate(href);
      },
      replace: (href: string) => {
        if (navigateWithUpdateCheck(href, { replace: true })) return;
        navigate(href, { replace: true });
      },
    }),
    [navigate]
  );

  return router;
}
