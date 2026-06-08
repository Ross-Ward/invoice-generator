import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const C = require('./core.js');
let fails = 0;
const ok = (n, c) => { if (!c) { fails++; console.error('  FAIL: ' + n); } };
const approx = (a, b) => Math.abs(a - b) < 1e-9;

const d=C.create(); d.text(72,72,'x'); const b=Buffer.from(d.save()).toString('latin1'); ok('valid pdf', b.startsWith('%PDF-')&&b.trimEnd().endsWith('%%EOF'));

if (fails) { console.error('document-pdf/invoice-generator: ' + fails + ' failed'); process.exit(1); }
else console.log('document-pdf/invoice-generator: ok');
