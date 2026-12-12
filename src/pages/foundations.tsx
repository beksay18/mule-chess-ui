import { CONFIG } from 'src/config-global';
import { FoundationsView } from 'src/sections/foundations/foundations-view';

export default function Page() {
    return (
        <>
            <title>{`Learn Chess - ${CONFIG.appName}`}</title>
            <FoundationsView />
        </>
    );
}
