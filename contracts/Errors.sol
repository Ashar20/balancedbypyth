// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title Errors
 * @notice Custom errors for RebalancerVault
 */
library Errors {
    // Target allocation errors
    error InvalidTargets();
    error TargetSumNot10000();
    
    // Oracle errors
    error PriceStale();
    error OracleNotSet();
    error InvalidPriceFeed();
    
    // Rebalancing errors
    error NoRebalanceNeeded();
    error RebalanceTooSoon();
    error SlippageExceeded();
    error MaxSlippageExceeded();
    
    // Asset errors
    error UnsupportedAsset();
    error ZeroAmount();
    error InsufficientBalance();
    error InsufficientShares();
    
    // Access control errors
    error Unauthorized();
    error NotOwner();
    error NotKeeper();
    
    // Pause errors
    error DepositsPaused();
    error WithdrawalsPaused();
    error RebalancingPaused();
    
    // Parameter errors
    error InvalidParameter();
    error ParameterOutOfRange();
    error InvalidAddress();
    
    // Vault errors
    error VaultNotInitialized();
    error InvalidSharePrice();
    error ShareCalculationError();
    
    // External contract errors
    error SwapFailed();
    error TransferFailed();
    error ApprovalFailed();

    // Uniswap integration errors
    error NotVault();
    error SameToken();
    error InvalidTokenIndex();
    error ExcessiveSlippage();
    error InsufficientLiquidity();
    error SwapDeadlineExceeded();
}
