// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IOracleGuardHook
 * @notice Interface for Oracle Guard Hook that enforces price bands and staleness
 */
interface IOracleGuardHook {
    /**
     * @notice Validate swap parameters against oracle constraints
     * @param tokenIn Input token address
     * @param tokenOut Output token address
     * @param amountIn Input amount
     * @param amountOut Output amount
     * @param maxSlippageBps Maximum allowed slippage in basis points
     * @return isValid True if swap is valid according to oracle constraints
     */
    function validateSwap(
        address tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 amountOut,
        uint256 maxSlippageBps
    ) external view returns (bool isValid);

    /**
     * @notice Get the current price for a token pair
     * @param tokenA First token address
     * @param tokenB Second token address
     * @return price The current price (tokenB per tokenA)
     * @return confidence The confidence interval
     * @return publishTime The publish time of the price
     */
    function getPrice(
        address tokenA,
        address tokenB
    ) external view returns (
        uint256 price,
        uint256 confidence,
        uint64 publishTime
    );

    /**
     * @notice Check if a price is stale
     * @param tokenA First token address
     * @param tokenB Second token address
     * @param maxAge Maximum age in seconds
     * @return isStale True if price is stale
     */
    function isPriceStale(
        address tokenA,
        address tokenB,
        uint32 maxAge
    ) external view returns (bool isStale);

    /**
     * @notice Get the maximum slippage allowed for a token pair
     * @param tokenA First token address
     * @param tokenB Second token address
     * @return maxSlippageBps Maximum slippage in basis points
     */
    function getMaxSlippage(
        address tokenA,
        address tokenB
    ) external view returns (uint256 maxSlippageBps);
}
