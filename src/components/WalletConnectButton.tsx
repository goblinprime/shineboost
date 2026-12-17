import { useEffect } from 'react';
import { useAccount, useConnect, useDisconnect, useBalance } from 'wagmi';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Wallet, LogOut, ChevronDown, Loader2 } from 'lucide-react';
import { BSC_USDT_ADDRESS } from '@/lib/web3Config';
import { toast } from 'sonner';

export const WalletConnectButton = () => {
  const { address, isConnected, chain } = useAccount();
  const { connectors, connect, isPending, error: connectError } = useConnect();
  const { disconnect } = useDisconnect();

  // Handle connection errors
  useEffect(() => {
    if (connectError) {
      console.error('Wallet connection error:', connectError);
      toast.error(`Failed to connect wallet: ${connectError.message}`);
    }
  }, [connectError]);

  const { data: usdtBalance } = useBalance({
    address,
    token: BSC_USDT_ADDRESS,
    query: { enabled: isConnected },
  });

  const shortenAddress = (addr: string) =>
    `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  if (isConnected && address) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="gap-2">
            <Wallet className="h-4 w-4" />
            <span>{shortenAddress(address)}</span>
            {usdtBalance && (
              <span className="text-xs text-muted-foreground">
                {parseFloat(usdtBalance.formatted).toFixed(2)} USDT
              </span>
            )}
            <ChevronDown className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className="text-xs text-muted-foreground">
            {chain?.name ?? 'Unknown'} Network
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => disconnect()} className="text-destructive">
            <LogOut className="h-4 w-4 mr-2" />
            Disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="gap-2" disabled={isPending}>
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Wallet className="h-4 w-4" />
          )}
          Connect Wallet
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {connectors.map((connector) => (
          <DropdownMenuItem
            key={connector.uid}
            onClick={() => {
              try {
                connect({ connector });
              } catch (error: any) {
                console.error('Connection attempt failed:', error);
                toast.error(`Failed to connect: ${error?.message || 'Unknown error'}`);
              }
            }}
          >
            {connector.name}
          </DropdownMenuItem>
        ))}
        {connectError && (
          <DropdownMenuItem disabled className="text-destructive text-xs">
            Error: {connectError.message}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
