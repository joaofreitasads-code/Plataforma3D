/** Prime Filament — tipos, catálogo de materiais e cores. */

export type Finish = 'normal' | 'silk' | 'matte' | 'transparente' | 'glitter';

export interface Spool {
  id: string;
  brand: string;
  material: string;
  colorName: string;
  colorHex: string;
  finish: Finish;
  /** Peso líquido do filamento novo (g) */
  weightTotal: number;
  /** Quanto ainda tem (g) */
  remaining: number;
  /** Peso do carretel vazio (g) — usado para pesar na balança */
  tare: number;
  price: number;
  purchaseDate: string;
  store: string;
  location: string;
  opened: boolean;
  openedDate: string;
  diameter: number;
  notes: string;
  createdAt: string;
}

export type LogKind = 'impressao' | 'falha' | 'ajuste';

export interface UsageLog {
  id: string;
  spoolId: string;
  grams: number;
  cost: number;
  job: string;
  kind: LogKind;
  date: string;
}

export interface ShopItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Settings {
  lowThreshold: number;
  workshop: string;
  lastBackup: string;
}

export interface FilamentState {
  version: 1;
  spools: Spool[];
  logs: UsageLog[];
  shopping: ShopItem[];
  settings: Settings;
}

export interface Material {
  id: string;
  label: string;
  nozzle: string;
  bed: string;
  dry: string;
  color: string;
  tip: string;
}

export const MATERIALS: Material[] = [
  { id: 'PLA', label: 'PLA', nozzle: '195–220 °C', bed: '50–60 °C', dry: '45–50 °C por 4–6 h', color: '#22c55e', tip: 'O mais fácil. Não deixe no carro ou no sol: amolece perto de 55 °C.' },
  { id: 'PLA+', label: 'PLA+', nozzle: '205–230 °C', bed: '55–65 °C', dry: '45–50 °C por 4–6 h', color: '#16a34a', tip: 'Mais resistente que o PLA comum. Ótimo para peças de uso.' },
  { id: 'PETG', label: 'PETG', nozzle: '230–250 °C', bed: '70–85 °C', dry: '60–65 °C por 4–6 h', color: '#0ea5e9', tip: 'Resistente e um pouco flexível. Puxa umidade: guarde fechado.' },
  { id: 'ABS', label: 'ABS', nozzle: '230–260 °C', bed: '95–110 °C', dry: '60–70 °C por 3–4 h', color: '#f97316', tip: 'Precisa de impressora fechada. Solta cheiro: ventile o ambiente.' },
  { id: 'ASA', label: 'ASA', nozzle: '240–260 °C', bed: '90–110 °C', dry: '65–75 °C por 4 h', color: '#ef4444', tip: 'Como o ABS, mas aguenta sol e chuva. Bom para peças externas.' },
  { id: 'TPU', label: 'TPU', nozzle: '210–230 °C', bed: '40–60 °C', dry: '50–55 °C por 4–6 h', color: '#a855f7', tip: 'Flexível. Imprima devagar (20–30 mm/s) e com pouca retração.' },
  { id: 'Nylon', label: 'Nylon', nozzle: '240–270 °C', bed: '70–90 °C', dry: '70–80 °C por 8–12 h', color: '#64748b', tip: 'Muito forte, mas absorve muita umidade. Sempre seque antes.' },
  { id: 'PC', label: 'PC', nozzle: '260–300 °C', bed: '100–120 °C', dry: '70–80 °C por 6 h', color: '#0f766e', tip: 'Resistente ao calor e a impacto. Exige bico e mesa bem quentes.' },
  { id: 'Outro', label: 'Outro', nozzle: 'veja o rótulo', bed: 'veja o rótulo', dry: 'veja o rótulo', color: '#94a3b8', tip: 'Siga as temperaturas indicadas pelo fabricante.' },
];

export const materialOf = (id: string) => MATERIALS.find((m) => m.id === id) || MATERIALS[MATERIALS.length - 1];

export const FINISHES: Array<{ id: Finish; label: string }> = [
  { id: 'normal', label: 'Normal' },
  { id: 'silk', label: 'Silk (brilho)' },
  { id: 'matte', label: 'Fosco' },
  { id: 'transparente', label: 'Transparente' },
  { id: 'glitter', label: 'Glitter' },
];

export const COLOR_PRESETS: Array<{ name: string; hex: string }> = [
  { name: 'Branco', hex: '#f5f5f4' },
  { name: 'Preto', hex: '#1c1c1e' },
  { name: 'Cinza', hex: '#8e8e93' },
  { name: 'Prata', hex: '#c0c4c8' },
  { name: 'Vermelho', hex: '#dc2626' },
  { name: 'Laranja', hex: '#f97316' },
  { name: 'Amarelo', hex: '#facc15' },
  { name: 'Dourado', hex: '#d4a017' },
  { name: 'Verde', hex: '#16a34a' },
  { name: 'Verde menta', hex: '#6ee7b7' },
  { name: 'Azul', hex: '#2563eb' },
  { name: 'Azul bebê', hex: '#93c5fd' },
  { name: 'Turquesa', hex: '#14b8a6' },
  { name: 'Roxo', hex: '#7c3aed' },
  { name: 'Lilás', hex: '#c4b5fd' },
  { name: 'Rosa', hex: '#ec4899' },
  { name: 'Rosa bebê', hex: '#fbcfe8' },
  { name: 'Marrom', hex: '#78350f' },
  { name: 'Bege', hex: '#e7d7b8' },
  { name: 'Pele', hex: '#f2c6a0' },
  { name: 'Madeira', hex: '#a47148' },
  { name: 'Bronze', hex: '#b0723b' },
  { name: 'Cobre', hex: '#c2643a' },
  { name: 'Natural', hex: '#efeadf' },
];

