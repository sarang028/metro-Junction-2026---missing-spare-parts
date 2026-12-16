import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as THREE from 'three';
import { AlertTriangle, CheckCircle2, Cpu, Search, ShieldCheck, Truck } from 'lucide-react';
import {
  detectWebGLSupport,
  getAdaptiveDpr,
  useInViewport,
  usePageVisibility,
  useReducedMotionPreference,
} from '../../utils/webglAndPerf';
import { IndustrialFallbackStage, WebGLErrorBoundary } from './SceneErrorAndFallback';

gsap.registerPlugin(ScrollTrigger);

interface StorySceneSpec {
  step: number;
  title: string;
  subtitle: string;
  badge: string;
  tone: 'green' | 'red' | 'orange' | 'blue';
  lossDisplay: string;
}

const STORY_SCENES: StorySceneSpec[] = [
  {
    step: 1,
    title: 'Scene 1 — Production Running',
    subtitle:
      'CNC spindle and conveyor line at Hingna MIDC operate smoothly at full throughput.',
    badge: 'LINE 01 · NOMINAL',
    tone: 'green',
    lossDisplay: '₹0/hr loss',
  },
  {
    step: 2,
    title: 'Scene 2 — Machine Breakdown',
    subtitle:
      'Spindle bearing SKF 6205-2RSH fails in this illustrative simulation. Conveyor halts and warning lights activate.',
    badge: 'CRITICAL BREAKDOWN',
    tone: 'red',
    lossDisplay: '₹20,000/hr ticking',
  },
  {
    step: 3,
    title: 'Scene 3 — Spare Part Identification',
    subtitle:
      'Camera focuses on an exploded procedural 3D view of the bearing: outer ring, 8 steel balls, retainer cage, and inner ring.',
    badge: '25×52×15mm · SKF 6205',
    tone: 'orange',
    lossDisplay: '15 mins elapsed',
  },
  {
    step: 4,
    title: 'Scene 4 — Intelligent Discovery',
    subtitle:
      'Emergency request broadcasts across Nagpur cluster suppliers. Nearby Hingna MIDC dealers confirm stock in real time.',
    badge: '8 SUPPLIERS NOTIFIED',
    tone: 'blue',
    lossDisplay: '25 min ETA found',
  },
  {
    step: 5,
    title: 'Scene 5 — Emergency Delivery',
    subtitle:
      'Selected replacement bearing dispatches from nearby Hingna warehouse directly toward the halted factory.',
    badge: 'DISPATCH IN TRANSIT',
    tone: 'orange',
    lossDisplay: 'En route (1.8 km)',
  },
  {
    step: 6,
    title: 'Scene 6 — Production Restart',
    subtitle:
      'Replacement bearing seats into the drive housing, conveyor & robotic arm resume, and indicators switch from red to green.',
    badge: 'LINE RESTARTED',
    tone: 'green',
    lossDisplay: 'Est. ₹2,20,000 avoided',
  },
];

