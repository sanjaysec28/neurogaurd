import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card } from '../common/Card';
import {
  Box,
  Eye,
  EyeOff,
  Move,
  Play,
  Pause,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CncSensorKey,
  evaluateTrainingDistribution,
} from '../../data/cncSensors';
import {
  StoredPrediction,
  getLatestPrediction,
  subscribeToLatestPrediction,
} from '../../services/predictionService';
import { CNCScene, CNCSceneHandle } from './CNCScene';
import { MachineInfoPanel } from './MachineInfoPanel';
import { SensorDetailPanel } from './SensorDetailPanel';
import { MachineDataFlow } from './MachineDataFlow';

export interface FactoryVisualizationContainerProps {
  selectedMachineId?: string;
  onSelectMachine?: (machineId: string) => void;
}

export const FactoryVisualizationContainer: React.FC<FactoryVisualizationContainerProps> = () => {
  const sceneRef = useRef<CNCSceneHandle | null>(null);
  const [selectedSensor, setSelectedSensor] = useState<CncSensorKey>('rotational_speed');
  const [panMode, setPanMode] = useState<boolean>(false);
  const [showHotspots, setShowHotspots] = useState<boolean>(true);
  const [spinSpindle, setSpinSpindle] = useState<boolean>(false);
  const [latestPrediction, setLatestPrediction] = useState<StoredPrediction | null>(() =>
    getLatestPrediction()
  );

  useEffect(() => {
    setLatestPrediction(getLatestPrediction());
    return subscribeToLatestPrediction((updated) => {
      setLatestPrediction(updated);
    });
  }, []);

  const distributionCheck = useMemo(() => {
    if (!latestPrediction) return null;
    return evaluateTrainingDistribution(latestPrediction.request);
  }, [latestPrediction]);

  const handleResetCamera = () => {
    setPanMode(false);
    sceneRef.current?.resetView();
  };

  return (
    <Card padding="none" className="overflow-hidden flex flex-col h-full">
      {/* Visualization Header & Camera Toolbar */}
      <div className="px-4 sm:px-5 py-3.5 bg-white border-b border-[#E5EAF1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Box className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-base text-[#172B4D] leading-tight">
                CNC Vertical Machining Centre
              </h3>
              <span className="text-[10px] font-semibold uppercase tracking-wide bg-[#F7F9FC] border border-[#E5EAF1] text-[#64748B] px-2 py-0.5 rounded-full">
                Reference 3D Asset
              </span>
            </div>
            <p className="text-xs text-[#64748B] truncate mt-0.5">
              AI4I 2020 CNC milling reference · Click 3D sensor hotspots to inspect features
            </p>
          </div>
        </div>

        {/* Camera & Viewport Controls */}
        <div
          className="bg-[#F7F9FC] p-1 rounded-xl border border-[#E5EAF1] flex flex-wrap items-center gap-1 shrink-0 self-start sm:self-auto"
          role="toolbar"
          aria-label="3D CNC viewport controls"
        >
          <button
            type="button"
            onClick={() => setShowHotspots((v) => !v)}
            aria-pressed={showHotspots}
            aria-label={showHotspots ? 'Hide 3D sensor hotspots' : 'Show 3D sensor hotspots'}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              showHotspots
                ? 'bg-[#163B65] text-white'
                : 'text-[#64748B] hover:text-[#172B4D] hover:bg-white'
            }`}
          >
            {showHotspots ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>Hotspots</span>
          </button>

          <button
            type="button"
            onClick={() => setSpinSpindle((v) => !v)}
            aria-pressed={spinSpindle}
            aria-label={spinSpindle ? 'Pause visual spindle spin' : 'Animate visual spindle spin'}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              spinSpindle
                ? 'bg-[#2563EB] text-white'
                : 'text-[#64748B] hover:text-[#172B4D] hover:bg-white'
            }`}
          >
            {spinSpindle ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Spindle</span>
          </button>

          <div className="w-px h-4 bg-[#E5EAF1] mx-0.5" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setPanMode((p) => !p)}
            aria-pressed={panMode}
            aria-label="Toggle Pan Mode"
            title="Toggle Pan Mode"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              panMode
                ? 'bg-[#2563EB] text-white'
                : 'text-[#64748B] hover:text-[#172B4D] hover:bg-white'
            }`}
          >
            <Move className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => sceneRef.current?.zoomIn()}
            aria-label="Zoom In"
            title="Zoom In"
            className="p-1.5 text-[#64748B] hover:text-[#172B4D] hover:bg-white rounded-lg transition-colors cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => sceneRef.current?.zoomOut()}
            aria-label="Zoom Out"
            title="Zoom Out"
            className="p-1.5 text-[#64748B] hover:text-[#172B4D] hover:bg-white rounded-lg transition-colors cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetCamera}
            aria-label="Reset Camera"
            title="Reset Camera"
            className="p-1.5 text-[#64748B] hover:text-[#172B4D] hover:bg-white rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main 3D Stage (Full Unobstructed Width) */}
      <div className="w-full">
        <CNCScene
          ref={sceneRef}
          selectedSensor={selectedSensor}
          onSelectSensor={setSelectedSensor}
          latestPrediction={latestPrediction}
          distributionCheck={distributionCheck}
          panMode={panMode}
          spinSpindle={spinSpindle}
          showHotspots={showHotspots}
        />
      </div>

      {/* Synchronized Machine Info + Selected Sensor Inspector */}
      <div className="p-3.5 sm:p-4 bg-[#F7F9FC] border-t border-[#E5EAF1] grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
        <MachineInfoPanel
          latestPrediction={latestPrediction}
          distributionCheck={distributionCheck}
          selectedSensor={selectedSensor}
          onSelectSensor={setSelectedSensor}
        />
        <SensorDetailPanel
          selectedSensor={selectedSensor}
          onSelectSensor={setSelectedSensor}
          latestPrediction={latestPrediction}
          distributionCheck={distributionCheck}
        />
      </div>

      {/* Pipeline & Proposed Industrial Integration Flow */}
      <MachineDataFlow />
    </Card>
  );
};
