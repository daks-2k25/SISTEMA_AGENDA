import * as React from 'react';
import { cn } from '@/lib/utils';

export const inputClass =
  'flex min-h-12 w-full rounded-2xl border border-edge bg-white/75 px-4 py-3 text-base text-foreground shadow-[inset_0_1px_2px_rgba(35,26,23,0.06)] placeholder:text-muted-foreground/70 focus:border-primary focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:opacity-50';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(inputClass, className)} {...props} />,
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(inputClass, 'min-h-24 resize-none leading-snug', className)} {...props} />
  ),
);
Textarea.displayName = 'Textarea';

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('block space-y-1.5', className)}>
      <span className="block pl-1 text-[15px] font-semibold text-foreground">{label}</span>
      {children}
      {hint ? <span className="block text-sm text-muted-foreground">{hint}</span> : null}
    </label>
  );
}