function StoryStage3D({
  sceneIndex,
  animated,
}: {
  sceneIndex: number;
  animated: boolean;
}) {
  const { camera } = useThree();
  const bearingGroupRef = useRef<THREE.Group>(null);
  const deliveryBoxRef = useRef<THREE.Mesh>(null);
  const armRef = useRef<THREE.Group>(null);

  const isStopped = sceneIndex === 1 || sceneIndex === 2 || sceneIndex === 3 || sceneIndex === 4;
  const explodeAmt = sceneIndex === 2 ? 0.9 : 0;

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    // Smooth camera choreography per scene
    const camTargets: Array<[number, number, number]> = [
      [0.8, 2.6, 5.4], // 1: wide running
      [0.4, 2.2, 4.8], // 2: breakdown
      [-0.8, 1.3, 2.6], // 3: close-up exploded bearing
      [1.2, 3.6, 6.2], // 4: network overview
      [0.5, 2.4, 5.0], // 5: delivery approach
      [0.8, 2.6, 5.4], // 6: restarted
    ];
    const [tx, ty, tz] = camTargets[sceneIndex] || camTargets[0];
    camera.position.lerp(new THREE.Vector3(tx, ty, tz), 0.08);
    camera.lookAt(sceneIndex === 2 ? -0.9 : 0, 0.85, 0);

    if (animated && armRef.current && !isStopped) {
      armRef.current.rotation.y = Math.sin(t * 0.9) * 0.5;
    }
    if (animated && bearingGroupRef.current) {
      if (!isStopped) bearingGroupRef.current.rotation.z -= delta * 2.4;
      if (sceneIndex === 2) bearingGroupRef.current.rotation.y += delta * 0.6;
    }
    if (deliveryBoxRef.current) {
      const targetX = sceneIndex === 4 ? -0.9 + Math.sin(t * 1.6) * 0.3 : sceneIndex >= 5 ? -0.9 : 2.6;
      deliveryBoxRef.current.position.x = THREE.MathUtils.lerp(
        deliveryBoxRef.current.position.x,
        targetX,
        0.08
      );
    }
  });

  const beaconColor =
    sceneIndex === 1 || sceneIndex === 2
      ? '#DC2626'
      : sceneIndex === 3 || sceneIndex === 4
        ? '#FF6B35'
        : '#16A34A';

  return (
    <>
      <color attach="background" args={['#0B1220']} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 6, 4]} intensity={1.4} />
      <pointLight position={[-1, 2.2, 1]} intensity={1.5} color={beaconColor} distance={8} />

      <gridHelper args={[16, 20, '#334155', '#1e293b']} position={[0, 0, 0]} />

      {/* Conveyor + Robotic Arm */}
      <group position={[0.4, 0, 0]}>
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[4.4, 0.2, 1.0]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
        </mesh>
        <group ref={armRef} position={[0.9, 0.45, -0.8]}>
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[0.2, 0.9, 0.2]} />
            <meshStandardMaterial color="#FF6B35" metalness={0.45} roughness={0.35} />
          </mesh>
          <mesh position={[-0.35, 0.85, 0]}>
            <boxGeometry args={[0.7, 0.14, 0.14]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      </group>

      {/* Hero Bearing Assembly (Explodes in Scene 3) */}
      <group ref={bearingGroupRef} position={[-0.9, 0.95, 0.2]}>
        <mesh position={[0, 0, -explodeAmt * 0.65]}>
          <torusGeometry args={[0.55, 0.11, 16, 36]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0, explodeAmt * 0.7]}>
          <torusGeometry args={[0.24, 0.08, 14, 28]} />
          <meshStandardMaterial color={sceneIndex === 1 ? '#DC2626' : '#334155'} metalness={0.8} roughness={0.3} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const ang = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(ang) * 0.39, Math.sin(ang) * 0.39, 0]}>
              <sphereGeometry args={[0.075, 12, 12]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.15} />
            </mesh>
          );
        })}
        <mesh position={[0, 0, explodeAmt * 0.3]}>
          <torusGeometry args={[0.39, 0.03, 10, 28]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* Supplier Nodes & Discovery Pulse (Scene 4 & 5) */}
      {sceneIndex >= 3 && (
        <group position={[2.2, 0.35, -0.7]}>
          <mesh>
            <boxGeometry args={[0.6, 0.5, 0.6]} />
            <meshStandardMaterial color="#FF6B35" emissive="#FF6B35" emissiveIntensity={0.4} />
          </mesh>
          <Html position={[0, 0.65, 0]} center zIndexRange={[1, 20]}>
            <span className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-orange-500/60 text-[10px] font-mono text-orange-300 whitespace-nowrap">
              Shree Sai Bearing (1.8 km)
            </span>
          </Html>
        </group>
      )}

      {/* Animated Replacement Part Courier */}
      <mesh
        ref={deliveryBoxRef}
        position={[2.6, 0.65, 0.4]}
        visible={sceneIndex === 4 || sceneIndex === 5}
      >
        <boxGeometry args={[0.32, 0.24, 0.32]} />
        <meshStandardMaterial color="#16A34A" emissive="#16A34A" emissiveIntensity={0.6} />
      </mesh>

      {/* Status Beacon */}
      <mesh position={[-1.6, 1.65, -0.6]}>
        <sphereGeometry args={[0.12, 14, 14]} />
        <meshStandardMaterial color={beaconColor} emissive={beaconColor} emissiveIntensity={2} />
      </mesh>
    </>
  );
}

