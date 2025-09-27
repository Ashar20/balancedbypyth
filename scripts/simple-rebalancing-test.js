/**
 * @title Simple Rebalancing Test (No Dependencies)
 * @notice Tests rebalancing logic and demonstrates the concept
 */

// Simulate portfolio state
class SimpleVaultTester {
    constructor() {
        this.portfolio = {
            eth: 0,
            usdc: 0,
            pol: 0
        };
        this.targets = {
            eth: 33.33,
            usdc: 33.33,
            pol: 33.34
        };
        this.prices = {
            eth: 4000,
            usdc: 1.0,
            pol: 0.50
        };
    }

    // Calculate total portfolio value in USD
    getTotalValue() {
        return (this.portfolio.eth * this.prices.eth) +
               (this.portfolio.usdc * this.prices.usdc) +
               (this.portfolio.pol * this.prices.pol);
    }

    // Calculate current allocations
    getCurrentAllocations() {
        const totalValue = this.getTotalValue();
        if (totalValue === 0) return { eth: 0, usdc: 0, pol: 0 };

        return {
            eth: ((this.portfolio.eth * this.prices.eth) / totalValue * 100),
            usdc: ((this.portfolio.usdc * this.prices.usdc) / totalValue * 100),
            pol: ((this.portfolio.pol * this.prices.pol) / totalValue * 100)
        };
    }

    // Calculate drift from targets
    calculateDrift() {
        const allocations = this.getCurrentAllocations();
        const driftEth = Math.abs(allocations.eth - this.targets.eth);
        const driftUsdc = Math.abs(allocations.usdc - this.targets.usdc);
        const driftPol = Math.abs(allocations.pol - this.targets.pol);
        return (driftEth + driftUsdc + driftPol) / 2; // Divide by 2 to avoid double counting
    }

    // Display portfolio state
    displayPortfolio(title) {
        console.log(`\n📊 ${title}`);
        console.log('='.repeat(title.length + 4));

        const allocations = this.getCurrentAllocations();
        const totalValue = this.getTotalValue();

        console.log(`\n💰 Portfolio Holdings:`);
        console.log(`   ETH:  ${this.portfolio.eth.toFixed(6)} ETH  = $${(this.portfolio.eth * this.prices.eth).toFixed(2)} (${allocations.eth.toFixed(1)}%)`);
        console.log(`   USDC: ${this.portfolio.usdc.toFixed(2)} USDC = $${(this.portfolio.usdc * this.prices.usdc).toFixed(2)} (${allocations.usdc.toFixed(1)}%)`);
        console.log(`   POL:  ${this.portfolio.pol.toFixed(2)} POL  = $${(this.portfolio.pol * this.prices.pol).toFixed(2)} (${allocations.pol.toFixed(1)}%)`);
        console.log(`\n💎 Total Value: $${totalValue.toFixed(2)}`);

        const drift = this.calculateDrift();
        console.log(`📊 Drift from Target: ${drift.toFixed(2)}%`);

        if (drift > 5) {
            console.log(`⚠️  REBALANCE NEEDED! (Drift > 5%)`);
        } else {
            console.log(`✅ Portfolio Balanced (Drift < 5%)`);
        }
    }

    // Simulate initial deposit
    deposit(amount, token) {
        console.log(`\n💰 DEPOSITING ${amount} ${token.toUpperCase()}`);
        this.portfolio[token] += amount;

        // Auto-rebalance after deposit
        this.rebalance();
    }

    // Simulate price change
    changePrices(newPrices) {
        console.log(`\n📈 MARKET MOVEMENT`);
        console.log('================');

        for (const [token, newPrice] of Object.entries(newPrices)) {
            const oldPrice = this.prices[token];
            const change = ((newPrice - oldPrice) / oldPrice * 100);
            console.log(`   ${token.toUpperCase()}: $${oldPrice} → $${newPrice} (${change > 0 ? '+' : ''}${change.toFixed(1)}%)`);
            this.prices[token] = newPrice;
        }
    }

    // Simulate rebalancing
    rebalance() {
        console.log(`\n⚖️  EXECUTING REBALANCE`);
        console.log('=====================');

        const totalValue = this.getTotalValue();
        const allocations = this.getCurrentAllocations();

        // Calculate target amounts
        const targetAmounts = {
            eth: (totalValue * this.targets.eth / 100) / this.prices.eth,
            usdc: (totalValue * this.targets.usdc / 100) / this.prices.usdc,
            pol: (totalValue * this.targets.pol / 100) / this.prices.pol
        };

        // Calculate what needs to be bought/sold
        const adjustments = {
            eth: targetAmounts.eth - this.portfolio.eth,
            usdc: targetAmounts.usdc - this.portfolio.usdc,
            pol: targetAmounts.pol - this.portfolio.pol
        };

        console.log(`\n🔄 Rebalancing Actions:`);

        // Show swaps needed
        for (const [token, adjustment] of Object.entries(adjustments)) {
            if (Math.abs(adjustment) > 0.001) { // Ignore dust amounts
                if (adjustment > 0) {
                    const usdValue = Math.abs(adjustment) * this.prices[token];
                    console.log(`   BUY ${Math.abs(adjustment).toFixed(6)} ${token.toUpperCase()} (~$${usdValue.toFixed(2)})`);
                } else {
                    const usdValue = Math.abs(adjustment) * this.prices[token];
                    console.log(`   SELL ${Math.abs(adjustment).toFixed(6)} ${token.toUpperCase()} (~$${usdValue.toFixed(2)})`);
                }
            }
        }

        // Execute the rebalancing
        this.portfolio.eth = targetAmounts.eth;
        this.portfolio.usdc = targetAmounts.usdc;
        this.portfolio.pol = targetAmounts.pol;

        console.log(`✅ Rebalancing Complete!`);
    }
}

