const path = require('path');

module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'babel-plugin-module-resolver',
        {
          root: [path.resolve(__dirname)],
          extensions: ['.ios.js', '.android.js', '.js', '.jsx', '.ts', '.tsx', '.json'],
          alias: {
            '@/features': './src/features',
            '@/shared': './src/shared',
            '@/services': './src/services',
            '@/constants': './constants',
          },
        },
      ],
    ],
  };
};
