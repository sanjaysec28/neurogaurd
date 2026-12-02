import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../common/Card';
import {
  Box,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Move,
  X,
  ArrowRight,
  Activity,
  Info,
} from 'lucide-react';

export interface IllustrativeZoneNode {
  id: string;
  name: string;
  type: string;
  zone: string;
  x: number;
  y: number;
}

export const ILLUSTRATIVE_PLANT_NODES: IllustrativeZoneNode[] = [
  {
    id: 'CNC-04',
    name: 'CNC Machining Cell 04',
    type: 'Machining Center',
    zone: 'Bay A — Precision Milling',
    x: 42,
    y: 66,
  },
  {
    id: 'TURB-01',
    name: 'Power Generation Unit',
    type: 'Turbine Generator',
    zone: 'Bay B — Utility Core',
    x: 56,
    y: 28,
  },
  {
    id: 'PMP-02',
    name: 'Process Cooling Pump',
    type: 'Hydraulic Pump',
    zone: 'Bay A — Coolant Loop',
    x: 26,
    y: 52,
  },
  {
    id: 'MTR-07',
    name: 'Primary Drive Assembly',
    type: 'Industrial Drive',
    zone: 'Bay C — Process Line',
    x: 74,
    y: 44,
  },
  {
    id: 'CMP-01',
    name: 'Compressed Air Station',
    type: 'Pneumatic Unit',
    zone: 'Bay C — Auxiliary Supply',
    x: 68,
    y: 72,
  },
];

interface FactoryVisualizationContainerProps {
  selectedMachineId?: string;
  onSelectMachine?: (machineId: string) => void;
}

