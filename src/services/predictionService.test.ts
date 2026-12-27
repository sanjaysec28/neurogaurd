import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_API_BASE_URL,
  PREDICTION_HISTORY_STORAGE_KEY,
  PredictionApiError,
  appendPredictionHistoryToStorage,
  clearPredictionHistoryInStorage,
  fetchBackendHealth,
  filterAndSortPredictionHistory,
  formatPredictionHistoryCsv,
  formatPredictionHistoryJson,
  getApiConfiguration,
  predictMachineFailure,
  readPredictionHistoryFromStorage,
  type PredictionHistoryRecord,
  type PredictRequest,
  type PredictResponse,
} from './predictionService';
import {
  DEFAULT_USER_PREFERENCES,
  USER_PREFERENCES_STORAGE_KEY,
  readUserPreferencesFromStorage,
  writeUserPreferencesToStorage,
} from './preferencesService';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

function makeRecord(
  id: string,
  timestamp: string,
  prediction: 0 | 1,
  overrides: Partial<PredictRequest> = {}
): PredictionHistoryRecord {
  const request: PredictRequest = {
    air_temperature: 300.0,
    process_temperature: 310.0,
    rotational_speed: 1500.0,
    torque: 40.0,
    tool_wear: 100.0,
    ...overrides,
  };
  const response: PredictResponse = {
    success: true,
    model: 'NeuroGuard MLP',
    failure_probability: prediction === 1 ? 0.8732 : 0.000109,
    failure_percentage: prediction === 1 ? 87.32 : 0.01,
    prediction,
    status: prediction === 1 ? 'Failure' : 'Normal',
  };
  return { id, request, response, timestamp };
}

test('getApiConfiguration exposes backend URL and endpoints', () => {
  const config = getApiConfiguration();
  assert.equal(config.baseUrl, DEFAULT_API_BASE_URL);
  assert.equal(config.healthEndpoint, `${DEFAULT_API_BASE_URL}/api/health`);
  assert.equal(config.predictEndpoint, `${DEFAULT_API_BASE_URL}/api/predict`);
  assert.equal(config.envVarName, 'VITE_API_BASE_URL');
});

test('appends, deduplicates, reads, and clears prediction history in storage', () => {
  const storage = createMemoryStorage();
  const r1 = makeRecord('NG-001', '2026-04-01T10:00:00.000Z', 0);
  const r2 = makeRecord('NG-002', '2026-04-01T10:05:00.000Z', 1, { torque: 68.5 });

  appendPredictionHistoryToStorage(r1, storage);
  appendPredictionHistoryToStorage(r2, storage);
  // Duplicate ID should not create a second entry
  appendPredictionHistoryToStorage({ ...r2, timestamp: '2026-04-01T10:06:00.000Z' }, storage);
  // Duplicate fingerprint (same timestamp, request, prediction, prob, model) should not duplicate
  appendPredictionHistoryToStorage({ ...r1, id: 'NG-001-DUP' }, storage);

  const records = readPredictionHistoryFromStorage(storage);
  assert.equal(records.length, 2);
  assert.deepEqual(
    records.map((r) => r.id),
    ['NG-002', 'NG-001']
  );

  clearPredictionHistoryInStorage(storage);
  assert.deepEqual(readPredictionHistoryFromStorage(storage), []);
});

test('handles malformed JSON or throwing/unavailable storage gracefully', () => {
  const corruptStorage = createMemoryStorage();
  corruptStorage.setItem(PREDICTION_HISTORY_STORAGE_KEY, '{not-valid-json');
  assert.deepEqual(readPredictionHistoryFromStorage(corruptStorage), []);

  corruptStorage.setItem(
    PREDICTION_HISTORY_STORAGE_KEY,
    JSON.stringify([{ bad: true }, makeRecord('NG-OK', '2026-04-01T11:00:00.000Z', 0)])
  );
  const validOnly = readPredictionHistoryFromStorage(corruptStorage);
  assert.equal(validOnly.length, 1);
  assert.equal(validOnly[0].id, 'NG-OK');

  const throwingStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
    removeItem() {
      throw new Error('SecurityError');
    },
  };

  assert.deepEqual(readPredictionHistoryFromStorage(null), []);
  assert.deepEqual(readPredictionHistoryFromStorage(throwingStorage), []);
  const result = appendPredictionHistoryToStorage(
    makeRecord('NG-SAFE', '2026-04-01T12:00:00.000Z', 0),
    throwingStorage
  );
  assert.equal(result.length, 1);
  assert.doesNotThrow(() => clearPredictionHistoryInStorage(throwingStorage));
});

