import { useMemo, useState, useEffect, useCallback } from 'react';

import { translateBatchApi } from 'src/api/translate/translate.api';

import { useAppLanguage, type AppLanguage } from './i18n';

type TranslatableLang = 'es' | 'pt' | 'fr' | 'ko' | 'ja' | 'ru';

const MAX_LOCAL_CACHE_ENTRIES = 2000;
const CACHE_UPDATE_EVENT = 'mule-translations-cache-updated';

interface LangCacheState {
    storageKey: string;
    memoryCache: Map<string, string>;
    inFlight: Set<string>;
    pendingQueue: Set<string>;
    flushTimer: number | null;
    loaded: boolean;
}

const langStates: Record<TranslatableLang, LangCacheState> = {
    es: {
        storageKey: 'mule-chess:es-translations:v1',
        memoryCache: new Map<string, string>(),
        inFlight: new Set<string>(),
        pendingQueue: new Set<string>(),
        flushTimer: null,
        loaded: false,
    },
    pt: {
        storageKey: 'mule-chess:pt-translations:v1',
        memoryCache: new Map<string, string>(),
        inFlight: new Set<string>(),
        pendingQueue: new Set<string>(),
        flushTimer: null,
        loaded: false,
    },
    fr: {
        storageKey: 'mule-chess:fr-translations:v1',
        memoryCache: new Map<string, string>(),
        inFlight: new Set<string>(),
        pendingQueue: new Set<string>(),
        flushTimer: null,
        loaded: false,
    },
    ko: {
        storageKey: 'mule-chess:ko-translations:v1',
        memoryCache: new Map<string, string>(),
        inFlight: new Set<string>(),
        pendingQueue: new Set<string>(),
        flushTimer: null,
        loaded: false,
    },
    ja: {
        storageKey: 'mule-chess:ja-translations:v1',
        memoryCache: new Map<string, string>(),
        inFlight: new Set<string>(),
        pendingQueue: new Set<string>(),
        flushTimer: null,
        loaded: false,
    },
    ru: {
        storageKey: 'mule-chess:ru-translations:v1',
        memoryCache: new Map<string, string>(),
        inFlight: new Set<string>(),
        pendingQueue: new Set<string>(),
        flushTimer: null,
        loaded: false,
    },
};

function isTranslatableLang(lang: AppLanguage): lang is TranslatableLang {
    return (
        lang === 'es' ||
        lang === 'pt' ||
        lang === 'fr' ||
        lang === 'ko' ||
        lang === 'ja' ||
        lang === 'ru'
    );
}

function ensureCacheLoaded(lang: TranslatableLang): void {
    const state = langStates[lang];
    if (state.loaded || typeof window === 'undefined') return;
    state.loaded = true;
    try {
        const raw = window.localStorage.getItem(state.storageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === 'object') {
            Object.entries(parsed).forEach(([k, v]) => {
                if (typeof k === 'string' && typeof v === 'string') {
                    state.memoryCache.set(k, v);
                }
            });
        }
    } catch {
        // Ignore corrupted cache
    }
}

function persistCache(lang: TranslatableLang): void {
    if (typeof window === 'undefined') return;
    const state = langStates[lang];
    try {
        const entries = Array.from(state.memoryCache.entries());
        const trimmed =
            entries.length > MAX_LOCAL_CACHE_ENTRIES
                ? entries.slice(entries.length - MAX_LOCAL_CACHE_ENTRIES)
                : entries;
        const obj: Record<string, string> = {};
        for (const [k, v] of trimmed) {
            obj[k] = v;
        }
        window.localStorage.setItem(state.storageKey, JSON.stringify(obj));
    } catch {
        // Ignore quota errors
    }
}

