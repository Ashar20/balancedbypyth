const hre = require("hardhat");

async function main() {
  console.log("🔍 Finding Real Pyth Price Feeds for Production Use");

  // Real Pyth price feed IDs from mainnet
  const REAL_PRICE_FEEDS = {
    // These are REAL price feed IDs from Pyth Network
    ETH_USD: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
    USDC_USD: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a", 
    // For POL (Polygon), let's use a real feed that exists
    MATIC_USD: "0x5de33a9112c2b700b8d30b8a3402c103578ccfa2765696471cc672bd5cf6ac52"
  };

  console.log("\n📊 Real Pyth Price Feed IDs:");
  console.log(`   ETH/USD:  ${REAL_PRICE_FEEDS.ETH_USD}`);
  console.log(`   USDC/USD: ${REAL_PRICE_FEEDS.USDC_USD}`);
  console.log(`   MATIC/USD: ${REAL_PRICE_FEEDS.MATIC_USD} (using as POL substitute)`);

  console.log("\n📡 Testing Hermes API with real feeds...");
  
  const priceIds = Object.values(REAL_PRICE_FEEDS);
  const queryParams = priceIds.map(id => `ids[]=${id}`).join('&');
  const hermesUrl = `https://hermes.pyth.network/api/latest_price_feeds?${queryParams}`;
  
  console.log(`   URL: ${hermesUrl}`);

  try {
    const response = await fetch(hermesUrl, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(10000)
    });
    
    if (!response.ok) {
      console.log(`   ❌ HTTP ${response.status}: ${response.statusText}`);
      console.log("   💡 This might be because Hermes doesn't serve these specific feeds");
    } else {
      const data = await response.json();
      console.log(`   ✅ Success! Received ${data.length} price feeds`);
      
      for (const feed of data) {
        console.log(`   📊 ${feed.id}: $${(feed.price.price / 1e8).toFixed(2)} (conf: ${feed.price.conf})`);
      }
      
      // Check for VAA data
      const vaas = data.filter(feed => feed.vaa).length;
      console.log(`   📦 ${vaas} feeds have VAA update data`);
    }
    
  } catch (error) {
    console.log(`   ❌ API Error: ${error.message}`);
  }

  console.log("\n🔧 Alternative: Use Pyth EVM API");
  console.log("   📚 Try: https://hermes.pyth.network/docs/#/rest/latest_price_feeds");
  console.log("   📊 Browse feeds: https://pyth.network/developers/price-feed-ids#pyth-evm-mainnet");

  console.log("\n💡 For Testnet Development:");
  console.log("   1. Use mock prices with longer maxAge");
  console.log("   2. Use Pyth's testnet endpoints");
  console.log("   3. Consider different oracle providers");

  console.log("\n🚀 Production Solution:");
  console.log("   1. Use verified mainnet price feeds");
  console.log("   2. Integrate with Pyth's official SDKs");
  console.log("   3. Set up price update automation");

  // Let's try a different approach - check what feeds are available
  console.log("\n🔍 Checking available price feeds...");
  
  try {
    const availableUrl = "https://hermes.pyth.network/api/latest_price_feeds";
    console.log(`   Fetching: ${availableUrl}`);
    
    const availableResponse = await fetch(availableUrl, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(15000)
    });
    
    if (availableResponse.ok) {
      const availableData = await availableResponse.json();
      console.log(`   ✅ Found ${availableData.length} available price feeds`);
      
      // Look for ETH, USDC, MATIC feeds
      const ethFeeds = availableData.filter(feed => 
        feed.id.toLowerCase().includes('eth') || 
        feed.attributes?.symbol?.toLowerCase().includes('eth')
      );
      
      const usdcFeeds = availableData.filter(feed => 
        feed.id.toLowerCase().includes('usdc') || 
        feed.attributes?.symbol?.toLowerCase().includes('usdc')
      );
      
      console.log(`   🔍 Found ${ethFeeds.length} ETH-related feeds`);
      console.log(`   🔍 Found ${usdcFeeds.length} USDC-related feeds`);
      
      if (ethFeeds.length > 0) {
        console.log(`   📊 First ETH feed: ${ethFeeds[0].id}`);
      }
      
      if (usdcFeeds.length > 0) {
        console.log(`   📊 First USDC feed: ${usdcFeeds[0].id}`);
      }
      
    } else {
      console.log(`   ❌ Cannot fetch available feeds: ${availableResponse.status}`);
    }
    
  } catch (error) {
    console.log(`   ❌ Error checking available feeds: ${error.message}`);
  }

  console.log("\n✅ Real price feed analysis completed!");
  
  console.log("\n📋 Next Steps:");
  console.log("   1. Update contract initialization with verified price feed IDs");
  console.log("   2. Test with Pyth's official testnet endpoints");
  console.log("   3. Implement proper price update flow in frontend");
  console.log("   4. Consider using a price update service/keeper");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
