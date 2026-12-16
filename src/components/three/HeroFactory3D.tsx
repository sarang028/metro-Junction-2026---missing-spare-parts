import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  detectWebGLSupport,
  getAdaptiveDpr,
  useInViewport,
  usePageVisibility,
  useReducedMotionPreference,
} from '../../utils/webglAndPerf';
import { IndustrialFallbackStage, WebGLErrorBoundary } from './SceneErrorAndFallback';

const SHARED_STEEL = new THREE.MeshStandardMaterial({
  color: '#64748b',
  metalness: 0.82,
  roughness: 0.28,
});
const SHARED_DARK_METAL = new THREE.MeshStandardMaterial({
  color: '#1e293b',
  metalness: 0.72,
  roughness: 0.4,
});
const SHARED_ORANGE = new THREE.MeshStandardMaterial({
  color: '#FF6B35',
  metalness: 0.45,
  roughness: 0.35,
});
const SHARED_CHROME = new THREE.MeshStandardMaterial({
  color: '#cbd5e1',
  metalness: 0.92,
  roughness: 0.16,
});
const SHARED_GREEN_GLOW = new THREE.MeshStandardMaterial({
  color: '#16A34A',
  emissive: '#16A34A',
  emissiveIntensity: 1.6,
});
const SHARED_ORANGE_GLOW = new THREE.MeshStandardMaterial({
  color: '#FF6B35',
  emissive: '#FF6B35',
  emissiveIntensity: 1.4,
});

