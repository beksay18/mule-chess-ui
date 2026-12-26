import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Outlet, RouterProvider, createBrowserRouter} from 'react-router';

import App from './app';
import {routesSection} from './routes/sections';
import {ErrorBoundary} from './routes/components';
import {applyReleaseSession} from "./api/release-session";
import {registerViteChunkErrorRecovery} from './utils/chunk-reload';

applyReleaseSession();
registerViteChunkErrorRecovery();

// ----------------------------------------------------------------------

const router = createBrowserRouter([
    {
        Component: () => (
            <App>
                <Outlet/>
            </App>
        ),
        errorElement: <ErrorBoundary/>,
        children: routesSection,
    },
]);

const root = createRoot(document.getElementById('root')!);

root.render(
    <StrictMode>
        <RouterProvider router={router}/>
    </StrictMode>
);
