import Image from 'next/image';
import { cn } from '@/lib/cn';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizes = {
  sm: { h: 28, w: 112 },
  md: { h: 36, w: 144 },
  lg: { h: 48, w: 192 },
};

export function Logo({ className, size = 'md' }: LogoProps) {
  const s = sizes[size];

  return (
    <div className={cn('relative shrink-0', className)} style={{ height: s.h, width: s.w }}>
      <Image
        src="/images/logo.png"
        alt="ПРОСТО 585"
        fill
        className="object-contain"
        priority
        unoptimized
      />
    </div>
  );
}
