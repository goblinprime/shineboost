import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'react-router-dom';
import { Crown, Upload, AlertTriangle } from 'lucide-react';
import {
  COUNTRIES, PAYMENT_TIERS, BLOCKED_CATEGORIES, MAX_IMAGE_SIZE_MB,
  ALLOWED_STATIC_TYPES, ALLOWED_ANIMATED_TYPES, MIN_PAYMENT,
  ANIMATED_MIN_PAYMENT, LINK_MIN_PAYMENT, getTierFromAmount
} from '@/lib/constants';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle
} from '@/components/ui/dialog';
import { PaymentMethod } from '@/components/PaymentMethod';

const NewSponsorPage = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [businessName, setBusinessName] = useState('');
  const [amount, setAmount] = useState('');
  const [country, setCountry] = useState('global');
  const [externalLink, setExternalLink] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [rejectionDialog, setRejectionDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [existingSponsors, setExistingSponsors] = useState<Tables<'sponsors'>[]>([]);
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [paymentTxHash, setPaymentTxHash] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
  }, [user, loading, navigate]);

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

  // Calculate rank for the entered amount
  const projectedRank = useMemo(() => {
    const amountNum = parseFloat(amount) || 0;
    if (amountNum < MIN_PAYMENT) return null;

    const tier = getTierFromAmount(amountNum);
    // Get all sponsors in the same tier
    const tierSponsors = existingSponsors.filter(s => s.payment_tier === tier.key);
    
    // Sort by amount descending
    const sortedTierSponsors = [...tierSponsors].sort((a, b) => Number(b.total_paid) - Number(a.total_paid));
    
    // Count how many have higher amount (they would be ranked above)
    const higherCount = sortedTierSponsors.filter(s => Number(s.total_paid) > amountNum).length;
    
    // Rank is position in sorted list (1-based)
    // If no other sponsors, rank is 1
    const rank = higherCount + 1;
    return rank;
  }, [amount, existingSponsors]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const amountNum = parseFloat(amount) || 0;
    const isAnimated = file.type === 'image/gif' || (file.type === 'image/webp' && file.name.endsWith('.webp'));
    const allowedTypes = amountNum >= ANIMATED_MIN_PAYMENT
      ? [...ALLOWED_STATIC_TYPES, ...ALLOWED_ANIMATED_TYPES]
      : ALLOWED_STATIC_TYPES;

    if (!allowedTypes.includes(file.type)) {
      toast({
        title: 'Invalid file type',
        description: amountNum < ANIMATED_MIN_PAYMENT
          ? `Only JPEG, PNG, WebP, SVG allowed. Animated images require $${ANIMATED_MIN_PAYMENT}+ payment.`
          : 'Allowed: JPEG, PNG, WebP, SVG, GIF',
        variant: 'destructive',
      });
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
      toast({ title: 'File too large', description: `Max ${MAX_IMAGE_SIZE_MB}MB`, variant: 'destructive' });
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const moderateContent = (name: string, link: string): string | null => {
    const text = `${name} ${link}`.toLowerCase();
    for (const keyword of BLOCKED_CATEGORIES) {
      if (text.includes(keyword)) {
        return `Your business "${name}" has been declined because it appears to be related to "${keyword}" content. We do not accept businesses in the following categories: gambling, pornography, military products, illegal substances, and related categories. Please contact support if you believe this is an error.`;
      }
    }
    return null;
  };

  const handlePaymentSuccess = async (txHash: string, paymentMethod: 'ETH' | 'USDT') => {
    setPaymentTxHash(txHash);
    setPaymentCompleted(true);
    
    // After payment, create the sponsor
    if (!user || !imageFile) return;

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum < MIN_PAYMENT) {
      toast({ title: 'Invalid amount', description: `Minimum payment is $${MIN_PAYMENT}`, variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      // Upload image
      const ext = imageFile.name.split('.').pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('sponsor-images')
        .upload(path, imageFile);
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('sponsor-images')
        .getPublicUrl(path);

      const tier = getTierFromAmount(amountNum);
      const isAnimated = imageFile.type === 'image/gif';

      // Create sponsor
      const { error: insertError } = await supabase.from('sponsors').insert({
        user_id: user.id,
        business_name: businessName,
        image_url: publicUrl,
        external_link: amountNum >= LINK_MIN_PAYMENT ? externalLink || null : null,
        total_paid: amountNum,
        payment_tier: tier.key,
        status: 'active',
        target_country: country,
        is_animated: isAnimated,
        starts_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      });
      if (insertError) throw insertError;

      // Get the created sponsor to record payment
      const { data: createdSponsor } = await supabase
        .from('sponsors')
        .select('id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (createdSponsor) {
        // Record payment
        await supabase.from('payments').insert({
          sponsor_id: createdSponsor.id,
          user_id: user.id,
          amount: amountNum,
          payment_method: paymentMethod.toLowerCase(),
          external_payment_id: txHash,
          is_topup: false,
        });
      }

      toast({ title: 'Sponsor slot created!', description: 'Your slot is now live.' });
      navigate('/dashboard');
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !imageFile) return;

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum < MIN_PAYMENT) {
      toast({ title: 'Invalid amount', description: `Minimum payment is $${MIN_PAYMENT}`, variant: 'destructive' });
      return;
    }

    if (externalLink && amountNum < LINK_MIN_PAYMENT) {
      toast({
        title: 'Link not available',
        description: `External links require a minimum payment of $${LINK_MIN_PAYMENT}`,
        variant: 'destructive',
      });
      return;
    }

    // Content moderation
    const rejection = moderateContent(businessName, externalLink);
    if (rejection) {
      setRejectionReason(rejection);
      setRejectionDialog(true);
      return;
    }

    // Don't submit form - payment will trigger sponsor creation
    // Just validate and show payment component
  };

  const amountNum = parseFloat(amount) || 0;
  const currentTier = getTierFromAmount(amountNum);

  if (loading || !user) return null;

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

      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl">Create Sponsor Slot</CardTitle>
            <CardDescription>
              Choose your payment amount to determine slot size and features.
              Minimum ${MIN_PAYMENT}. Links available at ${LINK_MIN_PAYMENT}+.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="businessName">Business Name *</Label>
                <Input
                  id="businessName"
                  required
                  maxLength={100}
                  value={businessName}
                  onChange={e => setBusinessName(e.target.value)}
                  placeholder="Your business name"
                />
              </div>

              <div>
                <Label htmlFor="amount">Payment Amount (USD) *</Label>
                <Input
                  id="amount"
                  type="number"
                  required
                  min={MIN_PAYMENT}
                  step="0.01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder={`Minimum $${MIN_PAYMENT}`}
                />
                {amountNum >= MIN_PAYMENT && (
                  <div className="text-sm mt-2 space-y-1.5 p-3 bg-muted rounded-md border border-border">
                    <p className="text-muted-foreground">
                      <strong className="text-foreground">Tier:</strong> {currentTier.label} — {currentTier.description}
                    </p>
                    <p className="text-muted-foreground">
                      <strong className="text-foreground">Range:</strong> ${currentTier.min}
                      {currentTier.max === Infinity ? '+' : `-$${currentTier.max}`}
                    </p>
                    <p className="font-semibold text-primary text-base">
                      Estimated Rank: <strong>#{projectedRank ?? 1}</strong> in {currentTier.label} tier
                      {projectedRank !== null && projectedRank <= 3 && (
                        <span className="ml-1">
                          {projectedRank === 1 ? '🥇' : projectedRank === 2 ? '🥈' : '🥉'}
                        </span>
                      )}
                    </p>
                    {amountNum >= LINK_MIN_PAYMENT && (
                      <p className="text-xs text-muted-foreground">✓ External link enabled</p>
                    )}
                    {amountNum >= ANIMATED_MIN_PAYMENT && (
                      <p className="text-xs text-muted-foreground">✓ Animated images allowed</p>
                    )}
                  </div>
                )}
              </div>

              <div>
                <Label htmlFor="country">Target Region *</Label>
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map(c => (
                      <SelectItem key={c} value={c}>
                        {c === 'global' ? '🌍 Global (All regions)' : c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {amountNum >= LINK_MIN_PAYMENT && (
                <div>
                  <Label htmlFor="link">External Website Link</Label>
                  <Input
                    id="link"
                    type="url"
                    value={externalLink}
                    onChange={e => setExternalLink(e.target.value)}
                    placeholder="https://yourbusiness.com"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Links are automatically scanned for security every 24 hours.
                  </p>
                </div>
              )}

              <div>
                <Label>Business Image *</Label>
                <div className="mt-2 border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
                  onClick={() => document.getElementById('imageInput')?.click()}
                >
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="max-h-40 mx-auto rounded" />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Upload className="h-8 w-8" />
                      <p>Click to upload image</p>
                      <p className="text-xs">
                        JPEG, PNG, WebP, SVG (max {MAX_IMAGE_SIZE_MB}MB)
                        {amountNum >= ANIMATED_MIN_PAYMENT && ' • GIF allowed'}
                      </p>
                    </div>
                  )}
                </div>
                <input
                  id="imageInput"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageChange}
                />
              </div>

              {/* Tier Preview */}
              <div className="bg-muted rounded-lg p-4">
                <h3 className="font-medium text-sm mb-2">Payment Tiers</h3>
                <div className="space-y-1">
                  {PAYMENT_TIERS.map(tier => (
                    <div key={tier.key} className={`flex justify-between text-sm ${amountNum >= tier.min && amountNum <= tier.max ? 'font-bold text-primary' : 'text-muted-foreground'}`}>
                      <span>{tier.label} (${tier.min}{tier.max === Infinity ? '+' : `-$${tier.max}`})</span>
                      <span>{tier.size}×{tier.size}px</span>
                    </div>
                  ))}
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={submitting || !imageFile || paymentCompleted}>
                {submitting ? 'Creating...' : paymentCompleted ? 'Payment Completed' : `Proceed to Payment — $${amountNum >= MIN_PAYMENT ? amountNum.toFixed(2) : '0.00'}`}
              </Button>
            </form>

            {/* Payment Component */}
            {amountNum >= MIN_PAYMENT && businessName && imageFile && !paymentCompleted && (
              <div className="mt-6">
                <PaymentMethod
                  amount={amountNum}
                  onPaymentSuccess={handlePaymentSuccess}
                />
              </div>
            )}

            {paymentCompleted && (
              <div className="mt-4 p-4 bg-green-500/10 text-green-700 rounded-md text-sm">
                Payment confirmed! Creating your sponsor slot...
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Rejection Dialog */}
      <Dialog open={rejectionDialog} onOpenChange={setRejectionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" /> Submission Declined
            </DialogTitle>
            <DialogDescription>{rejectionReason}</DialogDescription>
          </DialogHeader>
          <Button onClick={() => setRejectionDialog(false)}>Understood</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NewSponsorPage;
