import { useParams } from 'react-router-dom';

import { CONFIG } from 'src/config-global';
import { PhaseLessonView } from 'src/sections/phase/phase-lesson-view';
import type { PieceColor } from 'src/utils/chess-engine';
import type { PhaseKind } from 'src/utils/phase-curriculum';

type PhaseLessonPageProps = {
    phase: PhaseKind;
};

export default function PhaseLessonPage({ phase }: PhaseLessonPageProps) {
    const params = useParams<{ color?: string; topicName?: string; lessonId?: string }>();
    const color: PieceColor = params.color === 'b' ? 'b' : 'w';
    const topicName = params.topicName
        ? decodeURIComponent(params.topicName)
        : phase === 'middlegame'
          ? 'Kingside Attacks'
          : 'Rook Endgames';
    const lessonId = params.lessonId
        ? decodeURIComponent(params.lessonId)
        : `${phase}-starter-core`;

    return (
        <>
            <title>{`${topicName} Lesson - ${CONFIG.appName}`}</title>
            <PhaseLessonView
                phase={phase}
                color={color}
                topicName={topicName}
                lessonId={lessonId}
            />
        </>
    );
}
