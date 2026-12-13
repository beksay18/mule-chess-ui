import { useParams } from 'react-router-dom';

import { CONFIG } from 'src/config-global';
import { PhaseCourseView } from 'src/sections/phase/phase-course-view';
import type { PieceColor } from 'src/utils/chess-engine';
import type { PhaseKind } from 'src/utils/phase-curriculum';

type PhaseCoursePageProps = {
    phase: PhaseKind;
};

export default function PhaseCoursePage({ phase }: PhaseCoursePageProps) {
    const params = useParams<{ color?: string; topicName?: string }>();
    const color: PieceColor = params.color === 'b' ? 'b' : 'w';
    const topicName = params.topicName
        ? decodeURIComponent(params.topicName)
        : phase === 'middlegame'
          ? 'Kingside Attacks'
          : 'Rook Endgames';

    return (
        <>
            <title>{`${topicName} - ${CONFIG.appName}`}</title>
            <PhaseCourseView phase={phase} color={color} topicName={topicName} />
        </>
    );
}
