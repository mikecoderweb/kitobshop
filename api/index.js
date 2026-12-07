// Vercel funksiyasi: butun NestJS API shu yerdan ishlaydi (backend/src/serverless.ts, build'dan keyin backend/dist/serverless.js)
module.exports = require('../backend/dist/serverless').default;
