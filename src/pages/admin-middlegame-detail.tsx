import { CONFIG } from 'src/config-global';
import { AdminOpeningDetailView } from 'src/sections/admin/admin-opening-detail-view';

export default function AdminMiddlegameDetailPage() {
    return (
        <>
            <title>{`Manage Middlegame Units - ${CONFIG.appName}`}</title>
            <AdminOpeningDetailView section="MIDDLEGAME" />
        </>
    );
}
