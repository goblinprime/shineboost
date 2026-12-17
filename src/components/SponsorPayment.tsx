import { useState } from 'react';
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from 'wagmi';
import { parseUnits, encodePacked, keccak256, type Address } from 'viem';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle, AlertCircle, Wallet } from 'lucide-react';
import { WalletConnectButton } from '@/components/WalletConnectButton';
import { BSC_USDT_ADDRESS, SPONSOR_HUB_ADDRESS, USDT_ABI, SPONSOR_HUB_ABI } from '@/lib/web3Config';
import { toast } from 'sonner';

interface SponsorPaymentProps {
  sponsorId: string;
  businessName: string;
  isTopUp?: boolean;
  onPaymentSuccess?: (txHash: string) => void;
}

const TIER_THRESHOLDS = [
  { tier: 'XL', min: 5000, color: 'bg-yellow-500' },
  { tier: 'LG', min: 1000, color: 'bg-purple-500' },
  { tier: 'MD', min: 500, color: 'bg-blue-500' },
  { tier: 'SM', min: 100, color: 'bg-green-500' },
  { tier: 'XS', min: 0, color: 'bg-muted' },
];

const getTier = (amount: number) =>
  TIER_THRESHOLDS.find((t) => amount >= t.min) ?? TIER_THRESHOLDS[4];

