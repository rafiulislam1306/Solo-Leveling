import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export type GlowTone = 'cyan' | 'gold' | 'green' | 'red' | 'gray' | 'none';

const CARD_TONE_CLASSES: Record<GlowTone, string> = {
  cyan: 'rpg-panel rpg-panel-cyan',
  gold: 'rpg-panel rpg-panel-gold',
  green: 'rpg-panel rpg-panel-green',
  red: 'rpg-panel rpg-panel-red',
  gray: 'rpg-panel',
  none: 'rpg-panel',
};

const BUTTON_TONE_CLASSES: Record<GlowTone, string> = {
  cyan: 'border-[#22D3EE]/40 bg-[#132635] text-[#67E8F9] hover:bg-[#193549] hover:border-[#22D3EE]/70 hover:text-white shadow-[inset_0_1px_0_rgba(165,243,252,0.14)]',
  gold: 'border-[#EAB308]/40 bg-[#272011] text-[#FDE047] hover:bg-[#352B15] hover:border-[#EAB308]/70 hover:text-white shadow-[inset_0_1px_0_rgba(254,240,138,0.14)]',
  green: 'border-[#10B981]/40 bg-[#112822] text-[#6EE7B7] hover:bg-[#17372E] hover:border-[#10B981]/70 hover:text-white shadow-[inset_0_1px_0_rgba(167,243,208,0.14)]',
  red: 'border-[#EF4444]/45 bg-[#2A1318] text-[#FCA5A5] hover:bg-[#3A1820] hover:border-[#EF4444]/75 hover:text-white shadow-[inset_0_1px_0_rgba(254,202,202,0.14)]',
  gray: 'border-[#546B82]/35 bg-[#16202B] text-[#CBD5E1] hover:bg-[#1E2B39] hover:border-[#718DA8]/55 hover:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
  none: 'border-transparent bg-transparent text-[#9FB0C2] hover:bg-white/[0.05] hover:text-white',
};

const SOLID_BUTTON_CLASSES: Partial<Record<GlowTone, string>> = {
  cyan: 'border-[#67E8F9]/80 bg-gradient-to-b from-[#22D3EE] to-[#0891B2] text-[#041118] hover:brightness-110 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_rgba(34,211,238,0.24)]',
  gold: 'border-[#FDE047]/80 bg-gradient-to-b from-[#EAB308] to-[#B45309] text-[#140B02] hover:brightness-110 shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_8px_20px_rgba(234,179,8,0.22)]',
  green: 'border-[#6EE7B7]/75 bg-gradient-to-b from-[#10B981] to-[#047857] text-[#03150F] hover:brightness-110 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_20px_rgba(16,185,129,0.22)]',
  red: 'border-[#FCA5A5]/65 bg-gradient-to-b from-[#DC2626] to-[#991B1B] text-white hover:brightness-110 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_20px_rgba(239,68,68,0.28)]',
};

const DIVIDER_TONE_CLASSES: Record<GlowTone, string> = {
  cyan: 'bg-gradient-to-r from-transparent via-[#22D3EE]/35 to-transparent',
  gold: 'bg-gradient-to-r from-transparent via-[#EAB308]/35 to-transparent',
  green: 'bg-gradient-to-r from-transparent via-[#10B981]/35 to-transparent',
  red: 'bg-gradient-to-r from-transparent via-[#EF4444]/40 to-transparent',
  gray: 'bg-gradient-to-r from-transparent via-[#647B92]/30 to-transparent',
  none: 'bg-white/[0.06]',
};

export interface SystemCardProps {
  glowTone?: GlowTone;
  className?: string;
  children: React.ReactNode;
}

export function SystemCard({ glowTone = 'cyan', className = '', children }: SystemCardProps) {
  return (
    <section
      className={`rounded-xl p-5 backdrop-blur-md transition-colors duration-200 ${CARD_TONE_CLASSES[glowTone]} ${className}`}
    >
      {children}
    </section>
  );
}

export interface SystemProgressBarProps {
  progress: number;
  barTone?: 'cyan' | 'green' | 'gold' | 'red';
  label?: string;
  heightClass?: string;
}

