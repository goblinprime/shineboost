import { WagmiProvider } from 'wagmi';
import { wagmiConfig } from '@/lib/web3Config';
import { type ReactNode } from 'react';

export const Web3Provider = ({ children }: { children: ReactNode }) => {
  return (
    <WagmiProvider config={wagmiConfig}>
      {children}
    </WagmiProvider>
  );
};
