import { CONFIG } from 'src/config-global';
import { AdminOpeningsView } from 'src/sections/admin/admin-openings-view';

export default function AdminOpeningsPage() {
    return (
        <>
            <title>{`Openings Manager - ${CONFIG.appName}`}</title>
            <AdminOpeningsView />
        </>
    );
}
