const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// SDK 53 flips on 'exports' resolution by default. Turn it off so Metro
// picks React Native/CJS entries that don't use 'import.meta'.
config.resolver.unstable_enablePackageExports = false;

// Prefer RN/browser/main fields explicitly.
config.resolver.mainFields = ['react-native', 'browser', 'main'];

module.exports = config;