function flushQueue(lang: TranslatableLang): void {
    const state = langStates[lang];
    state.flushTimer = null;
    if (state.pendingQueue.size === 0) return;

    const batch = Array.from(state.pendingQueue).slice(0, 35);
    batch.forEach((item) => {
        state.pendingQueue.delete(item);
        state.inFlight.add(item);
    });

    if (state.pendingQueue.size > 0) {
        state.flushTimer = window.setTimeout(() => flushQueue(lang), 40);
    }

    translateBatchApi({ targetLang: lang, texts: batch })
        .then((res) => {
            const map = res?.translations ?? {};
            let updated = false;
            batch.forEach((orig) => {
                const translated = map[orig];
                if (typeof translated === 'string' && translated.trim()) {
                    if (state.memoryCache.get(orig) !== translated) {
                        state.memoryCache.set(orig, translated);
                        updated = true;
                    }
                }
            });
            if (updated) {
                persistCache(lang);
                window.dispatchEvent(new Event(CACHE_UPDATE_EVENT));
            }
        })
        .catch(() => {
            // Gracefully keep English fallback when offline/unavailable
        })
        .finally(() => {
            batch.forEach((item) => state.inFlight.delete(item));
        });
}

function enqueueForTranslation(
    lang: TranslatableLang,
    texts: Array<string | null | undefined>
): void {
    if (typeof window === 'undefined') return;
    ensureCacheLoaded(lang);
    const state = langStates[lang];

    let added = false;
    for (const raw of texts) {
        if (!raw) continue;
        const trimmed = raw.trim();
        if (!trimmed || trimmed.length > 1500) continue;
        if (
            state.memoryCache.has(trimmed) ||
            state.inFlight.has(trimmed) ||
            state.pendingQueue.has(trimmed)
        ) {
            continue;
        }
        state.pendingQueue.add(trimmed);
        added = true;
    }

    if (added && state.flushTimer === null) {
        state.flushTimer = window.setTimeout(() => flushQueue(lang), 25);
    }
}

export function getCachedTranslation(
    lang: TranslatableLang,
    text: string | null | undefined
): string {
    if (!text) return '';
    ensureCacheLoaded(lang);
    const trimmed = text.trim();
    return langStates[lang].memoryCache.get(trimmed) ?? text;
}

export function getCachedSpanish(text: string | null | undefined): string {
    return getCachedTranslation('es', text);
}

/**
 * Translates dynamic English text (CMS lesson titles, descriptions, move explanations, Learn Chess
 * stage prompts, puzzle hints) into Spanish or Portuguese when Player View is set to 'es' or 'pt'.
 * Returns original text immediately when lang === 'en' or before cache resolves, with zero DB changes.
 */
export function useTranslatedText(text: string | null | undefined): string {
    const { lang } = useAppLanguage();
    const [, setTick] = useState(0);

    useEffect(() => {
        if (!isTranslatableLang(lang) || !text || !text.trim()) return undefined;
        enqueueForTranslation(lang, [text]);

        const onCacheUpdate = () => setTick((t) => t + 1);
        window.addEventListener(CACHE_UPDATE_EVENT, onCacheUpdate);
        return () => window.removeEventListener(CACHE_UPDATE_EVENT, onCacheUpdate);
    }, [lang, text]);

    if (!text) return '';
    if (!isTranslatableLang(lang)) return text;
    return getCachedTranslation(lang, text);
}

/**
 * Batch-translates a list of dynamic English strings into Spanish or Portuguese and returns a lookup helper `t(text)`.
 */
export function useTranslatedMap(
    texts: Array<string | null | undefined>
): (text?: string | null) => string {
    const { lang } = useAppLanguage();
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
        if (!isTranslatableLang(lang) || !key) return undefined;
        enqueueForTranslation(lang, key.split('\u0001'));

        const onCacheUpdate = () => setTick((t) => t + 1);
        window.addEventListener(CACHE_UPDATE_EVENT, onCacheUpdate);
        return () => window.removeEventListener(CACHE_UPDATE_EVENT, onCacheUpdate);
    }, [lang, key]);

    return useCallback(
        (value?: string | null): string => {
            void tick;
            if (!value) return '';
            if (!isTranslatableLang(lang)) return value;
            return getCachedTranslation(lang, value);
        },
        [lang, tick]
    );
}
