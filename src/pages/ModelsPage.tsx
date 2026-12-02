import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import {
  DATASET_EVALUATION_INFO,
  HELD_OUT_MODEL_RESULTS,
  NEUROGUARD_MLP_ARCHITECTURE,
} from '../data/modelExperiments';
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Cpu,
  Database,
  Info,
  Layers,
  Server,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

export const ModelsPage: React.FC = () => {
  const percentageChartData = HELD_OUT_MODEL_RESULTS.map((model) => ({
    name:
      model.id === 'neuroguard-mlp'
        ? 'NeuroGuard MLP'
        : model.id === 'random-forest'
        ? 'Random Forest'
        : 'Logistic Reg.',
    Accuracy: Number((model.accuracy * 100).toFixed(2)),
    Precision: Number((model.precision * 100).toFixed(2)),
    Recall: Number((model.recall * 100).toFixed(2)),
    'F1-Score': Number((model.f1Score * 100).toFixed(2)),
  }));

  const prAucChartData = HELD_OUT_MODEL_RESULTS.map((model) => ({
    name:
      model.id === 'neuroguard-mlp'
        ? 'NeuroGuard MLP'
        : model.id === 'random-forest'
        ? 'Random Forest'
        : 'Logistic Reg.',
    'PR-AUC': Number(model.prAuc.toFixed(4)),
  }));

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant="info">Held-Out Test Evaluation</Badge>
            <Badge variant="success">Deployed: NeuroGuard MLP Only</Badge>
          </div>
          <h1 className="text-2xl lg:text-[28px] font-bold text-[#172B4D] tracking-tight leading-tight">
            Model Comparison &amp; Architecture
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Verified held-out test metrics on the AI4I 2020 dataset comparing research baselines against the deployed PyTorch NeuroGuard MLP.
          </p>
        </div>

        <Link
          to="/predict"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-[#163B65] text-white hover:bg-[#112d4e] shadow-sm shadow-[#163B65]/20 transition-all shrink-0 self-start md:self-auto"
        >
          <span>Test Deployed MLP</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Honest Deployment & Benchmark Notice */}
      <Card padding="md" className="bg-[#E8F1FF]/55 border-[#2563EB]/25">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
            <Info className="w-5 h-5" />
          </div>
          <div className="text-xs sm:text-sm text-[#172B4D] space-y-1">
            <p className="font-semibold">
              Research Benchmark vs. Deployed Inference Service
            </p>
            <p className="text-xs text-[#64748B] leading-relaxed">
              On the 2,000-record held-out test split, <span className="font-semibold text-[#172B4D]">Random Forest</span> achieved the strongest metrics overall (98.45% accuracy, 73.95% F1-score, 0.818154 PR-AUC).{' '}
              <span className="font-semibold text-[#172B4D]">Logistic Regression</span> and <span className="font-semibold text-[#172B4D]">Random Forest</span> are research evaluation models only; the live FastAPI service currently serves{' '}
              <span className="font-semibold text-[#163B65]">NeuroGuard MLP (PyTorch)</span> exclusively at a 0.5 decision threshold.
            </p>
          </div>
        </div>
      </Card>

      {/* Top Summary Cards: Dataset Split & Deployed Model */}
      <div className="grid grid-cols-1 sm:grid-cols-2 min-[1200px]:grid-cols-4 gap-4 lg:gap-5">
        <Card padding="md" className="flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-[#64748B]">Dataset Records</span>
            <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center">
              <Database className="w-[18px] h-[18px]" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#172B4D] tabular-nums">
            {DATASET_EVALUATION_INFO.totalRecords.toLocaleString()}
          </div>
          <p className="text-xs text-[#64748B] mt-2 pt-2 border-t border-[#E5EAF1]">
            {DATASET_EVALUATION_INFO.trainingRecords.toLocaleString()} train •{' '}
            {DATASET_EVALUATION_INFO.testingRecords.toLocaleString()} held-out test
          </p>
        </Card>

        <Card padding="md" className="flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-[#64748B]">Class Distribution</span>
            <div className="w-9 h-9 rounded-xl bg-[#D99A23]/10 text-[#D99A23] flex items-center justify-center">
              <BarChart3 className="w-[18px] h-[18px]" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#172B4D] tabular-nums">
            {DATASET_EVALUATION_INFO.totalFailureRecords} Failures
          </div>
          <p className="text-xs text-[#64748B] mt-2 pt-2 border-t border-[#E5EAF1]">
            {DATASET_EVALUATION_INFO.totalNormalRecords.toLocaleString()} normal • Test:{' '}
            {DATASET_EVALUATION_INFO.testFailureRecords} fail /{' '}
            {DATASET_EVALUATION_INFO.testNormalRecords.toLocaleString()} normal
          </p>
        </Card>

        <Card padding="md" className="flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-[#64748B]">Strongest Test Model</span>
            <div className="w-9 h-9 rounded-xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center">
              <Award className="w-[18px] h-[18px]" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#172B4D]">Random Forest</div>
          <p className="text-xs text-[#64748B] mt-2 pt-2 border-t border-[#E5EAF1] tabular-nums">
            F1: 73.95% • PR-AUC: 0.818154 (Research Only)
          </p>
        </Card>

        <Card padding="md" className="flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-[#64748B]">Deployed FastAPI Model</span>
            <div className="w-9 h-9 rounded-xl bg-[#163B65]/10 text-[#163B65] flex items-center justify-center">
              <Server className="w-[18px] h-[18px]" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#172B4D]">NeuroGuard MLP</div>
          <p className="text-xs text-[#64748B] mt-2 pt-2 border-t border-[#E5EAF1] tabular-nums">
            {NEUROGUARD_MLP_ARCHITECTURE.topology} • {NEUROGUARD_MLP_ARCHITECTURE.trainableParameters.toLocaleString()} params • Thr {DATASET_EVALUATION_INFO.decisionThreshold}
          </p>
        </Card>
      </div>

      {/* Held-Out Test Comparison Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5EAF1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-base text-[#172B4D]">
              Held-Out Test Set Performance Comparison
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Evaluated on {DATASET_EVALUATION_INFO.testingRecords.toLocaleString()} held-out AI4I 2020 samples ({DATASET_EVALUATION_INFO.testFailureRecords} machine failures, {DATASET_EVALUATION_INFO.testNormalRecords.toLocaleString()} normal).
            </p>
          </div>
          <span className="text-xs font-medium text-[#64748B] self-start sm:self-auto">
            Accuracy, Precision, Recall, F1 in % • PR-AUC on 0–1 scale
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F9FC] border-b border-[#E5EAF1] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="py-3.5 px-5">Model</th>
                <th className="py-3.5 px-4">Role &amp; Deployment</th>
                <th className="py-3.5 px-4 text-right">Accuracy</th>
                <th className="py-3.5 px-4 text-right">Precision</th>
                <th className="py-3.5 px-4 text-right">Recall</th>
                <th className="py-3.5 px-4 text-right">F1-Score</th>
                <th className="py-3.5 px-5 text-right">PR-AUC (0–1)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF1] text-sm">
              {HELD_OUT_MODEL_RESULTS.map((model) => (
                <tr
                  key={model.id}
                  className={
                    model.deploymentStatus === 'deployed'
                      ? 'bg-[#E8F1FF]/35 hover:bg-[#E8F1FF]/55 transition-colors'
                      : 'hover:bg-[#F7F9FC] transition-colors'
                  }
                >
                  <td className="py-4 px-5 align-top">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-[#172B4D]">{model.name}</span>
                      {model.isStrongestHeldOut && (
                        <Badge variant="info">Best Held-Out Metrics</Badge>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] mt-1">{model.notes}</p>
                  </td>
                  <td className="py-4 px-4 align-top">
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-[#172B4D]">{model.role}</div>
                      {model.deploymentStatus === 'deployed' ? (
                        <Badge variant="success">
                          <CheckCircle2 className="w-3 h-3" />
                          {model.deploymentLabel}
                        </Badge>
                      ) : (
                        <Badge variant="neutral">{model.deploymentLabel}</Badge>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right font-semibold text-[#172B4D] tabular-nums align-top">
                    {formatPercent(model.accuracy)}
                  </td>
                  <td className="py-4 px-4 text-right font-semibold text-[#172B4D] tabular-nums align-top">
                    {formatPercent(model.precision)}
                  </td>
                  <td className="py-4 px-4 text-right font-semibold text-[#172B4D] tabular-nums align-top">
                    {formatPercent(model.recall)}
                  </td>
                  <td className="py-4 px-4 text-right font-bold text-[#172B4D] tabular-nums align-top">
                    {formatPercent(model.f1Score)}
                  </td>
                  <td className="py-4 px-5 text-right font-mono font-bold text-[#163B65] tabular-nums align-top">
                    {model.prAuc.toFixed(6)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Comparison Charts Grid */}
      <div className="grid grid-cols-1 min-[1200px]:grid-cols-3 gap-5 lg:gap-6">
        {/* Classification Metrics (%) Bar Chart */}
        <Card padding="md" className="min-[1200px]:col-span-2 flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-bold text-base text-[#172B4D]">
                Classification Metrics Comparison (%)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Held-out test Accuracy, Precision, Recall, and F1-score across all three evaluated models.
              </p>
            </div>
          </div>

          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={percentageChartData}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" vertical={false} />
                <XAxis
                  dataKey="name"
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
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  formatter={(value) => [`${value ?? 0}%`]}
                  contentStyle={{
                    backgroundColor: '#163B65',
                    borderColor: '#163B65',
                    borderRadius: '10px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="Accuracy" fill="#163B65" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Precision" fill="#2563EB" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Recall" fill="#D99A23" radius={[6, 6, 0, 0]} />
                <Bar dataKey="F1-Score" fill="#16A36A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* PR-AUC (0-1) Bar Chart */}
        <Card padding="md" className="flex flex-col min-w-0">
          <div className="mb-4">
            <h2 className="font-bold text-base text-[#172B4D]">PR-AUC Comparison (0–1 Scale)</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Precision-Recall AUC on the imbalanced held-out test split (68 positive failures / 2,000 samples).
            </p>
          </div>

          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={prAucChartData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" vertical={false} />
                <XAxis
                  dataKey="name"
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
                  domain={[0, 1]}
                  ticks={[0, 0.25, 0.5, 0.75, 1]}
                />
                <Tooltip
                  formatter={(value) => [String(value ?? 0), 'PR-AUC']}
                  contentStyle={{
                    backgroundColor: '#163B65',
                    borderColor: '#163B65',
                    borderRadius: '10px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="PR-AUC" fill="#2563EB" radius={[8, 8, 0, 0]} barSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom Grid: NeuroGuard MLP Architecture & Dataset Specification */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6">
        {/* NeuroGuard MLP Architecture Details */}
        <Card padding="md" className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5EAF1]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-[#172B4D]">
                  {NEUROGUARD_MLP_ARCHITECTURE.modelName} Architecture
                </h2>
                <p className="text-xs text-[#64748B]">
                  Deployed neural network specification and training configuration
                </p>
              </div>
            </div>
            <Badge variant="success">Deployed</Badge>
          </div>

          {/* Layer Flow */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {NEUROGUARD_MLP_ARCHITECTURE.layers.map((layer) => (
              <div
                key={layer.name}
                className="p-3 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1] space-y-1"
              >
                <div className="text-[11px] font-semibold text-[#64748B]">{layer.name}</div>
                <div className="text-sm font-bold text-[#163B65] font-mono">
                  {layer.dimensions}
                </div>
                <div className="text-[11px] text-[#64748B] leading-snug">{layer.detail}</div>
              </div>
            ))}
          </div>

          {/* Architecture Parameters Table */}
          <div className="bg-[#F7F9FC] rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] px-4 text-xs">
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Architecture Topology</span>
              <span className="font-mono font-bold text-[#172B4D]">
                {NEUROGUARD_MLP_ARCHITECTURE.topology}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Framework</span>
              <span className="font-semibold text-[#172B4D]">
                {NEUROGUARD_MLP_ARCHITECTURE.framework}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Hidden Activations</span>
              <span className="font-semibold text-[#172B4D]">
                {NEUROGUARD_MLP_ARCHITECTURE.hiddenActivations}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Output</span>
              <span className="font-semibold text-[#172B4D] text-right">
                {NEUROGUARD_MLP_ARCHITECTURE.outputStage}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Trainable Parameters</span>
              <span className="font-mono font-bold text-[#172B4D] tabular-nums">
                {NEUROGUARD_MLP_ARCHITECTURE.trainableParameters.toLocaleString()}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Loss Function</span>
              <span className="font-mono font-semibold text-[#172B4D]">
                {NEUROGUARD_MLP_ARCHITECTURE.lossFunction}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Optimizer &amp; Learning Rate</span>
              <span className="font-mono font-semibold text-[#172B4D]">
                {NEUROGUARD_MLP_ARCHITECTURE.optimizer} (lr = {NEUROGUARD_MLP_ARCHITECTURE.learningRate})
              </span>
            </div>
          </div>
        </Card>

        {/* Dataset & Input Feature Specification */}
        <Card padding="md" className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5EAF1]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-[#172B4D]">
                  Dataset &amp; Evaluation Specification
                </h2>
                <p className="text-xs text-[#64748B]">
                  {DATASET_EVALUATION_INFO.datasetName}
                </p>
              </div>
            </div>
            <Badge variant="neutral">
              {DATASET_EVALUATION_INFO.inputFeatureCount} Features
            </Badge>
          </div>

          <div className="bg-[#F7F9FC] rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] px-4 text-xs">
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Dataset</span>
              <span className="font-semibold text-[#172B4D] text-right">
                {DATASET_EVALUATION_INFO.datasetName}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Total / Train / Test Records</span>
              <span className="font-mono font-semibold text-[#172B4D] tabular-nums">
                {DATASET_EVALUATION_INFO.totalRecords.toLocaleString()} /{' '}
                {DATASET_EVALUATION_INFO.trainingRecords.toLocaleString()} /{' '}
                {DATASET_EVALUATION_INFO.testingRecords.toLocaleString()}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Total Failure / Normal Records</span>
              <span className="font-mono font-semibold text-[#172B4D] tabular-nums">
                {DATASET_EVALUATION_INFO.totalFailureRecords} /{' '}
                {DATASET_EVALUATION_INFO.totalNormalRecords.toLocaleString()}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Test Failure / Normal Records</span>
              <span className="font-mono font-semibold text-[#172B4D] tabular-nums">
                {DATASET_EVALUATION_INFO.testFailureRecords} /{' '}
                {DATASET_EVALUATION_INFO.testNormalRecords.toLocaleString()}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Decision Threshold (NeuroGuard MLP)</span>
              <span className="font-mono font-bold text-[#172B4D] tabular-nums">
                {DATASET_EVALUATION_INFO.decisionThreshold}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#172B4D]">
              Input Features ({DATASET_EVALUATION_INFO.inputFeatureCount})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DATASET_EVALUATION_INFO.inputFeatures.map((feature, index) => (
                <div
                  key={feature}
                  className="px-3 py-2 rounded-xl bg-white border border-[#E5EAF1] flex items-center gap-2 text-xs"
                >
                  <span className="w-5 h-5 rounded-md bg-[#E8F1FF] text-[#2563EB] font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                    {index + 1}
                  </span>
                  <span className="font-medium text-[#172B4D]">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
