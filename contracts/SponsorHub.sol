// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title SponsorHub Payment Contract
 * @notice Full payment system for BSC with USDT (BEP-20)
 * @dev Handles sponsor payments, top-ups, affiliate commissions, founding member revenue share, and forwards remaining funds to an admin wallet
 * 
 * DEPLOYMENT INSTRUCTIONS:
 * 1. Deploy on BSC Mainnet or Testnet using Remix, Hardhat, or Foundry
 * 2. Constructor args:
 *    - _usdt: BSC USDT contract address (Mainnet: 0x55d398326f99059fF775485246999027B3197955)
 *    - _adminWallet: Address to receive the remaining platform revenue (money/funds)
 *    - _foundingMemberWallet: Address to receive 10% revenue share
 *    - _affiliateRates: Array of basis points e.g. [500, 300, 100] = 5%, 3%, 1% for levels 1-3
 * 3. After deployment, provide the ABI and contract address
 */

interface IERC20 {
    function totalSupply() external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
}

contract SponsorHub {
    // ============================
    // State Variables
    // ============================
    
    address public owner;
    IERC20 public usdt;
    
    // Wallet to receive the remaining platform revenue
    address public adminWallet;
    
    uint256 public foundingMemberShareBps = 1000; // 10% in basis points
    address public foundingMemberWallet;
    
    // Affiliate commission rates per level (basis points)
    // e.g. [500, 300, 100] = Level 1: 5%, Level 2: 3%, Level 3: 1%
    uint256[] public affiliateRates;
    
    // Tier thresholds in USDT (18 decimals on BSC)
    uint256 constant TIER_XL = 5000 * 1e18;
    uint256 constant TIER_LG = 1000 * 1e18;
    uint256 constant TIER_MD = 500 * 1e18;
    uint256 constant TIER_SM = 100 * 1e18;
    
    struct Sponsor {
        address payer;
        uint256 totalPaid;
        bool active;
        uint256 createdAt;
        uint256 expiresAt;
    }
    
    // sponsorId (bytes32 from Supabase UUID) => Sponsor
    mapping(bytes32 => Sponsor) public sponsors;
    
    // Track total platform revenue
    uint256 public totalRevenue;
    uint256 public totalAffiliatesPaid;
    uint256 public totalFounderSharePaid;
    
    bool private locked;
    
    // ============================
    // Events
    // ============================
    
    event SponsorPayment(
        bytes32 indexed sponsorId,
        address indexed payer,
        uint256 amount,
        string tier,
        uint256 expiresAt
    );
    
    event SponsorTopUp(
        bytes32 indexed sponsorId,
        address indexed payer,
        uint256 amount,
        uint256 newTotal,
        string newTier
    );
    
    event AffiliateCommission(
        bytes32 indexed sponsorId,
        address indexed beneficiary,
        uint256 amount,
        uint256 level
    );
    
    event FoundingMemberShare(
        bytes32 indexed sponsorId,
        address indexed wallet,
        uint256 amount
    );
    
    event Withdrawal(address indexed to, uint256 amount);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event AdminWalletUpdated(address indexed oldWallet, address indexed newWallet);
    event FoundingMemberWalletUpdated(address indexed oldWallet, address indexed newWallet);
    event AffiliateRatesUpdated(uint256[] newRates);
    
    // ============================
    // Modifiers
    // ============================
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }
    
    modifier nonReentrant() {
        require(!locked, "Reentrant call");
        locked = true;
        _;
        locked = false;
    }
    
    // ============================
    // Constructor
    // ============================
    
    constructor(
        address _usdt,
        address _adminWallet,
        address _foundingMemberWallet,
        uint256[] memory _affiliateRates
    ) {
        require(_usdt != address(0), "Invalid USDT address");
        require(_adminWallet != address(0), "Invalid admin wallet");
        require(_foundingMemberWallet != address(0), "Invalid founder wallet");
        
        owner = msg.sender;
        usdt = IERC20(_usdt);
        adminWallet = _adminWallet;
        foundingMemberWallet = _foundingMemberWallet;
        affiliateRates = _affiliateRates;
        
        // Validate total distribution doesn't exceed 100%
        uint256 totalBps = foundingMemberShareBps;
        for (uint256 i = 0; i < _affiliateRates.length; i++) {
            totalBps += _affiliateRates[i];
        }
        require(totalBps <= 10000, "Total distribution exceeds 100%");
    }
    
    // ============================
    // Core Payment Functions
    // ============================
    
    /**
     * @notice Pay for a new sponsor slot with USDT
     * @param sponsorId Bytes32 hash of the Supabase sponsor UUID
     * @param amount USDT amount (18 decimals on BSC)
     * @param durationDays Sponsor slot duration in days (e.g. 365)
     * @param affiliateChain Array of affiliate wallet addresses (level 1 first)
     */
    function paySponsor(
        bytes32 sponsorId,
        uint256 amount,
        uint256 durationDays,
        address[] calldata affiliateChain
    ) external nonReentrant {
        require(amount > 0, "Amount must be > 0");
        require(durationDays > 0, "Duration must be > 0");
        require(!sponsors[sponsorId].active, "Sponsor already active");
        
        // Transfer USDT from payer to contract
        require(
            usdt.transferFrom(msg.sender, address(this), amount),
            "USDT transfer failed. Check allowance."
        );
        
        uint256 expiresAt = block.timestamp + (durationDays * 1 days);
        
        // Record sponsor
        sponsors[sponsorId] = Sponsor({
            payer: msg.sender,
            totalPaid: amount,
            active: true,
            createdAt: block.timestamp,
            expiresAt: expiresAt
        });
        
        totalRevenue += amount;
        
        // Distribute commissions and send remainder to admin
        _distribute(sponsorId, amount, affiliateChain);
        
        emit SponsorPayment(sponsorId, msg.sender, amount, _computeTier(amount), expiresAt);
    }
    
    /**
     * @notice Top up an existing sponsor slot
     * @param sponsorId Bytes32 hash of the Supabase sponsor UUID
     * @param amount Additional USDT amount
     * @param affiliateChain Array of affiliate wallet addresses
     */
    function topUpSponsor(
        bytes32 sponsorId,
        uint256 amount,
        address[] calldata affiliateChain
    ) external nonReentrant {
        require(amount > 0, "Amount must be > 0");
        require(sponsors[sponsorId].active, "Sponsor not active");
        
        require(
            usdt.transferFrom(msg.sender, address(this), amount),
            "USDT transfer failed. Check allowance."
        );
        
        sponsors[sponsorId].totalPaid += amount;
        totalRevenue += amount;
        
        // Distribute commissions and send remainder to admin
        _distribute(sponsorId, amount, affiliateChain);
        
        emit SponsorTopUp(
            sponsorId,
            msg.sender,
            amount,
            sponsors[sponsorId].totalPaid,
            _computeTier(sponsors[sponsorId].totalPaid)
        );
    }
    
    // ============================
    // Distribution Logic
    // ============================
    
    function _distribute(
        bytes32 sponsorId,
        uint256 amount,
        address[] calldata affiliateChain
    ) internal {
        uint256 amountRemaining = amount;

        // 1. Founding member share (10%)
        uint256 founderShare = (amount * foundingMemberShareBps) / 10000;
        if (founderShare > 0 && foundingMemberWallet != address(0)) {
            require(usdt.transfer(foundingMemberWallet, founderShare), "Founder transfer failed");
            totalFounderSharePaid += founderShare;
            amountRemaining -= founderShare;
            emit FoundingMemberShare(sponsorId, foundingMemberWallet, founderShare);
        }
        
        // 2. Affiliate commissions (multi-level)
        for (uint256 i = 0; i < affiliateChain.length && i < affiliateRates.length; i++) {
            if (affiliateChain[i] == address(0)) continue;
            
            uint256 commission = (amount * affiliateRates[i]) / 10000;
            if (commission > 0 && amountRemaining >= commission) {
                require(usdt.transfer(affiliateChain[i], commission), "Affiliate transfer failed");
                totalAffiliatesPaid += commission;
                amountRemaining -= commission;
                emit AffiliateCommission(sponsorId, affiliateChain[i], commission, i + 1);
            }
        }
        
        // 3. Remaining USDT goes to Admin Wallet
        if (amountRemaining > 0 && adminWallet != address(0)) {
            require(usdt.transfer(adminWallet, amountRemaining), "Admin transfer failed");
        }
    }
    
    // ============================
    // Tier Computation
    // ============================
    
    function _computeTier(uint256 amount) internal pure returns (string memory) {
        if (amount >= TIER_XL) return "xl";
        if (amount >= TIER_LG) return "lg";
        if (amount >= TIER_MD) return "md";
        if (amount >= TIER_SM) return "sm";
        return "xs";
    }
    
    // ============================
    // Admin Functions
    // ============================
    
    function setAdminWallet(address _wallet) external onlyOwner {
        require(_wallet != address(0), "Invalid address");
        address old = adminWallet;
        adminWallet = _wallet;
        emit AdminWalletUpdated(old, _wallet);
    }
    
    function setFoundingMemberWallet(address _wallet) external onlyOwner {
        require(_wallet != address(0), "Invalid address");
        address old = foundingMemberWallet;
        foundingMemberWallet = _wallet;
        emit FoundingMemberWalletUpdated(old, _wallet);
    }
    
    function setFoundingMemberShareBps(uint256 _bps) external onlyOwner {
        require(_bps <= 5000, "Max 50%");
        foundingMemberShareBps = _bps;
    }
    
    function setAffiliateRates(uint256[] calldata _rates) external onlyOwner {
        uint256 totalBps = foundingMemberShareBps;
        for (uint256 i = 0; i < _rates.length; i++) {
            totalBps += _rates[i];
        }
        require(totalBps <= 10000, "Total distribution exceeds 100%");
        affiliateRates = _rates;
        emit AffiliateRatesUpdated(_rates);
    }
    
    function deactivateSponsor(bytes32 sponsorId) external onlyOwner {
        sponsors[sponsorId].active = false;
    }
    
    function withdraw(uint256 amount) external onlyOwner {
        require(amount > 0, "Amount must be > 0");
        require(usdt.transfer(owner, amount), "Withdrawal failed");
        emit Withdrawal(owner, amount);
    }
    
    function withdrawAll() external onlyOwner {
        uint256 balance = usdt.balanceOf(address(this));
        require(balance > 0, "No balance");
        require(usdt.transfer(owner, balance), "Withdrawal failed");
        emit Withdrawal(owner, balance);
    }
    
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid address");
        address old = owner;
        owner = newOwner;
        emit OwnershipTransferred(old, newOwner);
    }
    
    // ============================
    // View Functions
    // ============================
    
    function getSponsor(bytes32 sponsorId) external view returns (
        address payer,
        uint256 totalPaid,
        bool active,
        uint256 createdAt,
        uint256 expiresAt,
        string memory tier
    ) {
        Sponsor memory s = sponsors[sponsorId];
        return (s.payer, s.totalPaid, s.active, s.createdAt, s.expiresAt, _computeTier(s.totalPaid));
    }
    
    function isSponsorExpired(bytes32 sponsorId) external view returns (bool) {
        return block.timestamp > sponsors[sponsorId].expiresAt;
    }
    
    function getAffiliateRates() external view returns (uint256[] memory) {
        return affiliateRates;
    }
    
    function getContractBalance() external view returns (uint256) {
        return usdt.balanceOf(address(this));
    }
    
    function getPlatformStats() external view returns (
        uint256 _totalRevenue,
        uint256 _totalAffiliatesPaid,
        uint256 _totalFounderSharePaid,
        uint256 _contractBalance
    ) {
        return (
            totalRevenue,
            totalAffiliatesPaid,
            totalFounderSharePaid,
            usdt.balanceOf(address(this))
        );
    }
}