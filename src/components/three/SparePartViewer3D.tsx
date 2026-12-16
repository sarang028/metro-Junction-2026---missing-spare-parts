import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { Expand, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { PartCategory } from '../../types/partbridge';
import {
  detectWebGLSupport,
  getAdaptiveDpr,
  useInViewport,
  usePageVisibility,
  useReducedMotionPreference,
} from '../../utils/webglAndPerf';
import { IndustrialFallbackStage, WebGLErrorBoundary } from './SceneErrorAndFallback';

export type SparePart3DKind = 'bearing' | 'gear' | 'motor' | 'sensor' | 'valve' | 'belt';

export function categoryTo3DKind(category: PartCategory): SparePart3DKind {
  switch (category) {
    case 'Bearings':
      return 'bearing';
    case 'Gears':
    case 'Industrial fasteners':
      return 'gear';
    case 'Motors':
      return 'motor';
    case 'Sensors':
    case 'PLC components':
    case 'Electrical relays':
    case 'Contactors':
      return 'sensor';
    case 'Valves':
    case 'Hydraulic components':
    case 'Pneumatic components':
      return 'valve';
    case 'Belts':
      return 'belt';
  }
}

const MAT_STEEL = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.18 });
const MAT_DARK = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.72, roughness: 0.35 });
const MAT_ORANGE = new THREE.MeshStandardMaterial({ color: '#FF6B35', metalness: 0.45, roughness: 0.3 });
const MAT_BRASS = new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.85, roughness: 0.25 });
const MAT_RUBBER = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.15, roughness: 0.8 });

function BearingModel({ explode, showHotspots }: { explode: number; showHotspots: boolean }) {
  const ballAngles = useMemo(() => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2), []);

  return (
    <group>
      {/* Outer Ring */}
      <group position={[0, 0, -explode * 1.15]}>
        <mesh material={MAT_STEEL}>
          <torusGeometry args={[1.15, 0.22, 20, 48]} />
        </mesh>
        {showHotspots && (
          <Html position={[0, 1.45, 0]} center zIndexRange={[1, 20]}>
            <span className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-600 text-[10px] font-mono text-white whitespace-nowrap">
              Outer Ring (52mm OD · 100Cr6)
            </span>
          </Html>
        )}
      </group>

      {/* Rolling Elements (8 Steel Balls) */}
      <group position={[0, 0, 0]}>
        {ballAngles.map((ang, i) => (
          <mesh
            key={i}
            position={[
              Math.cos(ang) * (0.78 + explode * 0.25),
              Math.sin(ang) * (0.78 + explode * 0.25),
              0,
            ]}
            material={MAT_STEEL}
          >
            <sphereGeometry args={[0.17, 16, 16]} />
          </mesh>
        ))}
        {showHotspots && (
          <Html position={[1.35, 0.25, 0]} center zIndexRange={[1, 20]}>
            <span className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-orange-500/60 text-[10px] font-mono text-orange-300 whitespace-nowrap">
              8× Chrome Steel Balls
            </span>
          </Html>
        )}
      </group>

      {/* Cage / Seal */}
      <group position={[0, 0, explode * 0.65]}>
        <mesh material={MAT_BRASS}>
          <torusGeometry args={[0.78, 0.06, 12, 36]} />
        </mesh>
        {showHotspots && (
          <Html position={[-1.25, -0.5, 0]} center zIndexRange={[1, 20]}>
            <span className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-amber-500/60 text-[10px] font-mono text-amber-300 whitespace-nowrap">
              Retainer Cage + 2RS Seal
            </span>
          </Html>
        )}
      </group>

      {/* Inner Ring */}
      <group position={[0, 0, explode * 1.25]}>
        <mesh material={MAT_DARK}>
          <torusGeometry args={[0.46, 0.16, 18, 36]} />
        </mesh>
        {showHotspots && (
          <Html position={[0, -0.95, 0]} center zIndexRange={[1, 20]}>
            <span className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-600 text-[10px] font-mono text-white whitespace-nowrap">
              Inner Ring (25mm Bore)
            </span>
          </Html>
        )}
      </group>
    </group>
  );
}

