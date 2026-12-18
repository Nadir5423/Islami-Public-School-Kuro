// Generate ADMIN_PASSWORD_HASH (sha256 hex) from a password given on the command line.
// Usage: npm run admin:hash -- 'YourStrongPasswordHere'
// The password itself is never written to a file by this script.
import { createHash } from 'node:crypto';
const pw = process.argv[2];
if (!pw) { console.error('Usage: npm run admin:hash -- \'YourPassword\''); process.exit(1); }
if (pw.length < 10) console.warn('Warning: use a password of at least 10 characters.');
console.log(createHash('sha256').update(pw, 'utf8').digest('hex'));
