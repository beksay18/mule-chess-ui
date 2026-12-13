import { useParams } from 'react-router-dom';
import { CONFIG } from 'src/config-global';
import { LearnStagePlayer } from 'src/sections/foundations/learn-stage-player';

export default function Page() {
    const { moduleId } = useParams();
    return (
        <>
            <title>{`Learn Chess - ${CONFIG.appName}`}</title>
            <LearnStagePlayer moduleId={moduleId || 'rook'} />
        </>
    );
}
