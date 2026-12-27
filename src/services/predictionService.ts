import { getUserPreferences } from './preferencesService';

export interface PredictRequest {
  air_temperature: number;
  process_temperature: number;
  rotational_speed: number;
  torque: number;
  tool_wear: number;
}

export interface PredictResponse {
  success: boolean;
  model: string;
  failure_probability: number;
  failure_percentage: number;
  prediction: number;
  status: string;
  threshold?: number;
  input_features?: Record<string, number>;
}

export interface BackendHealthResponse {
  status: string;
  model: string;
  framework: string;
  device: string;
  model_loaded: boolean;
  scaler_loaded: boolean;
}

export interface StoredPrediction {
  id?: string;
  request: PredictRequest;
  response: PredictResponse;
  timestamp: string;
}

export interface PredictionHistoryRecord {
  id: string;
  request: PredictRequest;
  response: PredictResponse;
  timestamp: string;
}

export interface ApiConfiguration {
  baseUrl: string;
  predictEndpoint: string;
  healthEndpoint: string;
  envVarName: string;
  isDefaultFallback: boolean;
}

export class PredictionApiError extends Error {
  statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'PredictionApiError';
    this.statusCode = statusCode;
  }
}

export const LATEST_PREDICTION_STORAGE_KEY = 'neuroguard_latest_prediction';
export const PREDICTION_HISTORY_STORAGE_KEY = 'neuroguard_prediction_history';
const PREDICTION_UPDATED_EVENT = 'neuroguard:latest-prediction-updated';
const PREDICTION_HISTORY_UPDATED_EVENT = 'neuroguard:prediction-history-updated';

export const DEFAULT_API_BASE_URL = 'https://neuroguard-backend-7vsz.onrender.com';

const configuredEnvUrl =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
    ? String(import.meta.env.VITE_API_BASE_URL).trim()
    : '';

export const API_BASE_URL = (configuredEnvUrl || DEFAULT_API_BASE_URL).replace(/\/+$/, '');

export function getApiConfiguration(): ApiConfiguration {
  return {
    baseUrl: API_BASE_URL,
    predictEndpoint: `${API_BASE_URL}/api/predict`,
    healthEndpoint: `${API_BASE_URL}/api/health`,
    envVarName: 'VITE_API_BASE_URL',
    isDefaultFallback: !configuredEnvUrl,
  };
}

const REQUEST_TIMEOUT_MS = 45000;

export async function fetchBackendHealth(signal?: AbortSignal): Promise<BackendHealthResponse> {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      globalThis.clearTimeout(timeoutId);
      throw new DOMException('Request aborted', 'AbortError');
    }
    signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/health`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await response.json().catch(() => null) : null;

    if (!response.ok) {
      throw new PredictionApiError(
        `Health check failed with status ${response.status}`,
        response.status
      );
    }

    if (
      !data ||
      typeof data !== 'object' ||
      typeof (data as BackendHealthResponse).status !== 'string' ||
      typeof (data as BackendHealthResponse).model !== 'string' ||
      typeof (data as BackendHealthResponse).framework !== 'string' ||
      typeof (data as BackendHealthResponse).device !== 'string' ||
      typeof (data as BackendHealthResponse).model_loaded !== 'boolean' ||
      typeof (data as BackendHealthResponse).scaler_loaded !== 'boolean'
    ) {
      throw new PredictionApiError('Invalid response format received from health endpoint.');
    }

    return data as BackendHealthResponse;
  } catch (error) {
    if (error instanceof PredictionApiError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      if (signal?.aborted) {
        throw error;
      }
      throw new PredictionApiError(
        'Health check timed out while waiting for the backend. If the server is waking up, please retry.'
      );
    }
    throw new PredictionApiError(
      error instanceof Error
        ? `Network error: ${error.message}`
        : 'Unable to reach the NeuroGuard backend health endpoint.'
    );
  } finally {
    globalThis.clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', forwardAbort);
    }
  }
}

export async function predictMachineFailure(
  payload: PredictRequest,
  signal?: AbortSignal
): Promise<PredictResponse> {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      globalThis.clearTimeout(timeoutId);
      throw new DOMException('Request aborted', 'AbortError');
    }
    signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await response.json().catch(() => null) : null;

    if (!response.ok) {
      const detail =
        data && typeof data === 'object'
          ? (data as { detail?: unknown; message?: unknown }).detail ??
            (data as { message?: unknown }).message
          : null;

      const errorMessage =
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
          ? detail
              .map((item) =>
                typeof item === 'object' && item !== null && 'msg' in item
                  ? String((item as { msg: unknown }).msg)
                  : JSON.stringify(item)
              )
              .join('; ')
          : `Backend request failed with status ${response.status}`;

      throw new PredictionApiError(errorMessage, response.status);
    }

    if (
      !data ||
      typeof data !== 'object' ||
      typeof (data as PredictResponse).failure_probability !== 'number' ||
      typeof (data as PredictResponse).failure_percentage !== 'number' ||
      typeof (data as PredictResponse).prediction !== 'number' ||
      typeof (data as PredictResponse).status !== 'string' ||
      typeof (data as PredictResponse).model !== 'string'
    ) {
      throw new PredictionApiError('Invalid response format received from inference API.');
    }

    return data as PredictResponse;
  } catch (error) {
    if (error instanceof PredictionApiError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      if (signal?.aborted) {
        throw error;
      }
      throw new PredictionApiError(
        'Request timed out while waiting for the inference backend. If the server was sleeping, please retry.'
      );
    }
    throw new PredictionApiError(
      error instanceof Error
        ? `Network error: ${error.message}`
        : 'Unable to reach the NeuroGuard prediction backend.'
    );
  } finally {
    globalThis.clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', forwardAbort);
    }
  }
}

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function isValidStoredPrediction(value: unknown): value is StoredPrediction {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<StoredPrediction>;
  if (typeof candidate.timestamp !== 'string') return false;
  if (!candidate.request || typeof candidate.request !== 'object') return false;
  if (!candidate.response || typeof candidate.response !== 'object') return false;

  const req = candidate.request as Partial<PredictRequest>;
  const res = candidate.response as Partial<PredictResponse>;

  return (
    typeof req.air_temperature === 'number' &&
    typeof req.process_temperature === 'number' &&
    typeof req.rotational_speed === 'number' &&
    typeof req.torque === 'number' &&
    typeof req.tool_wear === 'number' &&
    typeof res.failure_probability === 'number' &&
    typeof res.failure_percentage === 'number' &&
    typeof res.prediction === 'number' &&
    typeof res.status === 'string' &&
    typeof res.model === 'string'
  );
}

export function isValidPredictionHistoryRecord(value: unknown): value is PredictionHistoryRecord {
  if (!isValidStoredPrediction(value)) return false;
  const candidate = value as Partial<PredictionHistoryRecord>;
  return typeof candidate.id === 'string' && candidate.id.trim().length > 0;
}

export function generatePredictionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `NG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  }
  const timePart = Date.now().toString(36).toUpperCase();
  const randPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `NG-${timePart}-${randPart}`;
}

