import { Badge } from '@/components/ui/badge';
import { Tables } from '@/integrations/supabase/types';
import { PAYMENT_TIERS } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface SponsorCardProps {
  sponsor: Tables<'sponsors'>;
  tierRank: number;
}

const tierStyles: Record<string, string> = {
  xs: 'w-[140px] h-[140px]',
  sm: 'w-[180px] h-[180px]',
  md: 'w-[220px] h-[220px]',
  lg: 'w-[280px] h-[280px]',
  xl: 'w-[340px] h-[340px]',
};

const tierBorderStyles: Record<string, string> = {
  xs: 'border-border',
  sm: 'border-bronze/40',
  md: 'border-silver/40',
  lg: 'border-gold/40 shadow-lg',
  xl: 'border-platinum/40 shadow-xl ring-2 ring-platinum/20',
};

const tierLabels: Record<string, string> = {
  xs: 'Starter',
  sm: 'Bronze',
  md: 'Silver',
  lg: 'Gold',
  xl: 'Platinum',
};

const tierBadgeStyles: Record<string, string> = {
  xs: 'bg-secondary text-secondary-foreground',
  sm: 'bg-bronze/20 text-bronze',
  md: 'bg-silver/20 text-foreground',
  lg: 'bg-gold/20 text-accent-foreground',
  xl: 'bg-platinum/20 text-primary',
};

export const SponsorCard = ({ sponsor, tierRank }: SponsorCardProps) => {
  const tier = sponsor.payment_tier;
  const canLink = sponsor.total_paid >= 1000 && sponsor.external_link;

  const content = (
    <div
      className={cn(
        'relative rounded-lg border-2 overflow-hidden transition-all duration-300 hover:scale-[1.02] animate-fade-in',
        tierStyles[tier],
        tierBorderStyles[tier],
      )}
      style={{ animationDelay: `${tierRank * 50}ms` }}
    >
      <img
        src={sponsor.image_url}
        alt={sponsor.business_name}
        className="w-full h-full object-cover"
        loading="lazy"
        onError={(e) => {
          e.currentTarget.src = '/placeholder.svg';
        }}
      />
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-foreground/80 to-transparent p-2">
        <p className="text-primary-foreground text-xs font-medium truncate font-display">
          {sponsor.business_name}
        </p>
        <div className="flex items-center justify-between gap-1 mt-1">
          <Badge className={cn('text-[10px]', tierBadgeStyles[tier])}>
            {tierLabels[tier]}
          </Badge>
          <Badge variant="outline" className="text-[9px] px-1.5 py-0 font-bold text-primary-foreground bg-background/80 border-primary-foreground/30">
            Rank #{tierRank}
          </Badge>
        </div>
      </div>
      {tierRank <= 3 && (
        <div className="absolute top-1 right-1">
          <span className="text-lg">
            {tierRank === 1 ? '🥇' : tierRank === 2 ? '🥈' : '🥉'}
          </span>
        </div>
      )}
    </div>
  );

  if (canLink) {
    return (
      <a href={sponsor.external_link!} target="_blank" rel="noopener noreferrer nofollow">
        {content}
      </a>
    );
  }

  return content;
};
