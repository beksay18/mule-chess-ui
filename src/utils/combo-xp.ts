export type ExplainInteractionMode = 'interactive' | 'read';

const EXPLAIN_MODE_STORAGE_KEY = 'mule-chess:explain-interaction-mode';

export function loadExplainInteractionMode(): ExplainInteractionMode {
    try {
        const raw = window.localStorage.getItem(EXPLAIN_MODE_STORAGE_KEY);
        if (raw === 'read' || raw === 'interactive') return raw;
    } catch {
        // Ignore storage restrictions
    }
    return 'interactive';
}

export function saveExplainInteractionMode(mode: ExplainInteractionMode): void {
    try {
        window.localStorage.setItem(EXPLAIN_MODE_STORAGE_KEY, mode);
    } catch {
        // Ignore storage restrictions
    }
}

export function isFlowStateActive(streak: number): boolean {
    return streak >= 5;
}
