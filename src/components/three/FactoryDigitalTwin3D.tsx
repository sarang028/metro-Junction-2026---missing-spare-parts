import React, { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { AlertTriangle, CheckCircle2, RotateCcw, Search, Wrench } from 'lucide-react';
import { usePartBridge } from '../../context/PartBridgeContext';
import {
  detectWebGLSupport,
  getAdaptiveDpr,
  useInViewport,
  usePageVisibility,
  useReducedMotionPreference,
} from '../../utils/webglAndPerf';
import { formatINR } from '../../utils/geoAndFormat';
import { IndustrialFallbackStage, WebGLErrorBoundary } from './SceneErrorAndFallback';

type TwinVisualState = 'running' | 'breakdown' | 'sourcing' | 'restarted';

function TwinMachineScene({
  visualState,
  animated,
  partCode,
}: {
  visualState: TwinVisualState;
  animated: boolean;
  partCode: string;
}) {
  const armRef = useRef<THREE.Group>(null);
  const bearingRef = useRef<THREE.Group>(null);
  const pkgRef = useRef<THREE.Mesh>(null);
  const isRunning = visualState === 'running' || visualState === 'restarted';

  useFrame(({ clock }, delta) => {
    if (!animated) return;
    const t = clock.getElapsedTime();
    if (isRunning) {
      if (armRef.current) armRef.current.rotation.z = -0.35 + Math.sin(t * 1.4) * 0.25;
      if (bearingRef.current) bearingRef.current.rotation.z -= delta * 2.5;
      if (pkgRef.current) {
        pkgRef.current.position.x = -1.6 + ((t * 0.7) % 1.7);
      }
    }
  });

  const statusHex =
    visualState === 'breakdown'
      ? '#DC2626'
      : visualState === 'sourcing'
        ? '#F59E0B'
        : '#16A34A';

  return (
    <>
      <color attach="background" args={['#0B1220']} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 6, 4]} intensity={1.4} />
      <pointLight position={[1.4, 1.5, 1]} intensity={1.4} color={statusHex} distance={7} />

      <gridHelper args={[12, 16, '#1e293b', '#111827']} position={[0, 0, 0]} />

      {/* Conveyor Platform */}
      <group position={[-0.9, 0.3, 0.3]}>
        <mesh>
          <boxGeometry args={[2.5, 0.26, 1.05]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
        </mesh>
        <mesh ref={pkgRef} position={[-1.0, 0.28, 0]}>
          <boxGeometry args={[0.38, 0.3, 0.38]} />
          <meshStandardMaterial color="#FF6B35" metalness={0.3} roughness={0.4} />
        </mesh>
        {/* Pedestal + Articulated Arm */}
        <mesh position={[-0.35, 0.38, -0.25]}>
          <cylinderGeometry args={[0.2, 0.24, 0.5, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
        </mesh>
        <group ref={armRef} position={[-0.35, 0.65, -0.25]}>
          <mesh position={[0.22, 0.38, 0]} rotation={[0, 0, -0.45]}>
            <boxGeometry args={[0.16, 0.85, 0.16]} />
            <meshStandardMaterial color="#FF6B35" metalness={0.45} roughness={0.35} />
          </mesh>
          <mesh position={[0.62, 0.55, 0]} rotation={[0, 0, 1.15]}>
            <boxGeometry args={[0.13, 0.65, 0.13]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      </group>

      {/* Spindle / Drive Housing with Exposed Bearing */}
      <group position={[1.35, 0.85, -0.2]}>
        <mesh>
          <boxGeometry args={[1.35, 1.25, 1.1]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.4} />
        </mesh>
        <group ref={bearingRef} position={[0, 0, 0.58]}>
          <mesh>
            <torusGeometry args={[0.34, 0.08, 14, 30]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh>
            <torusGeometry args={[0.14, 0.04, 10, 20]} />
            <meshStandardMaterial
              color={visualState === 'breakdown' ? '#DC2626' : '#94a3b8'}
              emissive={visualState === 'breakdown' ? '#DC2626' : '#000000'}
              emissiveIntensity={visualState === 'breakdown' ? 1.5 : 0}
            />
          </mesh>
        </group>
        {/* Status Indicator Lamp */}
        <mesh position={[0.48, 0.45, 0.58]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color={statusHex} emissive={statusHex} emissiveIntensity={2} />
        </mesh>

        {/* Floating Supplier Node Callout */}
        <Html position={[1.25, 0.6, 0]} center distanceFactor={8} zIndexRange={[1, 20]}>
          <div className="px-2.5 py-1.5 rounded bg-slate-950/95 border border-orange-500/60 text-[10px] font-mono text-white whitespace-nowrap shadow-lg">
            <div className="text-orange-400 font-bold">SUPPLIER NODE</div>
            <div>{partCode}</div>
          </div>
        </Html>
      </group>
    </>
  );
}

export const FactoryDigitalTwin3D: React.FC = () => {
  const {
    activeFactory,
    requests,
    orders,
    lowPerfMode,
    forceWebglFallback,
    setActiveSection,
    createEmergencyRequest,
    advanceOrderStatus,
    pushToast,
  } = usePartBridge();

  const wrapRef = useRef<HTMLDivElement>(null);
  const inView = useInViewport(wrapRef);
  const pageVisible = usePageVisibility();
  const reducedMotion = useReducedMotionPreference();
  const webglOk = detectWebGLSupport();

  const [overridePreview, setOverridePreview] = useState<TwinVisualState | null>(null);

  // Derive live state scoped to the active factory (latest open request takes priority)
  const openFactoryReq = requests.find(
    (r) => r.factoryId === activeFactory.id && r.status !== 'Production Restarted'
  );
  const activeOrder = openFactoryReq
    ? orders.find(
        (o) =>
          o.requestId === openFactoryReq.id &&
          (o.currentStatus === 'Order Accepted' ||
            o.currentStatus === 'Dispatched' ||
            o.currentStatus === 'Delivered')
      )
    : orders.find(
        (o) =>
          o.factoryId === activeFactory.id &&
          (o.currentStatus === 'Order Accepted' ||
            o.currentStatus === 'Dispatched' ||
            o.currentStatus === 'Delivered')
      );

  const derivedState: TwinVisualState = overridePreview
    ? overridePreview
    : activeOrder
      ? 'sourcing'
      : openFactoryReq
        ? 'breakdown'
        : 'running';

  const statusText =
    derivedState === 'breakdown'
      ? 'BREAKDOWN DETECTED'
      : derivedState === 'sourcing'
        ? `REPLACEMENT ${activeOrder?.currentStatus.toUpperCase() || 'SOURCING'}`
        : derivedState === 'restarted'
          ? 'PRODUCTION RESTARTED'
          : 'PRODUCTION ACTIVE';

  const requiredPartLabel = openFactoryReq?.partNumber || activeOrder?.partNumber || 'SKF 6205-2RSH';
  const lossPerHour =
    derivedState === 'breakdown' || derivedState === 'sourcing'
      ? openFactoryReq?.hourlyDowntimeCostInr || activeFactory.hourlyDowntimeLossInr
      : 0;

  const handleSimulateBreakdown = () => {
    setOverridePreview(null);
    createEmergencyRequest({
      factoryId: activeFactory.id,
      machineName: activeFactory.primaryMachines[0] || 'CNC Line 01',
      requiredPartName: 'Deep Groove Ball Bearing 6205-2RS',
      partNumber: 'SKF 6205-2RSH',
      category: 'Bearings',
      quantity: 1,
      urgency: 'Critical',
      hourlyDowntimeCostInr: activeFactory.hourlyDowntimeLossInr,
      requiredDeliveryMinutes: 45,
      requiredSpecs: { dimensions: '25 x 52 x 15 mm', boreMm: 25 },
      additionalNotes: 'Triggered from Factory Digital Twin simulation control.',
    });
  };

  const handleRestartProduction = () => {
    if (activeOrder && activeOrder.currentStatus === 'Delivered') {
      advanceOrderStatus(activeOrder.id, 'Production Restarted');
      setOverridePreview('restarted');
    } else {
      setOverridePreview('restarted');
      pushToast(
        'Digital Twin Line Restarted (Preview)',
        'Animations resumed. Complete an active order to record full financial recovery.',
        'success'
      );
    }
  };

  return (
    <div
      ref={wrapRef}
      className="rounded-xl border border-slate-700/80 bg-[#0B1220] text-slate-100 p-4 sm:p-5 space-y-4"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <div className="text-slate-400">
          PARTBRIDGE / DIGITAL TWIN ·{' '}
          <span className="text-slate-200 font-semibold">
            {activeFactory.area.toUpperCase()} / LINE 01
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 font-bold ${
              derivedState === 'breakdown'
                ? 'text-red-400'
                : derivedState === 'sourcing'
                  ? 'text-amber-400'
                  : 'text-emerald-400'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                derivedState === 'breakdown'
                  ? 'bg-red-500 animate-ping'
                  : derivedState === 'sourcing'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-emerald-400'
              }`}
            />
            {statusText}
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
            SIMULATED VISUALIZATION
          </span>
        </div>
      </div>

      {/* 3D Canvas */}
      {!webglOk || forceWebglFallback ? (
        <IndustrialFallbackStage
          mode="twin"
          status={derivedState}
          label={`Digital Twin (${statusText}) — Fallback Stage`}
          heightClass="h-64"
        />
      ) : (
        <div className="relative h-64 sm:h-72 rounded-lg border border-slate-800 overflow-hidden bg-[#080E1A]">
          <WebGLErrorBoundary
            fallback={
              <IndustrialFallbackStage
                mode="twin"
                status={derivedState}
                label="Digital Twin Fallback Active"
                heightClass="h-full"
              />
            }
          >
            <Canvas
              dpr={getAdaptiveDpr(lowPerfMode)}
              frameloop={inView && pageVisible ? 'always' : 'demand'}
              camera={{ position: [0.3, 2.35, 4.4], fov: 40 }}
            >
              <TwinMachineScene
                visualState={derivedState}
                animated={!reducedMotion && inView && pageVisible}
                partCode={requiredPartLabel}
              />
            </Canvas>
          </WebGLErrorBoundary>
        </div>
      )}

      {/* Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="rounded-md border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-[11px] text-slate-400">Machine status</div>
          <div className="font-bold text-sm mt-0.5 flex items-center gap-1.5">
            {derivedState === 'breakdown' ? (
              <AlertTriangle className="w-4 h-4 text-red-500" />
            ) : derivedState === 'sourcing' ? (
              <Wrench className="w-4 h-4 text-amber-400" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            )}
            {derivedState === 'breakdown'
              ? 'Halted (Breakdown)'
              : derivedState === 'sourcing'
                ? 'Sourcing Replacement'
                : 'Running'}
          </div>
        </div>
        <div className="rounded-md border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-[11px] text-slate-400">Monitored / Required part</div>
          <div className="font-mono font-bold text-sm mt-0.5 text-white">{requiredPartLabel}</div>
        </div>
        <div className="rounded-md border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-[11px] text-slate-400">Est. Loss / hour (Simulated)</div>
          <div
            className={`font-mono font-bold text-sm mt-0.5 ${
              lossPerHour > 0 ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {formatINR(lossPerHour)}
          </div>
        </div>
      </div>

      {/* Interactive Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSimulateBreakdown}
            className="px-3 py-1.5 text-xs font-semibold rounded border border-red-500/40 bg-red-600/15 text-red-300 hover:bg-red-600/30"
          >
            Simulate breakdown
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('smart-search')}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded border border-slate-700 bg-slate-800 text-slate-200 hover:border-[#FF6B35]"
          >
            <Search className="w-3.5 h-3.5" />
            Find spare part
          </button>
          <button
            type="button"
            onClick={handleRestartProduction}
            className="px-3 py-1.5 text-xs font-semibold rounded bg-[#FF6B35] hover:bg-[#e55a27] text-white"
          >
            Restart production
          </button>
          <button
            type="button"
            onClick={() => setOverridePreview(null)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded border border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            <RotateCcw className="w-3 h-3" />
            Sync Live State
          </button>
        </div>
        <span className="text-[11px] text-slate-400">
          Connected to shared emergency requests & order status (No real-world IoT telemetry).
        </span>
      </div>
    </div>
  );
};
