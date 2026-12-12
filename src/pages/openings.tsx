import { CONFIG } from 'src/config-global';
import { OpeningsView } from 'src/sections/openings/openings-view';

export default function Page() {
    return (
        <>
            <title>{`Openings - ${CONFIG.appName}`}</title>
            <OpeningsView />
        </>
    );
}