function GearModel({ explode, showHotspots }: { explode: number; showHotspots: boolean }) {
  const teeth = 16;
  const angles = useMemo(() => Array.from({ length: teeth }, (_, i) => (i / teeth) * Math.PI * 2), []);

  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={MAT_STEEL}>
        <cylinderGeometry args={[1.05, 1.05, 0.34, 32]} />
      </mesh>
      {angles.map((ang, i) => (
        <mesh
          key={i}
          position={[Math.cos(ang) * 1.12, Math.sin(ang) * 1.12, 0]}
          rotation={[0, 0, ang]}
          material={MAT_STEEL}
        >
          <boxGeometry args={[0.24, 0.16, 0.32]} />
        </mesh>
      ))}
      <mesh position={[0, 0, explode * 0.9]} rotation={[Math.PI / 2, 0, 0]} material={MAT_ORANGE}>
        <cylinderGeometry args={[0.42, 0.42, 0.45, 24]} />
      </mesh>
      <mesh position={[0, 0, -explode * 0.9]} rotation={[Math.PI / 2, 0, 0]} material={MAT_DARK}>
        <cylinderGeometry args={[0.22, 0.22, 1.1, 20]} />
      </mesh>
      {showHotspots && (
        <Html position={[0, 1.45, 0]} center zIndexRange={[1, 20]}>
          <span className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-600 text-[10px] font-mono text-white whitespace-nowrap">
            EN24 Hardened Teeth · 25mm Keyed Bore
          </span>
        </Html>
      )}
    </group>
  );
}

