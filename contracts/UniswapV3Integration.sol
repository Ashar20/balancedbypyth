// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./interfaces/IUniswapV3.sol";
import "./interfaces/IPyth.sol";
import "./Events.sol";
import "./Errors.sol";
import "./LibMath.sol";

/**
 * @title UniswapV3Integration
 * @notice Handles all Uniswap V3 swapping logic for the RebalancerVault
 * @dev Provides swap execution with slippage protection and price verification
 */
contract UniswapV3Integration {
    using LibMath for uint256;

    // ============ Constants ============

    /// @notice Default slippage protection (1%)
    uint256 public constant DEFAULT_SLIPPAGE_BPS = 100;

    /// @notice Maximum slippage allowed (5%)
    uint256 public constant MAX_SLIPPAGE_BPS = 500;

    /// @notice Uniswap V3 fee tiers
    uint24 public constant FEE_LOW = 500;      // 0.05%
    uint24 public constant FEE_MEDIUM = 3000;  // 0.3%
    uint24 public constant FEE_HIGH = 10000;   // 1.0%

    // ============ State Variables ============

    /// @notice Uniswap V3 Router address
    IUniswapV3Router public immutable router;

    /// @notice Uniswap V3 Quoter address
    IUniswapV3Quoter public immutable quoter;

    /// @notice WETH9 address
    IWETH9 public immutable WETH;

    /// @notice Pyth oracle for price verification
    IPyth public immutable pyth;

    /// @notice Vault address (only vault can call swap functions)
    address public immutable vault;

    /// @notice Token addresses
    address public immutable USDC;
    address public immutable POL;

    /// @notice Price feed IDs
    bytes32 public immutable ETH_USD_ID;
    bytes32 public immutable USDC_USD_ID;
    bytes32 public immutable POL_USD_ID;

    // ============ Structs ============

    struct SwapConfig {
        address tokenIn;
        address tokenOut;
        uint24 fee;
        uint256 amountIn;
        uint256 minAmountOut;
        uint256 deadline;
    }

    struct SwapResult {
        uint256 amountIn;
        uint256 amountOut;
        uint256 priceImpact;
        bool successful;
    }

    // ============ Modifiers ============

    modifier onlyVault() {
        if (msg.sender != vault) revert Errors.NotVault();
        _;
    }

    // ============ Constructor ============

    constructor(
        address _router,
        address _quoter,
        address _weth,
        address _pyth,
        address _vault,
        address _usdc,
        address _pol,
        bytes32 _ethUsdId,
        bytes32 _usdcUsdId,
        bytes32 _polUsdId
    ) {
        if (_router == address(0) || _quoter == address(0) || _weth == address(0) ||
            _pyth == address(0) || _vault == address(0) || _usdc == address(0) || _pol == address(0)) {
            revert Errors.InvalidAddress();
        }

        router = IUniswapV3Router(_router);
        quoter = IUniswapV3Quoter(_quoter);
        WETH = IWETH9(_weth);
        pyth = IPyth(_pyth);
        vault = _vault;
        USDC = _usdc;
        POL = _pol;
        ETH_USD_ID = _ethUsdId;
        USDC_USD_ID = _usdcUsdId;
        POL_USD_ID = _polUsdId;
    }

    // ============ Main Swap Functions ============

    /**
     * @notice Execute a swap from one token to another
     * @param tokenIndexIn Index of input token (0=ETH, 1=USDC, 2=POL)
     * @param tokenIndexOut Index of output token (0=ETH, 1=USDC, 2=POL)
     * @param amountIn Amount of input token
     * @param slippageBps Slippage protection in basis points
     * @return result Swap result with amounts and price impact
     */
    function executeSwap(
        uint256 tokenIndexIn,
        uint256 tokenIndexOut,
        uint256 amountIn,
        uint256 slippageBps
    ) external onlyVault returns (SwapResult memory result) {
        if (tokenIndexIn == tokenIndexOut) revert Errors.SameToken();
        if (tokenIndexIn > 2 || tokenIndexOut > 2) revert Errors.InvalidTokenIndex();
        if (amountIn == 0) revert Errors.ZeroAmount();
        if (slippageBps > MAX_SLIPPAGE_BPS) revert Errors.ExcessiveSlippage();

        // Get token addresses
        address tokenIn = _getTokenAddress(tokenIndexIn);
        address tokenOut = _getTokenAddress(tokenIndexOut);

        // Get optimal fee tier for this pair
        uint24 fee = _getOptimalFee(tokenIn, tokenOut);

        // Get quote for expected output
        uint256 expectedAmountOut = _getQuote(tokenIn, tokenOut, fee, amountIn);

        // Calculate minimum amount out with slippage protection
        uint256 minAmountOut = LibMath.calculateMinAmountOut(expectedAmountOut, slippageBps);

        // Prepare swap configuration
        SwapConfig memory config = SwapConfig({
            tokenIn: tokenIn,
            tokenOut: tokenOut,
            fee: fee,
            amountIn: amountIn,
            minAmountOut: minAmountOut,
            deadline: block.timestamp + 300 // 5 minutes
        });

        // Execute the swap
        result = _performSwap(config);

        // Verify swap result against oracle prices
        if (result.successful) {
            _verifySwapResult(tokenIndexIn, tokenIndexOut, result.amountIn, result.amountOut);
        }

        // Emit rebalancing event
        emit Events.Rebalanced(
            vault,
            block.timestamp,
            tokenIn,
            result.amountIn,
            tokenOut,
            result.amountOut,
            0, // driftBeforeBps - would be calculated in vault
            0  // driftAfterBps - would be calculated in vault
        );
    }

    /**
     * @notice Get a quote for a potential swap
     * @param tokenIndexIn Index of input token
     * @param tokenIndexOut Index of output token
     * @param amountIn Amount of input token
     * @return amountOut Expected output amount
     * @return fee Fee tier that would be used
     */
    function getSwapQuote(
        uint256 tokenIndexIn,
        uint256 tokenIndexOut,
        uint256 amountIn
    ) external returns (uint256 amountOut, uint24 fee) {
        if (tokenIndexIn == tokenIndexOut) revert Errors.SameToken();
        if (tokenIndexIn > 2 || tokenIndexOut > 2) revert Errors.InvalidTokenIndex();
        if (amountIn == 0) revert Errors.ZeroAmount();

        address tokenIn = _getTokenAddress(tokenIndexIn);
        address tokenOut = _getTokenAddress(tokenIndexOut);

        fee = _getOptimalFee(tokenIn, tokenOut);
        amountOut = _getQuote(tokenIn, tokenOut, fee, amountIn);
    }

    // ============ Internal Functions ============

    /**
     * @notice Perform the actual swap through Uniswap V3
     * @param config Swap configuration
     * @return result Swap result
     */
    function _performSwap(SwapConfig memory config) internal returns (SwapResult memory result) {
        result.successful = false;

        // Handle ETH -> Token swaps
        if (config.tokenIn == address(0)) {
            result = _swapETHForToken(config);
        }
        // Handle Token -> ETH swaps
        else if (config.tokenOut == address(0)) {
            result = _swapTokenForETH(config);
        }
        // Handle Token -> Token swaps
        else {
            result = _swapTokenForToken(config);
        }

        // Calculate price impact
        if (result.successful && result.amountOut > 0) {
            // Price impact = (expected - actual) / expected * 10000
            uint256 expectedOut = _getQuote(config.tokenIn, config.tokenOut, config.fee, result.amountIn);
            if (expectedOut > result.amountOut) {
                result.priceImpact = ((expectedOut - result.amountOut) * 10000) / expectedOut;
            }
        }
    }

    /**
     * @notice Swap ETH for ERC20 token
     * @param config Swap configuration
     * @return result Swap result
     */
    function _swapETHForToken(SwapConfig memory config) internal returns (SwapResult memory result) {
        try router.exactInputSingle{value: config.amountIn}(
            IUniswapV3Router.ExactInputSingleParams({
                tokenIn: address(WETH),
                tokenOut: config.tokenOut,
                fee: config.fee,
                recipient: vault,
                deadline: config.deadline,
                amountIn: config.amountIn,
                amountOutMinimum: config.minAmountOut,
                sqrtPriceLimitX96: 0
            })
        ) returns (uint256 amountOut) {
            result.amountIn = config.amountIn;
            result.amountOut = amountOut;
            result.successful = true;
        } catch {
            result.successful = false;
        }
    }

    /**
     * @notice Swap ERC20 token for ETH
     * @param config Swap configuration
     * @return result Swap result
     */
    function _swapTokenForETH(SwapConfig memory config) internal returns (SwapResult memory result) {
        // First approve the router to spend the token
        IERC20(config.tokenIn).approve(address(router), config.amountIn);

        try router.exactInputSingle(
            IUniswapV3Router.ExactInputSingleParams({
                tokenIn: config.tokenIn,
                tokenOut: address(WETH),
                fee: config.fee,
                recipient: address(this), // Receive WETH here first
                deadline: config.deadline,
                amountIn: config.amountIn,
                amountOutMinimum: config.minAmountOut,
                sqrtPriceLimitX96: 0
            })
        ) returns (uint256 amountOut) {
            // Unwrap WETH to ETH and send to vault
            WETH.withdraw(amountOut);
            (bool success, ) = vault.call{value: amountOut}("");
            require(success, "ETH transfer failed");

            result.amountIn = config.amountIn;
            result.amountOut = amountOut;
            result.successful = true;
        } catch {
            result.successful = false;
        }
    }

    /**
     * @notice Swap ERC20 token for ERC20 token
     * @param config Swap configuration
     * @return result Swap result
     */
    function _swapTokenForToken(SwapConfig memory config) internal returns (SwapResult memory result) {
        // First approve the router to spend the token
        IERC20(config.tokenIn).approve(address(router), config.amountIn);

        try router.exactInputSingle(
            IUniswapV3Router.ExactInputSingleParams({
                tokenIn: config.tokenIn,
                tokenOut: config.tokenOut,
                fee: config.fee,
                recipient: vault,
                deadline: config.deadline,
                amountIn: config.amountIn,
                amountOutMinimum: config.minAmountOut,
                sqrtPriceLimitX96: 0
            })
        ) returns (uint256 amountOut) {
            result.amountIn = config.amountIn;
            result.amountOut = amountOut;
            result.successful = true;
        } catch {
            result.successful = false;
        }
    }

    /**
     * @notice Get a quote from Uniswap V3
     * @param tokenIn Input token address
     * @param tokenOut Output token address
     * @param fee Fee tier
     * @param amountIn Input amount
     * @return amountOut Expected output amount
     */
    function _getQuote(
        address tokenIn,
        address tokenOut,
        uint24 fee,
        uint256 amountIn
    ) internal returns (uint256 amountOut) {
        // Convert ETH (address(0)) to WETH for quoter
        address tokenInForQuote = tokenIn == address(0) ? address(WETH) : tokenIn;
        address tokenOutForQuote = tokenOut == address(0) ? address(WETH) : tokenOut;

        try quoter.quoteExactInputSingle(
            tokenInForQuote,
            tokenOutForQuote,
            fee,
            amountIn,
            0
        ) returns (uint256 quote) {
            amountOut = quote;
        } catch {
            // If quote fails, return 0
            amountOut = 0;
        }
    }

    /**
     * @notice Get the optimal fee tier for a token pair
     * @param tokenIn Input token address
     * @param tokenOut Output token address
     * @return fee Optimal fee tier
     */
    function _getOptimalFee(address tokenIn, address tokenOut) internal view returns (uint24 fee) {
        // Convert ETH to WETH for pool lookup
        address token0 = tokenIn == address(0) ? address(WETH) : tokenIn;
        address token1 = tokenOut == address(0) ? address(WETH) : tokenOut;

        // For major pairs, use medium fee (0.3%)
        // For exotic pairs, use high fee (1.0%)
        // This is a simplified logic - in production, you'd check liquidity

        if ((token0 == address(WETH) && token1 == USDC) ||
            (token1 == address(WETH) && token0 == USDC)) {
            return FEE_MEDIUM; // ETH/USDC typically uses 0.3%
        }

        if ((token0 == USDC && token1 == POL) ||
            (token1 == USDC && token0 == POL)) {
            return FEE_HIGH; // Exotic pairs use 1.0%
        }

        // Default to medium fee
        return FEE_MEDIUM;
    }

    /**
     * @notice Get token address by index
     * @param tokenIndex Token index (0=ETH, 1=USDC, 2=POL)
     * @return tokenAddress Token address
     */
    function _getTokenAddress(uint256 tokenIndex) internal view returns (address tokenAddress) {
        if (tokenIndex == 0) return address(0); // ETH
        if (tokenIndex == 1) return USDC;
        if (tokenIndex == 2) return POL;
        revert Errors.InvalidTokenIndex();
    }

    /**
     * @notice Verify swap result against oracle prices for slippage protection
     * @param tokenIndexIn Input token index
     * @param tokenIndexOut Output token index
     * @param amountIn Actual input amount
     * @param amountOut Actual output amount
     */
    function _verifySwapResult(
        uint256 tokenIndexIn,
        uint256 tokenIndexOut,
        uint256 amountIn,
        uint256 amountOut
    ) internal view {
        // Get oracle prices
        bytes32[3] memory priceIds = [ETH_USD_ID, USDC_USD_ID, POL_USD_ID];

        (int64 priceIn, , , ) = pyth.getPrice(priceIds[tokenIndexIn]);
        (int64 priceOut, , , ) = pyth.getPrice(priceIds[tokenIndexOut]);

        // Calculate expected output based on oracle prices
        uint256 expectedValueUSD = LibMath.calculateUsdValue(amountIn, priceIn, _getTokenDecimals(tokenIndexIn));
        uint256 expectedAmountOut = _calculateTokenAmount(expectedValueUSD, priceOut, _getTokenDecimals(tokenIndexOut));

        // Allow up to 5% deviation from oracle price (to account for normal DEX slippage)
        uint256 maxDeviation = LibMath.calculateBps(expectedAmountOut, 500); // 5%

        if (amountOut < expectedAmountOut - maxDeviation) {
            revert Errors.ExcessiveSlippage();
        }
    }

    /**
     * @notice Get token decimals by index
     * @param tokenIndex Token index
     * @return decimals Token decimals
     */
    function _getTokenDecimals(uint256 tokenIndex) internal pure returns (uint8 decimals) {
        if (tokenIndex == 0) return 18; // ETH
        if (tokenIndex == 1) return 6;  // USDC
        if (tokenIndex == 2) return 18; // POL
        revert Errors.InvalidTokenIndex();
    }

    /**
     * @notice Calculate token amount from USD value and price
     * @param valueUSD USD value (18 decimals)
     * @param price Token price from oracle (8 decimals)
     * @param decimals Token decimals
     * @return amount Token amount
     */
    function _calculateTokenAmount(
        uint256 valueUSD,
        int64 price,
        uint8 decimals
    ) internal pure returns (uint256 amount) {
        uint256 absPrice = uint256(uint64(price > 0 ? price : -price));

        // Formula: (valueUSD * 10^decimals * 10^8) / (price * 10^18)
        // Simplified: (valueUSD * 10^decimals) / (price * 10^10)
        amount = (valueUSD * (10**decimals)) / (absPrice * 1e10);
    }

    // ============ Emergency Functions ============

    /**
     * @notice Emergency function to recover stuck tokens
     * @param token Token address (or address(0) for ETH)
     * @param amount Amount to recover
     */
    function emergencyRecover(address token, uint256 amount) external {
        require(msg.sender == vault, "Only vault can recover");

        if (token == address(0)) {
            (bool success, ) = vault.call{value: amount}("");
            require(success, "ETH recovery failed");
        } else {
            IERC20(token).transfer(vault, amount);
        }
    }

    // ============ Receive Function ============

    /**
     * @notice Receive ETH from WETH withdrawals
     */
    receive() external payable {
        // Only accept ETH from WETH or during swaps
        require(msg.sender == address(WETH) || msg.sender == address(router), "Unauthorized ETH");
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
    function approve(address spender, uint256 amount) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
}