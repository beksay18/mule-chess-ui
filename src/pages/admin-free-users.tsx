import { CONFIG } from 'src/config-global';
import { AdminMembersView } from 'src/sections/admin/members-view';

export default function AdminFreeUsersPage() {
    return (
        <>
            <title>{`Mule Chess Free Users - ${CONFIG.appName}`}</title>
            <AdminMembersView plan="FREE" />
        </>
    );
}
