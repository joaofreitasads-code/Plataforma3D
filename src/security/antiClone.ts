/**
 * Proteção anti-clonagem da Central 3D.
 *
 * Não existe proteção 100% contra cópia de um site, mas estas camadas deixam a cópia
 * inútil (o clone não funciona fora do domínio oficial) e dificultam copiar conteúdo:
 *  1. Trava de domínio: fora dos domínios oficiais a página some e redireciona para o site original.
 *  2. Bloqueio de exibição dentro de iframe de outro site (além do cabeçalho no vercel.json).
 *  3. Bloqueio de clique direito, arrastar imagens e atalhos de "ver código" / "salvar página".
 *  4. Aviso no console para quem abrir as ferramentas de desenvolvedor.
 */

// Domínio oficial (guardado codificado para não aparecer em texto puro no código publicado)
const OFFICIAL = atob('aHR0cHM6Ly9wbGF0YWZvcm1hMy1kLnZlcmNlbC5hcHA='); // https://plataforma3-d.vercel.app

function isAllowedHost(host: string): boolean {
  const h = host.toLowerCase();
  if (h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0' || h.endsWith('.localhost')) return true;
  if (h === new URL(OFFICIAL).hostname) return true;
  // Pré-visualizações da própria Vercel deste projeto (plataforma3-d-git-xxx.vercel.app)
  if (/^plataforma3-d(-[a-z0-9-]+)?\.vercel\.app$/.test(h)) return true;
  return false;
}

function lockClone(): void {
  try {
    document.documentElement.innerHTML =
      '<head><meta charset="utf-8"><title>Central 3D</title></head>' +
      '<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;' +
      'background:#0a0b0e;color:#fff;font-family:system-ui,sans-serif;text-align:center;padding:24px">' +
      '<div><h1 style="font-size:22px;margin:0 0 8px">Cópia não autorizada</h1>' +
      '<p style="color:#9ca3af;margin:0 0 16px">Esta página é uma cópia não oficial da Central 3D.</p>' +
      `<a href="${OFFICIAL}" style="color:#ff6a00;font-weight:700">Ir para o site oficial</a></div></body>`;
  } catch {
    // ignora
  }
  setTimeout(() => {
    try {
      window.location.replace(OFFICIAL);
    } catch {
      // ignora
    }
  }, 2500);
}

function blockFraming(): void {
  try {
    if (window.top && window.top !== window.self) {
      window.top.location.href = window.self.location.href;
    }
  } catch {
    // Iframe de outro domínio: não dá para acessar o topo, então esconde o conteúdo
    document.documentElement.style.display = 'none';
  }
}

function blockCopyShortcuts(): void {
  // Clique direito e arrastar em imagens (fotos dos modelos)
  document.addEventListener(
    'contextmenu',
    (e) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'IMG' || t.closest('img, picture, video, canvas'))) e.preventDefault();
    },
    { capture: true },
  );
  document.addEventListener(
    'dragstart',
    (e) => {
      const t = e.target as HTMLElement | null;
      if (t && t.tagName === 'IMG') e.preventDefault();
    },
    { capture: true },
  );

  // Atalhos: Ctrl+U (ver código), Ctrl+S (salvar página), Ctrl+Shift+I/J/C e F12 (ferramentas)
  document.addEventListener(
    'keydown',
    (e) => {
      const k = e.key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;
      if (
        e.key === 'F12' ||
        (ctrl && (k === 'u' || k === 's')) ||
        (ctrl && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) ||
        (e.metaKey && e.altKey && (k === 'i' || k === 'j' || k === 'c' || k === 'u'))
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    { capture: true },
  );

  // Imagens não arrastáveis nem selecionáveis
  const style = document.createElement('style');
  style.textContent = 'img{-webkit-user-drag:none;user-select:none;-webkit-touch-callout:none}';
  document.head.appendChild(style);
}

function consoleWarning(): void {
  try {
    console.log(
      '%cPARE!',
      'color:#ff3b30;font-size:42px;font-weight:900;text-shadow:1px 1px 0 #000',
    );
    console.log(
      '%cEsta é a plataforma oficial da Central 3D. Copiar, clonar ou redistribuir o site e seus conteúdos não é permitido.',
      'font-size:15px;color:#ff6a00;font-weight:700',
    );
  } catch {
    // ignora
  }
}

/** Retorna false quando a página está num domínio não autorizado (e já foi bloqueada). */
export function installAntiClone(): boolean {
  if (typeof window === 'undefined') return true;
  if (!isAllowedHost(window.location.hostname)) {
    lockClone();
    return false;
  }
  blockFraming();
  blockCopyShortcuts();
  consoleWarning();
  return true;
}
