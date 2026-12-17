import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'react-router-dom';
import { Crown, DollarSign } from 'lucide-react';
import { LINK_MIN_PAYMENT, MIN_PAYMENT, getTierFromAmount, BLOCKED_CATEGORIES } from '@/lib/constants';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertTriangle } from 'lucide-react';
import { PaymentMethod } from '@/components/PaymentMethod';

const EditSponsorPage = () => {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [sponsor, setSponsor] = useState<Tables<'sponsors'> | null>(null);
  const [externalLink, setExternalLink] = useState('');
  const [topUpAmount, setTopUpAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [rejectionDialog, setRejectionDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [existingSponsors, setExistingSponsors] = useState<Tables<'sponsors'>[]>([]);
  const [paymentCompleted, setPaymentCompleted] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!id || !user) return;
    supabase.from('sponsors').select('*').eq('id', id).eq('user_id', user.id).single()
      .then(({ data }) => {
        if (data) {
          setSponsor(data);
          setExternalLink(data.external_link || '');
        } else {
          navigate('/dashboard');
        }
        setLoading(false);
      });
  }, [id, user, navigate]);

  // Fetch existing active sponsors to calculate rank
  useEffect(() => {
    const fetchSponsors = async () => {
      const { data } = await supabase
        .from('sponsors')
        .select('*')
        .eq('status', 'active');
      if (data) setExistingSponsors(data);
    };
    fetchSponsors();
  }, []);

  // Calculate current rank
  const currentRank = useMemo(() => {
    if (!sponsor) return null;
    const tier = sponsor.payment_tier;
    const tierSponsors = existingSponsors.filter(s => s.payment_tier === tier);
    const sortedTierSponsors = [...tierSponsors].sort((a, b) => Number(b.total_paid) - Number(a.total_paid));
    const higherCount = sortedTierSponsors.filter(s => Number(s.total_paid) > Number(sponsor.total_paid)).length;
    return higherCount + 1;
  }, [sponsor, existingSponsors]);

  // Calculate rank for the new total (current + top-up)
  const projectedRank = useMemo(() => {
    if (!sponsor || !topUpAmount) return null;
    const topUpNum = parseFloat(topUpAmount);
    if (isNaN(topUpNum) || topUpNum < MIN_PAYMENT) return null;

    const newTotal = Number(sponsor.total_paid) + topUpNum;
    const tier = getTierFromAmount(newTotal);
    
    // Get all sponsors in the same tier (excluding current sponsor)
    const tierSponsors = existingSponsors.filter(
      s => s.payment_tier === tier.key && s.id !== sponsor.id
    );
    
    // Sort by amount descending
    const sortedTierSponsors = [...tierSponsors].sort((a, b) => Number(b.total_paid) - Number(a.total_paid));
    
    // Count how many have higher amount (they would be ranked above)
    const higherCount = sortedTierSponsors.filter(s => Number(s.total_paid) > newTotal).length;
    
    // Rank is position in sorted list (1-based)
    return higherCount + 1;
  }, [sponsor, topUpAmount, existingSponsors]);

  const handleUpdateLink = async () => {
    if (!sponsor || !user) return;
    if (sponsor.total_paid < LINK_MIN_PAYMENT) {
      toast({ title: 'Not eligible', description: `External links require $${LINK_MIN_PAYMENT}+ payment`, variant: 'destructive' });
      return;
    }
    // Moderate link
    const text = externalLink.toLowerCase();
    for (const keyword of BLOCKED_CATEGORIES) {
      if (text.includes(keyword)) {
        setRejectionReason(`The link you provided appears to be related to "${keyword}" content which is not allowed.`);
        setRejectionDialog(true);
        return;
      }
    }
    setSubmitting(true);
    const { error } = await supabase.from('sponsors').update({ external_link: externalLink || null }).eq('id', sponsor.id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Link updated!' });
      setSponsor(prev => prev ? { ...prev, external_link: externalLink || null } : null);
    }
    setSubmitting(false);
  };

  const handlePaymentSuccess = async (txHash: string, paymentMethod: 'ETH' | 'USDT') => {
    if (!sponsor || !user) return;
    const amt = parseFloat(topUpAmount);
    if (isNaN(amt) || amt < MIN_PAYMENT) {
      toast({ title: 'Invalid amount', description: `Minimum top-up is $${MIN_PAYMENT}`, variant: 'destructive' });
      return;
    }

    // Check if within 361 days of start
    if (sponsor.starts_at) {
      const startDate = new Date(sponsor.starts_at);
      const maxTopUpDate = new Date(startDate.getTime() + 361 * 24 * 60 * 60 * 1000);
      if (new Date() > maxTopUpDate) {
        toast({ title: 'Top-up window closed', description: 'You can only top up within 361 days of your slot start date.', variant: 'destructive' });
        return;
      }
    }

    setSubmitting(true);
    setPaymentCompleted(true);
    const newTotal = Number(sponsor.total_paid) + amt;
    const newTier = getTierFromAmount(newTotal);

    const { error } = await supabase.from('sponsors').update({
      total_paid: newTotal,
      payment_tier: newTier.key,
    }).eq('id', sponsor.id);

    if (!error) {
      // Record payment
      await supabase.from('payments').insert({
        sponsor_id: sponsor.id,
        user_id: user.id,
        amount: amt,
        payment_method: paymentMethod.toLowerCase(),
        transaction_hash: txHash,
        is_topup: true,
      });

      toast({ title: 'Top-up successful!', description: `New total: $${newTotal.toFixed(2)} (${newTier.label} tier)` });
      setSponsor(prev => prev ? { ...prev, total_paid: newTotal, payment_tier: newTier.key } : null);
      setTopUpAmount('');
      setPaymentCompleted(false);
    } else {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      setPaymentCompleted(false);
    }
    setSubmitting(false);
  };

  if (loading || authLoading || !sponsor) return null;

  const daysRemaining = sponsor.expires_at
    ? Math.max(0, Math.ceil((new Date(sponsor.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Crown className="h-6 w-6 text-primary" />
            <span className="font-display text-xl font-bold">SponsorHub</span>
          </Link>
          <Link to="/dashboard"><Button variant="outline" size="sm">Back to Dashboard</Button></Link>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-2xl space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <img src={sponsor.image_url} alt={sponsor.business_name} className="w-20 h-20 rounded-lg object-cover border" />
              <div>
                <CardTitle>{sponsor.business_name}</CardTitle>
                <CardDescription>
                  <Badge className="mr-2">{sponsor.payment_tier.toUpperCase()}</Badge>
                  ${Number(sponsor.total_paid).toFixed(2)} total • {daysRemaining} days remaining
                  {currentRank !== null && (
                    <span className="ml-2 font-semibold text-primary">
                      • Rank #{currentRank} in {sponsor.payment_tier.toUpperCase()} tier
                      {currentRank <= 3 && (
                        <span className="ml-1">
                          {currentRank === 1 ? '🥇' : currentRank === 2 ? '🥈' : '🥉'}
                        </span>
                      )}
                    </span>
                  )}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Update Link */}
        {Number(sponsor.total_paid) >= LINK_MIN_PAYMENT && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">External Link</CardTitle>
              <CardDescription>Update your business website link</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Input
                  type="url"
                  value={externalLink}
                  onChange={e => setExternalLink(e.target.value)}
                  placeholder="https://yourbusiness.com"
                />
                <Button onClick={handleUpdateLink} disabled={submitting}>Update</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Top Up */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <DollarSign className="h-5 w-5" /> Top Up Payment
            </CardTitle>
            <CardDescription>
              Increase your total payment to move up in the rankings and unlock larger slot sizes.
              Available within 361 days of your slot start date.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="topUpAmount">Top Up Amount (USD)</Label>
                <Input
                  id="topUpAmount"
                  type="number"
                  min={MIN_PAYMENT}
                  step="0.01"
                  value={topUpAmount}
                  onChange={e => setTopUpAmount(e.target.value)}
                  placeholder={`Min $${MIN_PAYMENT}`}
                  disabled={paymentCompleted}
                />
              </div>
              
              {topUpAmount && parseFloat(topUpAmount) >= MIN_PAYMENT && (() => {
                const newTotal = Number(sponsor.total_paid) + parseFloat(topUpAmount);
                const newTier = getTierFromAmount(newTotal);
                return (
                  <div className="text-sm space-y-1.5 p-3 bg-muted rounded-md border border-border">
                    <p className="text-muted-foreground">
                      <strong className="text-foreground">New total:</strong> <strong className="text-foreground">${newTotal.toFixed(2)}</strong>
                    </p>
                    <p className="text-muted-foreground">
                      <strong className="text-foreground">Tier:</strong> {newTier.label} — {newTier.description}
                    </p>
                    <p className="text-muted-foreground">
                      <strong className="text-foreground">Range:</strong> ${newTier.min}
                      {newTier.max === Infinity ? '+' : `-$${newTier.max}`}
                    </p>
                    <p className="font-semibold text-primary text-base">
                      Estimated Rank: <strong>#{projectedRank ?? 1}</strong> in {newTier.label} tier
                      {projectedRank !== null && projectedRank <= 3 && (
                        <span className="ml-1">
                          {projectedRank === 1 ? '🥇' : projectedRank === 2 ? '🥈' : '🥉'}
                        </span>
                      )}
                    </p>
                  </div>
                );
              })()}

              {topUpAmount && parseFloat(topUpAmount) >= MIN_PAYMENT && !paymentCompleted && (
                <PaymentMethod
                  amount={parseFloat(topUpAmount)}
                  onPaymentSuccess={handlePaymentSuccess}
                />
              )}

              {paymentCompleted && (
                <div className="p-4 bg-green-500/10 text-green-700 rounded-md text-sm">
                  Payment confirmed! Updating your sponsor slot...
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={rejectionDialog} onOpenChange={setRejectionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" /> Update Declined
            </DialogTitle>
            <DialogDescription>{rejectionReason}</DialogDescription>
          </DialogHeader>
          <Button onClick={() => setRejectionDialog(false)}>Understood</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EditSponsorPage;
