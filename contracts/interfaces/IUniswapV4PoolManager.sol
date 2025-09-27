// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IUniswapV4PoolManager
 * @notice Interface for Uniswap v4 PoolManager
 */
interface IUniswapV4PoolManager {
    /**
     * @notice Execute a swap through the pool manager
     * @param key The pool key
     * @param params The swap parameters
     * @param hookData Additional data for hooks
     * @return amount0 The amount of token0 swapped
     * @return amount1 The amount of token1 swapped
     */
    function swap(
        PoolKey calldata key,
        IPoolManager.SwapParams calldata params,
        bytes calldata hookData
    ) external returns (BalanceDelta, BalanceDelta);

    /**
     * @notice Get the current tick for a pool
     * @param key The pool key
     * @return sqrtPriceX96 The square root price in X96 format
     * @return tick The current tick
     * @return protocolFee The protocol fee
     * @return lpFee The liquidity provider fee
     */
    function getSlot0(PoolKey calldata key) 
        external 
        view 
        returns (
            uint160 sqrtPriceX96,
            int24 tick,
            uint24 protocolFee,
            uint24 lpFee
        );

    /**
     * @notice Get the liquidity for a pool
     * @param key The pool key
     * @return liquidity The current liquidity
     */
    function getLiquidity(PoolKey calldata key) 
        external 
        view 
        returns (uint128 liquidity);
}

/**
 * @title PoolKey
 * @notice Structure representing a pool key
 */
struct PoolKey {
    address currency0;
    address currency1;
    uint24 fee;
    int24 tickSpacing;
    address hooks;
}

/**
 * @title BalanceDelta
 * @notice Type alias for balance delta
 */
type BalanceDelta is int128;

/**
 * @title IPoolManager
 * @notice Interface for pool manager operations
 */
interface IPoolManager {
    /**
     * @notice Swap parameters
     */
    struct SwapParams {
        bool zeroForOne;
        int256 amountSpecified;
        uint160 sqrtPriceLimitX96;
    }
}
