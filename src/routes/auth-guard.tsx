import { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { logout } from 'src/api';
import { hasValidAccessToken } from 'src/api/http/utils';

type Props = {
    children: React.ReactNode;
};

export default function AuthGuard({ children }: Props) {
    const location = useLocation();
    const [authenticated, setAuthenticated] = useState<boolean>(() => hasValidAccessToken());

    useEffect(() => {
        const verifySession = () => {
            const valid = hasValidAccessToken();
            if (!valid) {
                logout();
            }
            setAuthenticated(valid);
        };

        verifySession();

        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                verifySession();
            }
        };

        window.addEventListener('focus', verifySession);
        document.addEventListener('visibilitychange', onVisibilityChange);
        const timer = window.setInterval(verifySession, 60_000);

        return () => {
            window.removeEventListener('focus', verifySession);
            document.removeEventListener('visibilitychange', onVisibilityChange);
            window.clearInterval(timer);
        };
    }, [location.pathname]);

    if (!authenticated || !hasValidAccessToken()) {
        logout();
        return <Navigate to="/sign-in" replace state={{ from: location }} />;
    }

    return <>{children}</>;
}
