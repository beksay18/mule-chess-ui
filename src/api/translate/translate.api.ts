import { axios } from 'src/api/http';
import { ENDPOINTS } from 'src/api/constant';

export interface BatchTranslateRequest {
    targetLang: 'es' | 'pt' | 'fr' | 'ko' | 'ja' | 'ru' | 'en';
    texts: string[];
}

export interface BatchTranslateResponse {
    targetLang: string;
    translations: Record<string, string>;
}

export const translateBatchApi = (
    payload: BatchTranslateRequest
): Promise<BatchTranslateResponse> =>
    axios
        .postWithRetries<BatchTranslateResponse, BatchTranslateRequest>(
            ENDPOINTS.TRANSLATE.BATCH,
            payload,
            undefined
        )
        .then(({ data }) => data);
