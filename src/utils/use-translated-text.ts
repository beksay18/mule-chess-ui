import { useMemo, useState, useEffect, useCallback } from 'react';

import { translateBatchApi } from 'src/api/translate/translate.api';

import { useAppLanguage } from './i18n';

const CACHE_STORAGE_KEY = 'mule-chess:es-translations:v1';
const MAX_LOCAL_CACHE_ENTRIES = 2000;
const CACHE_UPDATE_EVENT = 'mule-es-cache-updated';

const memoryCache = new Map<string, string>();
const inFlight = new Set<string>();
const pendingQueue = new Set<string>();
let flushTimer: number | null = null;
let cacheLoaded = false;

function ensureCacheLoaded(): void {
    if (cacheLoaded || typeof window === 'undefined') return;
    cacheLoaded = true;
    try {
        const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === 'object') {
            Object.entries(parsed).forEach(([k, v]) => {
                if (typeof k === 'string' && typeof v === 'string') {
                    memoryCache.set(k, v);
                }
            });
        }
    } catch {
        // Ignore corrupted cache
    }
}

function persistCache(): void {
    if (typeof window === 'undefined') return;
    try {
        const entries = Array.from(memoryCache.entries());
        const trimmed =
            entries.length > MAX_LOCAL_CACHE_ENTRIES
                ? entries.slice(entries.length - MAX_LOCAL_CACHE_ENTRIES)
                : entries;
        const obj: Record<string, string> = {};
        for (const [k, v] of trimmed) {
            obj[k] = v;
        }
        window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(obj));
    } catch {
        // Ignore quota errors
    }
}

function flushQueue(): void {
    flushTimer = null;
    if (pendingQueue.size === 0) return;

    const batch = Array.from(pendingQueue).slice(0, 35);
    batch.forEach((item) => {
        pendingQueue.delete(item);
        inFlight.add(item);
    });

    if (pendingQueue.size > 0) {
        flushTimer = window.setTimeout(flushQueue, 40);
    }

    translateBatchApi({ targetLang: 'es', texts: batch })
        .then((res) => {
            const map = res?.translations ?? {};
            let updated = false;
            batch.forEach((orig) => {
                const translated = map[orig];
                if (typeof translated === 'string' && translated.trim()) {
                    if (memoryCache.get(orig) !== translated) {
                        memoryCache.set(orig, translated);
                        updated = true;
                    }
                }
            });
            if (updated) {
                persistCache();
                window.dispatchEvent(new Event(CACHE_UPDATE_EVENT));
            }
        })
        .catch(() => {
            // Gracefully keep English fallback when offline/unavailable
        })
        .finally(() => {
            batch.forEach((item) => inFlight.delete(item));
        });
}

function enqueueForSpanish(texts: Array<string | null | undefined>): void {
    if (typeof window === 'undefined') return;
    ensureCacheLoaded();

    let added = false;
    for (const raw of texts) {
        if (!raw) continue;
        const trimmed = raw.trim();
        if (!trimmed || trimmed.length > 1500) continue;
        if (memoryCache.has(trimmed) || inFlight.has(trimmed) || pendingQueue.has(trimmed)) {
            continue;
        }
        pendingQueue.add(trimmed);
        added = true;
    }

    if (added && flushTimer === null) {
        flushTimer = window.setTimeout(flushQueue, 25);
    }
}

export function getCachedSpanish(text: string | null | undefined): string {
    if (!text) return '';
    ensureCacheLoaded();
    const trimmed = text.trim();
    return memoryCache.get(trimmed) ?? text;
}

/**
 * Translates dynamic English text (CMS lesson titles, descriptions, move explanations, Learn Chess
 * stage prompts, puzzle hints) into Spanish when Player View is set to 'es'.
 * Returns original text immediately when lang === 'en' or before cache resolves, with zero DB changes.
 */
export function useTranslatedText(text: string | null | undefined): string {
    const { isEs } = useAppLanguage();
    const [, setTick] = useState(0);

    useEffect(() => {
        if (!isEs || !text || !text.trim()) return undefined;
        enqueueForSpanish([text]);

        const onCacheUpdate = () => setTick((t) => t + 1);
        window.addEventListener(CACHE_UPDATE_EVENT, onCacheUpdate);
        return () => window.removeEventListener(CACHE_UPDATE_EVENT, onCacheUpdate);
    }, [isEs, text]);

    if (!text) return '';
    if (!isEs) return text;
    return getCachedSpanish(text);
}

/**
 * Batch-translates a list of dynamic English strings into Spanish and returns a lookup helper `t(text)`.
 */
export function useTranslatedMap(
    texts: Array<string | null | undefined>
): (text?: string | null) => string {
    const { isEs } = useAppLanguage();
    const [tick, setTick] = useState(0);

    const key = useMemo(
        () =>
            texts
                .map((s) => (s ? s.trim() : ''))
                .filter(Boolean)
                .join('\u0001'),
        [texts]
    );

    useEffect(() => {
        if (!isEs || !key) return undefined;
        enqueueForSpanish(key.split('\u0001'));

        const onCacheUpdate = () => setTick((t) => t + 1);
        window.addEventListener(CACHE_UPDATE_EVENT, onCacheUpdate);
        return () => window.removeEventListener(CACHE_UPDATE_EVENT, onCacheUpdate);
    }, [isEs, key]);

    return useCallback(
        (value?: string | null): string => {
            void tick;
            if (!value) return '';
            if (!isEs) return value;
            return getCachedSpanish(value);
        },
        [isEs, tick]
    );
}
