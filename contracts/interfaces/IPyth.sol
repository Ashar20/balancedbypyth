// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IPyth
 * @notice Interface for Pyth price oracle contract
 */
interface IPyth {
    /**
     * @notice Get the latest price for a price feed
     * @param id The price feed ID
     * @return price The latest price
     * @return confidence The confidence interval
     * @return exponent The price exponent
     * @return publishTime The publish time of the price
     */
    function getPrice(bytes32 id) 
        external 
        view 
        returns (
            int64 price,
            uint64 confidence,
            int32 exponent,
            uint64 publishTime
        );

    /**
     * @notice Get the latest price for a price feed with staleness check
     * @param id The price feed ID
     * @param maxAge Maximum age of the price in seconds
     * @return price The latest price
     * @return confidence The confidence interval
     * @return exponent The price exponent
     * @return publishTime The publish time of the price
     */
    function getPriceNoOlderThan(bytes32 id, uint256 maxAge)
        external
        view
        returns (
            int64 price,
            uint64 confidence,
            int32 exponent,
            uint64 publishTime
        );

    /**
     * @notice Get the update fee for updating price feeds
     * @param updateData Array of price update data
     * @return fee The update fee in wei
     */
    function getUpdateFee(bytes[] calldata updateData) 
        external 
        view 
        returns (uint256 fee);

    /**
     * @notice Update price feeds with signed data
     * @param updateData Array of price update data
     */
    function updatePriceFeeds(bytes[] calldata updateData) 
        external 
        payable;

    /**
     * @notice Update price feeds with signed data and pay fee
     * @param updateData Array of price update data
     * @param priceIds Array of price feed IDs
     * @param publishTimes Array of publish times
     */
    function updatePriceFeedsIfNecessary(
        bytes[] calldata updateData,
        bytes32[] calldata priceIds,
        uint64[] calldata publishTimes
    ) external payable;
}
