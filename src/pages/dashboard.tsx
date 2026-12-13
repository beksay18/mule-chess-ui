import { getCurrentUser } from 'src/api';
import { CONFIG } from 'src/config-global';
import { AdminDashboardView } from 'src/sections/admin/admin-dashboard-view';
import { DashboardView } from 'src/sections/dashboard/dashboard-view';

export default function Page() {
    const role = (getCurrentUser()?.role || '').toUpperCase();
    const isAdmin = role === 'ROLE_ADMIN';
    const isManager = role === 'ROLE_MANAGER';

    if (isAdmin || isManager) {
        return (
            <>
                <title>{`${isAdmin ? 'Admin' : 'Manager'} Dashboard - ${CONFIG.appName}`}</title>
                <AdminDashboardView isAdmin={isAdmin} />
            </>
        );
    }

    return (
        <>
            <title>{`Dashboard - ${CONFIG.appName}`}</title>
            <DashboardView />
        </>
    );
}
