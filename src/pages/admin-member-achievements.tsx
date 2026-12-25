import { CONFIG } from 'src/config-global';
import { PlayerAchievementsView } from 'src/sections/admin/player-achievements-view';

export default function AdminMemberAchievementsPage() {
    return (
        <>
            <title>{`Player Achievements - ${CONFIG.appName}`}</title>
            <PlayerAchievementsView />
        </>
    );
}
