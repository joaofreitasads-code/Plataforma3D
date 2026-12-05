// Função serverless da Vercel: atende todas as rotas /api/* (ver "rewrites" no vercel.json).
// O arquivo _generated/apiApp.mjs é criado por scripts/build-api.mjs durante o build.
import { createApiApp } from './_generated/apiApp.mjs';

export default createApiApp();
