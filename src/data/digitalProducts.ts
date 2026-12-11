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
  id: 'embalagens' | 'filament' | 'fichas';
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
}

export const DIGITAL_PRODUCTS: DigitalProduct[] = [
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
];
