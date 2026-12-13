import { CONFIG } from 'src/config-global';
import { LandingView } from 'src/sections/landing/landing-view';

export default function LandingPage() {
    return (
        <>
            <title>{`${CONFIG.appName} — Chess.com Analytics, Openings & Tactics Training`}</title>
            <LandingView />
        </>
    );
}
