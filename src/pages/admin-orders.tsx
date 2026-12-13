import { CONFIG } from 'src/config-global';
import { AdminOrdersView } from 'src/sections/admin/orders-view';

export default function AdminOrdersPage() {
    return (
        <>
            <title>{`Orders - ${CONFIG.appName}`}</title>
            <AdminOrdersView />
        </>
    );
}
