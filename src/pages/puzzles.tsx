import { CONFIG } from 'src/config-global';
import { PuzzlesView } from 'src/sections/puzzles/puzzles-view';

export default function PuzzlesPage() {
    return (
        <>
            <title>{`Puzzles - ${CONFIG.appName}`}</title>
            <PuzzlesView />
        </>
    );
}
