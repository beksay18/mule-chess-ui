import { CONFIG } from 'src/config-global';
import { FoundationsView } from 'src/sections/foundations/foundations-view';

export default function Page() {
    return (
        <>
            <title>{`Foundations - ${CONFIG.appName}`}</title>
            <FoundationsView />
        </>
    );
}
