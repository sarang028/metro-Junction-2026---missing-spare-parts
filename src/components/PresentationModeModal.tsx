import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { usePartBridge } from '../context/PartBridgeContext';

const SparePartViewer3D = lazy(() =>
  import('./three/SparePartViewer3D').then((m) => ({ default: m.SparePartViewer3D }))
);
const HeroFactory3D = lazy(() =>
  import('./three/HeroFactory3D').then((m) => ({ default: m.HeroFactory3D }))
);

interface PresentationSlide {
  step: number;
  title: string;
  caption: string;
  metricLabel: string;
  metricValue: string;
  tone: 'green' | 'red' | 'orange' | 'blue';
  visual: 'factory' | 'bearing';
}

const PRESENTATION_SLIDES: PresentationSlide[] = [
  {
    step: 1,
    title: '1. Factory Operating Normally',
    caption: 'Vidarbha Precision Gears (Hingna MIDC) runs CNC Mill Line 01 at full shift capacity.',
    metricLabel: 'Line Status',
    metricValue: 'NOMINAL · 100%',
    tone: 'green',
    visual: 'factory',
  },
  {
    step: 2,
    title: '2. Sudden Machine Breakdown',
    caption: 'Spindle bearing fails unexpectedly during production batch. Conveyor and arm halt immediately.',
    metricLabel: 'Line Status',
    metricValue: 'STOPPED',
    tone: 'red',
    visual: 'factory',
  },
  {
    step: 3,
    title: '3. Financial Loss Begins',
    caption: 'Idle machine, operators, and delayed shipments accrue ₹20,000 every hour of downtime.',
    metricLabel: 'Hourly Downtime Cost',
    metricValue: '₹20,000 / hr',
    tone: 'red',
    visual: 'factory',
  },
  {
    step: 4,
    title: '4. Spare Part Identified',
    caption: 'OCR + specification match identifies SKF 6205-2RSH Deep Groove Ball Bearing (25 × 52 × 15 mm).',
    metricLabel: 'Target Component',
    metricValue: 'SKF 6205-2RSH',
    tone: 'orange',
    visual: 'bearing',
  },
  {
    step: 5,
    title: '5. Emergency Request Broadcast',
    caption: 'Critical RFQ broadcasts simultaneously to 8 nearby dealers, warehouses, and repair shops.',
    metricLabel: 'Network Reach',
    metricValue: '8 Nearby Suppliers',
    tone: 'blue',
    visual: 'factory',
  },
  {
    step: 6,
    title: '6. Nearby Supplier Confirms Availability',
    caption: 'Shree Sai Bearing & Mill Stores (1.8 km away) confirms 14 units in shelf stock at ₹485/unit.',
    metricLabel: 'Confirmed ETA',
    metricValue: '25 Minutes',
    tone: 'orange',
    visual: 'bearing',
  },
  {
    step: 7,
    title: '7. Replacement Dispatched',
    caption: 'Factory accepts quote and supplier dispatches part via hyperlocal Hingna MIDC runner.',
    metricLabel: 'Order Status',
    metricValue: 'DISPATCHED',
    tone: 'orange',
    visual: 'factory',
  },
  {
    step: 8,
    title: '8. Replacement Delivered',
    caption: 'Bearing arrives at factory maintenance gate within 25 minutes and passes incoming fit check.',
    metricLabel: 'Gate Verification',
    metricValue: 'DELIVERED',
    tone: 'blue',
    visual: 'bearing',
  },
  {
    step: 9,
    title: '9. Machine Restarted',
    caption: 'Maintenance engineer installs replacement bearing and confirms production line restart.',
    metricLabel: 'Line Status',
    metricValue: 'RESTARTED',
    tone: 'green',
    visual: 'factory',
  },
  {
    step: 10,
    title: '10. Estimated Downtime Savings Displayed',
    caption: '1 hour total recovery vs 12 hours traditional sourcing = 11 hours downtime avoided (illustrative).',
    metricLabel: 'Est. Savings (Demo)',
    metricValue: '₹2,20,000',
    tone: 'green',
    visual: 'factory',
  },
];

