import { CONFIG } from 'src/config-global';
import { AdminMembersView } from 'src/sections/admin/members-view';

export default function AdminProUsersPage() {
    return (
        <>
            <title>{`Mule Chess Pro Users - ${CONFIG.appName}`}</title>
            <AdminMembersView plan="PRO" />
        </>
    );
}