export function SystemProgressBar({
  progress,
  barTone = 'cyan',
  label = 'Progress',
  heightClass = 'h-2',
}: SystemProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const percent = Math.round(clamped * 100);
  const fillClass =
    barTone === 'green'
      ? 'rpg-emerald-fill'
      : barTone === 'gold'
        ? 'rpg-gold-fill'
        : barTone === 'red'
          ? 'rpg-crimson-fill'
          : 'rpg-mana-fill';

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`${heightClass} w-full overflow-hidden rounded-full border border-[#476078]/40 bg-[#080E16] p-[1px]`}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${fillClass}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

export function OctagonalLevelBadge({
  level,
  size = 76,
}: {
  level: number;
  size?: number;
}) {
  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`Level ${level}`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_4px_14px_rgba(34,211,238,0.28)]" aria-hidden="true">
        <polygon
          points="30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30"
          fill="#101B27"
          stroke="#487996"
          strokeWidth="3.5"
        />
        <polygon
          points="33,10 67,10 90,33 90,67 67,90 33,90 10,67 10,33"
          fill="url(#lvlGrad)"
          stroke="#22D3EE"
          strokeOpacity="0.6"
          strokeWidth="1.8"
        />
        <defs>
          <linearGradient id="lvlGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1B3246" />
            <stop offset="100%" stopColor="#0C1722" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[9px] font-semibold tracking-widest text-[#67E8F9]">LVL</span>
        <span className="tabular-num font-display text-2xl font-bold leading-none text-white">
          {level}
        </span>
      </div>
    </div>
  );
}

export interface CircularProgressRingProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  tone?: 'cyan' | 'gold' | 'green' | 'red';
  children?: React.ReactNode;
}

export function CircularProgressRing({
  progress,
  size = 112,
  strokeWidth = 7,
  tone = 'cyan',
  children,
}: CircularProgressRingProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);

  const strokeColor =
    tone === 'gold'
      ? '#EAB308'
      : tone === 'green'
        ? '#10B981'
        : tone === 'red'
          ? '#EF4444'
          : '#22D3EE';

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(116,145,172,0.22)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

export interface SystemButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  glowTone?: GlowTone;
  variant?: 'subtle' | 'solid';
}

export function SystemButton({
  glowTone = 'cyan',
  variant = 'subtle',
  disabled = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: SystemButtonProps) {
  const activeStyle =
    variant === 'solid' && SOLID_BUTTON_CLASSES[glowTone]
      ? SOLID_BUTTON_CLASSES[glowTone]
      : BUTTON_TONE_CLASSES[glowTone];

  const toneClass = disabled
    ? 'border-white/[0.08] bg-[#101720] text-[#677B8E] opacity-60 cursor-not-allowed shadow-none'
    : `${activeStyle} cursor-pointer active:scale-[0.98]`;

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-4 py-2 text-xs font-semibold tracking-wide transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE] ${toneClass} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function SystemDivider({
  glowTone = 'gray',
  className = '',
}: {
  glowTone?: GlowTone;
  className?: string;
}) {
  return (
    <div
      className={`h-px w-full ${DIVIDER_TONE_CLASSES[glowTone]} ${className}`}
      aria-hidden="true"
    />
  );
}

export function SystemHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-1">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-wide text-[#F0F7FF] sm:text-[28px]">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-[#9FB0C2]">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </header>
  );
}

export interface SystemDialogProps {
  title: string;
  subtitle?: string;
  onDismiss: () => void;
  children: React.ReactNode;
}

export function SystemDialog({ title, subtitle, onDismiss, children }: SystemDialogProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onDismiss]);

  const titleId = `dialog-title-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070C]/82 p-4 backdrop-blur-md"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onDismiss();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="rpg-panel rpg-panel-cyan max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="font-display text-lg font-bold tracking-wide text-white">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#9FB0C2]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#9FB0C2] transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="my-4">
          <SystemDivider glowTone="cyan" />
        </div>
        {children}
      </div>
    </div>
  );
}