function buildRecordFingerprint(record: PredictionHistoryRecord): string {
  return JSON.stringify({
    timestamp: record.timestamp,
    request: record.request,
    prediction: record.response.prediction,
    failure_probability: record.response.failure_probability,
    model: record.response.model,
  });
}

export function readPredictionHistoryFromStorage(storage: Pick<Storage, 'getItem'> | null): PredictionHistoryRecord[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(PREDICTION_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidPredictionHistoryRecord);
  } catch {
    return [];
  }
}

export function getPredictionHistory(): PredictionHistoryRecord[] {
  return readPredictionHistoryFromStorage(getSafeLocalStorage());
}

export function appendPredictionHistoryToStorage(
  record: PredictionHistoryRecord,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null
): PredictionHistoryRecord[] {
  const existing = readPredictionHistoryFromStorage(storage);
  const newFingerprint = buildRecordFingerprint(record);

  const isDuplicate = existing.some(
    (item) => item.id === record.id || buildRecordFingerprint(item) === newFingerprint
  );

  const next = isDuplicate ? existing : [record, ...existing];

  if (storage && !isDuplicate) {
    try {
      storage.setItem(PREDICTION_HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Safely ignore localStorage quota or privacy mode errors
    }
  }

  return next;
}

export function clearPredictionHistoryInStorage(
  storage: Pick<Storage, 'removeItem'> | null
): void {
  if (!storage) return;
  try {
    storage.removeItem(PREDICTION_HISTORY_STORAGE_KEY);
  } catch {
    // Safely ignore localStorage errors
  }
}

export function clearPredictionHistory(): void {
  clearPredictionHistoryInStorage(getSafeLocalStorage());
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<PredictionHistoryRecord[]>(PREDICTION_HISTORY_UPDATED_EVENT, { detail: [] })
    );
  }
}

export interface SavePredictionOptions {
  recordHistory?: boolean;
}

