// Empacota as rotas /api (src/server/apiApp.ts + dados do catálogo) num único arquivo JS
// para a função serverless da Vercel (api/index.mjs). Roda junto com "npm run build".
import { build } from 'esbuild';

await build({
  entryPoints: ['src/server/apiApp.ts'],
  outfile: 'api/_generated/apiApp.mjs',
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  // Dependências com código nativo/dinâmico ficam fora do pacote e são incluídas pela Vercel
  packages: 'external',
  logLevel: 'warning',
  legalComments: 'none',
});
console.log('API empacotada em api/_generated/apiApp.mjs');
