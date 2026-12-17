import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { MIN_CASHOUT } from '@/lib/constants';
import { DollarSign } from 'lucide-react';

interface PayoutRequestFormProps {
  availableBalance: number;
  onSuccess?: () => void;
}

const PayoutRequestForm = ({ availableBalance, onSuccess }: PayoutRequestFormProps) => {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [amount, setAmount] = useState(availableBalance.toString());
  const [method, setMethod] = useState('bank_transfer');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canCashOut = availableBalance >= MIN_CASHOUT;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !canCashOut) return;

    const amt = parseFloat(amount);
    if (isNaN(amt) || amt < MIN_CASHOUT || amt > availableBalance) {
      toast({ title: 'Invalid amount', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from('payout_requests').insert({
      profile_id: profile.id,
      user_id: user.id,
      amount: amt,
      payout_method: method,
      payout_details: { info: details },
    });

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Payout Requested', description: 'Your request is pending admin approval.' });
      onSuccess?.();
    }
    setSubmitting(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-primary" /> Request Payout
        </CardTitle>
        <CardDescription>
          Available: ${availableBalance.toFixed(2)} • Min cashout: ${MIN_CASHOUT}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!canCashOut ? (
          <p className="text-sm text-muted-foreground">
            You need at least ${MIN_CASHOUT} in available balance to request a payout.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Amount ($)</Label>
              <Input
                type="number"
                min={MIN_CASHOUT}
                max={availableBalance}
                step="0.01"
                value={amount}
                onChange={e => setAmount(e.target.value)}
              />
            </div>
            <div>
              <Label>Payout Method</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="paypal">PayPal</SelectItem>
                  <SelectItem value="crypto">Cryptocurrency</SelectItem>
                  <SelectItem value="mobile_money">Mobile Money</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Payment Details</Label>
              <Input
                placeholder="Account number, wallet address, etc."
                value={details}
                onChange={e => setDetails(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Submitting...' : 'Request Payout'}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
};

export default PayoutRequestForm;
