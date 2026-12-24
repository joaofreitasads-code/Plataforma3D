import { createRoot } from 'react-dom/client';
import EntregaApp from './EntregaApp';
import '../index.css';
import { installAntiClone } from '../security/antiClone';

if (installAntiClone()) {
  createRoot(document.getElementById('root')!).render(<EntregaApp />);
}
