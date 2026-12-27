import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import {
  clearPredictionHistory,
  filterAndSortPredictionHistory,
  formatPredictionHistoryCsv,
  formatPredictionHistoryJson,
  getLatestPrediction,
  getPredictionHistory,
  HistorySortOrder,
  HistoryStatusFilter,
  PredictionHistoryRecord,
  StoredPrediction,
  subscribeToLatestPrediction,
  subscribeToPredictionHistory,
} from '../services/predictionService';
import { getUserPreferences } from '../services/preferencesService';
import {
  Activity,
  ArrowDownUp,
  Clock,
  Cpu,
  Download,
  FileJson,
  FileSpreadsheet,
  History as HistoryIcon,
  Info,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const HistoryPage: React.FC = () => {
  const initialPrefs = useMemo(() => getUserPreferences(), []);
  const [records, setRecords] = useState<PredictionHistoryRecord[]>(() => getPredictionHistory());
  const [latestPrediction, setLatestPrediction] = useState<StoredPrediction | null>(() =>
    getLatestPrediction()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<HistoryStatusFilter>('all');
  const [sortOrder, setSortOrder] = useState<HistorySortOrder>(initialPrefs.defaultHistorySort);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    setRecords(getPredictionHistory());
    setLatestPrediction(getLatestPrediction());
    const unsubHistory = subscribeToPredictionHistory((updated) => {
      setRecords(updated);
    });
    const unsubLatest = subscribeToLatestPrediction((updated) => {
      setLatestPrediction(updated);
    });
    return () => {
      unsubHistory();
      unsubLatest();
    };
  }, []);

  const filteredRecords = useMemo(
    () =>
      filterAndSortPredictionHistory(records, {
        search: searchQuery,
        statusFilter,
        sortOrder,
      }),
    [records, searchQuery, statusFilter, sortOrder]
  );

  const selectedRecord = useMemo(() => {
    if (filteredRecords.length === 0) return null;
    if (selectedId) {
      const found = filteredRecords.find((r) => r.id === selectedId);
      if (found) return found;
    }
    return filteredRecords[0];
  }, [filteredRecords, selectedId]);

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) return;
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    triggerFileDownload(
      formatPredictionHistoryCsv(filteredRecords),
      `neuroguard-prediction-history-${stamp}.csv`,
      'text/csv;charset=utf-8'
    );
  };

  const handleExportJson = () => {
    if (filteredRecords.length === 0) return;
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    triggerFileDownload(
      formatPredictionHistoryJson(filteredRecords),
      `neuroguard-prediction-history-${stamp}.json`,
      'application/json'
    );
  };

  const handleConfirmClear = () => {
    clearPredictionHistory();
    setSelectedId(null);
    setConfirmClearOpen(false);
  };

  const failureCount = useMemo(
    () => records.filter((r) => r.response.prediction === 1).length,
    [records]
  );
  const normalCount = records.length - failureCount;

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant="info">Browser LocalStorage Persistence</Badge>
            <Badge variant="neutral">{records.length} Stored Runs</Badge>
          </div>
          <h1 className="text-2xl lg:text-[28px] font-bold text-[#172B4D] tracking-tight leading-tight">
            Prediction History
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Chronological log of genuine FastAPI NeuroGuard MLP inference runs evaluated from the Predict page and persisted locally in your browser.
          </p>
        </div>

        <Link
          to="/predict"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-[#163B65] text-white hover:bg-[#112d4e] shadow-sm shadow-[#163B65]/20 transition-all shrink-0 self-start md:self-auto"
        >
          <Zap className="w-4 h-4" />
          <span>Run New Prediction</span>
        </Link>
      </div>

      {/* Pipeline Scope Banner */}
      <Card padding="md" className="bg-[#E8F1FF]/55 border-[#2563EB]/25">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
            <Info className="w-5 h-5" />
          </div>
          <div className="text-xs text-[#64748B] leading-relaxed space-y-1">
            <p className="font-semibold text-[#172B4D]">
              Genuine Client-Side Inference Log (No Simulated Events)
            </p>
            <p>
              <span className="font-semibold text-[#172B4D]">Current Implementation:</span> Manual sensor input → React dashboard → FastAPI → StandardScaler → PyTorch MLP → Actual prediction response saved to{' '}
              <code className="font-mono text-[#163B65]">neuroguard_prediction_history</code>.{' '}
              <span className="font-semibold text-[#172B4D]">Proposed Future Integration:</span> Physical CNC sensors → PLC / Industrial IoT gateway → centralized database (not yet connected).
            </p>
          </div>
        </div>
      </Card>

      {/* Empty State */}
      {records.length === 0 ? (
        <div className="space-y-5">
          <Card padding="lg" className="text-center py-12 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center mx-auto">
              <HistoryIcon className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-base font-bold text-[#172B4D]">
                No prediction history available yet.
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B]">
                Run a prediction on the Predict page using the live FastAPI NeuroGuard MLP backend to record genuine inference inputs, probabilities, and timestamps here.
              </p>
            </div>
            <div>
              <Link
                to="/predict"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-[#2563EB] text-white hover:bg-blue-600 transition-colors"
              >
                <Zap className="w-4 h-4" />
                <span>Go to Predict</span>
              </Link>
            </div>
          </Card>

          {/* If an isolated latest prediction exists without history records, show it separately and honestly */}
          {latestPrediction && (
            <Card padding="md" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E5EAF1]">
                <div>
                  <h3 className="text-sm font-bold text-[#172B4D]">
                    Separate Latest Evaluated Prediction (Not in History Log)
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Found in <code className="font-mono">neuroguard_latest_prediction</code> ({formatTimestamp(latestPrediction.timestamp)}).
                  </p>
                </div>
                <Badge variant={latestPrediction.response.prediction === 1 ? 'critical' : 'success'}>
                  {latestPrediction.response.status} ({latestPrediction.response.failure_percentage}%)
                </Badge>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                  <div className="text-[#64748B]">Air Temp</div>
                  <div className="font-mono font-bold text-[#172B4D]">{latestPrediction.request.air_temperature} K</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                  <div className="text-[#64748B]">Process Temp</div>
                  <div className="font-mono font-bold text-[#172B4D]">{latestPrediction.request.process_temperature} K</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                  <div className="text-[#64748B]">Spindle Speed</div>
                  <div className="font-mono font-bold text-[#172B4D]">{latestPrediction.request.rotational_speed} rpm</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                  <div className="text-[#64748B]">Torque</div>
                  <div className="font-mono font-bold text-[#172B4D]">{latestPrediction.request.torque} Nm</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]">
                  <div className="text-[#64748B]">Tool Wear</div>
                  <div className="font-mono font-bold text-[#172B4D]">{latestPrediction.request.tool_wear} min</div>
                </div>
              </div>
            </Card>
          )}
        </div>
      ) : (
        <>
          {/* Summary KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card padding="md" className="flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-[#64748B]">Recorded Evaluations</div>
                <div className="text-2xl font-bold text-[#172B4D] tabular-nums mt-1">
                  {records.length}
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center">
                <Activity className="w-5 h-5" />
              </div>
            </Card>

            <Card padding="md" className="flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-[#64748B]">Normal Predictions (Class 0)</div>
                <div className="text-2xl font-bold text-[#16A36A] tabular-nums mt-1">
                  {normalCount}
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </Card>

            <Card padding="md" className="flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-[#64748B]">Failure Predictions (Class 1)</div>
                <div className="text-2xl font-bold text-[#DC5252] tabular-nums mt-1">
                  {failureCount}
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-[#DC5252]/10 text-[#DC5252] flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
            </Card>
          </div>

          {/* Filter, Sort, Export, and Clear Toolbar */}
          <Card padding="md" className="space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Search & Status Filter */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
                <div className="relative flex-1 min-w-0 max-w-sm">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ID, status, or sensor value..."
                    aria-label="Search prediction history"
                    className="w-full h-9 pl-9 pr-3 bg-[#F7F9FC] border border-[#E5EAF1] rounded-xl text-xs text-[#172B4D] placeholder-[#64748B] focus:outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>

                <div className="flex items-center gap-1.5" role="group" aria-label="Status filter">
                  {(['all', 'normal', 'failure'] as const).map((filterKey) => {
                    const active = statusFilter === filterKey;
                    const label =
                      filterKey === 'all'
                        ? 'All'
                        : filterKey === 'normal'
                        ? 'Normal'
                        : 'Failure';
                    return (
                      <button
                        key={filterKey}
                        type="button"
                        onClick={() => setStatusFilter(filterKey)}
                        aria-pressed={active}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#163B65] text-white'
                            : 'bg-[#F7F9FC] text-[#64748B] border border-[#E5EAF1] hover:text-[#172B4D]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sort, Export, Clear */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F7F9FC] border border-[#E5EAF1] text-[#172B4D] hover:bg-[#E8F1FF] transition-colors cursor-pointer"
                >
                  <ArrowDownUp className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}</span>
                </button>

                <Button
                  type="button"
                  variant={initialPrefs.defaultExportFormat === 'csv' ? 'secondary' : 'outline'}
                  size="sm"
                  icon={<FileSpreadsheet className="w-3.5 h-3.5" />}
                  onClick={handleExportCsv}
                  disabled={filteredRecords.length === 0}
                >
                  Export CSV
                </Button>

                <Button
                  type="button"
                  variant={initialPrefs.defaultExportFormat === 'json' ? 'secondary' : 'outline'}
                  size="sm"
                  icon={<FileJson className="w-3.5 h-3.5" />}
                  onClick={handleExportJson}
                  disabled={filteredRecords.length === 0}
                >
                  Export JSON
                </Button>

                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                  onClick={() => setConfirmClearOpen(true)}
                >
                  Clear History
                </Button>
              </div>
            </div>

            {confirmClearOpen && (
              <div
                role="alertdialog"
                aria-label="Confirm clear prediction history"
                className="p-3.5 rounded-xl bg-[#DC5252]/5 border border-[#DC5252]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="text-xs text-[#172B4D]">
                  <span className="font-bold">Clear all {records.length} stored prediction records?</span>{' '}
                  This removes all entries from <code className="font-mono">neuroguard_prediction_history</code> in browser storage and cannot be undone.
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmClearOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={handleConfirmClear}
                  >
                    Confirm Clear
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Main Grid: History Table + Details Inspector */}
          <div className="grid grid-cols-1 min-[1200px]:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)] gap-5 lg:gap-6 items-start">
            {/* Left: Genuine History Table */}
            <Card padding="none" className="overflow-hidden min-w-0">
              {filteredRecords.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#64748B]">
                  No stored predictions match your current search or status filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F7F9FC] border-b border-[#E5EAF1] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        <th className="py-3 px-4">ID &amp; Timestamp</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3 text-right">Failure Prob.</th>
                        <th className="py-3 px-3">Sensor Inputs (5)</th>
                        <th className="py-3 px-4">Model</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EAF1] text-xs">
                      {filteredRecords.map((record) => {
                        const isFailure = record.response.prediction === 1;
                        const isSelected = selectedRecord?.id === record.id;
                        return (
                          <tr
                            key={record.id}
                            onClick={() => setSelectedId(record.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#E8F1FF]/55' : 'hover:bg-[#F7F9FC]'
                            }`}
                          >
                            <td className="py-3 px-4 align-top">
                              <div className="font-mono font-bold text-[#163B65]">{record.id}</div>
                              <div className="text-[11px] text-[#64748B] mt-0.5 whitespace-nowrap">
                                {formatTimestamp(record.timestamp)}
                              </div>
                            </td>
                            <td className="py-3 px-3 align-top">
                              <Badge variant={isFailure ? 'critical' : 'success'}>
                                {record.response.status}
                              </Badge>
                              <div className="text-[11px] font-mono text-[#64748B] mt-1">
                                Class {record.response.prediction}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right align-top tabular-nums">
                              <div className="font-bold text-[#172B4D]">
                                {record.response.failure_percentage}%
                              </div>
                              <div className="text-[11px] font-mono text-[#64748B]">
                                {record.response.failure_probability}
                              </div>
                            </td>
                            <td className="py-3 px-3 align-top text-[11px] font-mono text-[#172B4D] whitespace-nowrap">
                              <div>
                                Air {record.request.air_temperature}K • Proc {record.request.process_temperature}K
                              </div>
                              <div className="text-[#64748B]">
                                {record.request.rotational_speed}rpm • {record.request.torque}Nm • {record.request.tool_wear}min
                              </div>
                            </td>
                            <td className="py-3 px-4 align-top font-semibold text-[#172B4D] whitespace-nowrap">
                              {record.response.model}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            {/* Right: Individual Prediction Details Panel */}
            <Card padding="lg" className="space-y-4">
              {selectedRecord ? (
                <>
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E5EAF1]">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
                        <Cpu className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-[11px] font-mono font-bold text-[#2563EB]">
                          {selectedRecord.id}
                        </div>
                        <h2 className="font-bold text-base text-[#172B4D]">Prediction Details</h2>
                      </div>
                    </div>
                    <Badge variant={selectedRecord.response.prediction === 1 ? 'critical' : 'success'}>
                      {selectedRecord.response.status}
                    </Badge>
                  </div>

                  <div className="bg-[#F7F9FC] rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] px-3.5 text-xs">
                    <div className="py-2.5 flex items-center justify-between gap-2">
                      <span className="text-[#64748B]">Timestamp</span>
                      <span className="font-medium text-[#172B4D] inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#64748B]" />
                        {formatTimestamp(selectedRecord.timestamp)}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-2">
                      <span className="text-[#64748B]">Model</span>
                      <span className="font-semibold text-[#163B65]">{selectedRecord.response.model}</span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-2">
                      <span className="text-[#64748B]">Failure Percentage</span>
                      <span className="font-mono font-bold text-[#172B4D] tabular-nums">
                        {selectedRecord.response.failure_percentage}%
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-2">
                      <span className="text-[#64748B]">Failure Probability</span>
                      <span className="font-mono font-semibold text-[#172B4D] tabular-nums">
                        {selectedRecord.response.failure_probability}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-2">
                      <span className="text-[#64748B]">Prediction Class</span>
                      <span className="font-mono font-semibold text-[#172B4D]">
                        {selectedRecord.response.prediction} (
                        {selectedRecord.response.prediction === 1 ? 'Failure' : 'No Failure'})
                      </span>
                    </div>
                    {typeof selectedRecord.response.threshold === 'number' && (
                      <div className="py-2.5 flex items-center justify-between gap-2">
                        <span className="text-[#64748B]">Decision Threshold</span>
                        <span className="font-mono font-semibold text-[#172B4D]">
                          {selectedRecord.response.threshold}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Five Evaluated Sensor Inputs
                    </div>
                    <div className="bg-white rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] px-3.5 text-xs">
                      <div className="py-2 flex items-center justify-between">
                        <span className="text-[#64748B]">Air temperature [K]</span>
                        <span className="font-mono font-semibold text-[#172B4D]">
                          {selectedRecord.request.air_temperature}
                        </span>
                      </div>
                      <div className="py-2 flex items-center justify-between">
                        <span className="text-[#64748B]">Process temperature [K]</span>
                        <span className="font-mono font-semibold text-[#172B4D]">
                          {selectedRecord.request.process_temperature}
                        </span>
                      </div>
                      <div className="py-2 flex items-center justify-between">
                        <span className="text-[#64748B]">Rotational speed [rpm]</span>
                        <span className="font-mono font-semibold text-[#172B4D]">
                          {selectedRecord.request.rotational_speed}
                        </span>
                      </div>
                      <div className="py-2 flex items-center justify-between">
                        <span className="text-[#64748B]">Torque [Nm]</span>
                        <span className="font-mono font-semibold text-[#172B4D]">
                          {selectedRecord.request.torque}
                        </span>
                      </div>
                      <div className="py-2 flex items-center justify-between">
                        <span className="text-[#64748B]">Tool wear [min]</span>
                        <span className="font-mono font-semibold text-[#172B4D]">
                          {selectedRecord.request.tool_wear}
                        </span>
                      </div>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    icon={<Download className="w-3.5 h-3.5" />}
                    onClick={() =>
                      triggerFileDownload(
                        JSON.stringify(selectedRecord, null, 2),
                        `neuroguard-prediction-${selectedRecord.id.toLowerCase()}.json`,
                        'application/json'
                      )
                    }
                  >
                    Export Record JSON
                  </Button>
                </>
              ) : (
                <div className="py-8 text-center text-xs text-[#64748B]">
                  Select a prediction record from the list to inspect its sensor inputs and inference output.
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