export const SponsorPayment = ({
  sponsorId,
  businessName,
  isTopUp = false,
  onPaymentSuccess,
}: SponsorPaymentProps) => {
  const [amount, setAmount] = useState('');
  const [durationDays, setDurationDays] = useState('365');
  const { address, isConnected } = useAccount();

  // Convert sponsorId UUID to bytes32
  const sponsorIdBytes32 = keccak256(
    encodePacked(['string'], [sponsorId])
  );

  const amountInWei = amount ? parseUnits(amount, 18) : BigInt(0);

  // Check USDT allowance
  const { data: allowance } = useReadContract({
    address: BSC_USDT_ADDRESS,
    abi: USDT_ABI,
    functionName: 'allowance',
    args: address && SPONSOR_HUB_ADDRESS
      ? [address, SPONSOR_HUB_ADDRESS as Address]
      : undefined,
    query: { enabled: isConnected && !!address && !!SPONSOR_HUB_ADDRESS },
  });

  // Check USDT balance
  const { data: balance } = useReadContract({
    address: BSC_USDT_ADDRESS,
    abi: USDT_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: { enabled: isConnected && !!address },
  });

  // Approve USDT
  const {
    writeContract: approveUsdt,
    data: approveTxHash,
    isPending: isApproving,
  } = useWriteContract();

  const { isLoading: isApproveConfirming, isSuccess: isApproveConfirmed } =
    useWaitForTransactionReceipt({ hash: approveTxHash });

  // Pay / TopUp
  const {
    writeContract: payContract,
    data: payTxHash,
    isPending: isPaying,
  } = useWriteContract();

  const { isLoading: isPayConfirming, isSuccess: isPayConfirmed } =
    useWaitForTransactionReceipt({ hash: payTxHash });

  const needsApproval =
    allowance !== undefined && amountInWei > BigInt(0) && allowance < amountInWei;

  const hasInsufficientBalance =
    balance !== undefined && amountInWei > BigInt(0) && balance < amountInWei;

  const handleApprove = () => {
    if (!SPONSOR_HUB_ADDRESS) {
      toast.error('Contract not deployed yet. Please provide the contract address.');
      return;
    }
    approveUsdt({
      address: BSC_USDT_ADDRESS,
      abi: USDT_ABI,
      functionName: 'approve',
      args: [SPONSOR_HUB_ADDRESS as Address, amountInWei],
      account: address,
      chain: undefined,
    } as any, {
      onSuccess: () => toast.success('USDT approval submitted!'),
      onError: (err) => toast.error(`Approval failed: ${err.message}`),
    });
  };

  const handlePay = () => {
    if (!SPONSOR_HUB_ADDRESS) {
      toast.error('Contract not deployed yet. Please provide the contract address.');
      return;
    }

    const fn = isTopUp ? 'topUpSponsor' : 'paySponsor';
    const args = isTopUp
      ? [sponsorIdBytes32, amountInWei, [] as Address[]]
      : [sponsorIdBytes32, amountInWei, BigInt(durationDays), [] as Address[]];

    payContract({
      address: SPONSOR_HUB_ADDRESS as Address,
      abi: SPONSOR_HUB_ABI,
      functionName: fn,
      args: args,
      account: address,
      chain: undefined,
    } as any, {
      onSuccess: (hash) => {
        toast.success('Payment submitted!');
        onPaymentSuccess?.(hash);
      },
      onError: (err) => toast.error(`Payment failed: ${err.message}`),
    });
  };

  const tier = getTier(parseFloat(amount) || 0);
  const isProcessing = isApproving || isApproveConfirming || isPaying || isPayConfirming;

  if (!SPONSOR_HUB_ADDRESS) {
    return (
      <Card className="border-dashed border-2 border-muted">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-muted-foreground">
            <Wallet className="h-5 w-5" />
            Smart Contract Payment
          </CardTitle>
          <CardDescription>
            The SponsorHub smart contract has not been deployed yet. Deploy the contract from{' '}
            <code className="text-xs bg-muted px-1 py-0.5 rounded">contracts/SponsorHub.sol</code>{' '}
            on BSC, then update the contract address in{' '}
            <code className="text-xs bg-muted px-1 py-0.5 rounded">src/lib/web3Config.ts</code>.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wallet className="h-5 w-5" />
          {isTopUp ? 'Top Up Sponsor' : 'Pay for Sponsor Slot'}
        </CardTitle>
        <CardDescription>
          Pay with USDT (BEP-20) on BNB Smart Chain for "{businessName}"
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isConnected ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <p className="text-sm text-muted-foreground">Connect your wallet to pay</p>
            <WalletConnectButton />
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (USDT)</Label>
              <Input
                id="amount"
                type="number"
                placeholder="e.g. 500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="1"
                disabled={isProcessing}
              />
              {amount && (
                <div className="flex items-center gap-2">
                  <Badge className={`${tier.color} text-white`}>{tier.tier}</Badge>
                  <span className="text-xs text-muted-foreground">Tier level</span>
                </div>
              )}
            </div>

            {!isTopUp && (
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (days)</Label>
                <Input
                  id="duration"
                  type="number"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                  min="1"
                  disabled={isProcessing}
                />
              </div>
            )}

            {hasInsufficientBalance && (
              <div className="flex items-center gap-2 p-3 rounded-md bg-destructive/10 text-destructive text-sm">
                <AlertCircle className="h-4 w-4" />
                Insufficient USDT balance
              </div>
            )}

            {isPayConfirmed && (
              <div className="flex items-center gap-2 p-3 rounded-md bg-green-500/10 text-green-700 text-sm">
                <CheckCircle className="h-4 w-4" />
                Payment confirmed on-chain!
              </div>
            )}

            <div className="flex gap-2">
              {needsApproval && !isApproveConfirmed ? (
                <Button
                  onClick={handleApprove}
                  disabled={isProcessing || !amount || hasInsufficientBalance}
                  className="flex-1"
                  variant="outline"
                >
                  {isApproving || isApproveConfirming ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : null}
                  1. Approve USDT
                </Button>
              ) : null}

              <Button
                onClick={handlePay}
                disabled={
                  isProcessing ||
                  !amount ||
                  hasInsufficientBalance ||
                  (needsApproval && !isApproveConfirmed)
                }
                className="flex-1"
              >
                {isPaying || isPayConfirming ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                {needsApproval && !isApproveConfirmed
                  ? '2. Pay USDT'
                  : `Pay ${amount || '0'} USDT`}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
