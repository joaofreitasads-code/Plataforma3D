/**
 * Idioma da Área de Membros (Português / English).
 *
 * O português é o texto original dos componentes. Com "en" ligado, um tradutor
 * troca na tela cada texto que está no dicionário (en.json), inclusive o que
 * aparece depois (cartões, janelas, menus). O dicionário só é baixado quando
 * alguém escolhe inglês, para não pesar para quem usa em português.
 */
export type Lang = 'pt' | 'en';

const STORAGE_KEY = 'central3d_lang';
const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'] as const;
const EDGE = /^([\s!.,:;•–—()"“”'’*→←↓]*)(.*?)([\s!.,:;•–—()"“”'’*→←↓]*)$/s;

export function getLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'pt') return stored;
    const params = new URLSearchParams(window.location.search);
    const fromLink = (params.get('lang') || '').toLowerCase();
    if (fromLink === 'en' || fromLink === 'pt') return fromLink;
  } catch {
    /* sem acesso ao armazenamento: fica em português */
  }
  return 'pt';
}

export function setLang(lang: Lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignora */
  }
  // Recarrega para todos os textos voltarem ao estado certo no novo idioma.
  window.location.reload();
}

let dict: Map<string, string> | null = null;

/** Textos que mudam (busca, contagens): traduzidos por padrão. */
const PATTERNS: [RegExp, string][] = [
  [/^Modelos para (.+)$/s, 'Models for $1'],
  [/^RESULTADOS DA BUSCA: (.+)$/s, 'SEARCH RESULTS: $1'],
  [/^\+ Ver todos os (\d+) bônus inclusos •$/, '+ See all $1 bonuses included •'],
  [/^− Ocultar os outros (\d+) bônus •$/, '− Hide the other $1 bonuses •'],
  [/^Reproduzir vídeo com som: (.+)$/s, 'Play video with sound: $1'],
  [/^Ir para (\d+)$/, 'Go to $1'],
];

function normalize(text: string) {
  return text.replace(/\s+/g, ' ').trim();
}

/** Traduz um texto: exato, ou sem a pontuação das pontas (mantendo-a). */
function translate(value: string): string | null {
  if (!dict) return null;
  const key = normalize(value);
  if (!key || !/[A-Za-zÀ-ú]/.test(key)) return null;
  const exact = dict.get(key);
  if (exact !== undefined) return value.replace(value.trim(), exact);
  for (const [re, to] of PATTERNS) {
    if (re.test(key)) return value.replace(value.trim(), key.replace(re, to));
  }
  const m = key.match(EDGE);
  if (m && m[2] && (m[1] || m[3])) {
    const core = dict.get(m[2]);
    if (core !== undefined) return value.replace(value.trim(), `${m[1]}${core}${m[3]}`);
  }
  return null;
}

function translateTextNode(node: Text) {
  const parent = node.parentElement;
  if (!parent || parent.closest('script,style,textarea,[data-no-translate]')) return;
  const out = translate(node.nodeValue || '');
  if (out !== null && out !== node.nodeValue) node.nodeValue = out;
}

function translateAttributes(el: Element) {
  if (el.closest('[data-no-translate]')) return;
  for (const attr of ATTRS) {
    const v = el.getAttribute(attr);
    if (!v) continue;
    const out = translate(v);
    if (out !== null && out !== v) el.setAttribute(attr, out);
  }
}

function translateTree(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  translateAttributes(root as Element);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n: Node | null = walker.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) translateTextNode(n as Text);
    else translateAttributes(n as Element);
    n = walker.nextNode();
  }
}

/** Liga o tradutor se o idioma escolhido for inglês. */
export async function startTranslator() {
  if (getLang() !== 'en') return;
  document.documentElement.lang = 'en';
  const data = (await import('./en.json')).default as { ui: Record<string, string>; titles: Record<string, string> };
  dict = new Map<string, string>();
  for (const [pt, en] of Object.entries(data.titles)) dict.set(normalize(pt), en);
  for (const [pt, en] of Object.entries(data.ui)) dict.set(normalize(pt), en);

  translateTree(document.body);
  const title = translate(document.title);
  if (title) document.title = title;

  new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'characterData') translateTextNode(m.target as Text);
      else if (m.type === 'attributes') translateAttributes(m.target as Element);
      else m.addedNodes.forEach((node) => translateTree(node));
    }
  }).observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...ATTRS],
  });
}