export const BRAND_SUGGESTIONS = ['3D Lab', 'Voolt3D', 'Sethi3D', 'GTMax3D', '3D Fila', 'Printalot', 'Bambu Lab', 'Creality', 'eSun', 'Sunlu', 'Polymaker', 'Elegoo', 'Anycubic', 'Geeetech'];

export const DEFAULT_SETTINGS: Settings = { lowThreshold: 200, workshop: '', lastBackup: '' };

export const EMPTY_STATE: FilamentState = { version: 1, spools: [], logs: [], shopping: [], settings: DEFAULT_SETTINGS };

export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
export const today = () => new Date().toISOString().slice(0, 10);

export const brl = (v: number) => (Number.isFinite(v) ? v : 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const kg = (g: number) => `${(g / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} kg`;
export const grams = (g: number) => `${Math.round(g).toLocaleString('pt-BR')} g`;
export const pricePerGram = (s: Spool) => (s.weightTotal > 0 ? s.price / s.weightTotal : 0);
export const pct = (s: Spool) => (s.weightTotal > 0 ? Math.max(0, Math.min(1, s.remaining / s.weightTotal)) : 0);

export function newSpool(partial: Partial<Spool> = {}): Spool {
  return {
    id: uid(),
    brand: '',
    material: 'PLA',
    colorName: 'Branco',
    colorHex: '#f5f5f4',
    finish: 'normal',
    weightTotal: 1000,
    remaining: 1000,
    tare: 200,
    price: 0,
    purchaseDate: today(),
    store: '',
    location: '',
    opened: false,
    openedDate: '',
    diameter: 1.75,
    notes: '',
    createdAt: new Date().toISOString(),
    ...partial,
  };
}

/** Dados de exemplo para conhecer o app. */
export function sampleState(): FilamentState {
  const d = (days: number) => {
    const x = new Date();
    x.setDate(x.getDate() - days);
    return x.toISOString();
  };
  const sp = (p: Partial<Spool>) => newSpool({ opened: true, openedDate: d(28).slice(0, 10), purchaseDate: d(35).slice(0, 10), ...p });
  const spools: Spool[] = [
    sp({ brand: '3D Lab', material: 'PLA', colorName: 'Branco', colorHex: '#f5f5f4', remaining: 640, price: 109.9, location: 'Caixa seca 1' }),
    sp({ brand: '3D Lab', material: 'PLA', colorName: 'Preto', colorHex: '#1c1c1e', remaining: 820, price: 109.9, location: 'Caixa seca 1' }),
    sp({ brand: 'Voolt3D', material: 'PLA', colorName: 'Rosa bebê', colorHex: '#fbcfe8', remaining: 150, price: 99.9, location: 'Prateleira A' }),
    sp({ brand: 'Voolt3D', material: 'PLA', colorName: 'Azul bebê', colorHex: '#93c5fd', remaining: 470, price: 99.9, location: 'Prateleira A' }),
    sp({ brand: 'Sethi3D', material: 'PLA', colorName: 'Dourado', colorHex: '#d4a017', finish: 'silk', remaining: 380, price: 139.9, location: 'Prateleira B' }),
    sp({ brand: 'GTMax3D', material: 'PETG', colorName: 'Verde menta', colorHex: '#6ee7b7', remaining: 900, price: 119.9, location: 'Caixa seca 2' }),
    sp({ brand: 'Bambu Lab', material: 'PLA', colorName: 'Lilás', colorHex: '#c4b5fd', finish: 'matte', remaining: 95, price: 149.9, location: 'AMS' }),
    sp({ brand: 'Printalot', material: 'TPU', colorName: 'Vermelho', colorHex: '#dc2626', remaining: 260, price: 159.9, weightTotal: 500, location: 'Caixa seca 2' }),
    sp({ brand: '3D Lab', material: 'PLA', colorName: 'Laranja', colorHex: '#f97316', remaining: 1000, price: 109.9, opened: false, openedDate: '', location: 'Estoque lacrado' }),
    sp({ brand: 'Sunlu', material: 'PLA', colorName: 'Madeira', colorHex: '#a47148', remaining: 720, price: 129.9, location: 'Prateleira B' }),
  ];
  const jobs = ['Chaveiros personalizados', 'Vaso low poly', 'Mini vasos de suculenta', 'Topo de bolo', 'Suporte de celular', 'Organizador de mesa', 'Luminária lua', 'Peças de reposição'];
  const logs: UsageLog[] = [];
  for (let i = 0; i < 26; i++) {
    const s = spools[(i * 3) % spools.length];
    const g = 25 + ((i * 37) % 140);
    const kind: LogKind = i % 9 === 4 ? 'falha' : 'impressao';
    logs.push({ id: uid(), spoolId: s.id, grams: g, cost: g * pricePerGram(s), job: kind === 'falha' ? 'Descolou da mesa' : jobs[i % jobs.length], kind, date: d(Math.floor(i * 1.08)) });
  }
  return {
    version: 1,
    spools,
    logs,
    shopping: [{ id: uid(), text: 'Sílica gel para a caixa seca', done: false }],
    settings: { ...DEFAULT_SETTINGS, workshop: 'Ateliê 3D da Ana' },
  };
}
