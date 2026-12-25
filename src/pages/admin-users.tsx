import { CONFIG } from 'src/config-global';
import { AdminMembersView } from 'src/sections/admin/members-view';

export default function AdminUsersPage() {
    return (
        <>
            <title>{`Users - ${CONFIG.appName}`}</title>
            <AdminMembersView />
        </>
    );
}
