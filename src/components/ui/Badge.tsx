import { cn } from '@/lib/cn';
import type { ConditionGrade } from '@/types/product';

type BadgeVariant = 'default' | 'red' | 'green' | 'yellow' | 'orange' | 'outline';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-background-secondary text-foreground-muted',
  red: 'bg-brand-red/10 text-brand-red',
  green: 'bg-grade-excellent/10 text-grade-excellent',
  yellow: 'bg-grade-good/10 text-grade-good',
  orange: 'bg-grade-fair/10 text-grade-fair',
  outline: 'border border-border text-foreground-muted',
};

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-md whitespace-nowrap',
        variantStyles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

const gradeVariant: Record<ConditionGrade, BadgeVariant> = {
  excellent: 'green',
  good: 'yellow',
  fair: 'orange',
};

const gradeLabel: Record<ConditionGrade, string> = {
  excellent: 'Отличное',
  good: 'Хорошее',
  fair: 'Удовлетворительное',
};

const gradeStars: Record<ConditionGrade, string> = {
  excellent: '★★★★★',
  good: '★★★★☆',
  fair: '★★★☆☆',
};

export function GradeBadge({ grade, className }: { grade: ConditionGrade; className?: string }) {
  return (
    <Badge variant={gradeVariant[grade]} className={className}>
      <span>{gradeStars[grade]}</span>
      {gradeLabel[grade]}
    </Badge>
  );
}
