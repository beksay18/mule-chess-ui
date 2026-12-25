import { CONFIG } from 'src/config-global';
import { AdminOpeningsView } from 'src/sections/admin/admin-openings-view';

export default function AdminMiddlegamePage() {
    return (
        <>
            <title>{`Middlegame Manager - ${CONFIG.appName}`}</title>
            <AdminOpeningsView section="MIDDLEGAME" />
        </>
    );
}
