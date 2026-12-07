// Har bir test fayli oldidan ishlaydi (modullar yuklanishidan OLDIN).
// Testlar haqiqiy uploads/ papkasiga yozmasligi uchun vaqtinchalik papka beramiz.
const os = require('os');
const path = require('path');

process.env.UPLOADS_DIR = path.join(
  os.tmpdir(),
  `kitobshop-test-${process.pid}-${Math.random().toString(36).slice(2)}`,
);
process.env.JWT_SECRET = 'test-secret';
