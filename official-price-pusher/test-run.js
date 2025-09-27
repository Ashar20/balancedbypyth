#!/usr/bin/env node

console.log('🚀 Simple Pyth Price Pusher Test');
console.log('================================');

// Import and run the main function
try {
  console.log('Loading pusher...');
  require('./lib/simple-pusher.js');
  console.log('Pusher loaded successfully!');
} catch (error) {
  console.error('❌ Error loading pusher:', error);
  process.exit(1);
}
