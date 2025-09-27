// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./Errors.sol";
import "./Events.sol";
import "./LibMath.sol";
import "./interfaces/IPyth.sol";
import "./interfaces/IUniswapV4PoolManager.sol";
import "./interfaces/IOracleGuardHook.sol";

/**
 * @title RebalancerVault
 * @notice A vault that automatically rebalances between ETH, USDC, and POL tokens
 * @dev Uses Pyth oracles for price feeds and Uniswap V4 for swaps
 */
contract RebalancerVault {
    using LibMath for uint256;

    // ============ Constants ============
    
    /// @notice Maximum basis points (100%)
    uint256 public constant MAX_BPS = 10000;
    
    /// @notice Maximum fee in basis points (5%)
    uint256 public constant MAX_FEE_BPS = 500;
    
    /// @notice Minimum rebalance interval (1 hour)
    uint32 public constant MIN_REBALANCE_INTERVAL = 3600;
    
    /// @notice Maximum price age (5 minutes)
    uint32 public constant MAX_PRICE_AGE = 300;

    // ============ State Variables ============
    
    /// @notice Total shares outstanding
    uint256 public totalShares;
    
    /// @notice Last rebalance timestamp
    uint256 public lastRebalance;
    
    /// @notice Vault owner
    address public owner;
    
    /// @notice Keeper address for rebalancing
    address public keeper;
    
    /// @notice Fee recipient
    address public feeRecipient;
    
    /// @notice Management fee in basis points
    uint16 public feeBps;
    
    /// @notice Pause flags
    bool public depositsPaused;
    bool public withdrawalsPaused;
    bool public rebalancingPaused;
    
    /// @notice Vault initialization flag
    bool public initialized;

    // ============ Configuration ============
    
    /// @notice Target allocations in basis points [ETH, USDC, POL]
    uint16[3] public targets;
    
    /// @notice Rebalancing parameters
    struct RebalanceParams {
        uint16 driftBps;           // Drift threshold to trigger rebalance
        uint16 bandBps;            // Band around target for no rebalance
        uint32 maxAgeSecs;         // Maximum price age
        uint32 minRebalanceInterval; // Minimum time between rebalances
    }
    
    RebalanceParams public params;
    
    /// @notice Oracle configuration
    struct OracleConfig {
        address pyth;
        bytes32 ethUsdId;
        bytes32 usdcUsdId;
        bytes32 polUsdId;
    }
    
    OracleConfig public oracle;
    
    /// @notice Infrastructure addresses
    struct InfraConfig {
        address poolManager;
        address hook;
    }
    
    InfraConfig public infra;
    
    /// @notice Supported tokens
    address public constant ETH = 0x0000000000000000000000000000000000000000;
    address public immutable USDC;
    address public immutable POL;

    // ============ Modifiers ============
    
    modifier onlyOwner() {
        if (msg.sender != owner) revert Errors.NotOwner();
        _;
    }
    
    modifier onlyKeeper() {
        if (msg.sender != keeper && msg.sender != owner) revert Errors.NotKeeper();
        _;
    }
    
    modifier whenNotPaused(bytes32 what) {
        if (what == "deposits" && depositsPaused) revert Errors.DepositsPaused();
        if (what == "withdrawals" && withdrawalsPaused) revert Errors.WithdrawalsPaused();
        if (what == "rebalancing" && rebalancingPaused) revert Errors.RebalancingPaused();
        _;
    }
    
    modifier whenInitialized() {
        if (!initialized) revert Errors.VaultNotInitialized();
        _;
    }

    // ============ Constructor ============
    
    constructor(
        address _usdc,
        address _pol,
        address _owner
    ) {
        if (_usdc == address(0) || _pol == address(0) || _owner == address(0)) {
            revert Errors.InvalidAddress();
        }
        
        USDC = _usdc;
        POL = _pol;
        owner = _owner;
        keeper = _owner;
        feeRecipient = _owner;
        
        // Set default parameters
        params = RebalanceParams({
            driftBps: 500,      // 5% drift threshold
            bandBps: 200,       // 2% band
            maxAgeSecs: 300,    // 5 minutes
            minRebalanceInterval: 3600 // 1 hour
        });
    }

    // ============ Initialization ============
    
    /**
     * @notice Initialize the vault with configuration
     * @param _targets Target allocations [ETH, USDC, POL] in basis points
     * @param _oracle Oracle configuration
     * @param _infra Infrastructure addresses
     */
    function initialize(
        uint16[3] calldata _targets,
        OracleConfig calldata _oracle,
        InfraConfig calldata _infra
    ) external onlyOwner {
        if (initialized) revert Errors.VaultNotInitialized();
        
        // Validate targets sum to 100%
        if (_targets[0] + _targets[1] + _targets[2] != MAX_BPS) {
            revert Errors.TargetSumNot10000();
        }
        
        // Validate addresses
        if (_oracle.pyth == address(0) || _infra.poolManager == address(0)) {
            revert Errors.InvalidAddress();
        }
        
        targets = _targets;
        oracle = _oracle;
        infra = _infra;
        initialized = true;
        
        emit Events.TargetsUpdated(_targets[0], _targets[1], _targets[2]);
        emit Events.OracleUpdated(_oracle.pyth, _oracle.ethUsdId, _oracle.usdcUsdId, _oracle.polUsdId);
        emit Events.InfraUpdated(_infra.poolManager, _infra.hook);
    }

    // ============ Deposit ============
    
    /**
     * @notice Deposit ETH into the vault
     * @return shares Shares minted to the user
     */
    function depositETH() external payable whenNotPaused("deposits") whenInitialized returns (uint256 shares) {
        if (msg.value == 0) revert Errors.ZeroAmount();
        
        uint256 totalAssets = getTotalAssets();
        shares = LibMath.calculateShares(msg.value, totalAssets, totalShares);
        
        if (shares == 0) revert Errors.ShareCalculationError();
        
        totalShares += shares;
        
        emit Events.Deposited(msg.sender, ETH, msg.value, shares);
    }
    
    /**
     * @notice Deposit USDC into the vault
     * @param amount Amount of USDC to deposit
     * @return shares Shares minted to the user
     */
    function depositUSDC(uint256 amount) external whenNotPaused("deposits") whenInitialized returns (uint256 shares) {
        if (amount == 0) revert Errors.ZeroAmount();
        
        // Transfer USDC from user
        if (!IERC20(USDC).transferFrom(msg.sender, address(this), amount)) {
            revert Errors.TransferFailed();
        }
        
        uint256 totalAssets = getTotalAssets();
        shares = LibMath.calculateShares(amount, totalAssets, totalShares);
        
        if (shares == 0) revert Errors.ShareCalculationError();
        
        totalShares += shares;
        
        emit Events.Deposited(msg.sender, USDC, amount, shares);
    }
    
    /**
     * @notice Deposit POL into the vault
     * @param amount Amount of POL to deposit
     * @return shares Shares minted to the user
     */
    function depositPOL(uint256 amount) external whenNotPaused("withdrawals") whenInitialized returns (uint256 shares) {
        if (amount == 0) revert Errors.ZeroAmount();
        
        // Transfer POL from user
        if (!IERC20(POL).transferFrom(msg.sender, address(this), amount)) {
            revert Errors.TransferFailed();
        }
        
        uint256 totalAssets = getTotalAssets();
        shares = LibMath.calculateShares(amount, totalAssets, totalShares);
        
        if (shares == 0) revert Errors.ShareCalculationError();
        
        totalShares += shares;
        
        emit Events.Deposited(msg.sender, POL, amount, shares);
    }

    // ============ Withdrawal ============
    
    /**
     * @notice Withdraw shares and receive proportional assets
     * @param shares Number of shares to burn
     * @return ethAmount Amount of ETH received
     * @return usdcAmount Amount of USDC received
     * @return polAmount Amount of POL received
     */
    function withdraw(uint256 shares) 
        external 
        whenNotPaused("withdrawals") 
        whenInitialized 
        returns (uint256 ethAmount, uint256 usdcAmount, uint256 polAmount) 
    {
        if (shares == 0) revert Errors.ZeroAmount();
        if (shares > totalShares) revert Errors.InsufficientShares();
        
        uint256 totalAssets = getTotalAssets();
        uint256 assetsToWithdraw = LibMath.calculateAssets(shares, totalAssets, totalShares);
        
        // Calculate proportional amounts for each token
        (uint256[3] memory balances, uint256[3] memory allocations) = getCurrentAllocations();
        
        ethAmount = (assetsToWithdraw * allocations[0]) / MAX_BPS;
        usdcAmount = (assetsToWithdraw * allocations[1]) / MAX_BPS;
        polAmount = (assetsToWithdraw * allocations[2]) / MAX_BPS;
        
        // Adjust for actual balances
        uint256 ethBalance = address(this).balance;
        uint256 usdcBalance = IERC20(USDC).balanceOf(address(this));
        uint256 polBalance = IERC20(POL).balanceOf(address(this));
        
        if (ethAmount > ethBalance) ethAmount = ethBalance;
        if (usdcAmount > usdcBalance) usdcAmount = usdcBalance;
        if (polAmount > polBalance) polAmount = polBalance;
        
        totalShares -= shares;
        
        // Transfer assets
        if (ethAmount > 0) {
            (bool success, ) = msg.sender.call{value: ethAmount}("");
            if (!success) revert Errors.TransferFailed();
        }
        
        if (usdcAmount > 0) {
            if (!IERC20(USDC).transfer(msg.sender, usdcAmount)) {
                revert Errors.TransferFailed();
            }
        }
        
        if (polAmount > 0) {
            if (!IERC20(POL).transfer(msg.sender, polAmount)) {
                revert Errors.TransferFailed();
            }
        }
        
        emit Events.Withdrawn(msg.sender, shares, ethAmount, usdcAmount, polAmount);
    }

    // ============ Rebalancing ============
    
    /**
     * @notice Rebalance the portfolio to target allocations
     * @param updateData Pyth price update data
     */
    function rebalance(bytes[] calldata updateData) 
        external 
        onlyKeeper 
        whenNotPaused("rebalancing") 
        whenInitialized 
    {
        // Check rebalance interval
        if (block.timestamp - lastRebalance < params.minRebalanceInterval) {
            revert Errors.RebalanceTooSoon();
        }
        
        // Update prices if needed
        if (updateData.length > 0) {
            uint256 fee = IPyth(oracle.pyth).getUpdateFee(updateData);
            IPyth(oracle.pyth).updatePriceFeeds{value: fee}(updateData);
        }
        
        // Get current allocations
        (uint256[3] memory balances, uint256[3] memory allocations) = getCurrentAllocations();
        
        // Calculate drift
        uint256[3] memory targetArray = [uint256(targets[0]), uint256(targets[1]), uint256(targets[2])];
        uint256 drift = LibMath.calculateDrift(allocations, targetArray);
        
        // Check if rebalance is needed
        if (drift < params.driftBps) {
            revert Errors.NoRebalanceNeeded();
        }
        
        // Execute rebalancing swaps
        _executeRebalancing(balances, allocations);
        
        lastRebalance = block.timestamp;
    }
    
    /**
     * @notice Execute rebalancing swaps
     * @param balances Current token balances
     * @param allocations Current allocations
     */
    function _executeRebalancing(uint256[3] memory balances, uint256[3] memory allocations) internal {
        uint256 totalValue = getTotalAssets();
        
        // Calculate required swaps for each token
        for (uint256 i = 0; i < 3; i++) {
            int256 swapAmount = LibMath.calculateSwapAmount(allocations[i], targets[i], totalValue);
            
            if (swapAmount > 0) {
                // Need to buy this token
                _buyToken(i, uint256(swapAmount));
            } else if (swapAmount < 0) {
                // Need to sell this token
                _sellToken(i, uint256(-swapAmount));
            }
        }
    }
    
    /**
     * @notice Buy a specific token
     * @param tokenIndex Index of token to buy (0=ETH, 1=USDC, 2=POL)
     * @param amountUsd USD amount to spend
     */
    function _buyToken(uint256 tokenIndex, uint256 amountUsd) internal {
        // Implementation depends on available liquidity and swap paths
        // This is a simplified version - in practice, you'd need to:
        // 1. Determine which token to sell (highest allocation)
        // 2. Calculate swap amounts
        // 3. Execute swap through Uniswap V4
        // 4. Validate slippage through Oracle Guard Hook
        
        // Placeholder for swap execution
        // The actual implementation would involve:
        // - Creating PoolKey for the swap pair
        // - Calculating swap parameters
        // - Calling poolManager.swap()
        // - Validating results through hook
    }
    
    /**
     * @notice Sell a specific token
     * @param tokenIndex Index of token to sell (0=ETH, 1=USDC, 2=POL)
     * @param amountUsd USD amount to receive
     */
    function _sellToken(uint256 tokenIndex, uint256 amountUsd) internal {
        // Similar to _buyToken but in reverse
        // Placeholder for swap execution
    }

    // ============ Price Functions ============
    
    /**
     * @notice Get current token prices from Pyth
     * @return prices Array of prices [ETH, USDC, POL]
     * @return confidences Array of confidence intervals
     * @return publishTimes Array of publish times
     */
    function getPrices() 
        public 
        view 
        returns (
            int64[3] memory prices,
            uint64[3] memory confidences,
            uint64[3] memory publishTimes
        ) 
    {
        (prices[0], confidences[0], , publishTimes[0]) = IPyth(oracle.pyth).getPrice(oracle.ethUsdId);
        (prices[1], confidences[1], , publishTimes[1]) = IPyth(oracle.pyth).getPrice(oracle.usdcUsdId);
        (prices[2], confidences[2], , publishTimes[2]) = IPyth(oracle.pyth).getPrice(oracle.polUsdId);
    }
    
    /**
     * @notice Get current allocations in basis points
     * @return balances Token balances [ETH, USDC, POL]
     * @return allocations Allocations in basis points [ETH, USDC, POL]
     */
    function getCurrentAllocations() 
        public 
        view 
        returns (uint256[3] memory balances, uint256[3] memory allocations) 
    {
        balances[0] = address(this).balance;
        balances[1] = IERC20(USDC).balanceOf(address(this));
        balances[2] = IERC20(POL).balanceOf(address(this));
        
        uint256 totalValue = getTotalAssets();
        if (totalValue == 0) return (balances, allocations);
        
        allocations[0] = LibMath.toBps(balances[0], totalValue);
        allocations[1] = LibMath.toBps(balances[1], totalValue);
        allocations[2] = LibMath.toBps(balances[2], totalValue);
    }
    
    /**
     * @notice Get total assets value in USD
     * @return totalValue Total portfolio value in USD (18 decimals)
     */
    function getTotalAssets() public view returns (uint256 totalValue) {
        (int64[3] memory prices, , uint64[3] memory publishTimes) = getPrices();
        
        // Check price staleness
        for (uint256 i = 0; i < 3; i++) {
            if (LibMath.isPriceStale(publishTimes[i], params.maxAgeSecs)) {
                revert Errors.PriceStale();
            }
        }
        
        uint256[3] memory balances;
        balances[0] = address(this).balance;
        balances[1] = IERC20(USDC).balanceOf(address(this));
        balances[2] = IERC20(POL).balanceOf(address(this));
        
        // Calculate USD values
        totalValue += LibMath.calculateUsdValue(balances[0], prices[0], 18); // ETH has 18 decimals
        totalValue += LibMath.calculateUsdValue(balances[1], prices[1], 6);  // USDC has 6 decimals
        totalValue += LibMath.calculateUsdValue(balances[2], prices[2], 18); // POL has 18 decimals
    }

    // ============ Configuration ============
    
    /**
     * @notice Update target allocations
     * @param _targets New target allocations [ETH, USDC, POL] in basis points
     */
    function updateTargets(uint16[3] calldata _targets) external onlyOwner {
        if (_targets[0] + _targets[1] + _targets[2] != MAX_BPS) {
            revert Errors.TargetSumNot10000();
        }
        
        targets = _targets;
        emit Events.TargetsUpdated(_targets[0], _targets[1], _targets[2]);
    }
    
    /**
     * @notice Update rebalancing parameters
     * @param _params New rebalancing parameters
     */
    function updateParams(RebalanceParams calldata _params) external onlyOwner {
        if (_params.driftBps > MAX_BPS || _params.bandBps > MAX_BPS) {
            revert Errors.ParameterOutOfRange();
        }
        
        if (_params.maxAgeSecs > MAX_PRICE_AGE || _params.minRebalanceInterval < MIN_REBALANCE_INTERVAL) {
            revert Errors.ParameterOutOfRange();
        }
        
        params = _params;
        emit Events.ParamsUpdated(_params.driftBps, _params.bandBps, _params.maxAgeSecs, _params.minRebalanceInterval);
    }
    
    /**
     * @notice Update oracle configuration
     * @param _oracle New oracle configuration
     */
    function updateOracle(OracleConfig calldata _oracle) external onlyOwner {
        if (_oracle.pyth == address(0)) revert Errors.InvalidAddress();
        
        oracle = _oracle;
        emit Events.OracleUpdated(_oracle.pyth, _oracle.ethUsdId, _oracle.usdcUsdId, _oracle.polUsdId);
    }
    
    /**
     * @notice Update infrastructure addresses
     * @param _infra New infrastructure configuration
     */
    function updateInfra(InfraConfig calldata _infra) external onlyOwner {
        if (_infra.poolManager == address(0)) revert Errors.InvalidAddress();
        
        infra = _infra;
        emit Events.InfraUpdated(_infra.poolManager, _infra.hook);
    }
    
    /**
     * @notice Update keeper address
     * @param _keeper New keeper address
     */
    function updateKeeper(address _keeper) external onlyOwner {
        if (_keeper == address(0)) revert Errors.InvalidAddress();
        
        address oldKeeper = keeper;
        keeper = _keeper;
        emit Events.KeeperUpdated(oldKeeper, _keeper);
    }
    
    /**
     * @notice Update fee configuration
     * @param _feeBps New fee in basis points
     * @param _feeRecipient New fee recipient
     */
    function updateFee(uint16 _feeBps, address _feeRecipient) external onlyOwner {
        if (_feeBps > MAX_FEE_BPS) revert Errors.ParameterOutOfRange();
        if (_feeRecipient == address(0)) revert Errors.InvalidAddress();
        
        feeBps = _feeBps;
        feeRecipient = _feeRecipient;
        emit Events.FeeUpdated(_feeBps, _feeRecipient);
    }

    // ============ Pause Functions ============
    
    /**
     * @notice Pause deposits
     */
    function pauseDeposits() external onlyOwner {
        depositsPaused = true;
        emit Events.Paused(msg.sender, "deposits");
    }
    
    /**
     * @notice Unpause deposits
     */
    function unpauseDeposits() external onlyOwner {
        depositsPaused = false;
        emit Events.Unpaused(msg.sender, "deposits");
    }
    
    /**
     * @notice Pause withdrawals
     */
    function pauseWithdrawals() external onlyOwner {
        withdrawalsPaused = true;
        emit Events.Paused(msg.sender, "withdrawals");
    }
    
    /**
     * @notice Unpause withdrawals
     */
    function unpauseWithdrawals() external onlyOwner {
        withdrawalsPaused = false;
        emit Events.Unpaused(msg.sender, "withdrawals");
    }
    
    /**
     * @notice Pause rebalancing
     */
    function pauseRebalancing() external onlyOwner {
        rebalancingPaused = true;
        emit Events.Paused(msg.sender, "rebalancing");
    }
    
    /**
     * @notice Unpause rebalancing
     */
    function unpauseRebalancing() external onlyOwner {
        rebalancingPaused = false;
        emit Events.Unpaused(msg.sender, "rebalancing");
    }

    // ============ Emergency Functions ============
    
    /**
     * @notice Emergency withdraw all tokens
     * @param to Recipient address
     */
    function emergencyWithdraw(address to) external onlyOwner {
        if (to == address(0)) revert Errors.InvalidAddress();
        
        uint256 ethBalance = address(this).balance;
        uint256 usdcBalance = IERC20(USDC).balanceOf(address(this));
        uint256 polBalance = IERC20(POL).balanceOf(address(this));
        
        if (ethBalance > 0) {
            (bool success, ) = to.call{value: ethBalance}("");
            if (!success) revert Errors.TransferFailed();
            emit Events.EmergencyWithdraw(ETH, ethBalance, to);
        }
        
        if (usdcBalance > 0) {
            if (!IERC20(USDC).transfer(to, usdcBalance)) {
                revert Errors.TransferFailed();
            }
            emit Events.EmergencyWithdraw(USDC, usdcBalance, to);
        }
        
        if (polBalance > 0) {
            if (!IERC20(POL).transfer(to, polBalance)) {
                revert Errors.TransferFailed();
            }
            emit Events.EmergencyWithdraw(POL, polBalance, to);
        }
    }

    // ============ View Functions ============
    
    /**
     * @notice Get vault information
     * @return totalAssets Total assets value
     * @return totalShares_ Total shares outstanding
     * @return sharePrice Share price
     * @return allocations Current allocations
     * @return targets_ Target allocations
     */
    function getVaultInfo() 
        external 
        view 
        returns (
            uint256 totalAssets,
            uint256 totalShares_,
            uint256 sharePrice,
            uint256[3] memory allocations,
            uint16[3] memory targets_
        ) 
    {
        totalAssets = getTotalAssets();
        totalShares_ = totalShares;
        sharePrice = totalShares_ > 0 ? (totalAssets * 1e18) / totalShares_ : 1e18;
        
        (, allocations) = getCurrentAllocations();
        targets_ = targets;
    }
    
    /**
     * @notice Get rebalancing status
     * @return needsRebalance True if rebalance is needed
     * @return drift Current drift from targets
     * @return timeSinceLastRebalance Time since last rebalance
     */
    function getRebalanceStatus() 
        external 
        view 
        returns (
            bool needsRebalance,
            uint256 drift,
            uint256 timeSinceLastRebalance
        ) 
    {
        (, uint256[3] memory allocations) = getCurrentAllocations();
        uint256[3] memory targetArray = [uint256(targets[0]), uint256(targets[1]), uint256(targets[2])];
        drift = LibMath.calculateDrift(allocations, targetArray);
        needsRebalance = drift >= params.driftBps;
        timeSinceLastRebalance = block.timestamp - lastRebalance;
    }

    // ============ Receive Function ============
    
    /**
     * @notice Receive ETH
     */
    receive() external payable {
        // Allow ETH deposits
    }
}

/**
 * @title IERC20
 * @notice Minimal ERC20 interface
 */
interface IERC20 {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}
