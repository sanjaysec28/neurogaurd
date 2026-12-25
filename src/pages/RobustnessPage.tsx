import React, { useMemo, useState } from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import {
  Activity,
  BarChart3,
  Database,
  FileSearch,
  Info,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type MetricKey = 'accuracy' | 'precision' | 'recall' | 'f1' | 'prAuc';
type ModelKey = 'rfUnweighted' | 'rfSmote' | 'mlpUnweighted';

interface PerturbationRow {
  level: '0%' | '10%' | '20%' | '30%';
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  prAuc: number;
}

const METRIC_OPTIONS: readonly { key: MetricKey; label: string }[] = [
  { key: 'accuracy', label: 'Accuracy' },
  { key: 'precision', label: 'Precision' },
  { key: 'recall', label: 'Recall' },
  { key: 'f1', label: 'F1-score' },
  { key: 'prAuc', label: 'PR-AUC' },
];

const MODEL_SERIES: readonly {
  key: ModelKey;
  label: string;
  shortLabel: string;
  color: string;
  subtitle: string;
}[] = [
  {
    key: 'rfUnweighted',
    label: 'Random Forest – Unweighted',
    shortLabel: 'Random Forest',
    color: '#163B65',
    subtitle: 'Research comparison',
  },
  {
    key: 'rfSmote',
    label: 'Random Forest – SMOTE',
    shortLabel: 'RF + SMOTE',
    color: '#D99A23',
    subtitle: 'Research comparison',
  },
  {
    key: 'mlpUnweighted',
    label: 'NeuroGuard MLP – Unweighted',
    shortLabel: 'NeuroGuard MLP',
    color: '#2563EB',
    subtitle: 'Deployed PyTorch model',
  },
];

const SENSOR_NOISE_RESULTS: Record<ModelKey, readonly PerturbationRow[]> = {
  rfUnweighted: [
    { level: '0%', accuracy: 0.985833, precision: 0.928571, recall: 0.634146, f1: 0.753623, prAuc: 0.838377 },
    { level: '10%', accuracy: 0.9825, precision: 0.8125, recall: 0.634146, f1: 0.712329, prAuc: 0.731407 },
    { level: '20%', accuracy: 0.973333, precision: 0.636364, recall: 0.512195, f1: 0.567568, prAuc: 0.570431 },
    { level: '30%', accuracy: 0.9675, precision: 0.52381, recall: 0.536585, f1: 0.53012, prAuc: 0.53565 },
  ],
  rfSmote: [
    { level: '0%', accuracy: 0.971667, precision: 0.561404, recall: 0.780488, f1: 0.653061, prAuc: 0.707787 },
    { level: '10%', accuracy: 0.954167, precision: 0.410256, recall: 0.780488, f1: 0.537815, prAuc: 0.631108 },
    { level: '20%', accuracy: 0.948333, precision: 0.347826, recall: 0.585366, f1: 0.436364, prAuc: 0.464145 },
    { level: '30%', accuracy: 0.945, precision: 0.345679, recall: 0.682927, f1: 0.459016, prAuc: 0.505423 },
  ],
  mlpUnweighted: [
    { level: '0%', accuracy: 0.981667, precision: 0.851852, recall: 0.560976, f1: 0.676471, prAuc: 0.767678 },
    { level: '10%', accuracy: 0.9825, precision: 0.8125, recall: 0.634146, f1: 0.712329, prAuc: 0.779325 },
    { level: '20%', accuracy: 0.970833, precision: 0.575, recall: 0.560976, f1: 0.567901, prAuc: 0.639539 },
    { level: '30%', accuracy: 0.969167, precision: 0.55, recall: 0.536585, f1: 0.54321, prAuc: 0.538401 },
  ],
};

const MISSING_SENSOR_RESULTS: Record<ModelKey, readonly PerturbationRow[]> = {
  rfUnweighted: [
    { level: '0%', accuracy: 0.985833, precision: 0.928571, recall: 0.634146, f1: 0.753623, prAuc: 0.838377 },
    { level: '10%', accuracy: 0.9825, precision: 0.916667, recall: 0.536585, f1: 0.676923, prAuc: 0.657095 },
    { level: '20%', accuracy: 0.970833, precision: 0.607143, recall: 0.414634, f1: 0.492754, prAuc: 0.363648 },
    { level: '30%', accuracy: 0.974167, precision: 0.727273, recall: 0.390244, f1: 0.507937, prAuc: 0.528395 },
  ],
  rfSmote: [
    { level: '0%', accuracy: 0.971667, precision: 0.561404, recall: 0.780488, f1: 0.653061, prAuc: 0.707787 },
    { level: '10%', accuracy: 0.968333, precision: 0.530612, recall: 0.634146, f1: 0.577778, prAuc: 0.555902 },
    { level: '20%', accuracy: 0.961667, precision: 0.439024, recall: 0.439024, f1: 0.439024, prAuc: 0.351238 },
    { level: '30%', accuracy: 0.9675, precision: 0.522727, recall: 0.560976, f1: 0.541176, prAuc: 0.544365 },
  ],
  mlpUnweighted: [
    { level: '0%', accuracy: 0.981667, precision: 0.851852, recall: 0.560976, f1: 0.676471, prAuc: 0.767678 },
    { level: '10%', accuracy: 0.970833, precision: 0.59375, recall: 0.463415, f1: 0.520548, prAuc: 0.499969 },
    { level: '20%', accuracy: 0.956667, precision: 0.365854, recall: 0.365854, f1: 0.365854, prAuc: 0.261404 },
    { level: '30%', accuracy: 0.965833, precision: 0.5, recall: 0.317073, f1: 0.38806, prAuc: 0.380264 },
  ],
};

const METHODOLOGY_METADATA = [
  { label: 'Dataset', value: 'AI4I 2020' },
  { label: 'Evaluation subset', value: 'Validation set' },
  { label: 'Noise levels', value: '0%, 10%, 20%, 30%' },
  { label: 'Missing-data levels', value: '0%, 10%, 20%, 30%' },
  { label: 'Models', value: 'Random Forest, RF + SMOTE, NeuroGuard MLP' },
  { label: 'Metrics', value: 'Accuracy, Precision, Recall, F1-score, PR-AUC' },
] as const;

const EXPERIMENTAL_OBSERVATIONS = [
  'Controlled sensor noise affects model performance.',
  'Missing sensor information can reduce failure-detection quality.',
  'Different training approaches respond differently to sensor uncertainty.',
  'Accuracy alone is not sufficient for evaluation because the dataset contains only 3.39% failure records.',
  'Recall, F1-score and PR-AUC are also important.',
] as const;

const PERTURBATION_LEVELS: readonly PerturbationRow['level'][] = ['0%', '10%', '20%', '30%'];

function formatMetric(value: number): string {
  return value.toFixed(6);
}

interface ExperimentSectionProps {
  sectionLabel: string;
  title: string;
  subtitle: string;
  levelColumnLabel: string;
  resultsByModel: Record<ModelKey, readonly PerturbationRow[]>;
  selectedMetric: MetricKey;
  onSelectMetric: (metric: MetricKey) => void;
  visibleModels: Record<ModelKey, boolean>;
  onToggleModel: (model: ModelKey) => void;
  icon: React.ReactNode;
}

const ExperimentSection: React.FC<ExperimentSectionProps> = ({
  sectionLabel,
  title,
  subtitle,
  levelColumnLabel,
  resultsByModel,
  selectedMetric,
  onSelectMetric,
  visibleModels,
  onToggleModel,
  icon,
}) => {
  const [activeTableModel, setActiveTableModel] = useState<ModelKey>('rfUnweighted');
  const activeMetricLabel =
    METRIC_OPTIONS.find((m) => m.key === selectedMetric)?.label ?? 'PR-AUC';

  const chartData = useMemo(() => {
    return PERTURBATION_LEVELS.map((level, idx) => ({
      level,
      rfUnweighted: resultsByModel.rfUnweighted[idx][selectedMetric],
      rfSmote: resultsByModel.rfSmote[idx][selectedMetric],
      mlpUnweighted: resultsByModel.mlpUnweighted[idx][selectedMetric],
    }));
  }, [resultsByModel, selectedMetric]);

  const yDomain: [number, number] =
    selectedMetric === 'accuracy' ? [0.9, 1.0] : [0, 1];

  const activeRows = resultsByModel[activeTableModel];

  return (
    <Card padding="lg" className="space-y-5 min-w-0">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E5EAF1]">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
            {icon}
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
              {sectionLabel}
            </div>
            <h2 className="font-bold text-lg text-[#172B4D]">{title}</h2>
            <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>
          </div>
        </div>
        <Badge variant="neutral" className="self-start shrink-0">
          Validation Set
        </Badge>
      </div>

      {/* Controls: Metric Selector + Model Comparison Toggles */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#F7F9FC] p-3 rounded-xl border border-[#E5EAF1]">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`${title} metric selector`}>
          <span className="text-[11px] font-semibold text-[#64748B] mr-1">Metric:</span>
          {METRIC_OPTIONS.map((option) => {
            const active = selectedMetric === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => onSelectMetric(option.key)}
                aria-pressed={active}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#163B65] text-white shadow-xs'
                    : 'bg-white text-[#64748B] border border-[#E5EAF1] hover:text-[#172B4D]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`${title} model comparison`}>
          <span className="text-[11px] font-semibold text-[#64748B] mr-1">Models:</span>
          {MODEL_SERIES.map((series) => {
            const enabled = visibleModels[series.key];
            return (
              <button
                key={series.key}
                type="button"
                onClick={() => onToggleModel(series.key)}
                aria-pressed={enabled}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  enabled
                    ? 'bg-white text-[#172B4D] border-[#CBD5E1] shadow-xs'
                    : 'bg-transparent text-[#94A3B8] border-[#E5EAF1]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: enabled ? series.color : '#CBD5E1' }}
                />
                <span>{series.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Line Chart */}
      <div className="h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 16, left: -8, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" vertical={false} />
            <XAxis
              dataKey="level"
              stroke="#64748B"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#64748B"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              domain={yDomain}
              tickFormatter={(v) => Number(v).toFixed(2)}
            />
            <Tooltip
              formatter={(value, name) => [
                Number(value ?? 0).toFixed(6),
                `${String(name)} (${activeMetricLabel})`,
              ]}
              contentStyle={{
                backgroundColor: '#163B65',
                borderColor: '#163B65',
                borderRadius: '10px',
                color: '#FFFFFF',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            {MODEL_SERIES.map((series) =>
              visibleModels[series.key] ? (
                <Line
                  key={series.key}
                  type="monotone"
                  dataKey={series.key}
                  name={series.shortLabel}
                  stroke={series.color}
                  strokeWidth={2.5}
                  dot={{ r: 4, strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
              ) : null
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Exact Validation Data Table per Model */}
      <div className="space-y-2.5 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#172B4D]">
            Exact Validation Metrics
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {MODEL_SERIES.map((series) => {
              const selected = activeTableModel === series.key;
              return (
                <button
                  key={series.key}
                  type="button"
                  onClick={() => setActiveTableModel(series.key)}
                  aria-pressed={selected}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#E8F1FF] text-[#163B65] border-[#2563EB]/30'
                      : 'bg-white text-[#64748B] border-[#E5EAF1] hover:text-[#172B4D]'
                  }`}
                >
                  {series.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E5EAF1]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F9FC] border-b border-[#E5EAF1] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="py-2.5 px-4">{levelColumnLabel}</th>
                <th className="py-2.5 px-3 text-right">Accuracy</th>
                <th className="py-2.5 px-3 text-right">Precision</th>
                <th className="py-2.5 px-3 text-right">Recall</th>
                <th className="py-2.5 px-3 text-right">F1-score</th>
                <th className="py-2.5 px-4 text-right">PR-AUC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF1] text-xs">
              {activeRows.map((row) => (
                <tr key={row.level} className="hover:bg-[#F7F9FC] transition-colors">
                  <td className="py-2.5 px-4 font-bold text-[#172B4D] tabular-nums">
                    {row.level}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#172B4D]">
                    {formatMetric(row.accuracy)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#172B4D]">
                    {formatMetric(row.precision)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#172B4D]">
                    {formatMetric(row.recall)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-[#172B4D]">
                    {formatMetric(row.f1)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-[#163B65]">
                    {formatMetric(row.prAuc)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
};

export const RobustnessPage: React.FC = () => {
  const [noiseMetric, setNoiseMetric] = useState<MetricKey>('prAuc');
  const [missingMetric, setMissingMetric] = useState<MetricKey>('prAuc');
  const [visibleModels, setVisibleModels] = useState<Record<ModelKey, boolean>>({
    rfUnweighted: true,
    rfSmote: true,
    mlpUnweighted: true,
  });

  const handleToggleModel = (model: ModelKey) => {
    setVisibleModels((prev) => {
      const enabledCount = Object.values(prev).filter(Boolean).length;
      if (prev[model] && enabledCount <= 1) {
        return prev;
      }
      return { ...prev, [model]: !prev[model] };
    });
  };

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant="info">Validation Set Evaluation</Badge>
            <Badge variant="success">Deployed: NeuroGuard MLP Only</Badge>
          </div>
          <h1 className="text-2xl lg:text-[28px] font-bold text-[#172B4D] tracking-tight leading-tight">
            Model Robustness &amp; Uncertainty Analysis
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Validation-set evaluation of Random Forest, RF + SMOTE, and NeuroGuard MLP under controlled sensor noise and missing-sensor uncertainty on AI4I 2020.
          </p>
        </div>
      </div>

      {/* Important Scope Notice: Validation Results & Deployed Model */}
      <Card padding="md" className="bg-[#E8F1FF]/55 border-[#2563EB]/25">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
            <Info className="w-5 h-5" />
          </div>
          <div className="text-xs sm:text-sm text-[#172B4D] space-y-1">
            <p className="font-semibold">
              Validation Split Evaluation &amp; Deployment Scope
            </p>
            <p className="text-xs text-[#64748B] leading-relaxed">
              The tables and curves below report <span className="font-semibold text-[#172B4D]">validation-set</span> metrics (not held-out test metrics) across 0%, 10%, 20%, and 30% perturbation levels.{' '}
              <span className="font-semibold text-[#163B65]">NeuroGuard MLP (PyTorch)</span> remains the deployed inference model;{' '}
              <span className="font-semibold text-[#172B4D]">Random Forest</span> and{' '}
              <span className="font-semibold text-[#172B4D]">RF + SMOTE</span> are evaluated for research comparison only.
            </p>
          </div>
        </div>
      </Card>

      {/* Section A – Sensor Noise Analysis */}
      <ExperimentSection
        sectionLabel="Section A – Sensor Noise Analysis"
        title="Controlled Sensor Noise Experiments"
        subtitle="Validation performance across 0%, 10%, 20%, and 30% controlled sensor noise levels."
        levelColumnLabel="Noise"
        resultsByModel={SENSOR_NOISE_RESULTS}
        selectedMetric={noiseMetric}
        onSelectMetric={setNoiseMetric}
        visibleModels={visibleModels}
        onToggleModel={handleToggleModel}
        icon={<Activity className="w-5 h-5" />}
      />

      {/* Section B – Missing Sensor Analysis */}
      <ExperimentSection
        sectionLabel="Section B – Missing Sensor Analysis"
        title="Missing Sensor Value Experiments"
        subtitle="Validation performance across 0%, 10%, 20%, and 30% missing-sensor levels."
        levelColumnLabel="Missing"
        resultsByModel={MISSING_SENSOR_RESULTS}
        selectedMetric={missingMetric}
        onSelectMetric={setMissingMetric}
        visibleModels={visibleModels}
        onToggleModel={handleToggleModel}
        icon={<ShieldAlert className="w-5 h-5" />}
      />

      {/* Bottom Grid: Research Methodology & Experimental Interpretation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6">
        {/* Research Methodology Labels */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5EAF1]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-[#172B4D]">Research Methodology</h2>
                <p className="text-xs text-[#64748B]">
                  Controlled experimental setup and metric definitions
                </p>
              </div>
            </div>
            <Badge variant="neutral">Validation</Badge>
          </div>

          <div className="bg-[#F7F9FC] rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] px-4 text-xs">
            {METHODOLOGY_METADATA.map((item) => (
              <div
                key={item.label}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <span className="text-[#64748B] font-medium">{item.label}</span>
                <span className="font-semibold text-[#172B4D] text-right">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Experimental Interpretation */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5EAF1]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <FileSearch className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-[#172B4D]">
                  Experimental Interpretation
                </h2>
                <p className="text-xs text-[#64748B]">
                  Key observations from sensor-uncertainty validation runs
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-xs font-semibold text-[#64748B]">
              <BarChart3 className="w-4 h-4 text-[#2563EB]" />
              <span>3.39% Failures</span>
            </div>
          </div>

          <ul className="space-y-2.5">
            {EXPERIMENTAL_OBSERVATIONS.map((observation) => (
              <li
                key={observation}
                className="p-3 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1] flex items-start gap-2.5 text-xs text-[#172B4D] leading-relaxed"
              >
                <Layers className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                <span>{observation}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
};

