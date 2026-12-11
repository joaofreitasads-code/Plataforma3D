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
  id: 'lembrancinhas' | 'chaveiro' | 'topo-bolo';
  /** Parte legível do link de entrega: /entrega/<slug>/<código> */
  slug: string;
  title: string;
  price: string;
  checkoutUrl: string;
  cover: string;
  pitch: string;
  includes: string[];
  /** SHA-256 do código secreto do link de entrega */
  tokenHash: string;
}

export const DIGITAL_PRODUCTS: DigitalProduct[] = [
  {
    id: 'lembrancinhas',
    slug: 'kit-lembrancinhas',
    title: 'Kit Lembrancinhas Personalizadas 3D',
    price: 'R$ 27',
    checkoutUrl: '',
    cover: '/produtos/kit-lembrancinhas.webp',
    pitch:
      'Lembrancinhas de batizado, comunhão, chá de bebê e aniversário com o NOME de cada criança. Um pedido de festa tem 30 a 100 peças.',
    includes: [
      'Gerador de plaquinha com nome (baixa o STL na hora)',
      '11 modelos Mini Católicos prontos',
      'Calculadora de preço do lote',
      '7 ocasiões com frase e preço sugerido',
      'Textos prontos para vender no WhatsApp',
      'Guia de embalagem',
    ],
    tokenHash: '56f3935083afc40a991dd3b3a1746e405ae97b084d75cf252127722ab9ae4252',
  },
  {
    id: 'chaveiro',
    slug: 'chaveiro-com-nome',
    title: 'Gerador de Chaveiro com Nome',
    price: 'R$ 19',
    checkoutUrl: '',
    cover: '/produtos/chaveiro-com-nome.webp',
    pitch:
      'Digite qualquer nome e baixe o STL do chaveiro com contorno e argola em segundos. O campeão de vendas para lembrancinha, brinde de empresa e dia dos professores.',
    includes: [
      'Nomes ilimitados, com acento',
      '3 estilos de letra (divertida, moderna e cursiva)',
      'Contorno que acompanha as letras + furo para argola',
      'Arquivos separados para imprimir em 2 cores',
      'Funciona no celular e no computador',
    ],
    tokenHash: 'c9d6908b1ab9d61fc75c941ace4bea402345494e99123b516724cf8301f4b33d',
  },
  {
    id: 'topo-bolo',
    slug: 'topo-de-bolo',
    title: 'Gerador de Topo de Bolo Personalizado',
    price: 'R$ 19',
    checkoutUrl: '',
    cover: '/produtos/topo-de-bolo.webp',
    pitch:
      'Topo de bolo com nome, idade ou frase, pronto para imprimir com os palitos já no lugar. Confeiteiras compram toda semana: é cliente fixo.',
    includes: [
      'Texto principal + frase de cima (ex.: Feliz Aniversário)',
      '3 estilos de letra, incluindo cursiva elegante',
      'Tamanho ajustável de 7 a 18 cm',
      'Palitos já unidos à peça',
      'Arquivos separados para 2 cores',
    ],
    tokenHash: '3e6daa655c484864f861e3ef29c7bad8c8a02f62a89de3a2a76ac0d5030d0671',
  },
];
