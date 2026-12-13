const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Drizzle migration'larının `.sql` import'ları çözülebilsin.
config.resolver.sourceExts.push('sql');

module.exports = config;
