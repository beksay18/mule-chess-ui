import { CONFIG } from 'src/config-global';
import { AdminOpeningDetailView } from 'src/sections/admin/admin-opening-detail-view';

export default function AdminOpeningDetailPage() {
    return (
        <>
            <title>{`Manage Opening Units - ${CONFIG.appName}`}</title>
            <AdminOpeningDetailView />
        </>
    );
}
