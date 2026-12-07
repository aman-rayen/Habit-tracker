import React, { useEffect } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C8A63] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F4EA] disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary: 'bg-[#34483C] text-[#F7F4EA] hover:bg-[#293A30] shadow-xs',
        secondary: 'bg-[#E8F0E5] text-[#223027] hover:bg-[#DCE7D7]',
        peach: 'bg-[#E9BFA7] text-[#223027] hover:bg-[#DFB095]',
        outline: 'border border-[#DDD6C4] bg-[#FCFBF6] text-[#223027] hover:bg-[#F2EEE1]',
        ghost: 'text-[#44564B] hover:bg-[#EFECE0] hover:text-[#223027]',
        danger: 'bg-[#B44A3E] text-[#FCFBF6] hover:bg-[#993B31]',
      },
      size: {
        sm: 'h-9 px-3.5 text-xs',
        md: 'h-10 px-4',
        lg: 'h-11 px-5 text-sm',
        icon: 'h-10 w-10 min-h-[40px] min-w-[40px]',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = 'Button';

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl bg-[#FCFBF6] border border-[#E6E1D3] shadow-[0_1px_2px_rgba(34,48,39,0.03)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'flex h-10 w-full rounded-xl border border-[#DDD6C4] bg-white px-3.5 py-2 text-sm text-[#223027] placeholder:text-[#86938A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C8A63] focus-visible:border-[#6C8A63] disabled:opacity-50 transition-colors',
        className
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'flex min-h-[88px] w-full rounded-xl border border-[#DDD6C4] bg-white px-3.5 py-2.5 text-sm text-[#223027] placeholder:text-[#86938A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C8A63] focus-visible:border-[#6C8A63] disabled:opacity-50 transition-colors',
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'flex h-10 w-full rounded-xl border border-[#DDD6C4] bg-white px-3 py-2 text-sm text-[#223027] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C8A63] focus-visible:border-[#6C8A63] disabled:opacity-50 transition-colors',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('block text-xs font-medium text-[#44564B] mb-1.5', className)}
      {...props}
    />
  );
}

export function Switch({
  checked,
  onCheckedChange,
  ariaLabel,
  disabled,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C8A63] focus-visible:ring-offset-2 disabled:opacity-50',
        checked ? 'bg-[#34483C]' : 'bg-[#D6CFC0]'
      )}
    >
      <span
        className={cn(
          'pointer-events-none block h-5 w-5 rounded-full bg-[#FCFBF6] shadow-sm transition-transform duration-200',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </button>
  );
}

export function ProgressBar({
  value,
  className,
  barClassName,
  ariaLabel,
}: {
  value: number;
  className?: string;
  barClassName?: string;
  ariaLabel?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-[#EAE5D7]', className)}
    >
      <div
        className={cn('h-full rounded-full bg-[#6C8A63] transition-all duration-300', barClassName)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#223027]/40 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'w-full rounded-t-3xl sm:rounded-2xl bg-[#FCFBF6] border border-[#E4DFCF] shadow-xl max-h-[90vh] flex flex-col overflow-hidden',
          maxWidthClass
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#ECE7DA]">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold text-[#223027] font-display">
              {title}
            </h2>
            {description && <p className="text-xs text-[#5C6B61] mt-0.5">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-[#5C6B61] hover:bg-[#EFECE0] hover:text-[#223027] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-[#D8D1BE] bg-[#FCFBF6]/70">
      <div className="h-12 w-12 rounded-2xl bg-[#E8F0E5] text-[#34483C] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#223027] font-display">{title}</h3>
      <p className="text-sm text-[#5C6B61] max-w-md mt-1.5 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} className="mt-5">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
