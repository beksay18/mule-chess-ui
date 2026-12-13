import { CONFIG } from 'src/config-global';
import { PhaseHubView } from 'src/sections/phase/phase-hub-view';

export default function EndgamePage() {
    return (
        <>
            <title>{`Endgame - ${CONFIG.appName}`}</title>
            <PhaseHubView phase="endgame" />
        </>
    );
}
