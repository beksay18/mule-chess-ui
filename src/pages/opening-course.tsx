import { useParams } from 'react-router-dom';
import { CONFIG } from 'src/config-global';
import { OpeningCourseView } from 'src/sections/openings/opening-course-view';
import type { PieceColor } from 'src/utils/chess-engine';

export default function Page() {
    const { color, openingName } = useParams();
    const safeColor: PieceColor = color === 'b' ? 'b' : 'w';
    const decodedOpening = openingName ? decodeURIComponent(openingName) : 'Sicilian Defense';

    return (
        <>
            <title>{`${decodedOpening} - Openings - ${CONFIG.appName}`}</title>
            <OpeningCourseView color={safeColor} openingName={decodedOpening} />
        </>
    );
}