test('filters by search and status and sorts prediction history cleanly', () => {
  const records = [
    makeRecord('NG-OLD', '2026-04-01T08:00:00.000Z', 0, { torque: 38.2 }),
    makeRecord('NG-MID', '2026-04-01T09:00:00.000Z', 1, { torque: 71.4 }),
    makeRecord('NG-NEW', '2026-04-01T10:00:00.000Z', 0, { tool_wear: 215 }),
  ];

  const newest = filterAndSortPredictionHistory(records, { sortOrder: 'newest' });
  assert.deepEqual(
    newest.map((r) => r.id),
    ['NG-NEW', 'NG-MID', 'NG-OLD']
  );

  const oldest = filterAndSortPredictionHistory(records, { sortOrder: 'oldest' });
  assert.deepEqual(
    oldest.map((r) => r.id),
    ['NG-OLD', 'NG-MID', 'NG-NEW']
  );

  const failures = filterAndSortPredictionHistory(records, { statusFilter: 'failure' });
  assert.deepEqual(
    failures.map((r) => r.id),
    ['NG-MID']
  );

  const searchMatch = filterAndSortPredictionHistory(records, { search: '215' });
  assert.deepEqual(
    searchMatch.map((r) => r.id),
    ['NG-NEW']
  );
});

test('formats CSV and JSON exports accurately', () => {
  const r = makeRecord('NG-EXP', '2026-04-01T12:30:00.000Z', 0);
  const csv = formatPredictionHistoryCsv([r]);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.equal(
    lines[0],
    'id,timestamp,model,prediction,status,failure_probability,failure_percentage,air_temperature_K,process_temperature_K,rotational_speed_rpm,torque_Nm,tool_wear_min'
  );
  assert.ok(lines[1].startsWith('NG-EXP,2026-04-01T12:30:00.000Z,NeuroGuard MLP,0,Normal,0.000109,0.01,300,310,1500,40,100'));

  const jsonParsed = JSON.parse(formatPredictionHistoryJson([r])) as PredictionHistoryRecord[];
  assert.equal(jsonParsed.length, 1);
  assert.equal(jsonParsed[0].id, 'NG-EXP');
});

test('reads, writes, and falls back safely for user preferences', () => {
  const storage = createMemoryStorage();
  assert.deepEqual(readUserPreferencesFromStorage(storage), DEFAULT_USER_PREFERENCES);

  const updated = {
    savePredictionHistory: false,
    defaultHistorySort: 'oldest' as const,
    defaultExportFormat: 'json' as const,
  };
  const writeResult = writeUserPreferencesToStorage(updated, storage);
  assert.equal(writeResult.saved, true);
  assert.deepEqual(readUserPreferencesFromStorage(storage), updated);

  storage.setItem(USER_PREFERENCES_STORAGE_KEY, 'corrupt-json');
  assert.deepEqual(readUserPreferencesFromStorage(storage), DEFAULT_USER_PREFERENCES);

  const failingWrite = writeUserPreferencesToStorage(updated, {
    setItem() {
      throw new Error('QuotaExceededError');
    },
  });
  assert.equal(failingWrite.saved, false);
  assert.deepEqual(failingWrite.preferences, updated);
});

test('fetchBackendHealth and predictMachineFailure handle success and error responses', async () => {
  const originalFetch = globalThis.fetch;

  try {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          status: 'healthy',
          model: 'NeuroGuard MLP',
          framework: 'PyTorch',
          device: 'cpu',
          model_loaded: true,
          scaler_loaded: true,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )) as typeof fetch;

    const health = await fetchBackendHealth();
    assert.equal(health.status, 'healthy');
    assert.equal(health.model_loaded, true);

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: true,
          model: 'NeuroGuard MLP',
          failure_probability: 0.000109,
          failure_percentage: 0.01,
          prediction: 0,
          status: 'Normal',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )) as typeof fetch;

    const prediction = await predictMachineFailure({
      air_temperature: 300.0,
      process_temperature: 310.0,
      rotational_speed: 1500.0,
      torque: 40.0,
      tool_wear: 100.0,
    });
    assert.equal(prediction.prediction, 0);
    assert.equal(prediction.status, 'Normal');

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ detail: 'Model unavailable' }), {
        status: 503,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () => fetchBackendHealth(),
      (err: unknown) => err instanceof PredictionApiError && err.statusCode === 503
    );

    await assert.rejects(
      () =>
        predictMachineFailure({
          air_temperature: 300,
          process_temperature: 310,
          rotational_speed: 1500,
          torque: 40,
          tool_wear: 100,
        }),
      (err: unknown) =>
        err instanceof PredictionApiError &&
        err.statusCode === 503 &&
        err.message === 'Model unavailable'
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
