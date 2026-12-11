// Tiny API-only Expo Router project (see DESIGN.md). It reuses the app's node_modules and src/ so nothing is
// installed twice, and it never loads the app's screens (native-only modules can't be evaluated on the server).
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const root = path.resolve(__dirname, '..');
const config = getDefaultConfig(__dirname);
config.watchFolders = [root];
config.resolver.nodeModulesPaths = [path.resolve(root, 'node_modules')];
module.exports = config;
