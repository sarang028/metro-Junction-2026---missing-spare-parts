import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Cpu, Layers } from 'lucide-react';

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

export class WebGLErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Handled cleanly via fallback UI
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface IndustrialFallbackStageProps {
  mode: 'factory' | 'bearing' | 'network' | 'story' | 'twin';
  status?: 'running' | 'breakdown' | 'sourcing' | 'restarted';
  label?: string;
  heightClass?: string;
}

export const IndustrialFallbackStage: React.FC<IndustrialFallbackStageProps> = ({
  mode,
  status = 'running',
  label,
  heightClass = 'h-72',
}) => {
  const statusColor =
    status === 'breakdown'
      ? '#DC2626'
      : status === 'sourcing'
        ? '#F59E0B'
        : '#16A34A';

  return (
    <div
      className={`relative w-full ${heightClass} rounded-lg border border-slate-700/70 bg-[#0B1220] text-slate-200 overflow-hidden flex items-center justify-center p-4`}
    >
      {/* Subtle Blueprint Technical Grid */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md space-y-3">
        {/* Stylized SVG Fallback Visual */}
        <svg viewBox="0 0 220 110" className="w-56 h-28 drop-shadow">
          <rect
            x="14"
            y="64"
            width="192"
            height="20"
            rx="4"
            fill="#1E293B"
            stroke="#475569"
            strokeWidth="2"
          />
          {mode === 'bearing' ? (
            <g>
              <circle cx="110" cy="48" r="34" fill="none" stroke="#94A3B8" strokeWidth="7" />
              <circle cx="110" cy="48" r="16" fill="none" stroke="#FF6B35" strokeWidth="6" />
              <circle cx="110" cy="23" r="4" fill="#E2E8F0" />
              <circle cx="110" cy="73" r="4" fill="#E2E8F0" />
              <circle cx="85" cy="48" r="4" fill="#E2E8F0" />
              <circle cx="135" cy="48" r="4" fill="#E2E8F0" />
            </g>
          ) : (
            <g>
              <rect x="44" y="42" width="32" height="22" rx="3" fill="#FF6B35" />
              <path
                d="M60 42 L84 18 L120 30"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect x="136" y="24" width="54" height="40" rx="4" fill="#334155" stroke="#64748B" strokeWidth="2" />
              <circle cx="163" cy="44" r="12" fill="none" stroke="#94A3B8" strokeWidth="4" />
              <circle cx="180" cy="31" r="4" fill={statusColor} />
            </g>
          )}
        </svg>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900/90 border border-slate-700 text-[11px] font-mono text-slate-300">
          <Cpu className="w-3.5 h-3.5 text-[#FF6B35]" />
          <span>{label || 'SVG / CSS Fallback Stage (Low-Perf or No-WebGL Mode)'}</span>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <Layers className="w-3.5 h-3.5" />
          <span>Full procurement, matching, and order workflows remain 100% active.</span>
        </div>
      </div>
    </div>
  );
};
