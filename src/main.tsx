import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { installAntiClone } from './security/antiClone';
import { startTranslator } from './i18n';

if (installAntiClone()) {
  registerSW({
    immediate: true,
  });

  createRoot(document.getElementById('root')!).render(<App />);
  void startTranslator();
}
