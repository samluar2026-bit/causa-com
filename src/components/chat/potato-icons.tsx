import { cn } from '@/lib/utils';

export type PotatoKind = 'search' | 'image' | 'video' | 'read' | 'web' | 'file' | 'voice' | 'think';

// Causa's potato mascot holding a prop per tool; stroke-only to match the ghostly black UI.
export function PotatoIcon({ kind, className, active }: { kind: PotatoKind; className?: string; active?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"
      className={cn('size-7 shrink-0 text-primary', active && 'potato-active', className)} aria-hidden="true">
      <path d="M14 10c5-5 15-4 18 2s3 14 0 21-14 9-19 4-6-12-5-17 2-7 6-10z" fill="currentColor" fillOpacity={0.12} />
      <circle cx="18" cy="20" r="1.4" fill="currentColor" /><circle cx="25" cy="20" r="1.4" fill="currentColor" />
      <path d="M19 26q2.5 2 5 0" />
      <circle cx="15" cy="30" r=".6" /><circle cx="27" cy="13" r=".6" />
      {kind === 'search' && <g className="potato-prop"><path d="M30 26l4 2" /><circle cx="38" cy="31" r="5" /><path d="M41.5 34.5l4 4" /></g>}
      {kind === 'image' && <g className="potato-prop"><rect x="31" y="22" width="13" height="11" rx="1.5" /><path d="M32 31l3.5-4 3 3 2-2 3 3" /><circle cx="40" cy="25.5" r="1" /></g>}
      {kind === 'video' && <g className="potato-prop"><rect x="31" y="23" width="11" height="9" rx="1.5" /><path d="M42 26l4-2v7l-4-2" /></g>}
      {kind === 'read' && <g className="potato-prop"><path d="M32 30h11l-2 9h-7z" /><path d="M34 29l1-3M38 29v-3M41 29l-1-3" /></g>}
      {kind === 'web' && <g className="potato-prop"><path d="M33 22h9v16h-9z" /><path d="M33 26l4.5-3 4.5 3" /><path d="M35 31h5" /></g>}
      {kind === 'file' && <g className="potato-prop"><path d="M32 21h8l4 4v13H32z" /><path d="M40 21v4h4M35 30h6M35 33h6" /></g>}
      {kind === 'voice' && <g className="potato-prop"><path d="M10 20a12 12 0 0 1 24 0" /><rect x="7" y="19" width="5" height="8" rx="2" /><rect x="32" y="19" width="5" height="8" rx="2" /></g>}
      {kind === 'think' && <g className="potato-prop"><circle cx="36" cy="10" r="2" /><circle cx="41" cy="6" r="3" /><circle cx="33" cy="15" r="1" /></g>}
    </svg>
  );
}
