/** Conteúdo do Kit Lembrancinhas Personalizadas (produto da esteira). */

export const KIT_LEMBRANCINHAS = {
  id: 'lembrancinhas',
  title: 'Kit Lembrancinhas Personalizadas 3D',
  shortTitle: 'Kit Lembrancinhas',
  defaultPrice: 'R$ 27',
  pitch:
    'Venda lembrancinhas de batizado, primeira comunhão, chá de bebê e aniversário com o NOME de cada criança. Um pedido de festa tem 30 a 100 peças: é o jeito mais rápido de faturar com a sua impressora.',
  includes: [
    'Gerador de plaquinha com nome: digite o nome e baixe o STL pronto para imprimir',
    'Modelos Mini Católicos prontos para virar lembrancinha',
    'Calculadora de preço por lote (30, 50, 100 peças)',
    '7 ocasiões com sugestão de modelo, frase e preço',
    'Textos prontos para vender no WhatsApp e Instagram',
    'Guia de embalagem e entrega que valoriza a peça',
  ],
};

export interface Occasion {
  id: string;
  title: string;
  emoji: string;
  model: string;
  line1: string;
  line2: string;
  priceRange: string;
  tip: string;
}

export const OCCASIONS: Occasion[] = [
  {
    id: 'batizado',
    title: 'Batizado',
    emoji: '🕊️',
    model: 'Anjo da Guarda em Oração, N. Sra. Aparecida ou São José com Menino Jesus',
    line1: 'Maria Clara',
    line2: 'Batizado • 12/01/2027',
    priceRange: 'R$ 9 a R$ 15 por unidade',
    tip: 'Ofereça uma peça maior (10 a 12 cm) para os padrinhos como upgrade do pedido.',
  },
  {
    id: 'comunhao',
    title: 'Primeira Eucaristia',
    emoji: '✝️',
    model: 'Sagrado Coração de Jesus, São Carlo Acutis ou Anjo da Guarda',
    line1: 'Pedro',
    line2: '1ª Eucaristia • 2027',
    priceRange: 'R$ 9 a R$ 14 por unidade',
    tip: 'Carlo Acutis é o santo dos jovens: chama atenção em turmas de catequese. Feche com a catequista a turma inteira.',
  },
  {
    id: 'crisma',
    title: 'Crisma',
    emoji: '🔥',
    model: 'São Miguel Arcanjo ou Sagrado Coração de Jesus',
    line1: 'Ana Luiza',
    line2: 'Crisma • Paróquia São José',
    priceRange: 'R$ 10 a R$ 16 por unidade',
    tip: 'Paróquias fazem crisma em turma: uma venda pode ser 40 a 80 peças.',
  },
  {
    id: 'cha-bebe',
    title: 'Chá de Bebê / Revelação',
    emoji: '🍼',
    model: 'Anjo da Guarda em Oração (rosa ou azul)',
    line1: 'Bem-vindo, Theo',
    line2: 'Chá de Bebê • 03/2027',
    priceRange: 'R$ 8 a R$ 12 por unidade',
    tip: 'Imprima a base na cor do tema (rosa, azul ou verde) e as letras em branco ou dourado.',
  },
  {
    id: 'aniversario',
    title: 'Aniversário Infantil',
    emoji: '🎂',
    model: 'Personagens da biblioteca (Pocket Pals, Crochês na Mesa) + plaquinha',
    line1: 'Helena 5 anos',
    line2: 'Obrigada por vir!',
    priceRange: 'R$ 7 a R$ 12 por unidade',
    tip: 'Pergunte o tema da festa e escolha o personagem; a plaquinha com o nome é o que faz a mãe fechar.',
  },
  {
    id: 'casamento',
    title: 'Casamento / Padrinhos',
    emoji: '💍',
    model: 'Plaquinha elegante (letra cursiva) com furo para fita',
    line1: 'Ana & Lucas',
    line2: 'Obrigado por fazer parte',
    priceRange: 'R$ 6 a R$ 10 por unidade',
    tip: 'Use a letra cursiva, 60 mm, com furo para fita: vira tag de bem-casado ou de garrafinha.',
  },
  {
    id: 'natal',
    title: 'Natal em Família',
    emoji: '🎄',
    model: 'São José com Menino Jesus ou N. Sra. Aparecida',
    line1: 'Família Souza',
    line2: 'Natal 2026',
    priceRange: 'R$ 12 a R$ 20 por unidade',
    tip: 'Venda em kits de 5 a 10 para a família toda; prazo curto = preço maior.',
  },
];