function RoboticArm({
  position,
  phaseOffset = 0,
  animated,
}: {
  position: [number, number, number];
  phaseOffset?: number;
  animated: boolean;
}) {
  const baseRef = useRef<THREE.Group>(null);
  const shoulderRef = useRef<THREE.Group>(null);
  const elbowRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!animated) return;
    const t = clock.getElapsedTime() + phaseOffset;
    if (baseRef.current) baseRef.current.rotation.y = Math.sin(t * 0.7) * 0.55;
    if (shoulderRef.current) shoulderRef.current.rotation.z = -0.35 + Math.sin(t * 1.1) * 0.22;
    if (elbowRef.current) elbowRef.current.rotation.z = 0.65 + Math.cos(t * 1.1) * 0.25;
  });

  return (
    <group position={position}>
      {/* Pedestal */}
      <mesh position={[0, 0.25, 0]} material={SHARED_DARK_METAL} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.46, 0.5, 20]} />
      </mesh>
      <group ref={baseRef} position={[0, 0.55, 0]}>
        <mesh material={SHARED_CHROME} castShadow>
          <cylinderGeometry args={[0.26, 0.3, 0.28, 20]} />
        </mesh>
        {/* Shoulder Joint */}
        <group ref={shoulderRef} position={[0, 0.18, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={SHARED_ORANGE}>
            <cylinderGeometry args={[0.16, 0.16, 0.34, 16]} />
          </mesh>
          <mesh position={[0, 0.65, 0]} material={SHARED_ORANGE} castShadow>
            <boxGeometry args={[0.22, 1.25, 0.22]} />
          </mesh>
          {/* Elbow Joint */}
          <group ref={elbowRef} position={[0, 1.25, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={SHARED_CHROME}>
              <cylinderGeometry args={[0.13, 0.13, 0.3, 16]} />
            </mesh>
            <mesh position={[0.48, 0.08, 0]} rotation={[0, 0, -Math.PI / 2]} material={SHARED_STEEL} castShadow>
              <boxGeometry args={[0.16, 0.95, 0.16]} />
            </mesh>
            {/* Gripper Head */}
            <group position={[0.98, 0.06, 0]}>
              <mesh material={SHARED_DARK_METAL}>
                <boxGeometry args={[0.18, 0.18, 0.24]} />
              </mesh>
              <mesh position={[0.14, 0.06, 0.07]} material={SHARED_CHROME}>
                <boxGeometry args={[0.16, 0.04, 0.04]} />
              </mesh>
              <mesh position={[0.14, -0.06, -0.07]} material={SHARED_CHROME}>
                <boxGeometry args={[0.16, 0.04, 0.04]} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

function ProceduralGear({
  position,
  radius = 0.45,
  speed = 1,
  animated,
}: {
  position: [number, number, number];
  radius?: number;
  speed?: number;
  animated: boolean;
}) {
  const gearRef = useRef<THREE.Group>(null);
  const teeth = 12;

  useFrame((_, delta) => {
    if (animated && gearRef.current) {
      gearRef.current.rotation.z += delta * speed;
    }
  });

  const toothAngles = useMemo(
    () => Array.from({ length: teeth }, (_, i) => (i / teeth) * Math.PI * 2),
    [teeth]
  );

  return (
    <group ref={gearRef} position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={SHARED_STEEL} castShadow>
        <cylinderGeometry args={[radius, radius, 0.14, 24]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={SHARED_ORANGE}>
        <cylinderGeometry args={[radius * 0.38, radius * 0.38, 0.18, 16]} />
      </mesh>
      {toothAngles.map((ang, i) => (
        <mesh
          key={i}
          position={[Math.cos(ang) * (radius + 0.05), Math.sin(ang) * (radius + 0.05), 0]}
          rotation={[0, 0, ang]}
          material={SHARED_CHROME}
        >
          <boxGeometry args={[0.12, 0.09, 0.13]} />
        </mesh>
      ))}
    </group>
  );
}

function ConveyorAndPackages({ animated }: { animated: boolean }) {
  const rollersRef = useRef<THREE.InstancedMesh>(null);
  const packagesRef = useRef<THREE.Group>(null);
  const rollerCount = 14;
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useMemo(() => {
    // Initial transforms populated on mount via effect-safe loop inside useFrame
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (rollersRef.current) {
      for (let i = 0; i < rollerCount; i++) {
        const x = -3.2 + i * 0.5;
        dummy.position.set(x, 0.52, 0);
        dummy.rotation.set(Math.PI / 2, animated ? -t * 3 : 0, 0);
        dummy.updateMatrix();
        rollersRef.current.setMatrixAt(i, dummy.matrix);
      }
      rollersRef.current.instanceMatrix.needsUpdate = true;
    }

    if (packagesRef.current && animated) {
      packagesRef.current.children.forEach((child, idx) => {
        const span = 6.6;
        const offset = ((t * 0.85 + idx * 1.65) % span) - 3.3;
        child.position.x = offset;
      });
    }
  });

  return (
    <group position={[0, 0, 0.55]}>
      {/* Conveyor Frame */}
      <mesh position={[0, 0.42, 0]} material={SHARED_DARK_METAL} receiveShadow castShadow>
        <boxGeometry args={[7.2, 0.16, 1.15]} />
      </mesh>
      {/* Legs */}
      {[-3.1, -1.0, 1.0, 3.1].map((lx) => (
        <mesh key={lx} position={[lx, 0.2, 0]} material={SHARED_STEEL}>
          <boxGeometry args={[0.12, 0.4, 1.0]} />
        </mesh>
      ))}
      {/* Instanced Rollers */}
      <instancedMesh ref={rollersRef} args={[undefined, undefined, rollerCount]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 0.98, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
      </instancedMesh>
      {/* Moving Packages */}
      <group ref={packagesRef}>
        {[-2.4, -0.8, 0.9, 2.5].map((px, i) => (
          <group key={i} position={[px, 0.74, 0]}>
            <mesh material={i % 2 === 0 ? SHARED_ORANGE : SHARED_CHROME} castShadow>
              <boxGeometry args={[0.42, 0.32, 0.42]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function MotorAndBearingStation({ animated }: { animated: boolean }) {
  const rotorRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (animated && rotorRef.current) {
      rotorRef.current.rotation.z -= delta * 2.2;
    }
  });

  return (
    <group position={[2.0, 0.65, -1.35]}>
      {/* Cast-iron Motor Housing */}
      <mesh rotation={[0, 0, Math.PI / 2]} material={SHARED_DARK_METAL} castShadow>
        <cylinderGeometry args={[0.52, 0.52, 1.35, 24]} />
      </mesh>
      {/* Cooling Fins */}
      {[-0.45, -0.22, 0, 0.22, 0.45].map((fx) => (
        <mesh key={fx} position={[fx, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={SHARED_STEEL}>
          <cylinderGeometry args={[0.57, 0.57, 0.05, 24]} />
        </mesh>
      ))}
      {/* Terminal Box */}
      <mesh position={[0, 0.58, 0]} material={SHARED_ORANGE}>
        <boxGeometry args={[0.42, 0.22, 0.42]} />
      </mesh>
      {/* Status Beacon */}
      <mesh position={[0.45, 0.62, 0.35]} material={SHARED_GREEN_GLOW}>
        <sphereGeometry args={[0.08, 12, 12]} />
      </mesh>
      {/* Exposed Bearing Assembly */}
      <group ref={rotorRef} position={[-0.9, 0, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]} material={SHARED_CHROME}>
          <torusGeometry args={[0.28, 0.07, 14, 28]} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]} material={SHARED_ORANGE_GLOW}>
          <torusGeometry args={[0.14, 0.04, 12, 20]} />
        </mesh>
      </group>
    </group>
  );
}

function ParallaxRig({ pointer, animated }: { pointer: React.MutableRefObject<{ x: number; y: number }>; animated: boolean }) {
  const { camera } = useThree();
  useFrame(() => {
    const targetX = 0.6 + pointer.current.x * 0.9;
    const targetY = 3.1 + pointer.current.y * 0.45;
    if (animated) {
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.05);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.05);
    }
    camera.lookAt(0.2, 0.9, 0);
  });
  return null;
}

export const HeroFactory3D: React.FC<{
  lowPerfMode?: boolean;
  forceFallback?: boolean;
}> = ({ lowPerfMode = false, forceFallback = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const inView = useInViewport(containerRef);
  const pageVisible = usePageVisibility();
  const reducedMotion = useReducedMotionPreference();
  const webglOk = detectWebGLSupport();

  const animated = !reducedMotion && inView && pageVisible;

  if (!webglOk || forceFallback) {
    return (
      <IndustrialFallbackStage
        mode="factory"
        status="running"
        label="Interactive 3D Factory Fallback (SVG Industrial Digital Twin)"
        heightClass="h-[420px] sm:h-[480px]"
      />
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointerRef.current.y = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
      }}
      className="relative w-full h-[420px] sm:h-[480px] rounded-xl overflow-hidden border border-slate-700/80 bg-[#0B1220]"
    >
      <WebGLErrorBoundary
        fallback={
          <IndustrialFallbackStage
            mode="factory"
            status="running"
            label="WebGL Context Fallback Active"
            heightClass="h-full"
          />
        }
      >
        <Canvas
          shadows={!lowPerfMode}
          dpr={getAdaptiveDpr(lowPerfMode)}
          frameloop={animated ? 'always' : 'demand'}
          camera={{ position: [0.6, 3.1, 6.2], fov: 42 }}
          gl={{ antialias: !lowPerfMode, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#0B1220']} />
          <fog attach="fog" args={['#0B1220', 8, 18]} />

          <ambientLight intensity={0.45} />
          <directionalLight
            position={[5, 8, 5]}
            intensity={1.55}
            castShadow={!lowPerfMode}
            shadow-mapSize-width={lowPerfMode ? 512 : 1024}
            shadow-mapSize-height={lowPerfMode ? 512 : 1024}
          />
          <pointLight position={[-3, 3.2, 2]} intensity={1.8} color="#FF6B35" distance={10} />
          <pointLight position={[3, 2.5, -2]} intensity={1.2} color="#38bdf8" distance={10} />

          <ParallaxRig pointer={pointerRef} animated={animated} />

          {/* Floor & Grid */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
            <planeGeometry args={[24, 24]} />
            <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.65} />
          </mesh>
          <gridHelper args={[18, 24, '#334155', '#1e293b']} position={[0, 0.01, 0]} />

          {/* Industrial Production Equipment */}
          <ConveyorAndPackages animated={animated} />
          <RoboticArm position={[-1.95, 0, -0.75]} phaseOffset={0} animated={animated} />
          <RoboticArm position={[0.35, 0, -1.0]} phaseOffset={1.8} animated={animated} />
          <MotorAndBearingStation animated={animated} />

          {/* Interlocking Mechanical Gears */}
          <ProceduralGear position={[-1.2, 1.0, -1.6]} radius={0.46} speed={1.2} animated={animated} />
          <ProceduralGear position={[-0.28, 1.0, -1.6]} radius={0.36} speed={-1.5} animated={animated} />

          {/* Floating Technical Labels */}
          <Html position={[-1.9, 2.25, -0.75]} center distanceFactor={9} zIndexRange={[1, 20]}>
            <div className="px-2 py-1 rounded bg-slate-950/90 border border-orange-500/50 text-[10px] font-mono text-white whitespace-nowrap shadow">
              ROBOTIC CELL A · <span className="text-emerald-400">ACTIVE</span>
            </div>
          </Html>
          <Html position={[2.0, 1.75, -1.35]} center distanceFactor={9} zIndexRange={[1, 20]}>
            <div className="px-2 py-1 rounded bg-slate-950/90 border border-slate-600 text-[10px] font-mono text-slate-200 whitespace-nowrap shadow">
              5.5kW DRIVE · SKF 6205
            </div>
          </Html>
        </Canvas>
      </WebGLErrorBoundary>

      <div className="pointer-events-none absolute bottom-3 left-3 px-2.5 py-1 rounded bg-slate-950/80 border border-slate-700 text-[10px] font-mono text-slate-300">
        Real-Time Procedural 3D Digital Twin (Illustrative Simulation · Move cursor for camera parallax)
      </div>
    </div>
  );
};
