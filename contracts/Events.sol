// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title Events
 * @notice Event definitions for RebalancerVault
 */
library Events {
    // Deposit events
    event Deposited(
        address indexed user,
        address indexed token,
        uint256 amount,
        uint256 sharesMinted
    );

    // Withdrawal events
    event Withdrawn(
        address indexed user,
        uint256 sharesBurned,
        uint256 amountETH,
        uint256 amountUSDC,
        uint256 amountPOL
    );

    // Rebalancing events
    event Rebalanced(
        address indexed caller,
        uint256 timestamp,
        address tokenSold,
        uint256 amountSold,
        address tokenBought,
        uint256 amountBought,
        uint256 driftBeforeBps,
        uint256 driftAfterBps
    );

    // Configuration events
    event TargetsUpdated(
        uint16 ethTargetBps,
        uint16 usdcTargetBps,
        uint16 polTargetBps
    );

    event ParamsUpdated(
        uint16 driftBps,
        uint16 bandBps,
        uint32 maxAgeSecs,
        uint32 minRebalanceInterval
    );

    event OracleUpdated(
        address pyth,
        bytes32 ethUsdId,
        bytes32 usdcUsdId,
        bytes32 polUsdId
    );

    event InfraUpdated(
        address poolManager,
        address hook
    );

    // Pause events
    event Paused(
        address indexed by,
        bytes32 what
    );

    event Unpaused(
        address indexed by,
        bytes32 what
    );

    // Fee events
    event FeeUpdated(
        uint16 feeBps,
        address feeRecipient
    );

    event FeeCollected(
        address indexed recipient,
        uint256 amount
    );

    // Emergency events
    event EmergencyWithdraw(
        address indexed token,
        uint256 amount,
        address indexed to
    );

    // Keeper events
    event KeeperUpdated(
        address indexed oldKeeper,
        address indexed newKeeper
    );

    // Price update events
    event PriceUpdated(
        bytes32 indexed priceId,
        int64 price,
        uint64 confidence,
        uint32 publishTime
    );
}
