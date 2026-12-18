// Seed D1 from db/seed.sql (generated from the old content JSON files).
// Usage: npm run db:seed:local   (after npm run db:migrate:local)
//        npm run db:seed:remote  (after creating the remote D1 database)
import { spawnSync } from 'node:child_process';
const remote = process.argv.includes('--remote');
const args = ['d1', 'execute', 'ips-kuro-db', remote ? '--remote' : '--local', '--file=db/seed.sql'];
console.log('Running: wrangler', args.join(' '));
const r = spawnSync('npx', ['wrangler', ...args], { stdio: 'inherit', shell: true });
process.exit(r.status ?? 1);
