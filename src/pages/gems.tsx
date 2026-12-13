import { CONFIG } from 'src/config-global';
import { GemsStoreView } from 'src/sections/gems/gems-store-view';

export default function GemsPage() {
    return (
        <>
            <title>{`Buy Mule Chess Gems - ${CONFIG.appName}`}</title>
            <GemsStoreView />
        </>
    );
}
