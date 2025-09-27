const { createPublicClient, http } = require('viem');
const { baseSepolia } = require('viem/chains');

async function checkTransaction() {
  const publicClient = createPublicClient({
    chain: baseSepolia,
    transport: http('https://sepolia.base.org')
  });

  const txHash = '0x41221f0927217222c2cfc51c8202bea90d495564250f568bbc788c5a053e3399';
  
  try {
    console.log('🔍 Checking transaction:', txHash);
    
    const receipt = await publicClient.getTransactionReceipt({ hash: txHash });
    
    console.log('📋 Transaction Receipt:');
    console.log('   Status:', receipt.status);
    console.log('   Block:', receipt.blockNumber.toString());
    console.log('   Gas Used:', receipt.gasUsed.toString());
    console.log('   Logs:', receipt.logs.length);
    
    if (receipt.status === 'reverted') {
      console.log('❌ Transaction was reverted');
      
      // Try to get the transaction details
      const tx = await publicClient.getTransaction({ hash: txHash });
      console.log('📤 Transaction Details:');
      console.log('   To:', tx.to);
      console.log('   Value:', tx.value.toString());
      console.log('   Gas:', tx.gas.toString());
      console.log('   Gas Price:', tx.gasPrice?.toString() || 'N/A');
    }
    
  } catch (error) {
    console.error('❌ Error checking transaction:', error.message);
  }
}

checkTransaction();
