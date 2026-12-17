import { PAYMENT_TIERS } from '@/lib/constants';
import { cn } from '@/lib/utils';

const tierColors: Record<string, string> = {
  xs: 'bg-secondary',
  sm: 'bg-bronze/20 border-bronze/40',
  md: 'bg-silver/20 border-silver/40',
  lg: 'bg-gold/20 border-gold/40',
  xl: 'bg-platinum/20 border-platinum/40',
};

export const TierLegend = () => {
  return (
    <div className="flex flex-wrap gap-3 justify-center">
      {PAYMENT_TIERS.map(tier => (
        <div
          key={tier.key}
          className={cn(
            'flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium',
            tierColors[tier.key],
          )}
        >
          <div
            className="rounded-sm border"
            style={{ width: tier.size / 10, height: tier.size / 10 }}
          />
          <span>{tier.label}</span>
          <span className="text-muted-foreground">
            ${tier.min}{tier.max === Infinity ? '+' : `-$${tier.max}`}
          </span>
        </div>
      ))}
    </div>
  );
};
