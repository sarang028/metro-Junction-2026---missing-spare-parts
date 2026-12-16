import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  CompatibilityStatus,
  InventoryFreshness,
  OrderWorkflowStatus,
  UrgencyLevel,
} from '../types/partbridge';

export const UrgencyBadge: React.FC<{ urgency: UrgencyLevel }> = ({ urgency }) => {
  const styles: Record<UrgencyLevel, string> = {
    Critical:
      'bg-red-600/15 text-red-700 dark:text-red-400 border-red-600/30 ring-1 ring-red-500/20',
    High: 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30',
    Normal: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded border ${styles[urgency]}`}
    >
      {urgency === 'Critical' && (
        <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
      )}
      {urgency}
    </span>
  );
};

export const FreshnessBadge: React.FC<{ status: InventoryFreshness }> = ({ status }) => {
  const cfg: Record<InventoryFreshness, { cls: string; icon: React.ReactNode }> = {
    'Recently confirmed': {
      cls: 'bg-emerald-600/12 text-emerald-700 dark:text-emerald-400 border-emerald-600/25',
      icon: <CheckCircle2 className="w-3 h-3" />,
    },
    'Confirmation required': {
      cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
      icon: <Clock className="w-3 h-3" />,
    },
    Outdated: {
      cls: 'bg-red-600/12 text-red-700 dark:text-red-400 border-red-600/25',
      icon: <AlertTriangle className="w-3 h-3" />,
    },
    'Out of stock': {
      cls: 'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30',
      icon: <XCircle className="w-3 h-3" />,
    },
  };
  const { cls, icon } = cfg[status];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border ${cls}`}>
      {icon}
      {status}
    </span>
  );
};

export const CompatibilityBadge: React.FC<{ status: CompatibilityStatus }> = ({ status }) => {
  const map: Record<CompatibilityStatus, { cls: string; icon: React.ReactNode }> = {
    'Exact specification match': {
      cls: 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border-emerald-600/30',
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
    },
    'Potential alternative — verification required': {
      cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
      icon: <ShieldAlert className="w-3.5 h-3.5" />,
    },
    'Insufficient information': {
      cls: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
    Incompatible: {
      cls: 'bg-red-600/15 text-red-700 dark:text-red-400 border-red-600/30',
      icon: <XCircle className="w-3.5 h-3.5" />,
    },
  };
  const { cls, icon } = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded border ${cls}`}>
      {icon}
      {status}
    </span>
  );
};

export const WorkflowStatusBadge: React.FC<{ status: OrderWorkflowStatus }> = ({ status }) => {
  const isDone = status === 'Production Restarted' || status === 'Delivered';
  const isActive = status === 'Dispatched' || status === 'Order Accepted';
  const cls = isDone
    ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border-emerald-600/30'
    : isActive
      ? 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30'
      : 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded border ${cls}`}>
      {status}
    </span>
  );
};
