module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Drizzle migration'ları: `.sql` dosyaları bundle'a metin olarak gömülür.
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
