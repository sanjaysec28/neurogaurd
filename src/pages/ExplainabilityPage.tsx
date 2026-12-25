import React from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import {
  BarChart3,
  Clock,
  Database,
  FileSearch,
  Info,
  Layers,
  Microscope,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface ShapFeatureImportance {
  rank: number;
  feature: string;
  meanAbsShap: number;
  formattedShap: string;
}

const SHAP_GLOBAL_IMPORTANCE: readonly ShapFeatureImportance[] = [
  {
    rank: 1,
    feature: 'Torque [Nm]',
    meanAbsShap: 0.033792,
    formattedShap: '0.033792',
  },
  {
    rank: 2,
    feature: 'Air temperature [K]',
    meanAbsShap: 0.027364,
    formattedShap: '0.027364',
  },
  {
    rank: 3,
    feature: 'Rotational speed [rpm]',
    meanAbsShap: 0.027066,
    formattedShap: '0.027066',
  },
  {
    rank: 4,
    feature: 'Tool wear [min]',
    meanAbsShap: 0.019554,
    formattedShap: '0.019554',
  },
  {
    rank: 5,
    feature: 'Process temperature [K]',
    meanAbsShap: 0.011643,
    formattedShap: '0.011643',
  },
];

const EXPERIMENT_DETAILS = [
  { label: 'Dataset', value: 'AI4I 2020' },
  { label: 'Model explained', value: 'Random Forest' },
  { label: 'Explainer', value: 'SHAP TreeExplainer' },
  { label: 'Background samples', value: '100 training samples' },
  { label: 'Explained samples', value: '200 validation samples' },
  { label: 'Input features', value: '5' },
] as const;

export const ExplainabilityPage: React.FC = () => {
  const chartData = SHAP_GLOBAL_IMPORTANCE.map((item) => ({
    feature: item.feature,
    meanAbsShap: item.meanAbsShap,
    formattedShap: item.formattedShap,
  }));

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant="info">Random Forest SHAP Analysis</Badge>
            <Badge variant="neutral">Global Attribution Only</Badge>
          </div>
          <h1 className="text-2xl lg:text-[28px] font-bold text-[#172B4D] tracking-tight leading-tight">
            Explainable AI (SHAP Global Feature Importance)
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Global feature attribution from our AI4I 2020 Random Forest experiment using SHAP TreeExplainer across the five CNC milling features.
          </p>
        </div>
      </div>

      {/* Scope Clarification Banner: Random Forest SHAP vs Deployed NeuroGuard MLP */}
      <Card padding="md" className="bg-[#E8F1FF]/55 border-[#2563EB]/25">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
            <Info className="w-5 h-5" />
          </div>
          <div className="text-xs sm:text-sm text-[#172B4D] space-y-1">
            <p className="font-semibold">
              Model Scope Notice: Random Forest Experiment vs. Deployed NeuroGuard MLP
            </p>
            <p className="text-xs text-[#64748B] leading-relaxed">
              The live inference service deploys{' '}
              <span className="font-semibold text-[#163B65]">NeuroGuard MLP (PyTorch)</span>. The SHAP global feature importance values presented on this page were computed exclusively on our{' '}
              <span className="font-semibold text-[#172B4D]">Random Forest</span> model using{' '}
              <span className="font-semibold text-[#172B4D]">SHAP TreeExplainer</span> and do not represent attributions for the deployed NeuroGuard MLP.
            </p>
          </div>
        </div>
      </Card>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 min-[1200px]:grid-cols-[minmax(0,1.45fr)_minmax(320px,1fr)] gap-5 lg:gap-6 items-start">
        {/* Left: SHAP Global Feature Importance Chart + Exact Values Table */}
        <Card padding="lg" className="space-y-5 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-4 border-b border-[#E5EAF1]">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-[#172B4D]">
                  SHAP Global Feature Importance
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Mean absolute SHAP values showing the relative feature importance in the Random Forest failure-prediction model.
                </p>
              </div>
            </div>
            <Badge variant="info" className="self-start shrink-0">
              Random Forest
            </Badge>
          </div>

          {/* Horizontal Bar Chart (Highest First) */}
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 6, right: 64, left: 4, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 0.04]}
                  ticks={[0, 0.01, 0.02, 0.03, 0.04]}
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => Number(v).toFixed(2)}
                />
                <YAxis
                  type="category"
                  dataKey="feature"
                  width={150}
                  stroke="#172B4D"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value) => [Number(value ?? 0).toFixed(6), 'Mean |SHAP|']}
                  contentStyle={{
                    backgroundColor: '#163B65',
                    borderColor: '#163B65',
                    borderRadius: '10px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="meanAbsShap" fill="#2563EB" radius={[0, 6, 6, 0]} barSize={24}>
                  <LabelList
                    dataKey="formattedShap"
                    position="right"
                    fill="#172B4D"
                    fontSize={11}
                    fontWeight={600}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Exact Values Summary Table */}
          <div className="overflow-x-auto rounded-xl border border-[#E5EAF1]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F9FC] border-b border-[#E5EAF1] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-2.5 px-4">Rank</th>
                  <th className="py-2.5 px-4">Feature</th>
                  <th className="py-2.5 px-4 text-right">Mean Absolute SHAP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF1] text-xs sm:text-sm">
                {SHAP_GLOBAL_IMPORTANCE.map((item) => (
                  <tr key={item.feature} className="hover:bg-[#F7F9FC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#64748B] tabular-nums">
                      #{item.rank}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-[#172B4D]">{item.feature}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-[#163B65] tabular-nums">
                      {item.formattedShap}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Compact Interpretation */}
          <div className="p-4 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1] flex items-start gap-2.5">
            <FileSearch className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
            <div className="text-xs text-[#172B4D] leading-relaxed">
              <span className="font-semibold">Interpretation: </span>
              Torque shows the highest global mean absolute SHAP importance in our Random Forest analysis, followed by air temperature and rotational speed. This describes model attribution, not physical causation.
            </div>
          </div>
        </Card>

        {/* Right: Experiment Details + Local Prediction Explanation (Pending) */}
        <div className="space-y-5 lg:space-y-6">
          {/* Experiment Metadata Card */}
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5EAF1]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
                  <Microscope className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-[#172B4D]">Experiment Details</h2>
                  <p className="text-xs text-[#64748B]">
                    Global SHAP configuration (Random Forest)
                  </p>
                </div>
              </div>
              <Badge variant="neutral">Verified</Badge>
            </div>

            <div className="bg-[#F7F9FC] rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] px-4 text-xs">
              {EXPERIMENT_DETAILS.map((detail) => (
                <div
                  key={detail.label}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <span className="text-[#64748B] font-medium">{detail.label}</span>
                  <span className="font-semibold text-[#172B4D] text-right tabular-nums">
                    {detail.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-white border border-[#E5EAF1] flex items-center gap-2">
                <Database className="w-4 h-4 text-[#2563EB] shrink-0" />
                <div>
                  <div className="text-[11px] text-[#64748B]">Dataset Scope</div>
                  <div className="font-semibold text-[#172B4D]">AI4I 2020 Milling</div>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#E5EAF1] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#163B65] shrink-0" />
                <div>
                  <div className="text-[11px] text-[#64748B]">Attribution Scope</div>
                  <div className="font-semibold text-[#172B4D]">Global (200 Val)</div>
                </div>
              </div>
            </div>
          </Card>

          {/* Local Prediction Explanation (Planned / Pending) */}
          <Card padding="lg" className="space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E5EAF1]">
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#D99A23]/10 text-[#D99A23] flex items-center justify-center shrink-0 mt-0.5">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-[#172B4D]">
                    Local Prediction Explanation
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Per-prediction sensor attribution
                  </p>
                </div>
              </div>
              <Badge variant="warning" className="shrink-0">
                Pending
              </Badge>
            </div>

            <div className="p-4 rounded-2xl bg-[#F7F9FC] border border-dashed border-[#CBD5E1] space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#92610A]">
                <Clock className="w-4 h-4 text-[#D99A23] shrink-0" />
                <span>Planned – experimental integration pending</span>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Future work will include individual prediction explanations showing how each CNC sensor parameter influences a specific machine-failure prediction.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

