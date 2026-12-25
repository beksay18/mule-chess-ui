import { CONFIG } from 'src/config-global';
import { AdminOpeningsView } from 'src/sections/admin/admin-openings-view';

export default function AdminEndgamePage() {
    return (
        <>
            <title>{`Endgame Manager - ${CONFIG.appName}`}</title>
            <AdminOpeningsView section="ENDGAME" />
        </>
    );
}
