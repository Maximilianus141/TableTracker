import { copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Fresh clones do not contain the git-ignored environment.ts. Create it from the
// committed example so `npm start`, `npm run build` and the tests can compile.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envDir = join(root, 'src', 'environments');
const target = join(envDir, 'environment.ts');
const example = join(envDir, 'environment.example.ts');

if (!existsSync(target)) {
  copyFileSync(example, target);
  console.log('Created src/environments/environment.ts from environment.example.ts');
}