function MotorModel({ explode, showHotspots }: { explode: number; showHotspots: boolean }) {
  return (
    <group>
      {/* Stator Frame */}
      <mesh rotation={[0, 0, Math.PI / 2]} material={MAT_DARK}>
        <cylinderGeometry args={[0.75, 0.75, 1.5, 28]} />
      </mesh>
      {[-0.5, -0.25, 0, 0.25, 0.5].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={MAT_STEEL}>
          <cylinderGeometry args={[0.82, 0.82, 0.05, 28]} />
        </mesh>
      ))}
      {/* Terminal Box */}
      <mesh position={[0, 0.85 + explode * 0.5, 0]} material={MAT_ORANGE}>
        <boxGeometry args={[0.52, 0.3, 0.52]} />
      </mesh>
      {/* Shaft & End Bell */}
      <mesh position={[1.1 + explode * 0.7, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={MAT_STEEL}>
        <cylinderGeometry args={[0.16, 0.16, 0.9, 20]} />
      </mesh>
      <mesh position={[-0.9 - explode * 0.7, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={MAT_STEEL}>
        <cylinderGeometry args={[0.72, 0.65, 0.35, 24]} />
      </mesh>
      {showHotspots && (
        <Html position={[0, 1.35, 0]} center zIndexRange={[1, 20]}>
          <span className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-600 text-[10px] font-mono text-white whitespace-nowrap">
            Cast-Iron IE2/IE3 Stator · Terminal Housing
          </span>
        </Html>
      )}
    </group>
  );
}

function SensorModel({ explode, showHotspots }: { explode: number; showHotspots: boolean }) {
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} material={MAT_BRASS}>
        <cylinderGeometry args={[0.28, 0.28, 1.55, 24]} />
      </mesh>
      {/* Locknuts */}
      <mesh position={[-0.35, 0, explode * 0.4]} rotation={[0, 0, Math.PI / 2]} material={MAT_STEEL}>
        <cylinderGeometry args={[0.4, 0.4, 0.12, 6]} />
      </mesh>
      <mesh position={[0.25, 0, -explode * 0.4]} rotation={[0, 0, Math.PI / 2]} material={MAT_STEEL}>
        <cylinderGeometry args={[0.4, 0.4, 0.12, 6]} />
      </mesh>
      {/* Sensing Face */}
      <mesh position={[0.88 + explode * 0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={MAT_ORANGE}>
        <cylinderGeometry args={[0.26, 0.26, 0.24, 24]} />
      </mesh>
      {/* M12 Connector */}
      <mesh position={[-0.98 - explode * 0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={MAT_DARK}>
        <cylinderGeometry args={[0.22, 0.22, 0.42, 16]} />
      </mesh>
      {showHotspots && (
        <Html position={[0.8, 0.6, 0]} center zIndexRange={[1, 20]}>
          <span className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-orange-500/60 text-[10px] font-mono text-orange-300 whitespace-nowrap">
            24V DC Inductive Face (IP67)
          </span>
        </Html>
      )}
    </group>
  );
}

function ValveModel({ explode, showHotspots }: { explode: number; showHotspots: boolean }) {
  return (
    <group>
      {/* Manifold Block */}
      <mesh material={MAT_DARK}>
        <boxGeometry args={[1.6, 0.72, 0.85]} />
      </mesh>
      {/* Solenoid Coil */}
      <mesh position={[0.95 + explode * 0.6, 0.12, 0]} material={MAT_ORANGE}>
        <boxGeometry args={[0.68, 0.62, 0.62]} />
      </mesh>
      {/* Internal Spool */}
      <mesh position={[-0.95 - explode * 0.7, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={MAT_STEEL}>
        <cylinderGeometry args={[0.14, 0.14, 1.1, 18]} />
      </mesh>
      {/* Top CETOP Ports */}
      <mesh position={[0, 0.45 + explode * 0.4, 0]} material={MAT_BRASS}>
        <boxGeometry args={[0.45, 0.22, 0.45]} />
      </mesh>
      {showHotspots && (
        <Html position={[0.6, 0.95, 0]} center zIndexRange={[1, 20]}>
          <span className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-600 text-[10px] font-mono text-white whitespace-nowrap">
            NG6 / CETOP 3 Manifold · 24V DC Coil
          </span>
        </Html>
      )}
    </group>
  );
}

function BeltModel({ explode, showHotspots }: { explode: number; showHotspots: boolean }) {
  return (
    <group>
      {/* Pulley 1 */}
      <mesh position={[-0.9, 0, explode * 0.5]} rotation={[Math.PI / 2, 0, 0]} material={MAT_STEEL}>
        <cylinderGeometry args={[0.55, 0.55, 0.35, 28]} />
      </mesh>
      {/* Pulley 2 */}
      <mesh position={[0.9, 0, -explode * 0.5]} rotation={[Math.PI / 2, 0, 0]} material={MAT_STEEL}>
        <cylinderGeometry args={[0.42, 0.42, 0.35, 28]} />
      </mesh>
      {/* Rubber V-Belt Bands */}
      <mesh position={[0, 0.48, 0]} rotation={[0, 0, -0.07]} material={MAT_RUBBER}>
        <boxGeometry args={[1.9, 0.12, 0.22]} />
      </mesh>
      <mesh position={[0, -0.48, 0]} rotation={[0, 0, 0.07]} material={MAT_RUBBER}>
        <boxGeometry args={[1.9, 0.12, 0.22]} />
      </mesh>
      <mesh position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={MAT_ORANGE}>
        <torusGeometry args={[0.56, 0.04, 10, 32]} />
      </mesh>
      {showHotspots && (
        <Html position={[0, 0.85, 0]} center zIndexRange={[1, 20]}>
          <span className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-600 text-[10px] font-mono text-white whitespace-nowrap">
            Trapezoidal EPDM Cord Profile
          </span>
        </Html>
      )}
    </group>
  );
}

function SpinningPartStage({
  kind,
  explode,
  autoRotate,
  showHotspots,
}: {
  kind: SparePart3DKind;
  explode: number;
  autoRotate: boolean;
  showHotspots: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const currentExplode = useRef(explode);

  useFrame((_, delta) => {
    currentExplode.current = THREE.MathUtils.lerp(currentExplode.current, explode, 0.12);
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.45;
    }
  });

  return (
    <group ref={groupRef}>
      {kind === 'bearing' && <BearingModel explode={explode} showHotspots={showHotspots} />}
      {kind === 'gear' && <GearModel explode={explode} showHotspots={showHotspots} />}
      {kind === 'motor' && <MotorModel explode={explode} showHotspots={showHotspots} />}
      {kind === 'sensor' && <SensorModel explode={explode} showHotspots={showHotspots} />}
      {kind === 'valve' && <ValveModel explode={explode} showHotspots={showHotspots} />}
      {kind === 'belt' && <BeltModel explode={explode} showHotspots={showHotspots} />}
    </group>
  );
}

export const SparePartViewer3D: React.FC<{
  kind: SparePart3DKind;
  title?: string;
  lowPerfMode?: boolean;
  forceFallback?: boolean;
  heightClass?: string;
}> = ({
  kind,
  title,
  lowPerfMode = false,
  forceFallback = false,
  heightClass = 'h-72 sm:h-80',
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const inView = useInViewport(wrapRef);
  const pageVisible = usePageVisibility();
  const reducedMotion = useReducedMotionPreference();
  const webglOk = detectWebGLSupport();

  const [autoRotate, setAutoRotate] = useState(!reducedMotion);
  const [exploded, setExploded] = useState(false);
  const [explodeVal, setExplodeVal] = useState(0);
  const [showHotspots, setShowHotspots] = useState(true);

  const toggleExplode = () => {
    setExploded((prev) => {
      const next = !prev;
      setExplodeVal(next ? 1 : 0);
      return next;
    });
  };

  const handleReset = () => {
    controlsRef.current?.reset();
    setExploded(false);
    setExplodeVal(0);
  };

  const handleZoom = (factor: number) => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    ctrl.object.position.multiplyScalar(factor);
    ctrl.update();
  };

  if (!webglOk || forceFallback) {
    return (
      <IndustrialFallbackStage
        mode="bearing"
        label={`Illustrative ${kind.toUpperCase()} Viewer (2D SVG Fallback)`}
        heightClass={heightClass}
      />
    );
  }

  return (
    <div
      ref={wrapRef}
      className={`relative w-full ${heightClass} rounded-lg border border-slate-700 bg-[#0B1220] overflow-hidden`}
    >
      <WebGLErrorBoundary
        fallback={
          <IndustrialFallbackStage
            mode="bearing"
            label="3D Viewer Fallback Active"
            heightClass="h-full"
          />
        }
      >
        <Canvas
          dpr={getAdaptiveDpr(lowPerfMode)}
          frameloop={inView && pageVisible ? 'always' : 'demand'}
          camera={{ position: [0, 0.7, 3.8], fov: 40 }}
        >
          <color attach="background" args={['#0B1220']} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[4, 5, 4]} intensity={1.5} />
          <directionalLight position={[-4, -2, -3]} intensity={0.6} color="#FF6B35" />

          <SpinningPartStage
            kind={kind}
            explode={explodeVal}
            autoRotate={autoRotate && !reducedMotion && inView && pageVisible}
            showHotspots={showHotspots}
          />
          <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.08} minDistance={2} maxDistance={8} />
        </Canvas>
      </WebGLErrorBoundary>

      {/* Top Caption */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
        <span className="px-2 py-0.5 rounded bg-slate-950/85 border border-slate-700 text-[10px] font-mono text-slate-300">
          {title ? `${title} · ` : ''}Illustrative Procedural 3D (Not OEM CAD)
        </span>
      </div>

      {/* Bottom Interactive Controls */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded bg-slate-900/90 border border-slate-700 text-slate-200 hover:border-[#FF6B35]"
          >
            {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {autoRotate ? 'Pause' : 'Rotate'}
          </button>
          <button
            type="button"
            onClick={toggleExplode}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border ${
              exploded
                ? 'bg-[#FF6B35] border-[#FF6B35] text-white'
                : 'bg-slate-900/90 border-slate-700 text-slate-200 hover:border-[#FF6B35]'
            }`}
          >
            <Expand className="w-3 h-3" />
            {exploded ? 'Assemble' : 'Explode View'}
          </button>
          <button
            type="button"
            onClick={() => setShowHotspots((v) => !v)}
            className="px-2 py-1 text-[11px] font-medium rounded bg-slate-900/90 border border-slate-700 text-slate-200 hover:border-[#FF6B35]"
          >
            {showHotspots ? 'Hide Labels' : 'Show Labels'}
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleZoom(0.84)}
            className="p-1.5 rounded bg-slate-900/90 border border-slate-700 text-slate-200 hover:border-[#FF6B35]"
            aria-label="Zoom in 3D view"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(1.18)}
            className="p-1.5 rounded bg-slate-900/90 border border-slate-700 text-slate-200 hover:border-[#FF6B35]"
            aria-label="Zoom out 3D view"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="p-1.5 rounded bg-slate-900/90 border border-slate-700 text-slate-200 hover:border-[#FF6B35]"
            aria-label="Reset 3D camera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
