import { CONFIG } from 'src/config-global';
import { AdminPuzzlesView } from 'src/sections/admin/admin-puzzles-view';

export default function AdminPuzzlesPage() {
    return (
        <>
            <title>{`Puzzles Manager - ${CONFIG.appName}`}</title>
            <AdminPuzzlesView />
        </>
    );
}
