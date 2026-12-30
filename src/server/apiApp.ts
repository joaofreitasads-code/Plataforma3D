import express from 'express';
import { registerEmailAutomation } from './emailService.ts';
import { registerAiAssistant } from './aiAssistant.ts';
import { registerPushRoutes } from './pushService.ts';
import { registerTelegramBridge } from './telegramBridge.ts';

/**
 * Rotas /api da Central 3D (disparos, notificações, IA e Telegram).
 * Usado pelo server.ts (local / Node contínuo) e por api/index.ts (função da Vercel).
 */
export function registerApiRoutes(app: express.Express, options: { enableIntervalScheduler?: boolean } = {}) {
  registerEmailAutomation(app, options);
  registerAiAssistant(app);
  registerPushRoutes(app);
  registerTelegramBridge(app);
}

export function createApiApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  registerApiRoutes(app);
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Rota não encontrada.' });
  });
  return app;
}
