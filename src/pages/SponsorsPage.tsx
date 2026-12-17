import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { SponsorCard } from '@/components/SponsorCard';
import { CountryFilter } from '@/components/CountryFilter';
import { TierLegend } from '@/components/TierLegend';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/useAuth';
import { Link } from 'react-router-dom';
import { Crown, Plus, Info } from 'lucide-react';
import { PAYMENT_TIERS } from '@/lib/constants';

const PAGE_SIZE = 24;

interface SponsorWithTierRank extends Tables<'sponsors'> {
  tierRank: number;
}

const SponsorsPage = () => {
  const { user } = useAuth();
  const [allSponsors, setAllSponsors] = useState<Tables<'sponsors'>[]>([]);
  const [country, setCountry] = useState('auto');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Calculate tier-based ranks and sort sponsors
  const rankedSponsors = useMemo(() => {
    if (allSponsors.length === 0) return [];

    // Group sponsors by tier
    const tierGroups: Record<string, Tables<'sponsors'>[]> = {};
    allSponsors.forEach(sponsor => {
      const tier = sponsor.payment_tier;
      if (!tierGroups[tier]) {
        tierGroups[tier] = [];
      }
      tierGroups[tier].push(sponsor);
    });

    // Sort within each tier by amount (descending) and assign tier ranks
    const rankedByTier: SponsorWithTierRank[] = [];
    
    // Process tiers in priority order (highest first)
    const sortedTiers = [...PAYMENT_TIERS].sort((a, b) => b.priority - a.priority);
    
    for (const tier of sortedTiers) {
      const tierSponsors = tierGroups[tier.key] || [];
      // Sort by amount descending within tier
      tierSponsors.sort((a, b) => Number(b.total_paid) - Number(a.total_paid));
      
      // Assign tier ranks (rank 1 is highest amount in tier)
      tierSponsors.forEach((sponsor, index) => {
        rankedByTier.push({
          ...sponsor,
          tierRank: index + 1,
        });
      });
    }

    return rankedByTier;
  }, [allSponsors]);

  // Paginate the ranked sponsors
  const displayedSponsors = useMemo(() => {
    return rankedSponsors.slice(0, (page + 1) * PAGE_SIZE);
  }, [rankedSponsors, page]);

  const hasMore = rankedSponsors.length > displayedSponsors.length;

  const fetchSponsors = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('sponsors')
      .select('*')
      .eq('status', 'active');

    if (country === 'global') {
      query = query.eq('target_country', 'global');
    } else if (country !== 'auto') {
      query = query.eq('target_country', country);
    }
    // For 'auto', show all sponsors regardless of target_country

    // Fetch all active sponsors to calculate tier ranks properly
    const { data, error } = await query;
    if (!error && data) {
      setAllSponsors(data);
      setPage(0); // Reset to first page when filters change
    }
    setLoading(false);
  }, [country]);

  useEffect(() => {
    fetchSponsors();
  }, [fetchSponsors]);

  // Infinite scroll
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !loading) {
        setPage(p => p + 1);
      }
    });
    if (loadMoreRef.current) observerRef.current.observe(loadMoreRef.current);
    return () => observerRef.current?.disconnect();
  }, [hasMore, loading, displayedSponsors.length]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Crown className="h-6 w-6 text-primary" />
            <span className="font-display text-xl font-bold text-foreground">SponsorHub</span>
          </Link>
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <Link to="/dashboard">
                  <Button variant="outline" size="sm">Dashboard</Button>
                </Link>
                <Link to="/dashboard/new">
                  <Button size="sm" className="gap-1">
                    <Plus className="h-4 w-4" /> Become a Sponsor
                  </Button>
                </Link>
              </>
            ) : (
              <Link to="/auth">
                <Button size="sm">Sign In to Sponsor</Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="container mx-auto px-4 py-10 text-center">
        <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-3">
          Our Sponsors
        </h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-6">
          Featured businesses ranked by tier and amount within each tier. Higher payments 
          within the same tier get better ranks. Each tier is displayed with its own ranking system.
        </p>
        <TierLegend />
      </section>

      <Separator />

      {/* Filters */}
      <div className="container mx-auto px-4 py-4 flex items-center justify-between flex-wrap gap-4">
        <CountryFilter value={country} onChange={setCountry} />
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Info className="h-3 w-3" />
          Rankings are by tier and amount within each tier
        </div>
      </div>

      {/* Sponsor Grid */}
      <main className="container mx-auto px-4 pb-16">
        {displayedSponsors.length === 0 && !loading ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-lg">No sponsors in this region yet.</p>
            <Link to="/dashboard/new">
              <Button className="mt-4">Be the First Sponsor</Button>
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap gap-4 justify-center items-end">
            {displayedSponsors.map((sponsor) => (
              <SponsorCard key={sponsor.id} sponsor={sponsor} tierRank={sponsor.tierRank} />
            ))}
          </div>
        )}

        {/* Infinite scroll sentinel */}
        <div ref={loadMoreRef} className="h-10" />
        {loading && (
          <div className="flex justify-center py-8">
            <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </main>
    </div>
  );
};

export default SponsorsPage;
