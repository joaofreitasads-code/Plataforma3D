export const STORE_NAME = 'Nossa Loja Exclusiva para Membros';

/**
 * Produtos de ENTREGA ÚNICA: sem banco de dados, sem login, sem liberação manual.
 *
 * Como funciona: a plataforma de pagamento (Kiwify, Hotmart, Cakto...) entrega o
 * "link de entrega" para o comprador depois do pagamento. O link abre uma página
 * que funciona sozinha, para sempre.
 *
 * O link secreto NÃO fica escrito aqui: guardamos só a impressão digital (SHA-256)
 * do código, então quem ler este arquivo não descobre o link.
 *
 * Para começar a vender: cole o link do checkout em `checkoutUrl`.
 */
export interface DigitalProduct {
  id: 'qrcode' | 'gestao' | 'combo' | 'embalagens' | 'filament' | 'fichas' | 'metodo';
  /** Parte legível do link de entrega: /entrega/<slug>/<código> */
  slug: string;
  title: string;
  price: string;
  checkoutUrl: string;
  cover: string;
  pitch: string;
  includes: string[];
  /** SHA-256 do código secreto do link de entrega ('' = produto externo, sem entrega aqui) */
  tokenHash: string;
  /** Mostra cadeado: o clique leva para a página de venda externa */
  locked?: boolean;
  /** Capa quadrada: mostra inteira, sem cortar */
  coverFit?: 'contain';
  /** Página de vendas própria (o botão da vitrine leva para ela) */
  salesUrl?: string;
  /** Já liberado para os membros: o botão leva direto para o acesso (checkoutUrl) */
  unlocked?: boolean;
}