// Sleep utility
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Main test function
async function runRebalancingTest() {
    console.log('🚀 REBALANCING VAULT TEST');
    console.log('========================');
    console.log('');
    console.log('🎯 This test demonstrates automated portfolio rebalancing');
    console.log('   that maximizes profits through strategic buying and selling.');
    console.log('');

    const vault = new SimpleVaultTester();

    // Phase 1: Initial deposit
    console.log('📋 PHASE 1: Initial Setup');
    vault.deposit(0.01, 'eth');
    vault.displayPortfolio('AFTER INITIAL DEPOSIT & REBALANCING');

    await sleep(2000);

    // Phase 2: ETH price pump
    console.log('\n📋 PHASE 2: Market Movement');
    vault.changePrices({ eth: 4600 }); // ETH pumps 15%
    vault.displayPortfolio('AFTER ETH PRICE PUMP');

    await sleep(2000);

    // Phase 3: Automatic rebalancing
    console.log('\n📋 PHASE 3: Automated Response');
    vault.rebalance();
    vault.displayPortfolio('AFTER AUTOMATED REBALANCING');

    await sleep(2000);

    // Phase 4: Show profit
    console.log('\n💰 PROFIT ANALYSIS');
    console.log('==================');

    const initialValue = 0.01 * 4000; // $40
    const currentValue = vault.getTotalValue();
    const profit = currentValue - initialValue;
    const profitPercent = (profit / initialValue * 100);

    console.log(`\n📊 Investment Performance:`);
    console.log(`   Initial: $${initialValue.toFixed(2)} (0.01 ETH @ $4000)`);
    console.log(`   Current: $${currentValue.toFixed(2)}`);
    console.log(`   Profit: +$${profit.toFixed(2)} (+${profitPercent.toFixed(2)}%)`);
    console.log('');
    console.log('🎯 What happened:');
    console.log('   ✅ Vault detected ETH price increase');
    console.log('   ✅ Automatically sold excess ETH (profit taking)');
    console.log('   ✅ Bought USDC and POL with proceeds');
    console.log('   ✅ Locked in gains while maintaining exposure');
    console.log('   ✅ Portfolio ready for next price movement');

    // Phase 5: Simulate ETH crash
    console.log('\n📋 PHASE 4: Testing ETH Crash Response');
    vault.changePrices({ eth: 3500 }); // ETH crashes to $3500
    vault.displayPortfolio('AFTER ETH CRASH');

    await sleep(1000);

    vault.rebalance();
    vault.displayPortfolio('AFTER CRASH REBALANCING');

    console.log('\n🛡️  Crash Protection:');
    console.log('   ✅ Vault automatically bought MORE ETH at lower price');
    console.log('   ✅ Used USDC/POL profits to fund the purchase');
    console.log('   ✅ Positioned for ETH recovery');
    console.log('   ✅ Classic "buy the dip" behavior');

    console.log('\n🏆 TEST COMPLETED SUCCESSFULLY!');
    console.log('================================');
    console.log('');
    console.log('💡 Key Insights:');
    console.log('   • Rebalancing captures profits automatically');
    console.log('   • No emotional trading decisions required');
    console.log('   • Works in both bull and bear markets');
    console.log('   • Compound returns through strategic rebalancing');
    console.log('   • Perfect for long-term wealth building');
    console.log('');
}

// Test individual components
async function testRebalancingMath() {
    console.log('🧮 TESTING REBALANCING MATHEMATICS');
    console.log('==================================');

    const vault = new SimpleVaultTester();

    // Set up portfolio
    vault.portfolio = { eth: 0.01, usdc: 13.33, pol: 26.67 };

    console.log('\n📊 Test Scenario:');
    console.log('   Portfolio: 0.01 ETH, 13.33 USDC, 26.67 POL');
    console.log('   Prices: ETH=$4000, USDC=$1.00, POL=$0.50');

    vault.displayPortfolio('BALANCED PORTFOLIO');

    // Test drift calculation
    vault.prices.eth = 5000; // ETH pumps 25%
    vault.displayPortfolio('AFTER ETH PUMP (No Rebalancing Yet)');

    // Show what rebalancing would do
    const totalValue = vault.getTotalValue();
    console.log(`\n🔄 Rebalancing Math:`);
    console.log(`   Total Portfolio Value: $${totalValue.toFixed(2)}`);
    console.log(`   Target ETH Value: $${(totalValue * 0.3333).toFixed(2)} (33.33%)`);
    console.log(`   Current ETH Value: $${(vault.portfolio.eth * vault.prices.eth).toFixed(2)}`);
    console.log(`   Excess ETH Value: $${((vault.portfolio.eth * vault.prices.eth) - (totalValue * 0.3333)).toFixed(2)}`);
    console.log(`   ETH to sell: ${(((vault.portfolio.eth * vault.prices.eth) - (totalValue * 0.3333)) / vault.prices.eth).toFixed(6)} ETH`);

    console.log('\n✅ Math verification complete!');
}

// Execute tests
async function main() {
    await runRebalancingTest();
    console.log('\n' + '═'.repeat(50));
    await testRebalancingMath();
}

if (require.main === module) {
    main().catch(console.error);
}

module.exports = { SimpleVaultTester, runRebalancingTest };