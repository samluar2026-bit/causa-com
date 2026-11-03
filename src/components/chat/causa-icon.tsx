import { Ghost } from 'lucide-react';
import { cn } from '@/lib/utils';

export function CausaIcon({ className }: { className?: string }) {
  return <Ghost aria-label="Causa" strokeWidth={1.4} className={cn('text-primary', className)} />;
}

export function CausaIdentity() {
  return <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><CausaIcon className="size-6" /><span>Causa</span></div>;
}