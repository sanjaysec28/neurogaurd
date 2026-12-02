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
  request: PredictRequest;
  response: PredictResponse;
  timestamp: string;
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
const PREDICTION_UPDATED_EVENT = 'neuroguard:latest-prediction-updated';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || 'https://neuroguard-backend-7vsz.onrender.com'
).replace(/\/+$/, '');

const REQUEST_TIMEOUT_MS = 45000;

export async function fetchBackendHealth(signal?: AbortSignal): Promise<BackendHealthResponse> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timeoutId);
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
    window.clearTimeout(timeoutId);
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
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timeoutId);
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
    window.clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', forwardAbort);
    }
  }
}

function isValidStoredPrediction(value: unknown): value is StoredPrediction {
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

export function saveLatestPrediction(
  request: PredictRequest,
  response: PredictResponse
): StoredPrediction {
  const entry: StoredPrediction = {
    request,
    response,
    timestamp: new Date().toISOString(),
  };

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LATEST_PREDICTION_STORAGE_KEY, JSON.stringify(entry));
    }
  } catch {
    // Safely ignore localStorage quota or privacy mode errors
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<StoredPrediction>(PREDICTION_UPDATED_EVENT, { detail: entry }));
  }

  return entry;
}

export function getLatestPrediction(): StoredPrediction | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const raw = window.localStorage.getItem(LATEST_PREDICTION_STORAGE_KEY);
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
