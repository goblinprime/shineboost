import { useState, useEffect } from 'react';
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract, useBalance } from 'wagmi';
import { supabase } from '@/integrations/supabase/client';
import { parseUnits, formatUnits, type Address } from 'viem';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle, AlertCircle, Wallet, Coins } from 'lucide-react';
import { WalletConnectButton } from '@/components/WalletConnectButton';
import { PAYMENT_CONTRACT_ADDRESS, PAYMENT_CONTRACT_ABI, BSC_USDT_ADDRESS, USDT_ABI } from '@/lib/web3Config';
import { toast } from 'sonner';

interface PaymentMethodProps {
  amount: number;
  onPaymentSuccess?: (txHash: string, paymentMethod: 'ETH' | 'USDT') => void;
}

export const PaymentMethod = ({ amount, onPaymentSuccess }: PaymentMethodProps) => {
  const [paymentMethod, setPaymentMethod] = useState<'ETH' | 'USDT'>('USDT');
  const { address, isConnected } = useAccount();

  // Convert amount to wei (18 decimals for both ETH and USDT on BSC)
  const amountInWei = amount > 0 ? parseUnits(amount.toString(), 18) : BigInt(0);

  // Get ETH balance
  const { data: ethBalance } = useBalance({
    address: address,
    query: { enabled: isConnected && !!address },
  });

  // Get USDT balance
  const { data: usdtBalance } = useReadContract({
    address: BSC_USDT_ADDRESS,
    abi: USDT_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: { enabled: isConnected && !!address },
  });

  // Check USDT allowance
  const { data: allowance } = useReadContract({
    address: BSC_USDT_ADDRESS,
    abi: USDT_ABI,
    functionName: 'allowance',
    args: address && PAYMENT_CONTRACT_ADDRESS
      ? [address, PAYMENT_CONTRACT_ADDRESS as Address]
      : undefined,
    query: { enabled: isConnected && !!address && paymentMethod === 'USDT' },
  });

  // Write contract hooks
  const {
    writeContract: writeContract,
    data: txHash,
    isPending: isPending,
    error: writeError,
  } = useWriteContract();

  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({ hash: txHash });

  // Approve USDT hook
  const {
    writeContract: approveUsdt,
    data: approveTxHash,
    isPending: isApproving,
    error: approveError,
  } = useWriteContract();

  const { isLoading: isApproveConfirming, isSuccess: isApproveConfirmed } =
    useWaitForTransactionReceipt({ hash: approveTxHash });

  // Handle transaction hash changes
  useEffect(() => {
    if (txHash) {
      toast.success('Transaction submitted!');
    }
  }, [txHash]);

  useEffect(() => {
    if (approveTxHash) {
      toast.success('USDT approval submitted!');
    }
  }, [approveTxHash]);

  // Handle errors
  useEffect(() => {
    if (writeError) {
      toast.error(`Transaction failed: ${writeError.message}`);
    }
  }, [writeError]);

  useEffect(() => {
    if (approveError) {
      toast.error(`Approval failed: ${approveError.message}`);
    }
  }, [approveError]);

  // Handle payment success callback + record to ledger
  useEffect(() => {
    if (isConfirmed && txHash) {
      // Record to transaction ledger
      supabase.functions.invoke('ledger', {
        body: {
          action: 'record_transaction',
          tx_hash: txHash,
          wallet_address: address,
          token_symbol: paymentMethod === 'ETH' ? 'BNB' : 'USDT',
          token_address: paymentMethod === 'USDT' ? '0x55d398326f99059fF775485246999027B3197955' : undefined,
          amount: amount,
          payment_type: paymentMethod === 'ETH' ? 'BNB' : 'USDT',
          transaction_type: 'BLOCKCHAIN',
          network: 'BSC',
          status: 'confirmed',
        },
      });
      onPaymentSuccess?.(txHash, paymentMethod === 'ETH' ? 'ETH' : 'USDT');
    }
  }, [isConfirmed, txHash, paymentMethod, onPaymentSuccess, address, amount]);

  // Check if approval is needed for USDT
  const needsApproval =
    paymentMethod === 'USDT' &&
    allowance !== undefined &&
    amountInWei > BigInt(0) &&
    allowance < amountInWei;

  // Check balances
  const hasInsufficientETH =
    paymentMethod === 'ETH' &&
    ethBalance !== undefined &&
    amountInWei > BigInt(0) &&
    ethBalance.value < amountInWei;

  const hasInsufficientUSDT =
    paymentMethod === 'USDT' &&
    usdtBalance !== undefined &&
    amountInWei > BigInt(0) &&
    usdtBalance < amountInWei;

  const handleApproveUSDT = () => {
    if (!address) {
      toast.error('Please connect your wallet');
      return;
    }
    
    approveUsdt({
      address: BSC_USDT_ADDRESS,
      abi: USDT_ABI,
      functionName: 'approve',
      args: [PAYMENT_CONTRACT_ADDRESS as Address, amountInWei],
      account: address,
      chain: undefined,
    } as any);
  };

  const handlePay = () => {
    if (!address) {
      toast.error('Please connect your wallet');
      return;
    }

    if (paymentMethod === 'ETH') {
      writeContract({
        address: PAYMENT_CONTRACT_ADDRESS,
        abi: PAYMENT_CONTRACT_ABI,
        functionName: 'payETH',
        value: amountInWei,
        account: address,
        chain: undefined,
      } as any);
    } else {
      writeContract({
        address: PAYMENT_CONTRACT_ADDRESS,
        abi: PAYMENT_CONTRACT_ABI,
        functionName: 'payUSDT',
        args: [amountInWei],
        account: address,
        chain: undefined,
      } as any);
    }
  };

  const isProcessing = isPending || isConfirming || isApproving || isApproveConfirming;
  const canPay = !isProcessing && amount > 0 && !hasInsufficientETH && !hasInsufficientUSDT && (!needsApproval || isApproveConfirmed);

  if (!isConnected) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Connect Wallet to Pay
          </CardTitle>
          <CardDescription>
            Connect your wallet to proceed with payment
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-3 py-6">
            <WalletConnectButton />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Coins className="h-5 w-5" />
          Payment Method
        </CardTitle>
        <CardDescription>
          Choose your preferred payment method
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as 'ETH' | 'USDT')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="USDT">USDT</TabsTrigger>
            <TabsTrigger value="ETH">BNB</TabsTrigger>
          </TabsList>

          <TabsContent value="USDT" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Amount (USDT)</Label>
              <div className="flex items-center gap-2">
                <Input
                  value={amount.toFixed(2)}
                  disabled
                  className="font-mono"
                />
                <Badge variant="outline">USDT</Badge>
              </div>
              {usdtBalance !== undefined && (
                <p className="text-xs text-muted-foreground">
                  Balance: {formatUnits(usdtBalance, 18)} USDT
                </p>
              )}
            </div>

            {hasInsufficientUSDT && (
              <div className="flex items-center gap-2 p-3 rounded-md bg-destructive/10 text-destructive text-sm">
                <AlertCircle className="h-4 w-4" />
                Insufficient USDT balance
              </div>
            )}

            {needsApproval && !isApproveConfirmed && (
              <Button
                onClick={handleApproveUSDT}
                disabled={isProcessing || hasInsufficientUSDT}
                className="w-full"
                variant="outline"
              >
                {isApproving || isApproveConfirming ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                1. Approve USDT
              </Button>
            )}

            <Button
              onClick={handlePay}
              disabled={!canPay || (needsApproval && !isApproveConfirmed)}
              className="w-full"
            >
              {isPending || isConfirming ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {needsApproval && !isApproveConfirmed
                ? '2. Pay USDT'
                : `Pay ${amount.toFixed(2)} USDT`}
            </Button>
          </TabsContent>

          <TabsContent value="ETH" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Amount (BNB)</Label>
              <div className="flex items-center gap-2">
                <Input
                  value={amount.toFixed(2)}
                  disabled
                  className="font-mono"
                />
                <Badge variant="outline">BNB</Badge>
              </div>
              {ethBalance !== undefined && (
                <p className="text-xs text-muted-foreground">
                  Balance: {formatUnits(ethBalance.value, 18)} BNB
                </p>
              )}
            </div>

            {hasInsufficientETH && (
              <div className="flex items-center gap-2 p-3 rounded-md bg-destructive/10 text-destructive text-sm">
                <AlertCircle className="h-4 w-4" />
                Insufficient BNB balance
              </div>
            )}

            <Button
              onClick={handlePay}
              disabled={!canPay}
              className="w-full"
            >
              {isPending || isConfirming ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Pay {amount.toFixed(2)} BNB
            </Button>
          </TabsContent>
        </Tabs>

        {isConfirmed && (
          <div className="flex items-center gap-2 p-3 rounded-md bg-green-500/10 text-green-700 text-sm mt-4">
            <CheckCircle className="h-4 w-4" />
            Payment confirmed on-chain!
          </div>
        )}
      </CardContent>
    </Card>
  );
};
