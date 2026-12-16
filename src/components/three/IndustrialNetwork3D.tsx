import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { FactoryEntity, SupplierEntity } from '../../types/partbridge';
import {
  detectWebGLSupport,
  getAdaptiveDpr,
  useInViewport,
  usePageVisibility,
  useReducedMotionPreference,
} from '../../utils/webglAndPerf';
import { IndustrialFallbackStage, WebGLErrorBoundary } from './SceneErrorAndFallback';

function toSceneCoord(xPct: number, yPct: number): [number, number, number] {
  return [(xPct - 40) * 0.14, 0, (yPct - 50) * 0.12];
}

function NetworkPulseAndVehicle({
  from,
  to,
  hasActiveDelivery,
  animated,
}: {
  from: [number, number, number];
  to: [number, number, number];
  hasActiveDelivery: boolean;
  animated: boolean;
}) {
  const vehicleRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!vehicleRef.current) return;
    const t = animated ? (clock.getElapsedTime() * 0.35) % 1 : 0.5;
    vehicleRef.current.position.set(
      THREE.MathUtils.lerp(to[0], from[0], t),
      0.22,
      THREE.MathUtils.lerp(to[2], from[2], t)
    );
  });

  return (
    <group>
      <Line
        points={[
          [from[0], 0.15, from[2]],
          [to[0], 0.15, to[2]],
        ]}
        color="#FF6B35"
        lineWidth={2.5}
        dashed
        dashSize={0.25}
        gapSize={0.15}
      />
      <mesh ref={vehicleRef} position={[to[0], 0.22, to[2]]}>
        <boxGeometry args={[0.26, 0.16, 0.18]} />
        <meshStandardMaterial
          color={hasActiveDelivery ? '#16A34A' : '#FF6B35'}
          emissive={hasActiveDelivery ? '#16A34A' : '#FF6B35'}
          emissiveIntensity={0.9}
        />
      </mesh>
    </group>
  );
}

export const IndustrialNetwork3D: React.FC<{
  activeFactory: FactoryEntity;
  suppliers: SupplierEntity[];
  selectedSupplier: SupplierEntity;
  onSelectSupplier: (sup: SupplierEntity) => void;
  hasEmergencyActive: boolean;
  hasDeliveryActive: boolean;
  lowPerfMode?: boolean;
  forceFallback?: boolean;
}> = ({
  activeFactory,
  suppliers,
  selectedSupplier,
  onSelectSupplier,
  hasEmergencyActive,
  hasDeliveryActive,
  lowPerfMode = false,
  forceFallback = false,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const inView = useInViewport(wrapRef);
  const pageVisible = usePageVisibility();
  const reducedMotion = useReducedMotionPreference();
  const webglOk = detectWebGLSupport();

  const facPos = useMemo(
    () => toSceneCoord(activeFactory.coord.xPct, activeFactory.coord.yPct),
    [activeFactory]
  );
  const selSupPos = useMemo(
    () => toSceneCoord(selectedSupplier.coord.xPct, selectedSupplier.coord.yPct),
    [selectedSupplier]
  );

  if (!webglOk || forceFallback) {
    return (
      <IndustrialFallbackStage
        mode="network"
        label="Isometric 3D Network Fallback (Switch to Geographic Map View above)"
        heightClass="h-[460px]"
      />
    );
  }

  return (
    <div
      ref={wrapRef}
      className="relative w-full h-[460px] rounded-lg border border-slate-700 bg-[#0B1220] overflow-hidden"
    >
      <WebGLErrorBoundary
        fallback={
          <IndustrialFallbackStage
            mode="network"
            label="3D Network Fallback Active"
            heightClass="h-full"
          />
        }
      >
        <Canvas
          dpr={getAdaptiveDpr(lowPerfMode)}
          frameloop={inView && pageVisible ? 'always' : 'demand'}
          camera={{ position: [5.8, 6.4, 7.2], fov: 42 }}
        >
          <color attach="background" args={['#0B1220']} />
          <ambientLight intensity={0.55} />
          <directionalLight position={[6, 10, 6]} intensity={1.3} />

          {/* Ground & Industrial Road Grid */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
            <planeGeometry args={[20, 20]} />
            <meshStandardMaterial color="#0f172a" roughness={0.85} />
          </mesh>
          <gridHelper args={[18, 22, '#334155', '#1e293b']} />

          {/* Industrial Roads */}
          <Line
            points={[
              [-3.6, 0.03, -4.0],
              [-1.6, 0.03, -2.2],
              [-0.8, 0.03, -0.2],
              [-0.5, 0.03, 3.8],
            ]}
            color="#475569"
            lineWidth={2}
          />
          <Line
            points={[
              [-0.8, 0.03, -0.2],
              [2.2, 0.03, 1.2],
              [-0.5, 0.03, 3.8],
            ]}
            color="#475569"
            lineWidth={2}
          />

          {/* Requesting Factory Node */}
          <group position={facPos}>
            <mesh position={[0, 0.35, 0]}>
              <boxGeometry args={[0.7, 0.7, 0.7]} />
              <meshStandardMaterial
                color="#DC2626"
                emissive="#DC2626"
                emissiveIntensity={hasEmergencyActive ? 0.9 : 0.35}
              />
            </mesh>
            <Html position={[0, 1.0, 0]} center zIndexRange={[1, 20]}>
              <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold whitespace-nowrap shadow">
                Factory ({activeFactory.area})
              </span>
            </Html>
          </group>

          {/* Supplier / Warehouse / Repair Shop Nodes */}
          {suppliers.map((sup) => {
            const pos = toSceneCoord(sup.coord.xPct, sup.coord.yPct);
            const isSelected = sup.id === selectedSupplier.id;
            const color = isSelected
              ? '#FF6B35'
              : sup.type === 'Authorized Dealer'
                ? '#16A34A'
                : sup.type === 'Repair & Rewind Shop'
                  ? '#F59E0B'
                  : '#38BDF8';
            const height = sup.type === 'Industrial Distributor' ? 0.52 : 0.38;

            return (
              <group key={sup.id} position={pos}>
                <mesh
                  position={[0, height / 2, 0]}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectSupplier(sup);
                  }}
                >
                  <boxGeometry args={[isSelected ? 0.45 : 0.3, height, isSelected ? 0.45 : 0.3]} />
                  <meshStandardMaterial
                    color={color}
                    emissive={color}
                    emissiveIntensity={isSelected ? 0.7 : 0.25}
                  />
                </mesh>
                {hasEmergencyActive && !isSelected && (
                  <Line
                    points={[
                      [0, 0.2, 0],
                      [facPos[0] - pos[0], 0.2, facPos[2] - pos[2]],
                    ]}
                    color="#38BDF8"
                    transparent
                    opacity={0.22}
                    lineWidth={1}
                  />
                )}
              </group>
            );
          })}

          {/* Selected Supplier Connection & Illustrative Courier */}
          <NetworkPulseAndVehicle
            from={facPos}
            to={selSupPos}
            hasActiveDelivery={hasDeliveryActive}
            animated={!reducedMotion && inView && pageVisible}
          />

          <OrbitControls enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2.2} />
        </Canvas>
      </WebGLErrorBoundary>

      <div className="pointer-events-none absolute bottom-3 left-3 px-2.5 py-1.5 rounded bg-slate-950/90 border border-slate-700 text-[10px] font-mono text-slate-300">
        Isometric 3D Cluster Schematic (Illustrative node positions — switch to Geographic Map for coordinates)
      </div>
    </div>
  );
};
