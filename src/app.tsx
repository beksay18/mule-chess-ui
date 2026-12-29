import 'src/global.css';
import 'react-toastify/dist/ReactToastify.css';

import { useEffect } from 'react';
import { ToastContainer } from 'react-toastify';

import { usePathname } from 'src/routes/hooks';
import { ThemeProvider } from 'src/theme/theme-provider';
import { useAppDarkMode, isDashboardRoute } from 'src/utils/app-theme-mode';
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
  const pathname = usePathname();
  const { darkMode } = useAppDarkMode();
  const effectiveDark = darkMode && isDashboardRoute(pathname);

  return (
    <ThemeProvider>
      {children}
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
