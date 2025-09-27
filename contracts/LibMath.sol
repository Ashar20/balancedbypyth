// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title LibMath
 * @notice Mathematical operations and utilities for RebalancerVault
 */
library LibMath {
    uint256 public constant BASIS_POINTS = 10000;
    uint256 public constant PRECISION = 1e18;
    
    /**
     * @notice Calculate percentage using basis points
     * @param amount The amount to calculate percentage of
     * @param bps The basis points (e.g., 5000 = 50%)
     * @return The calculated percentage amount
     */
    function calculateBps(uint256 amount, uint256 bps) internal pure returns (uint256) {
        return (amount * bps) / BASIS_POINTS;
    }
    
    /**
     * @notice Calculate basis points from two amounts
     * @param part The part amount
     * @param total The total amount
     * @return The basis points representation
     */
    function toBps(uint256 part, uint256 total) internal pure returns (uint256) {
        if (total == 0) return 0;
        return (part * BASIS_POINTS) / total;
    }
    
    /**
     * @notice Calculate absolute difference between two values
     * @param a First value
     * @param b Second value
     * @return Absolute difference
     */
    function absDiff(uint256 a, uint256 b) internal pure returns (uint256) {
        return a > b ? a - b : b - a;
    }
    
    /**
     * @notice Calculate total drift from target allocations
     * @param current Current allocation in basis points
     * @param target Target allocation in basis points
     * @return Total drift in basis points
     */
    function calculateDrift(uint256[3] memory current, uint256[3] memory target) 
        internal 
        pure 
        returns (uint256) 
    {
        uint256 totalDrift = 0;
        for (uint256 i = 0; i < 3; i++) {
            totalDrift += absDiff(current[i], target[i]);
        }
        return totalDrift / 2; // Divide by 2 to avoid double counting
    }
    
    /**
     * @notice Calculate shares to mint based on deposit amount and current share price
     * @param amount Deposit amount
     * @param totalAssets Total assets in vault
     * @param totalShares Total shares outstanding
     * @return Shares to mint
     */
    function calculateShares(
        uint256 amount,
        uint256 totalAssets,
        uint256 totalShares
    ) internal pure returns (uint256) {
        if (totalShares == 0) {
            return amount; // First deposit: 1:1 ratio
        }
        return (amount * totalShares) / totalAssets;
    }
    
    /**
     * @notice Calculate assets to withdraw based on shares and current share price
     * @param shares Shares to burn
     * @param totalAssets Total assets in vault
     * @param totalShares Total shares outstanding
     * @return Assets to withdraw
     */
    function calculateAssets(
        uint256 shares,
        uint256 totalAssets,
        uint256 totalShares
    ) internal pure returns (uint256) {
        if (totalShares == 0) return 0;
        return (shares * totalAssets) / totalShares;
    }
    
    /**
     * @notice Calculate USD value of token amount using price
     * @param amount Token amount
     * @param price Token price (with proper decimals)
     * @param decimals Token decimals
     * @return USD value in 18 decimals
     */
    function calculateUsdValue(
        uint256 amount,
        int64 price,
        uint8 decimals
    ) internal pure returns (uint256) {
        // Convert price to uint256 and handle negative prices
        uint256 absPrice;
        if (price < 0) {
            absPrice = uint256(uint64(-price));
        } else {
            absPrice = uint256(uint64(price));
        }
        
        // Pyth prices are in 8 decimals, we want USD value in 18 decimals
        // Formula: (amount * price) / (10^decimals) * (10^18) / (10^8)
        // Simplified: (amount * price * 10^(18-8)) / (10^decimals)
        // = (amount * price * 10^10) / (10^decimals)
        
        if (decimals <= 18) {
            return (amount * absPrice * 1e10) / (10**decimals);
        } else {
            // Handle case where token has more than 18 decimals (rare)
            return (amount * absPrice) / (10**(decimals - 8));
        }
    }
    
    /**
     * @notice Check if price is stale based on publish time
     * @param publishTime Price publish time
     * @param maxAge Maximum age in seconds
     * @return True if price is stale
     */
    function isPriceStale(uint64 publishTime, uint32 maxAge) internal view returns (bool) {
        return block.timestamp - publishTime > maxAge;
    }
    
    /**
     * @notice Calculate minimum amount out with slippage protection
     * @param amountIn Input amount
     * @param slippageBps Slippage in basis points
     * @return Minimum amount out
     */
    function calculateMinAmountOut(uint256 amountIn, uint256 slippageBps) 
        internal 
        pure 
        returns (uint256) 
    {
        uint256 slippageAmount = calculateBps(amountIn, slippageBps);
        return amountIn - slippageAmount;
    }
    
    /**
     * @notice Calculate swap amount needed to reach target allocation
     * @param current Current allocation in basis points
     * @param target Target allocation in basis points
     * @param totalValue Total portfolio value
     * @return Swap amount needed (positive = buy, negative = sell)
     */
    function calculateSwapAmount(
        uint256 current,
        uint256 target,
        uint256 totalValue
    ) internal pure returns (int256) {
        uint256 targetAmount = calculateBps(totalValue, target);
        uint256 currentAmount = calculateBps(totalValue, current);
        
        if (targetAmount > currentAmount) {
            return int256(targetAmount - currentAmount);
        } else {
            return -int256(currentAmount - targetAmount);
        }
    }
}
