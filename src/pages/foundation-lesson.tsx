import { useParams } from 'react-router-dom';

import { CONFIG } from 'src/config-global';
import { LessonPlayerView } from 'src/sections/foundations/lesson-player-view';

export default function Page() {
    const { lessonId } = useParams();
    const numericId = Number(lessonId || 0);

    return (
        <>
            <title>{`Lesson - ${CONFIG.appName}`}</title>
            <LessonPlayerView lessonId={numericId} />
        </>
    );
}
