import Image from 'next/image';
import { cn } from '@/lib/utils';

/**
 * Teremil logo mark.
 * `chip` is kept for existing call sites but no longer adds a frame — the logo
 * is rendered large and clean on its own.
 */
export function Logo({
  size = 48,
  className,
  chip: _chip = false,
}: {
  size?: number;
  className?: string;
  chip?: boolean;
}) {
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center', className)}>
      <Image
        src="/logo.png"
        alt="Teremil Subdivision logo"
        width={size}
        height={size}
        unoptimized
        priority
        className="h-auto w-auto object-contain"
        style={{ width: size, height: size }}
      />
    </span>
  );
}

/** Logo + wordmark lockup. */
export function Brand({
  size = 48,
  chip = false,
  subtitle = 'Teremil Subdivision',
  className,
  textClassName,
}: {
  size?: number;
  chip?: boolean;
  subtitle?: string;
  className?: string;
  textClassName?: string;
}) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <Logo size={size} chip={chip} />
      <div className="leading-tight">
        <p className={cn('font-bold tracking-tight', textClassName)}>TAA-App</p>
        <p className={cn('text-xs', textClassName ? `${textClassName} opacity-80` : 'text-slate-500')}>
          {subtitle}
        </p>
      </div>
    </div>
  );
}
