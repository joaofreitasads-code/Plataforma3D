export const OWNER_ADMIN_EMAIL = 'joao.freitas.ads@gmail.com';

export type DailySlotId = 'morning' | 'afternoon' | 'night';

export interface CampaignOfferItem {
  id: string;
  title: string;
  subtitle: string;
  price?: string;
  badge?: string;
  url: string;
  ctaLabel: string;
}

export interface DailyCampaignConfig {
  id: DailySlotId;
  slotLabel: string;
  categoryTag: string;
  time: string;
  enabled: boolean;
  subject: string;
  headline: string;
  introText: string;
  items: CampaignOfferItem[];
  lastSentDate?: string;
}

export interface PublicAppNotice {
  id: string;
  slotId: DailySlotId;
  tag: string;
  title: string;
  desc: string;
  timeLabel: string;
  targetTab: 'catalog' | 'plataformas' | 'aceleradores';
  ctaLabel: string;
  isNew: boolean;
}

export const DEFAULT_DAILY_CAMPAIGNS: DailyCampaignConfig[] = [
  {
    id: 'morning',
    slotLabel: '1º Disparo • Manhã (Produtos à Venda)',
    categoryTag: 'PRODUTOS & COLEÇÕES VIP',
    time: '09:00',
    enabled: true,
    subject: '🔥 Produtos e Pacotes VIP da Central 3D para Imprimir e Faturar Hoje',
    headline: 'Comece o dia lucrando mais com sua impressora 3D',
    introText:
      'Confira os produtos oficiais disponíveis dentro da sua Área de Membros para acelerar suas vendas, escolher os nichos que mais saem e economizar tempo:',
    items: [
      {
        id: 'prod-venda-mais',
        title: 'Venda Mais com Impressão 3D',
        subtitle:
          'Descubra como transformar arquivos simples em produtos que realmente vendem todos os dias.',
        price: 'R$ 5,90',
        badge: 'PRODUTO VIP',
        url: 'https://appdigitalhub.com.br/c/F98F7A31',
        ctaLabel: 'Desbloquear Agora',
      },
      {
        id: 'prod-15-nichos',
        title: '15 Nichos Mais Lucrativos - Pare de Perder Tempo',
        subtitle:
          'Descubra os nichos com maior procura e margem real para evitar desperdício de filamento.',
        price: 'R$ 6,90',
        badge: 'MAIS VENDIDO',
        url: 'https://appdigitalhub.com.br/c/9A977CCB',
        ctaLabel: 'Ver os 15 Nichos',
      },
      {
        id: 'prod-novos-arquivos',
        title: 'Receba Novos Arquivos Para Sempre',
        subtitle:
          'Biblioteca sempre atualizada com lançamentos constantes e novas oportunidades de venda.',
        price: 'R$ 6,90',
        badge: 'VITALÍCIO',
        url: 'https://appdigitalhub.com.br/c/AD5147CE',
        ctaLabel: 'Garantir Acesso',
      },
    ],
  },
  {
    id: 'afternoon',
    slotLabel: '2º Disparo • Tarde (Plataformas Exclusivas)',
    categoryTag: 'PLATAFORMAS EXCLUSIVAS',
    time: '14:00',
    enabled: true,
    subject: '⚡ Conheça as 3 Plataformas Exclusivas para Escalar suas Vendas 3D',
    headline: 'Ferramentas profissionais para automatizar anúncios, finanças e fatiamento',
    introText:
      'Além dos modelos STL/3MF, você pode desbloquear nossas 3 plataformas independentes criadas para economizar horas do seu dia e aumentar seu lucro:',
    items: [
      {
        id: 'plat-vitrine-3d-pro',
        title: 'Vitrine 3D PRO — Gerador de Anúncios com IA',
        subtitle:
          'Crie títulos, descrições, imagens comerciais e anúncios prontos para Shopee, Mercado Livre e Instagram.',
        badge: 'PLATAFORMA',
        url: 'https://vitrine3dpro.netlify.app/',
        ctaLabel: 'Conhecer Vitrine 3D PRO',
      },
      {
        id: 'plat-aceleracao-financeira',
        title: 'Aceleração de Resultados — Dashboard Financeiro',
        subtitle:
          'Controle vendas, lucros e despesas em um só lugar com IA 24h e relatórios inteligentes.',
        badge: 'PLATAFORMA',
        url: 'https://financeiraa.netlify.app/',
        ctaLabel: 'Acessar Dashboard Financeiro',
      },
      {
        id: 'plat-printmaster-3d',
        title: 'PrintMaster 3D — Configurador Inteligente',
        subtitle:
          'Consulte temperaturas, filamentos, suportes e perfis ideais para imprimir sem falhas e com qualidade máxima.',
        badge: 'PLATAFORMA',
        url: 'https://master3d.netlify.app/',
        ctaLabel: 'Abrir PrintMaster 3D',
      },
    ],
  },
  {
    id: 'night',
    slotLabel: '3º Disparo • Noite (Aceleradores de Resultados)',
    categoryTag: 'ACELERADORES DE RESULTADOS',
    time: '19:30',
    enabled: true,
    subject: '🚀 Aceleradores de Resultados + Pacote Completo com 60% OFF Hoje',
    headline: 'Imprima sem erros, precifique certo e leve o Pacote Completo com 60% OFF',
    introText:
      'Não deixe dinheiro na mesa por erro de preço ou falha na impressão. Confira os Aceleradores de Resultados liberados dentro da Área de Membros:',
    items: [
      {
        id: 'acel-pacote-completo',
        title: 'Leve Todos os Produtos Acima — 60% OFF',
        subtitle:
          'Pacote completo com todos os guias, calculadora de lucro, 15 nichos e atualizações para lucrar antes.',
        price: 'R$ 21,90',
        badge: '60% OFF',
        url: 'https://appdigitalhub.com.br/c/A6C9B8F7',
        ctaLabel: 'Pegar Pacote 60% OFF',
      },
      {
        id: 'acel-sem-erros',
        title: 'Impressão 3D Sem Erros',
        subtitle:
          'Guia técnico completo para evitar entupimentos, empenamentos e desperdício de filamento.',
        price: 'R$ 5,90',
        badge: 'ACELERADOR',
        url: 'https://appdigitalhub.com.br/c/0BD366A8',
        ctaLabel: 'Desbloquear Guia',
      },
      {
        id: 'acel-calculadora',
        title: 'Calculadora — Pare de Vender Sem Lucro',
        subtitle:
          'Calcule custo de filamento, energia, taxas de marketplace e margem real por peça.',
        price: 'R$ 7,90',
        badge: 'ACELERADOR',
        url: 'https://appdigitalhub.com.br/c/46C5304F',
        ctaLabel: 'Acessar Calculadora',
      },
    ],
  },
];

