import { http, createConfig } from 'wagmi';
import { bsc } from 'wagmi/chains';
import { walletConnect, injected, coinbaseWallet } from '@wagmi/connectors';

const REOWN_PROJECT_ID = 'c662eb3f-7b73-48ca-94ae-1909601eca7f';

// Get safe origin and icon URL
const getOrigin = () => {
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return 'https://sponsorhub.app';
};

const getIconUrl = () => {
  const origin = getOrigin();
  // Use a valid icon URL - fallback to a data URL or default
  try {
    return `${origin}/favicon.ico`;
  } catch {
    return 'https://sponsorhub.app/favicon.ico';
  }
};

// Build connectors array with error handling
const buildConnectors = () => {
  const connectors: any[] = [
    // Prioritize injected wallet (MetaMask, etc.) first - most reliable
    injected(),
  ];

  // Add WalletConnect only if we have a valid project ID
  try {
    if (REOWN_PROJECT_ID && REOWN_PROJECT_ID.length > 0) {
      connectors.push(
        walletConnect({
          projectId: REOWN_PROJECT_ID,
          metadata: {
            name: 'SponsorHub',
            description: 'Sponsor payment platform on BSC',
            url: getOrigin(),
            icons: [getIconUrl()],
          },
          showQrModal: true,
        })
      );
    }
  } catch (error) {
    // If WalletConnect fails to initialize, log but continue without it
    console.warn('WalletConnect connector initialization failed:', error);
  }

  // Add Coinbase Wallet
  try {
    connectors.push(coinbaseWallet({ appName: 'SponsorHub' }));
  } catch (error) {
    console.warn('Coinbase Wallet connector initialization failed:', error);
  }

  return connectors;
};

export const wagmiConfig = createConfig({
  chains: [bsc],
  connectors: buildConnectors(),
  transports: {
    [bsc.id]: http(),
  },
});

// BSC USDT (BEP-20) contract address
export const BSC_USDT_ADDRESS = '0x55d398326f99059fF775485246999027B3197955' as const;

// Payment contract address
export const PAYMENT_CONTRACT_ADDRESS = '0x922f1a3f5a0cc7fEE2ED273b8E7D14c9cC0001a8' as const;

// SponsorHub contract - UPDATE after deployment (for old contract if needed)
export const SPONSOR_HUB_ADDRESS = '' as const;

// USDT ABI (only the methods we need)
export const USDT_ABI = [
  {
    name: 'approve',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ type: 'bool' }],
  },
  {
    name: 'allowance',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    outputs: [{ type: 'uint256' }],
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ type: 'uint256' }],
  },
] as const;

// Payment Contract ABI
export const PAYMENT_CONTRACT_ABI = [
  {
    inputs: [],
    name: 'payETH',
    outputs: [],
    stateMutability: 'payable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'uint256',
        name: 'amount',
        type: 'uint256',
      },
    ],
    name: 'payUSDT',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: '_aaWallet',
        type: 'address',
      },
      {
        internalType: 'address',
        name: '_websiteWallet',
        type: 'address',
      },
      {
        internalType: 'address',
        name: '_usdtToken',
        type: 'address',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  {
    inputs: [],
    name: 'aaWallet',
    outputs: [
      {
        internalType: 'address',
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'usdtToken',
    outputs: [
      {
        internalType: 'address',
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'websiteWallet',
    outputs: [
      {
        internalType: 'address',
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

// SponsorHub ABI - UPDATE after deployment with full ABI (for old contract if needed)
export const SPONSOR_HUB_ABI = [
  {
    name: 'paySponsor',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'sponsorId', type: 'bytes32' },
      { name: 'amount', type: 'uint256' },
      { name: 'durationDays', type: 'uint256' },
      { name: 'affiliateChain', type: 'address[]' },
    ],
    outputs: [],
  },
  {
    name: 'topUpSponsor',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'sponsorId', type: 'bytes32' },
      { name: 'amount', type: 'uint256' },
      { name: 'affiliateChain', type: 'address[]' },
    ],
    outputs: [],
  },
  {
    name: 'getSponsor',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'sponsorId', type: 'bytes32' }],
    outputs: [
      { name: 'payer', type: 'address' },
      { name: 'totalPaid', type: 'uint256' },
      { name: 'active', type: 'bool' },
      { name: 'createdAt', type: 'uint256' },
      { name: 'expiresAt', type: 'uint256' },
      { name: 'tier', type: 'string' },
    ],
  },
  {
    name: 'getPlatformStats',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [
      { name: '_totalRevenue', type: 'uint256' },
      { name: '_totalAffiliatesPaid', type: 'uint256' },
      { name: '_totalFounderSharePaid', type: 'uint256' },
      { name: '_contractBalance', type: 'uint256' },
    ],
  },
] as const;
