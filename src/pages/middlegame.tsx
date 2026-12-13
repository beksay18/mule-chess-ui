import { CONFIG } from 'src/config-global';
import { PhaseHubView } from 'src/sections/phase/phase-hub-view';

export default function MiddlegamePage() {
    return (
        <>
            <title>{`Middlegame - ${CONFIG.appName}`}</title>
            <PhaseHubView phase="middlegame" />
        </>
    );
}
