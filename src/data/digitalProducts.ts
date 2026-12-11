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
  id: 'embalagens';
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
    id: 'embalagens',
    slug: 'kit-embalagens',
    title: 'Kit Embalagens Profissionais',
    price: 'R$ 27',
    checkoutUrl: '',
    cover: '/produtos/kit-embalagens.webp',
    pitch:
      'Etiquetas, cartões de agradecimento e materiais com a SUA marca para deixar cada encomenda com cara de loja grande. Você personaliza na tela e baixa pronto para imprimir.',
    includes: [
      '7 modelos: cartão de agradecimento, cupom, etiqueta redonda, lacre, Frágil, tag de cuidados e etiqueta de envio',
      'Coloca seu logo, nome, Instagram e WhatsApp em tudo de uma vez',
      'QR Code automático para o seu Instagram ou WhatsApp',
      '6 combinações de cores + a cor da sua marca',
      'PDF em folha A4 com linha de corte, pronto para imprimir em casa ou na gráfica',
      'Guia de impressão e de montagem da embalagem',
    ],
    tokenHash: 'a617d0d6f63974511d87bf4451d1cbd558b86c4da7d0c49ec9954b9341dde947',
  },
];
