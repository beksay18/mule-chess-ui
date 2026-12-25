import { CONFIG } from 'src/config-global';
import { AdminOpeningDetailView } from 'src/sections/admin/admin-opening-detail-view';

export default function AdminEndgameDetailPage() {
    return (
        <>
            <title>{`Manage Endgame Units - ${CONFIG.appName}`}</title>
            <AdminOpeningDetailView section="ENDGAME" />
        </>
    );
}