export interface SalesText {
  id: string;
  title: string;
  text: string;
}

export const SALES_TEXTS: SalesText[] = [
  {
    id: 'whatsapp',
    title: 'WhatsApp: oferta para grupos e contatos',
    text:
      'Oi! 😊 Estou fazendo lembrancinhas personalizadas em 3D para batizado, primeira comunhão, chá de bebê e aniversário.\n\n✨ Cada peça vem com o NOME da criança e a data\n🎁 Já vai embalada, pronta para entregar\n📦 A partir de 30 unidades\n\nMe chama aqui que eu te mando as fotos e o valor para a sua festa!',
  },
  {
    id: 'instagram',
    title: 'Instagram: legenda do post',
    text:
      'Lembrancinha que ninguém esquece 💛\n\nMini santinhos impressos em 3D com o nome e a data do seu evento. Batizado, Primeira Eucaristia, Crisma, Chá de Bebê e Aniversário.\n\n✔️ Personalizado com nome\n✔️ Embalado para presente\n✔️ Pedidos a partir de 30 unidades\n\n📲 Peça seu orçamento no direct ou pelo link da bio.\n\n#lembrancinhas #lembrancinhapersonalizada #batizado #primeiraeucaristia #chadebebe #impressao3d',
  },
  {
    id: 'stories',
    title: 'Stories / Status (3 telas)',
    text:
      'Tela 1: "Olha o que saiu da impressora hoje 👀" (vídeo da peça girando)\nTela 2: "Com o nome do seu bebê e a data do batizado ✨" (close na plaquinha)\nTela 3: "Agenda de janeiro aberta! Me manda DM com a data da sua festa 📅"',
  },
  {
    id: 'orcamento',
    title: 'Resposta de orçamento',
    text:
      'Que alegria, parabéns pela festa! 🎉\n\nPara {QUANTIDADE} lembrancinhas personalizadas fica R$ {VALOR_UNITARIO} cada (total R$ {TOTAL}).\n\n✔️ Nome e data em cada peça\n✔️ Embalagem individual com tag\n✔️ Prazo: {DIAS} dias após a confirmação\n\nPara reservar a data peço 50% de sinal no Pix e o restante na entrega. Posso reservar para você?',
  },
  {
    id: 'followup',
    title: 'Retomada (cliente sumiu)',
    text:
      'Oi, {NOME}! Passando para lembrar que minha agenda para {MÊS} está fechando 🙏 Ainda dá tempo de garantir as lembrancinhas do seu evento. Quer que eu te mande uma foto de como fica com o nome?',
  },
];

export const PACKAGING_TIPS: string[] = [
  'Saquinho de celofane ou caixinha acrílica (R$ 0,50 a R$ 1,50 por unidade em lojas de embalagem).',
  'Tag de papel com o nome e a data, amarrada com fita de cetim na cor do tema.',
  'Imprima as plaquinhas em lote numa placa cheia; os bonecos em grupos de 6 a 12 por vez.',
  'Confira cada nome antes de imprimir: peça para a cliente aprovar a lista por escrito no WhatsApp.',
  'Fotografe o lote pronto e envie para a cliente: vira prova social para o seu Instagram.',
  'Cobre 50% de sinal para reservar a data; entregue com 3 a 5 dias de folga antes da festa.',
];
