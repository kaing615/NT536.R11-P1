import { rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The static game never uses the lab's SIP account pool.
rmSync(fileURLToPath(new URL('../dist/accounts.json', import.meta.url)), { force: true });
writeFileSync(new URL('../dist/.nojekyll', import.meta.url), '');
console.log('Pages artifact ready: static game assets only, no SIP account pool.');
