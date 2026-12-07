// Faqat Jest uchun (Vite o'zining esbuild'ini ishlatadi).
// package.json da "type": "module" bo'lgani uchun fayl kengaytmasi .cjs.
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
};