export const DAILY_APP_NOTICES: PublicAppNotice[] = [
  {
    id: 'daily-morning',
    slotId: 'morning',
    tag: 'NOTIFICAÇÃO 1/3 • PRODUTOS',
    title: 'Produtos à Venda & Guias para Lucrar com Impressão 3D',
    desc: 'Confira Venda Mais com Impressão 3D (R$ 5,90), 15 Nichos Mais Lucrativos (R$ 6,90) e Receba Novos Arquivos Para Sempre dentro da Área de Membros.',
    timeLabel: '09:00 • Manhã',
    targetTab: 'aceleradores',
    ctaLabel: 'Ver Produtos à Venda',
    isNew: true,
  },
  {
    id: 'daily-afternoon',
    slotId: 'afternoon',
    tag: 'NOTIFICAÇÃO 2/3 • PLATAFORMAS',
    title: '3 Plataformas Exclusivas: Vitrine 3D PRO, Financeiro & PrintMaster',
    desc: 'Crie anúncios profissionais com IA, controle lucros/despesas 24h e configure perfis de impressão perfeitos com nossas plataformas exclusivas.',
    timeLabel: '14:00 • Tarde',
    targetTab: 'plataformas',
    ctaLabel: 'Ver Plataformas Exclusivas',
    isNew: true,
  },
  {
    id: 'daily-night',
    slotId: 'night',
    tag: 'NOTIFICAÇÃO 3/3 • ACELERADORES',
    title: 'Aceleradores de Resultados & Pacote Completo 60% OFF (R$ 21,90)',
    desc: 'Evite falhas na impressora, precifique sem prejuízo com a Calculadora e garanta todos os aceleradores juntos com 60% de desconto.',
    timeLabel: '19:30 • Noite',
    targetTab: 'aceleradores',
    ctaLabel: 'Abrir Aceleradores 60% OFF',
    isNew: true,
  },
];
