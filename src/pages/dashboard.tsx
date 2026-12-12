import { CONFIG } from 'src/config-global';
import { DashboardView } from 'src/sections/dashboard/dashboard-view';

export default function Page() {
    return (
        <>
            <title>{`Dashboard - ${CONFIG.appName}`}</title>
            <DashboardView />
        </>
    );
}