export const FactoryVisualizationContainer: React.FC<FactoryVisualizationContainerProps> = ({
  selectedMachineId,
  onSelectMachine,
}) => {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'isometric' | 'topdown' | 'thermal'>('isometric');
  const [internalSelectedId, setInternalSelectedId] = useState<string>('CNC-04');
  const [panelOpen, setPanelOpen] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(1);
  const [panMode, setPanMode] = useState<boolean>(false);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const activeId = selectedMachineId ?? internalSelectedId;
  const selectedNode =
    ILLUSTRATIVE_PLANT_NODES.find((m) => m.id === activeId) ?? ILLUSTRATIVE_PLANT_NODES[0];

  const handleSelectNode = (id: string) => {
    setInternalSelectedId(id);
    onSelectMachine?.(id);
    setPanelOpen(true);
  };

  const handleZoomIn = () => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))));
  const handleResetView = () => {
    setZoom(1);
    setPanOffset({ x: 0, y: 0 });
    setPanMode(false);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!panMode) return;
    setDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging || !panMode) return;
    setPanOffset({
      x: Math.max(-140, Math.min(140, e.clientX - dragStart.x)),
      y: Math.max(-90, Math.min(90, e.clientY - dragStart.y)),
    });
  };

  const handleMouseUp = () => setDragging(false);

  return (
    <Card padding="none" className="overflow-hidden flex flex-col h-full">
      {/* Card Header */}
      <div className="px-5 py-4 bg-white border-b border-[#E5EAF1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Box className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-base text-[#172B4D] leading-tight">
                Illustrative Factory Overview
              </h3>
              <span className="text-[10px] font-semibold uppercase tracking-wide bg-[#F7F9FC] border border-[#E5EAF1] text-[#64748B] px-2 py-0.5 rounded-full">
                Illustrative Layout
              </span>
            </div>
            <p className="text-xs text-[#64748B] truncate mt-0.5">
              Static spatial reference view — live multi-machine SCADA telemetry is not connected.
            </p>
          </div>
        </div>

        {/* View Mode Toggle */}
        <div className="bg-[#F7F9FC] p-1 rounded-xl border border-[#E5EAF1] flex items-center gap-1 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('isometric')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'isometric'
                ? 'bg-[#163B65] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#172B4D]'
            }`}
          >
            Isometric 3D
          </button>
          <button
            type="button"
            onClick={() => setViewMode('topdown')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'topdown'
                ? 'bg-[#163B65] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#172B4D]'
            }`}
          >
            Top-Down Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('thermal')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'thermal'
                ? 'bg-[#163B65] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#172B4D]'
            }`}
          >
            Thermal Map
          </button>
        </div>
      </div>

      {/* Visualization Canvas + Non-Overlapping Reference Panel */}
      <div className="flex-1 bg-[#0B192C] flex flex-col md:flex-row items-stretch min-h-[420px] xl:min-h-[490px] relative">
        {/* Factory Stage Area */}
        <div
          className={`flex-1 relative overflow-hidden flex items-center justify-center p-3 sm:p-5 min-w-0 min-h-[300px] sm:min-h-[380px] ${
            panMode ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : ''
          }`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Floating Zoom & Pan Controls */}
          <div className="absolute left-3.5 top-3.5 flex flex-col gap-1 bg-[#163B65]/85 backdrop-blur-md p-1.5 rounded-xl border border-white/15 shadow-lg z-20">
            <button
              type="button"
              onClick={() => setPanMode((p) => !p)}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                panMode ? 'bg-[#2563EB] text-white' : 'text-white/90 hover:bg-white/15'
              }`}
              title="Toggle Pan Mode"
              aria-label="Toggle Pan Mode"
            >
              <Move className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-2 text-white/90 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
              title="Zoom In"
              aria-label="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-2 text-white/90 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
              title="Zoom Out"
              aria-label="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="p-2 text-white/90 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
              title="Reset View"
              aria-label="Reset View"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Aspect-Ratio Locked Factory Container */}
          <div
            className="relative w-full max-w-[780px] aspect-[16/9] flex items-center justify-center transition-transform duration-150 ease-out select-none"
            style={{
              transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
            }}
          >
            <img
              src="/src/assets/images/isometric_factory_digital_twin_1795515381770.jpg"
              alt="Illustrative Isometric Factory Overview"
              draggable={false}
              className={`w-full h-full object-contain rounded-xl transition-all duration-300 ${
                viewMode === 'thermal'
                  ? 'hue-rotate-[185deg] saturate-150 contrast-110'
                  : viewMode === 'topdown'
                  ? 'opacity-45 grayscale-[35%]'
                  : 'opacity-95'
              }`}
            />

            {/* Top-Down Grid Overlay */}
            {viewMode === 'topdown' && (
              <div
                className="absolute inset-0 rounded-xl pointer-events-none border border-cyan-400/25"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(56, 189, 248, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.14) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />
            )}

            {/* Thermal Overlay */}
            {viewMode === 'thermal' && (
              <div className="absolute inset-0 rounded-xl pointer-events-none bg-[radial-gradient(circle_at_48%_56%,rgba(37,99,235,0.22),transparent_48%)]" />
            )}

            {/* Neutral Illustrative Zone Pins (non-telemetry placeholders) */}
            {ILLUSTRATIVE_PLANT_NODES.map((node) => {
              const isSelected = selectedNode.id === node.id;

              return (
                <button
                  key={node.id}
                  type="button"
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectNode(node.id);
                  }}
                  aria-label={`Select illustrative zone ${node.id}`}
                  className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-10 group focus:outline-none"
                >
                  <div
                    className={`relative px-2.5 py-1 rounded-full font-semibold text-[11px] shadow-lg flex items-center gap-1.5 transition-transform group-hover:scale-105 border ${
                      isSelected
                        ? 'bg-[#2563EB] text-white border-white ring-4 ring-white/30 scale-105'
                        : 'bg-[#163B65]/90 text-blue-100 border-white/25 hover:bg-[#2563EB]'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-200" />
                    <span>{node.id}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Re-open inspection panel chip if closed */}
          {!panelOpen && (
            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              className="absolute bottom-3.5 right-3.5 px-3.5 py-2 rounded-xl bg-[#163B65]/90 hover:bg-[#163B65] text-white text-xs font-semibold border border-white/20 shadow-lg cursor-pointer z-20"
            >
              Zone Info: {selectedNode.id}
            </button>
          )}
        </div>

        {/* Docked Reference Zone Info Panel */}
        {panelOpen && (
          <div className="p-3 sm:p-4 md:pl-0 flex items-center justify-center shrink-0 z-20">
            <div className="w-full md:w-[272px] xl:w-[292px] bg-[#163B65]/95 border border-white/15 rounded-2xl p-4 text-white shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-300" />
                  <span className="font-bold text-sm tracking-wide">{selectedNode.id}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/15 text-blue-100">
                    Illustrative
                  </span>
                  <button
                    type="button"
                    onClick={() => setPanelOpen(false)}
                    className="text-white/60 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
                    aria-label="Close zone panel"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Zone Header */}
              <div className="flex items-center gap-2.5 mb-3.5 bg-white/10 p-2.5 rounded-xl border border-white/10">
                <div className="w-9 h-9 rounded-lg bg-[#2563EB]/40 flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-xs truncate">{selectedNode.name}</div>
                  <div className="text-[11px] text-blue-200 truncate">{selectedNode.type}</div>
                </div>
              </div>

              {/* Explicit Non-Connected Telemetry Notice */}
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs space-y-2 mb-3.5">
                <div className="flex items-start gap-2 text-blue-100">
                  <Info className="w-4 h-4 text-blue-300 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">
                    Illustrative layout marker only. Live machine sensor streams are not connected to this spatial map.
                  </span>
                </div>
              </div>

              {/* Reference Metadata */}
              <div className="space-y-1.5 mb-4 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-white/10">
                  <span className="text-blue-200">Plant Zone</span>
                  <span className="font-medium text-right">{selectedNode.zone}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-white/10">
                  <span className="text-blue-200">Live Telemetry</span>
                  <span className="font-medium text-blue-100">Not connected</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-blue-200">Asset Status</span>
                  <span className="font-medium text-blue-100">Not available</span>
                </div>
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={() => navigate('/predict')}
                className="w-full py-2.5 px-4 bg-[#E8F1FF] hover:bg-white text-[#2563EB] rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Run Live Prediction</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};
