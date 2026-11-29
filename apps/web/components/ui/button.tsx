import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold tracking-[-0.01em] transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        // Pílula escura (o botão preto da referência, em marrom bem escuro)
        primary:
          'bg-gradient-to-b from-ink-2 to-ink text-ink-foreground shadow-[0_10px_22px_-10px_rgba(35,26,23,0.8),inset_0_1px_0_rgba(255,255,255,0.12)]',
        rose: 'bg-primary text-primary-foreground shadow-[0_10px_22px_-10px_rgba(214,69,122,0.8)] hover:bg-primary-hover',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary-hover',
        soft: 'bg-primary-soft text-primary hover:bg-primary-soft/80',
        brown: 'bg-secondary-soft text-secondary hover:bg-secondary-soft/80',
        // Pílula clara "de vidro"
        outline: 'glass text-foreground',
        ghost: 'text-foreground hover:bg-black/5',
        success: 'bg-success text-white hover:bg-success/90',
        danger: 'bg-danger-soft text-danger hover:bg-danger-soft/80',
      },
      size: {
        sm: 'min-h-11 px-4 text-[15px] [&_svg]:size-4',
        md: 'min-h-12 px-5 text-base [&_svg]:size-5',
        lg: 'min-h-14 px-6 text-lg [&_svg]:size-6',
        icon: 'size-12 [&_svg]:size-5',
      },
      block: { true: 'w-full' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, block, loading, children, disabled, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size, block }), className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      ) : null}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';

/** Link com cara de botão (para WhatsApp/Maps etc.) */
export function LinkButton({
  className,
  variant,
  size,
  block,
  disabled,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & VariantProps<typeof buttonVariants> & { disabled?: boolean }) {
  if (disabled) {
    return (
      <span
        aria-disabled
        className={cn(buttonVariants({ variant, size, block }), 'pointer-events-none opacity-40', className)}
      >
        {props.children}
      </span>
    );
  }
  return <a className={cn(buttonVariants({ variant, size, block }), className)} {...props} />;
}
