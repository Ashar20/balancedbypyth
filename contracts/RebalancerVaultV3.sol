// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./Errors.sol";
import "./Events.sol";
import "./LibMath.sol";
import "./interfaces/IPyth.sol";
import "./UniswapV3Integration.sol";

/**
 * @title RebalancerVaultV3
 * @notice A vault that automatically rebalances between ETH, USDC, and POL tokens using Uniswap V3
 * @dev Uses Pyth oracles for price feeds and Uniswap V3 for swaps with slippage protection
 */
contract RebalancerVaultV3 {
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

    /// @notice Default slippage protection (1%)
    uint256 public constant DEFAULT_SLIPPAGE_BPS = 100;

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

    /// @notice Uniswap V3 integration contract
    UniswapV3Integration public immutable uniswapIntegration;

    /// @notice User shares mapping
    mapping(address => uint256) public shares;

    // ============ Configuration ============

    /// @notice Target allocations in basis points [ETH, USDC, POL]
    uint16[3] public targets;

    /// @notice Rebalancing parameters
    struct RebalanceParams {
        uint16 driftBps;           // Drift threshold to trigger rebalance
        uint16 bandBps;            // Band around target for no rebalance
        uint32 maxAgeSecs;         // Maximum price age
        uint32 minRebalanceInterval; // Minimum time between rebalances
        uint16 slippageBps;        // Default slippage protection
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

    /// @notice Supported tokens
    address public constant ETH = 0x0000000000000000000000000000000000000000;
    address public immutable USDC;
    address public immutable POL;

    // ============ Events ============

    event SwapExecuted(
        address indexed tokenIn,
        address indexed tokenOut,
        uint256 amountIn,
        uint256 amountOut,
        uint256 priceImpact
    );

    event RebalanceCompleted(
        uint256 timestamp,
        uint256 driftBefore,
        uint256 driftAfter,
        uint256 totalSwaps
    );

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
        address _owner,
        address _uniswapIntegration
    ) {
        if (_usdc == address(0) || _pol == address(0) || _owner == address(0) || _uniswapIntegration == address(0)) {
            revert Errors.InvalidAddress();
        }

        USDC = _usdc;
        POL = _pol;
        owner = _owner;
        keeper = _owner;
        feeRecipient = _owner;
        uniswapIntegration = UniswapV3Integration(payable(_uniswapIntegration));

        // Set default parameters
        params = RebalanceParams({
            driftBps: 500,      // 5% drift threshold
            bandBps: 200,       // 2% band
            maxAgeSecs: 300,    // 5 minutes
            minRebalanceInterval: 3600, // 1 hour
            slippageBps: uint16(DEFAULT_SLIPPAGE_BPS) // 1% slippage
        });
    }

    // ============ Initialization ============

    /**
     * @notice Initialize the vault with configuration
     * @param _targets Target allocations [ETH, USDC, POL] in basis points
     * @param _oracle Oracle configuration
     */
    function initialize(
        uint16[3] calldata _targets,
        OracleConfig calldata _oracle
    ) external onlyOwner {
        if (initialized) revert Errors.VaultNotInitialized();

        // Validate targets sum to 100%
        if (_targets[0] + _targets[1] + _targets[2] != MAX_BPS) {
            revert Errors.TargetSumNot10000();
        }

        // Validate addresses
        if (_oracle.pyth == address(0)) {
            revert Errors.InvalidAddress();
        }

        targets = _targets;
        oracle = _oracle;
        initialized = true;

        emit Events.TargetsUpdated(_targets[0], _targets[1], _targets[2]);
        emit Events.OracleUpdated(_oracle.pyth, _oracle.ethUsdId, _oracle.usdcUsdId, _oracle.polUsdId);
    }

    // ============ Deposit Functions ============

    /**
     * @notice Deposit ETH into the vault
     * @return sharesAmount Shares minted to the user
     */
    function depositETH() external payable whenNotPaused("deposits") whenInitialized returns (uint256 sharesAmount) {
        if (msg.value == 0) revert Errors.ZeroAmount();

        uint256 totalAssets = getTotalAssets();
        sharesAmount = LibMath.calculateShares(msg.value, totalAssets, totalShares);

        if (sharesAmount == 0) revert Errors.ShareCalculationError();

        totalShares += sharesAmount;
        shares[msg.sender] += sharesAmount;

        emit Events.Deposited(msg.sender, ETH, msg.value, sharesAmount);
    }

    /**
     * @notice Deposit USDC into the vault
     * @param amount Amount of USDC to deposit
     * @return sharesAmount Shares minted to the user
     */
    function depositUSDC(uint256 amount) external whenNotPaused("deposits") whenInitialized returns (uint256 sharesAmount) {
        if (amount == 0) revert Errors.ZeroAmount();

        // Transfer USDC from user
        if (!IERC20(USDC).transferFrom(msg.sender, address(this), amount)) {
            revert Errors.TransferFailed();
        }

        uint256 totalAssets = getTotalAssets();
        sharesAmount = LibMath.calculateShares(amount, totalAssets, totalShares);

        if (sharesAmount == 0) revert Errors.ShareCalculationError();

        totalShares += sharesAmount;
        shares[msg.sender] += sharesAmount;

        emit Events.Deposited(msg.sender, USDC, amount, sharesAmount);
    }

    // ============ Withdrawal Functions ============

    /**
     * @notice Withdraw shares and receive proportional assets
     * @param sharesAmount Number of shares to burn
     * @return ethAmount Amount of ETH received
     * @return usdcAmount Amount of USDC received
     * @return polAmount Amount of POL received
     */
    function withdraw(uint256 sharesAmount)
        external
        whenNotPaused("withdrawals")
        whenInitialized
        returns (uint256 ethAmount, uint256 usdcAmount, uint256 polAmount)
    {
        if (sharesAmount == 0) revert Errors.ZeroAmount();
        if (shares[msg.sender] < sharesAmount) revert Errors.InsufficientShares();

        uint256 totalAssets = getTotalAssets();
        uint256 assetsToWithdraw = LibMath.calculateAssets(sharesAmount, totalAssets, totalShares);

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

        totalShares -= sharesAmount;
        shares[msg.sender] -= sharesAmount;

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

        emit Events.Withdrawn(msg.sender, sharesAmount, ethAmount, usdcAmount, polAmount);
    }

    // ============ Rebalancing Functions ============

    /**
     * @notice Rebalance the portfolio to target allocations using Uniswap V3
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

        // Get current allocations and calculate drift
        (uint256[3] memory balances, uint256[3] memory allocations) = getCurrentAllocations();
        uint256[3] memory targetArray = [uint256(targets[0]), uint256(targets[1]), uint256(targets[2])];
        uint256 driftBefore = LibMath.calculateDrift(allocations, targetArray);

        // Check if rebalance is needed
        if (driftBefore < params.driftBps) {
            revert Errors.NoRebalanceNeeded();
        }

        // Execute rebalancing swaps
        uint256 totalSwaps = _executeRebalancing(balances, allocations, targetArray);

        // Calculate drift after rebalancing
        (, uint256[3] memory newAllocations) = getCurrentAllocations();
        uint256 driftAfter = LibMath.calculateDrift(newAllocations, targetArray);

        lastRebalance = block.timestamp;

        emit RebalanceCompleted(block.timestamp, driftBefore, driftAfter, totalSwaps);
    }

    /**
     * @notice Execute rebalancing swaps through Uniswap V3
     * @param balances Current token balances
     * @param allocations Current allocations in basis points
     * @param targetAllocations Target allocations in basis points
     * @return totalSwaps Number of swaps executed
     */
    function _executeRebalancing(
        uint256[3] memory balances,
        uint256[3] memory allocations,
        uint256[3] memory targetAllocations
    ) internal returns (uint256 totalSwaps) {
        uint256 totalValue = getTotalAssets();

        // Calculate which tokens need to be sold (overweight) and bought (underweight)
        int256[3] memory deviations;
        for (uint256 i = 0; i < 3; i++) {
            deviations[i] = int256(allocations[i]) - int256(targetAllocations[i]);
        }

        // Execute swaps to rebalance
        // Strategy: Sell most overweight token, buy most underweight token
        totalSwaps = 0;

        for (uint256 round = 0; round < 3; round++) { // Max 3 rounds to avoid infinite loops
            // Find most overweight token (highest positive deviation)
            uint256 sellToken = 0;
            int256 maxOverweight = deviations[0];
            for (uint256 i = 1; i < 3; i++) {
                if (deviations[i] > maxOverweight) {
                    maxOverweight = deviations[i];
                    sellToken = i;
                }
            }

            // Find most underweight token (most negative deviation)
            uint256 buyToken = 0;
            int256 maxUnderweight = deviations[0];
            for (uint256 i = 1; i < 3; i++) {
                if (deviations[i] < maxUnderweight) {
                    maxUnderweight = deviations[i];
                    buyToken = i;
                }
            }

            // If no significant imbalance, stop
            if (maxOverweight < int256(uint256(params.bandBps)) && maxUnderweight > -int256(uint256(params.bandBps))) {
                break;
            }

            // Calculate swap amount (use smaller of the two imbalances)
            uint256 swapAmountBps = uint256(maxOverweight < -maxUnderweight ? maxOverweight : -maxUnderweight);
            uint256 swapAmountUsd = LibMath.calculateBps(totalValue, swapAmountBps);

            // Convert USD amount to token amount for selling
            uint256 swapAmountTokens = _convertUsdToTokenAmount(swapAmountUsd, sellToken);

            // Ensure we have enough balance to swap
            if (swapAmountTokens > balances[sellToken]) {
                swapAmountTokens = balances[sellToken];
            }

            // Minimum swap threshold to avoid tiny swaps
            if (swapAmountTokens < _getMinSwapAmount(sellToken)) {
                break;
            }

            // Execute the swap
            if (_executeSwap(sellToken, buyToken, swapAmountTokens)) {
                totalSwaps++;

                // Update deviations (approximate - for stopping condition)
                deviations[sellToken] -= int256(swapAmountBps);
                deviations[buyToken] += int256(swapAmountBps);

                // Update balances for next iteration
                balances[sellToken] -= swapAmountTokens;
                // Note: We don't update buyToken balance as we don't know exact output
            }
        }
    }

    /**
     * @notice Execute a single swap through Uniswap V3
     * @param tokenIndexIn Index of token to sell
     * @param tokenIndexOut Index of token to buy
     * @param amountIn Amount of input token
     * @return success True if swap succeeded
     */
    function _executeSwap(
        uint256 tokenIndexIn,
        uint256 tokenIndexOut,
        uint256 amountIn
    ) internal returns (bool success) {
        try uniswapIntegration.executeSwap(
            tokenIndexIn,
            tokenIndexOut,
            amountIn,
            params.slippageBps
        ) returns (UniswapV3Integration.SwapResult memory result) {
            if (result.successful) {
                emit SwapExecuted(
                    _getTokenAddress(tokenIndexIn),
                    _getTokenAddress(tokenIndexOut),
                    result.amountIn,
                    result.amountOut,
                    result.priceImpact
                );
                return true;
            }
        } catch {
            // Swap failed, continue with rebalancing
        }

        return false;
    }

    // ============ Price and Allocation Functions ============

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

        (int64[3] memory prices, , ) = getPrices();

        uint256 ethValue = LibMath.calculateUsdValue(balances[0], prices[0], 18);
        uint256 usdcValue = LibMath.calculateUsdValue(balances[1], prices[1], 6);
        uint256 polValue = LibMath.calculateUsdValue(balances[2], prices[2], 18);

        allocations[0] = LibMath.toBps(ethValue, totalValue);
        allocations[1] = LibMath.toBps(usdcValue, totalValue);
        allocations[2] = LibMath.toBps(polValue, totalValue);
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

    // ============ Helper Functions ============

    /**
     * @notice Convert USD amount to token amount
     * @param usdAmount USD amount (18 decimals)
     * @param tokenIndex Token index (0=ETH, 1=USDC, 2=POL)
     * @return tokenAmount Token amount
     */
    function _convertUsdToTokenAmount(uint256 usdAmount, uint256 tokenIndex) internal view returns (uint256 tokenAmount) {
        (int64[3] memory prices, , ) = getPrices();
        uint256 absPrice = uint256(uint64(prices[tokenIndex] > 0 ? prices[tokenIndex] : -prices[tokenIndex]));

        uint8 decimals = tokenIndex == 1 ? 6 : 18; // USDC has 6 decimals, others have 18

        // Formula: (usdAmount * 10^decimals) / (price * 10^10)
        tokenAmount = (usdAmount * (10**decimals)) / (absPrice * 1e10);
    }

    /**
     * @notice Get minimum swap amount for a token to avoid dust
     * @param tokenIndex Token index
     * @return minAmount Minimum swap amount
     */
    function _getMinSwapAmount(uint256 tokenIndex) internal pure returns (uint256 minAmount) {
        if (tokenIndex == 0) return 0.001 ether; // 0.001 ETH
        if (tokenIndex == 1) return 1e6; // 1 USDC (6 decimals)
        if (tokenIndex == 2) return 1 ether; // 1 POL
        return 0;
    }

    /**
     * @notice Get token address by index
     * @param tokenIndex Token index (0=ETH, 1=USDC, 2=POL)
     * @return tokenAddress Token address
     */
    function _getTokenAddress(uint256 tokenIndex) internal view returns (address tokenAddress) {
        if (tokenIndex == 0) return ETH;
        if (tokenIndex == 1) return USDC;
        if (tokenIndex == 2) return POL;
        revert Errors.InvalidTokenIndex();
    }

    // ============ Configuration Functions ============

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

    // ============ View Functions ============

    /**
     * @notice Get user's shares balance
     * @param user User address
     * @return userShares User's shares balance
     */
    function balanceOf(address user) external view returns (uint256 userShares) {
        return shares[user];
    }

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
     * @notice Receive ETH (for swaps and deposits)
     */
    receive() external payable {
        // Allow ETH from Uniswap integration and direct deposits
    }
}

// IERC20 interface imported from UniswapV3Integration.sol