export const DIGITAL_PRODUCTS: DigitalProduct[] = [
  {
    id: 'qrcode',
    slug: 'seu-qrcode-3d',
    title: 'Seu QR Code 3D',
    price: '',
    checkoutUrl: 'https://seuqrcode3d.vercel.app/',
    cover: '/produtos/seu-qrcode-3d.webp',
    coverFit: 'contain',
    locked: true,
    pitch:
      'Crie placas de QR Code em 3D personalizadas para imprimir e vender: Wi-Fi, Pix, cardápio, loja e muito mais.',
    includes: [
      'Placas de Wi-Fi, Pix, cardápio e link da loja',
      'Personalização com texto, ícones e cores',
      'Pronto para imprimir na sua impressora 3D',
      'Ótimo produto para vender para comércios',
    ],
    tokenHash: '',
  },
  {
    id: 'gestao',
    slug: 'gestao-3d',
    title: 'Gestão 3D',
    price: '',
    checkoutUrl: 'https://gestao3d-coral.vercel.app/',
    cover: '/produtos/gestao-3d.webp',
    coverFit: 'contain',
    locked: true,
    pitch:
      'Controle, organize e lucre ainda mais com sua impressora 3D: vendas, custos e lucro em um só lugar.',
    includes: [
      'Acompanhe suas vendas',
      'Gerencie seus produtos e custos',
      'Veja o lucro real e relatórios',
      'Tudo o que você precisa em um só lugar',
    ],
    tokenHash: '',
  },
  {
    id: 'combo',
    slug: 'combo-maker-3d',
    title: 'Combo Maker 3D',
    price: '',
    checkoutUrl: 'https://aplicativos3d.vercel.app/',
    cover: '/combo-maker-3d.webp',
    coverFit: 'contain',
    unlocked: true,
    pitch: 'Gestão Financeira 3D, Vitrine 3D PRO, PrintMaster 3D e ModelaAI 3D: os 4 aplicativos liberados no seu acesso.',
    includes: ['Gestão Financeira 3D', 'Vitrine 3D PRO', 'PrintMaster 3D', 'ModelaAI 3D'],
    tokenHash: '',
  },
  {
    id: 'embalagens',
    slug: 'kit-embalagens',
    title: 'Kit Embalagens Profissionais',
    price: 'R$ 17',
    checkoutUrl: 'https://appdigitalhub.com.br/c/ABE21ABA',
    cover: '/produtos/kit-embalagens.webp',
    pitch:
      'Etiquetas, cartões de agradecimento e materiais com a SUA marca para deixar cada encomenda com cara de loja grande. Você personaliza na tela e baixa pronto para imprimir.',
    includes: [
      '7 peças: cartão de agradecimento, cupom, etiqueta redonda, lacre, Frágil, tag de cuidados e etiqueta de envio',
      'Seu logo, nome, Instagram e WhatsApp em tudo de uma vez',
      '3 estilos (Clássico, Minimalista, Moderno), 7 paletas + a cor da sua marca e 4 letras',
      'QR Code automático para o seu Instagram ou WhatsApp',
      'PDF para imprimir em casa (A4) ou para gráfica (sangria e marcas de corte)',
      'Imagem da embalagem montada para divulgar no Instagram',
    ],
    tokenHash: 'a617d0d6f63974511d87bf4451d1cbd558b86c4da7d0c49ec9954b9341dde947',
  },
  {
    id: 'filament',
    slug: 'prime-filament',
    title: 'Prime Filament',
    price: 'R$ 37',
    checkoutUrl: 'https://appdigitalhub.com.br/c/EE27E26C',
    cover: '/produtos/prime-filament.webp',
    pitch:
      'O app de controle de estoque de filamentos: veja quanto tem de cada cor, dê baixa no que imprimir, saiba o custo de cada peça e receba a lista de compras pronta. Funciona no celular e no computador.',
    includes: [
      'Painel com estoque em kg, dinheiro parado e consumo do mês',
      'Prateleira visual com o nível de cada carretel',
      'Baixa por gramas do fatiador ou pesando na balança',
      'Lista de compras automática e envio pelo WhatsApp',
      'Etiquetas em PDF para os carretéis, com temperaturas',
      'Calculadora de preço da peça (filamento, energia e lucro)',
      'Guia de materiais, histórico, planilha e backup',
    ],
    tokenHash: 'bb77f7f525217b3a478676fa849cca8847981b0f7bc741c7e02117ec802ce6fb',
  },
  {
    id: 'fichas',
    slug: 'fichas-3d',
    title: '+100 Fichas de Configuração 3D',
    price: '',
    checkoutUrl: 'https://fichas3d-six.vercel.app/',
    cover: '/produtos/fichas-3d.webp',
    coverFit: 'contain',
    locked: true,
    pitch:
      'Mais de 100 fichas prontas com as configurações certas para cada filamento: é só copiar no fatiador e imprimir sem erro.',
    includes: [
      'Temperatura do bico e da mesa para cada material',
      'Velocidade, altura de camada, retração e ventilação',
      'PLA, PETG, ABS, ASA, TPU, fibra de carbono e muito mais',
      'Acesso imediato e garantia de 14 dias',
    ],
    tokenHash: '',
  },
  {
    id: 'metodo',
    slug: 'metodo-ml-shopee',
    title: 'Método Mercado Livre e Shopee 3D',
    price: 'R$ 197',
    checkoutUrl: 'https://appdigitalhub.com.br/c/124EEBFF',
    salesUrl: '/metodo-ml-shopee',
    cover: '/produtos/metodo-ml-shopee.webp',
    pitch:
      'O passo a passo completo para montar sua loja e vender suas peças impressas em 3D no Mercado Livre e na Shopee: produto certo, preço com todas as taxas, anúncio que aparece na busca e operação no prazo.',
    includes: [
      '9 módulos e 24 aulas passo a passo, do zero às vendas',
      'Calculadora de preço com as taxas do Mercado Livre e da Shopee',
      'Gerador de títulos e de descrições para os anúncios',
      'Respostas prontas para clientes e checklist de lançamento',
      '60 ideias de produtos 3D que vendem',
      'Acesso vitalício, no celular e no computador',
    ],
    tokenHash: 'ca786be2c527d4436d54da857f007d087d70356ae77c791b4f43174217ada441',
  },
];