export const PresentationModeModal: React.FC = () => {
  const { presentationOpen, setPresentationOpen, lowPerfMode, forceWebglFallback } =
    usePartBridge();
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  const slide = PRESENTATION_SLIDES[idx];

  useEffect(() => {
    if (!presentationOpen || !playing) return;
    // 7 seconds per slide -> 70s total (< 90s requirement)
    const timer = setInterval(() => {
      setIdx((prev) => (prev < PRESENTATION_SLIDES.length - 1 ? prev + 1 : prev));
    }, 7000);
    return () => clearInterval(timer);
  }, [presentationOpen, playing]);

  useEffect(() => {
    if (!presentationOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPresentationOpen(false);
      } else if (e.key === 'ArrowRight') {
        setIdx((p) => Math.min(PRESENTATION_SLIDES.length - 1, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setIdx((p) => Math.max(0, p - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 'r') {
        setIdx(0);
        setPlaying(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presentationOpen, setPresentationOpen]);

  if (!presentationOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] bg-[#050A14] text-white flex flex-col justify-between p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Cinematic Presentation Mode"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded bg-[#FF6B35] text-white text-xs font-bold uppercase tracking-wider">
            Cinematic Presentation Mode
          </span>
          <span className="text-xs font-mono text-slate-400">
            Slide {slide.step} / {PRESENTATION_SLIDES.length} · ~70s Sequence
          </span>
          <span className="hidden md:inline px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[11px] text-slate-300">
            Scripted Demonstration (Separate from Live User Requests)
          </span>
        </div>

        <button
          onClick={() => setPresentationOpen(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-slate-700 hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
          Exit Fullscreen (Esc)
        </button>
      </div>

      {/* Main Visual Stage */}
      <div className="my-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center max-w-6xl mx-auto w-full">
        <div className="lg:col-span-7">
          <Suspense
            fallback={
              <div className="h-[380px] rounded-xl bg-slate-900 animate-pulse border border-slate-800" />
            }
          >
            {slide.visual === 'bearing' ? (
              <SparePartViewer3D
                kind="bearing"
                title="SKF 6205-2RSH"
                lowPerfMode={lowPerfMode}
                forceFallback={forceWebglFallback}
                heightClass="h-[360px] sm:h-[420px]"
              />
            ) : (
              <HeroFactory3D lowPerfMode={lowPerfMode} forceFallback={forceWebglFallback} />
            )}
          </Suspense>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded border border-slate-700 bg-slate-900 text-xs font-mono">
            <Maximize2 className="w-3.5 h-3.5 text-[#FF6B35]" />
            <span>Step {slide.step} of 10</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{slide.title}</h2>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{slide.caption}</p>

          <div
            className={`rounded-lg border p-4 ${
              slide.tone === 'red'
                ? 'border-red-500/50 bg-red-600/10'
                : slide.tone === 'orange'
                  ? 'border-orange-500/50 bg-orange-500/10'
                  : slide.tone === 'blue'
                    ? 'border-blue-500/50 bg-blue-500/10'
                    : 'border-emerald-500/50 bg-emerald-500/10'
            }`}
          >
            <div className="text-xs uppercase tracking-wider text-slate-400">
              {slide.metricLabel}
            </div>
            <div className="text-2xl font-mono font-bold mt-1">{slide.metricValue}</div>
          </div>

          {/* Progress Dots */}
          <div className="flex items-center gap-1.5 pt-2">
            {PRESENTATION_SLIDES.map((s, i) => (
              <button
                key={s.step}
                onClick={() => setIdx(i)}
                aria-label={`Jump to slide ${s.step}`}
                className={`h-2 rounded-full transition-all ${
                  i === idx ? 'w-8 bg-[#FF6B35]' : 'w-2.5 bg-slate-700 hover:bg-slate-500'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
        <div className="text-[11px] text-slate-400 font-mono">
          Keyboard: Space (Play/Pause) · ← / → (Prev/Next) · R (Restart) · Esc (Exit)
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setIdx(0);
              setPlaying(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-slate-700 hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart
          </button>
          <button
            onClick={() => setIdx((p) => Math.max(0, p - 1))}
            disabled={idx === 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded border border-slate-700 hover:bg-slate-800 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          <button
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded bg-[#FF6B35] hover:bg-[#e55a27] text-white"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            onClick={() => setIdx((p) => Math.min(PRESENTATION_SLIDES.length - 1, p + 1))}
            disabled={idx === PRESENTATION_SLIDES.length - 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded border border-slate-700 hover:bg-slate-800 disabled:opacity-40"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
