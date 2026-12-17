import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Link, useNavigate } from 'react-router-dom';
import { Crown, Plus, Copy, DollarSign, Users, BarChart3, LogOut } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { PAYMENT_TIERS, MIN_CASHOUT } from '@/lib/constants';
import { cn } from '@/lib/utils';
import PayoutRequestForm from '@/components/PayoutRequestForm';

const statusColors: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  rejected: 'bg-destructive/20 text-destructive',
  expired: 'bg-muted text-muted-foreground',
  archived: 'bg-secondary text-secondary-foreground',
};

const DashboardPage = () => {
  const { user, profile, signOut, loading } = useAuth();
  const [sponsors, setSponsors] = useState<Tables<'sponsors'>[]>([]);
  const [commissions, setCommissions] = useState<Tables<'affiliate_commissions'>[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const [sponsorRes, commissionRes] = await Promise.all([
        supabase.from('sponsors').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        profile ? supabase.from('affiliate_commissions').select('*').eq('beneficiary_id', profile.id).order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
      ]);
      if (sponsorRes.data) setSponsors(sponsorRes.data);
      if (commissionRes.data) setCommissions(commissionRes.data as Tables<'affiliate_commissions'>[]);
    };
    fetchData();
  }, [user, profile]);

  const copyReferralLink = () => {
    if (profile?.referral_code) {
      navigator.clipboard.writeText(`${window.location.origin}/auth?ref=${profile.referral_code}`);
      toast({ title: 'Copied!', description: 'Referral link copied to clipboard' });
    }
  };

  const totalEarnings = commissions.reduce((sum, c) => sum + Number(c.amount), 0);
  const availableBalance = commissions
    .filter(c => c.status === 'available')
    .reduce((sum, c) => sum + Number(c.amount), 0);

  if (loading || !user) return null;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Crown className="h-6 w-6 text-primary" />
            <span className="font-display text-xl font-bold">SponsorHub</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/sponsors"><Button variant="ghost" size="sm">View Sponsors</Button></Link>

            <Button variant="outline" size="sm" onClick={signOut} className="gap-1">
              <LogOut className="h-4 w-4" /> Sign Out
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <h1 className="font-display text-3xl font-bold mb-6">Dashboard</h1>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <BarChart3 className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Active Slots</p>
                  <p className="text-2xl font-bold">{sponsors.filter(s => s.status === 'active').length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <DollarSign className="h-8 w-8 text-gold" />
                <div>
                  <p className="text-sm text-muted-foreground">Total Earnings</p>
                  <p className="text-2xl font-bold">${totalEarnings.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Users className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Available Balance</p>
                  <p className="text-2xl font-bold">${availableBalance.toFixed(2)}</p>
                  {availableBalance < MIN_CASHOUT && (
                    <p className="text-xs text-muted-foreground">Min ${MIN_CASHOUT} to cash out</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Referral */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-lg">Affiliate Program</CardTitle>
            <CardDescription>
              Earn 10% on Level 1 referrals and 1% on Levels 2-10. Share your link:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-muted px-3 py-2 rounded text-sm truncate">
                {window.location.origin}/auth?ref={profile?.referral_code}
              </code>
              <Button variant="outline" size="sm" onClick={copyReferralLink} className="gap-1">
                <Copy className="h-4 w-4" /> Copy
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Sponsor Slots */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold">Your Sponsor Slots</h2>
          <Link to="/dashboard/new">
            <Button size="sm" className="gap-1">
              <Plus className="h-4 w-4" /> New Slot
            </Button>
          </Link>
        </div>

        {sponsors.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center">
              <p className="text-muted-foreground mb-4">You don't have any sponsor slots yet.</p>
              <Link to="/dashboard/new">
                <Button>Create Your First Slot</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {sponsors.map(sponsor => (
              <Card key={sponsor.id}>
                <CardContent className="py-4 flex items-center gap-4">
                  <img src={sponsor.image_url} alt={sponsor.business_name} className="w-16 h-16 rounded object-cover border" onError={(e) => { e.currentTarget.src = '/placeholder.svg'; }} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{sponsor.business_name}</p>
                    <p className="text-sm text-muted-foreground">
                      ${Number(sponsor.total_paid).toFixed(2)} • {sponsor.target_country}
                      {sponsor.expires_at && ` • Expires ${new Date(sponsor.expires_at).toLocaleDateString()}`}
                    </p>
                  </div>
                  <Badge className={cn(statusColors[sponsor.status])}>{sponsor.status}</Badge>
                  <Link to={`/dashboard/edit/${sponsor.id}`}>
                    <Button variant="outline" size="sm">Manage</Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Payout Request */}
        <div className="my-8">
          <PayoutRequestForm availableBalance={availableBalance} onSuccess={() => window.location.reload()} />
        </div>

        {/* Commissions */}
        {commissions.length > 0 && (
          <>
            <Separator className="my-8" />
            <h2 className="font-display text-xl font-bold mb-4">Commission History</h2>
            <div className="space-y-2">
              {commissions.map(c => (
                <Card key={c.id}>
                  <CardContent className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm">Level {c.level} commission • {(Number(c.rate) * 100).toFixed(0)}%</p>
                      <p className="text-xs text-muted-foreground">{new Date(c.created_at!).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">${Number(c.amount).toFixed(2)}</p>
                      <Badge variant="outline" className="text-xs">{c.status}</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
