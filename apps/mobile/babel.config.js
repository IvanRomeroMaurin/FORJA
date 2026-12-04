module.exports = function (api) {
  api.cache(true);
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
    plugins: [
      // Permite importar migraciones SQL generadas por Drizzle directamente en el bundle offline.
      ['inline-import', { extensions: ['.sql'] }],
    ],
  };
};
