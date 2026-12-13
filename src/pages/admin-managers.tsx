import { CONFIG } from 'src/config-global';
import { AdminManagersView } from 'src/sections/admin/managers-view';

export default function AdminManagersPage() {
    return (
        <>
            <title>{`Managers - ${CONFIG.appName}`}</title>
            <AdminManagersView />
        </>
    );
}
