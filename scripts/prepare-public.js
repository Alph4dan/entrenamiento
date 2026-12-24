import { cpSync, mkdirSync } from 'node:fs';

// Conservar las rutas relativas de index.html tanto en local como en Vercel.
mkdirSync('public', { recursive: true });
for (const path of ['index.html', 'dist', 'assets']) {
  cpSync(path, `public/${path}`, { recursive: true });
}
