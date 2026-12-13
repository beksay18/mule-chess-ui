import { useParams } from 'react-router-dom';
import { CONFIG } from 'src/config-global';
import { OpeningLessonView } from 'src/sections/openings/opening-lesson-view';
import type { PieceColor } from 'src/utils/chess-engine';

export default function Page() {
    const { color, openingName, lessonId } = useParams();
    const safeColor: PieceColor = color === 'b' ? 'b' : 'w';
    const decodedOpening = openingName ? decodeURIComponent(openingName) : 'Sicilian Defense';
    const decodedLessonId = lessonId ? decodeURIComponent(lessonId) : '';

    return (
        <>
            <title>{`${decodedOpening} Lesson - ${CONFIG.appName}`}</title>
            <OpeningLessonView
                color={safeColor}
                openingName={decodedOpening}
                lessonId={decodedLessonId}
            />
        </>
    );
}