export const ScrollStory3D: React.FC<{
  lowPerfMode?: boolean;
  forceFallback?: boolean;
}> = ({ lowPerfMode = false, forceFallback = false }) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [activeScene, setActiveScene] = useState(0);
  const reducedMotion = useReducedMotionPreference();
  const pageVisible = usePageVisibility();
  const inView = useInViewport(stageRef);
  const webglOk = detectWebGLSupport();

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.story-step-card');
      cards.forEach((card, idx) => {
        ScrollTrigger.create({
          trigger: card,
          start: 'top 62%',
          end: 'bottom 38%',
          onEnter: () => setActiveScene(idx),
          onEnterBack: () => setActiveScene(idx),
        });
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  const current = STORY_SCENES[activeScene];

  return (
    <section ref={sectionRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FF6B35]">
            Scroll-Driven Industrial Storytelling (GSAP ScrollTrigger)
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            From Line Stoppage to Production Restart in 6 Scenes
          </h2>
        </div>
        <div className="flex flex-wrap gap-1">
          {STORY_SCENES.map((s, idx) => (
            <button
              key={s.step}
              type="button"
              onClick={() => setActiveScene(idx)}
              className={`px-2.5 py-1 text-xs font-mono font-semibold rounded border transition-colors ${
                activeScene === idx
                  ? 'bg-[#FF6B35] border-[#FF6B35] text-white'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#FF6B35]'
              }`}
            >
              0{s.step}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Sticky 3D Stage */}
        <div ref={stageRef} className="lg:col-span-7 lg:sticky lg:top-20 space-y-2">
          {!webglOk || forceFallback ? (
            <IndustrialFallbackStage
              mode={activeScene === 2 ? 'bearing' : 'story'}
              status={
                activeScene === 1 || activeScene === 2
                  ? 'breakdown'
                  : activeScene === 3 || activeScene === 4
                    ? 'sourcing'
                    : 'running'
              }
              label={`${current.title} (Fallback Stage)`}
              heightClass="h-[320px] sm:h-[380px]"
            />
          ) : (
            <div className="relative h-[320px] sm:h-[380px] rounded-lg border border-slate-700 bg-[#0B1220] overflow-hidden">
              <WebGLErrorBoundary
                fallback={
                  <IndustrialFallbackStage
                    mode="story"
                    label="Story Stage Fallback Active"
                    heightClass="h-full"
                  />
                }
              >
                <Canvas
                  dpr={getAdaptiveDpr(lowPerfMode)}
                  frameloop={inView && pageVisible ? 'always' : 'demand'}
                  camera={{ position: [0.8, 2.6, 5.4], fov: 42 }}
                >
                  <StoryStage3D
                    sceneIndex={activeScene}
                    animated={!reducedMotion && inView && pageVisible}
                  />
                </Canvas>
              </WebGLErrorBoundary>

              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                <span
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold border ${
                    current.tone === 'red'
                      ? 'bg-red-600/90 border-red-400 text-white'
                      : current.tone === 'orange'
                        ? 'bg-orange-500/90 border-orange-300 text-white'
                        : current.tone === 'blue'
                          ? 'bg-blue-600/90 border-blue-400 text-white'
                          : 'bg-emerald-600/90 border-emerald-400 text-white'
                  }`}
                >
                  {current.badge}
                </span>
                <span className="px-2.5 py-1 rounded bg-slate-950/85 border border-slate-700 text-[11px] font-mono text-slate-200">
                  {current.lossDisplay}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Story Steps */}
        <div className="lg:col-span-5 space-y-3">
          {STORY_SCENES.map((scene, idx) => {
            const isActive = activeScene === idx;
            return (
              <button
                key={scene.step}
                type="button"
                onClick={() => setActiveScene(idx)}
                className={`story-step-card w-full text-left p-4 rounded-lg border transition-all ${
                  isActive
                    ? 'border-[#FF6B35] bg-white dark:bg-slate-900 shadow-md'
                    : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    {scene.tone === 'red' && <AlertTriangle className="w-3.5 h-3.5 text-red-600" />}
                    {scene.tone === 'green' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    {scene.tone === 'blue' && <Search className="w-3.5 h-3.5 text-blue-600" />}
                    {scene.tone === 'orange' &&
                      (scene.step === 5 ? (
                        <Truck className="w-3.5 h-3.5 text-[#FF6B35]" />
                      ) : (
                        <Cpu className="w-3.5 h-3.5 text-[#FF6B35]" />
                      ))}
                    {scene.title}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">{scene.lossDisplay}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                  {scene.subtitle}
                </p>
              </button>
            );
          })}
          {reducedMotion && (
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Reduced-motion mode active: click numbered scene buttons to step manually.
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
