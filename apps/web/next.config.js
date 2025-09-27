/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Aggressively block React Native dependencies
      config.resolve.fallback = {
        ...config.resolve.fallback,
        '@react-native-async-storage/async-storage': false,
        '@react-native-community/async-storage': false,
        'react-native': false,
        'react-native-get-random-values': false,
      }
      
      config.resolve.alias = {
        ...config.resolve.alias,
        '@react-native-async-storage/async-storage': false,
        '@react-native-community/async-storage': false,
        'react-native': false,
        'react-native-get-random-values': false,
      }

      // Ignore React Native modules completely
      config.externals = {
        ...config.externals,
        '@react-native-async-storage/async-storage': 'false',
        'react-native': 'false',
      }
    }
    return config
  },
}

module.exports = nextConfig