export function saveLatestPrediction(
  request: PredictRequest,
  response: PredictResponse,
  options: SavePredictionOptions = {}
): StoredPrediction {
  const recordId = generatePredictionId();
  const timestamp = new Date().toISOString();
  const entry: PredictionHistoryRecord = {
    id: recordId,
    request,
    response,
    timestamp,
  };

  const storage = getSafeLocalStorage();
  if (storage) {
    try {
      storage.setItem(LATEST_PREDICTION_STORAGE_KEY, JSON.stringify(entry));
    } catch {
      // Safely ignore localStorage quota or privacy mode errors
    }
  }

  const shouldRecordHistory =
    options.recordHistory !== undefined
      ? options.recordHistory
      : getUserPreferences().savePredictionHistory;
  let updatedHistory: PredictionHistoryRecord[] | null = null;
  if (shouldRecordHistory) {
    updatedHistory = appendPredictionHistoryToStorage(entry, storage);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<StoredPrediction>(PREDICTION_UPDATED_EVENT, { detail: entry }));
    if (updatedHistory) {
      window.dispatchEvent(
        new CustomEvent<PredictionHistoryRecord[]>(PREDICTION_HISTORY_UPDATED_EVENT, {
          detail: updatedHistory,
        })
      );
    }
  }

  return entry;
}

export function getLatestPrediction(): StoredPrediction | null {
  const storage = getSafeLocalStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(LATEST_PREDICTION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidStoredPrediction(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function subscribeToLatestPrediction(
  listener: (prediction: StoredPrediction | null) => void
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleCustomUpdate = (event: Event) => {
    const customEvent = event as CustomEvent<StoredPrediction>;
    if (customEvent.detail && isValidStoredPrediction(customEvent.detail)) {
      listener(customEvent.detail);
    } else {
      listener(getLatestPrediction());
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === LATEST_PREDICTION_STORAGE_KEY) {
      listener(getLatestPrediction());
    }
  };

  window.addEventListener(PREDICTION_UPDATED_EVENT, handleCustomUpdate);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(PREDICTION_UPDATED_EVENT, handleCustomUpdate);
    window.removeEventListener('storage', handleStorage);
  };
}

export function subscribeToPredictionHistory(
  listener: (records: PredictionHistoryRecord[]) => void
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleCustomHistoryUpdate = (event: Event) => {
    const customEvent = event as CustomEvent<PredictionHistoryRecord[]>;
    if (Array.isArray(customEvent.detail)) {
      listener(customEvent.detail.filter(isValidPredictionHistoryRecord));
    } else {
      listener(getPredictionHistory());
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === PREDICTION_HISTORY_STORAGE_KEY) {
      listener(getPredictionHistory());
    }
  };

  window.addEventListener(PREDICTION_HISTORY_UPDATED_EVENT, handleCustomHistoryUpdate);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(PREDICTION_HISTORY_UPDATED_EVENT, handleCustomHistoryUpdate);
    window.removeEventListener('storage', handleStorage);
  };
}

export type HistoryStatusFilter = 'all' | 'normal' | 'failure';
export type HistorySortOrder = 'newest' | 'oldest';

export function filterAndSortPredictionHistory(
  records: readonly PredictionHistoryRecord[],
  options: {
    search?: string;
    statusFilter?: HistoryStatusFilter;
    sortOrder?: HistorySortOrder;
  }
): PredictionHistoryRecord[] {
  const query = (options.search ?? '').trim().toLowerCase();
  const statusFilter = options.statusFilter ?? 'all';
  const sortOrder = options.sortOrder ?? 'newest';

  const filtered = records.filter((record) => {
    if (statusFilter === 'normal' && record.response.prediction !== 0) return false;
    if (statusFilter === 'failure' && record.response.prediction !== 1) return false;

    if (!query) return true;
    const haystack = [
      record.id,
      record.response.status,
      record.response.model,
      String(record.response.failure_percentage),
      String(record.request.air_temperature),
      String(record.request.process_temperature),
      String(record.request.rotational_speed),
      String(record.request.torque),
      String(record.request.tool_wear),
      record.timestamp,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(query);
  });

  return [...filtered].sort((a, b) => {
    const tA = new Date(a.timestamp).getTime();
    const tB = new Date(b.timestamp).getTime();
    const diff = (Number.isNaN(tA) ? 0 : tA) - (Number.isNaN(tB) ? 0 : tB);
    return sortOrder === 'oldest' ? diff : -diff;
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatPredictionHistoryCsv(records: readonly PredictionHistoryRecord[]): string {
  const headers = [
    'id',
    'timestamp',
    'model',
    'prediction',
    'status',
    'failure_probability',
    'failure_percentage',
    'air_temperature_K',
    'process_temperature_K',
    'rotational_speed_rpm',
    'torque_Nm',
    'tool_wear_min',
  ];

  const rows = records.map((record) =>
    [
      record.id,
      record.timestamp,
      record.response.model,
      record.response.prediction,
      record.response.status,
      record.response.failure_probability,
      record.response.failure_percentage,
      record.request.air_temperature,
      record.request.process_temperature,
      record.request.rotational_speed,
      record.request.torque,
      record.request.tool_wear,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

export function formatPredictionHistoryJson(records: readonly PredictionHistoryRecord[]): string {
  return JSON.stringify(records, null, 2);
}
