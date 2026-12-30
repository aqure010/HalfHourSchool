// "npm run build". The built lessons are kept in the repository, so Cloudflare only has to publish them.
// Building them needs Python with NumPy, pandas, Matplotlib and openpyxl, which its build machines do not have.
import { execSync } from 'node:child_process';
if (process.env.WORKERS_CI) console.log('Cloudflare build: using the lessons already built in public/.');
else for (const x of ['build', 'courses']) execSync(`node scripts/${x}.mjs`, { stdio: 'inherit' });
