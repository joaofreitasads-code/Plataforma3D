/**
 * Método Mercado Livre e Shopee 3D — conteúdo do curso.
 *
 * Para colocar um vídeo numa aula, preencha `video` com o link do YouTube,
 * Vimeo, Google Drive (arquivo compartilhado) ou de um .mp4.
 */

export type ToolId = 'calculadora' | 'titulos' | 'descricao' | 'respostas' | 'ideias' | 'checklist';

export type Block =
  | { t: 'p'; x: string }
  | { t: 'h'; x: string }
  | { t: 'list'; items: string[] }
  | { t: 'steps'; items: Array<[string, string]> }
  | { t: 'tip'; x: string }
  | { t: 'warn'; x: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'tool'; tool: ToolId; x: string };

export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  video?: string;
  summary: string;
  blocks: Block[];
}

export interface Module {
  id: string;
  n: number;
  title: string;
  promise: string;
  color: string;
  icon: 'rocket' | 'shield' | 'store' | 'bag' | 'search' | 'calc' | 'camera' | 'box' | 'trend';
  lessons: Lesson[];
}

/** Data de referência das taxas citadas nas aulas. */
export const FEES_DATE = 'dezembro de 2026';

/** Vídeo de boas-vindas da área do aluno (opcional). */
export const WELCOME_VIDEO = '';

export const MODULES: Module[] = [
  {
    id: 'm0',
    n: 0,
    title: 'Comece por aqui',
    promise: 'Entenda o caminho completo e monte seu plano dos primeiros 30 dias.',
    color: '#f59e0b',
    icon: 'rocket',
    lessons: [
      {
        id: 'boas-vindas',
        title: 'Boas-vindas: como o método funciona',
        minutes: 6,
        summary: 'O mapa do método, do zero até a primeira venda e depois até as vendas todo dia.',
        blocks: [
          { t: 'p', x: 'Seja bem-vindo! Aqui você vai aprender a transformar sua impressora 3D em uma loja que vende todos os dias no Mercado Livre e na Shopee. Não é sobre ter a melhor impressora: é sobre escolher o produto certo, colocar o preço certo e fazer um anúncio que o cliente encontra e confia.' },
          { t: 'h', x: 'O caminho do método' },
          {
            t: 'steps',
            items: [
              ['Base', 'Regularize o que precisa e aprenda o que pode e o que não pode ser vendido (módulo 1).'],
              ['Lojas', 'Abra e configure as contas do Mercado Livre e da Shopee do jeito certo (módulos 2 e 3).'],
              ['Produto', 'Encontre produtos com demanda e pouca concorrência (módulo 4).'],
              ['Preço', 'Calcule o preço com todas as taxas e frete, sem prejuízo escondido (módulo 5).'],
              ['Anúncio', 'Título, fotos e descrição que aparecem na busca e convertem (módulo 6).'],
              ['Operação', 'Produza, embale e envie no prazo para ter reputação verde (módulo 7).'],
              ['Escala', 'Anúncios pagos, kits e novos produtos para crescer (módulo 8).'],
            ],
          },
          { t: 'tip', x: 'Assista na ordem. Cada aula tem uma tarefa no final: só passe para a próxima quando concluir a tarefa e marcar a aula como concluída.' },
          { t: 'h', x: 'Suas ferramentas' },
          { t: 'p', x: 'Além das aulas, você tem ferramentas prontas na aba Ferramentas: calculadora de preço com as taxas das duas plataformas, gerador de títulos, gerador de descrição, respostas prontas para clientes, 60 ideias de produtos e o checklist de lançamento.' },
        ],
      },
      {
        id: 'plano-30-dias',
        title: 'Seu plano dos primeiros 30 dias',
        minutes: 7,
        summary: 'Um cronograma realista para sair do zero e ter os primeiros anúncios vendendo.',
        blocks: [
          { t: 'p', x: 'Quem tenta fazer tudo no primeiro dia trava. Quem segue um plano simples vende. Este é o cronograma que recomendamos:' },
          {
            t: 'table',
            head: ['Semana', 'Foco', 'Meta'],
            rows: [
              ['1', 'Contas e base', 'Contas criadas, dados preenchidos, regras entendidas'],
              ['2', 'Produtos', 'Lista com 10 produtos validados e 3 escolhidos para começar'],
              ['3', 'Anúncios', '3 a 5 anúncios publicados em cada plataforma, com fotos boas'],
              ['4', 'Ajustes', 'Responder rápido, enviar no prazo, ajustar preço e títulos'],
            ],
          },
          { t: 'h', x: 'Quanto tempo por dia?' },
          { t: 'p', x: 'Uma a duas horas por dia já é suficiente no começo, enquanto a impressora trabalha. O segredo é a constância: um anúncio bom por dia vale mais do que dez anúncios ruins no fim de semana.' },
          { t: 'warn', x: 'Não compre estoque de filamento nem embalagens em grande quantidade antes de ter os primeiros pedidos. Comece pequeno e reinvista o lucro.' },
          { t: 'tool', tool: 'checklist', x: 'Abra o checklist de lançamento e use como guia das próximas semanas.' },
        ],
      },
    ],
  },
  {
    id: 'm1',
    n: 1,
    title: 'Base legal e o que pode vender',
    promise: 'Venda com tranquilidade: licenças, direitos autorais, MEI e nota fiscal.',
    color: '#10b981',
    icon: 'shield',
    lessons: [
      {
        id: 'licencas',
        title: 'Licenças de STL: o que pode ser vendido',
        minutes: 9,
        summary: 'O erro que mais derruba lojas de 3D, e como evitar.',
        blocks: [
          { t: 'p', x: 'Baixar um arquivo de graça não significa que você pode vender a peça impressa. Cada modelo tem uma licença, e é ela que diz se o uso comercial é permitido.' },
          {
            t: 'table',
            head: ['Situação', 'Pode vender?'],
            rows: [
              ['Modelo criado por você', 'Sim'],
              ['Licença comercial comprada (loja do criador, assinatura com uso comercial)', 'Sim, dentro das regras da licença'],
              ['Licença Creative Commons com “NC” (não comercial)', 'Não'],
              ['Creative Commons BY ou BY-SA, sem NC', 'Sim, dando crédito ao autor conforme a licença'],
              ['Sem licença informada', 'Não: na dúvida, pergunte ao autor'],
            ],
          },
          { t: 'h', x: 'Personagens, marcas e times' },
          { t: 'p', x: 'Personagens de desenho, filmes, games, animes, escudos de times e logotipos têm dono. Mesmo que você tenha modelado do zero, vender produtos com esses personagens e marcas sem autorização pode ser violação de direito autoral e de marca. As plataformas removem esses anúncios e podem suspender a conta.' },
          { t: 'warn', x: 'Evite construir a loja em cima de personagens famosos. Pode até vender no começo, mas uma denúncia pode derrubar todos os anúncios de uma vez e travar o seu dinheiro.' },
          { t: 'tip', x: 'Os nichos mais seguros e lucrativos são peças úteis e decorativas sem marca: organizadores, suportes, vasos, luminárias, peças de reposição, brindes personalizados com o nome do cliente.' },
          { t: 'h', x: 'Tarefa' },
          { t: 'p', x: 'Crie uma pasta “Modelos liberados” e guarde junto de cada arquivo o print ou o PDF da licença comercial. Se um dia alguém questionar, você tem a prova.' },
        ],
      },
      {
        id: 'mei-nota',
        title: 'CPF ou CNPJ? MEI e nota fiscal',
        minutes: 8,
        summary: 'Quando abrir CNPJ, por que vale a pena e como emitir nota.',
        blocks: [
          { t: 'p', x: 'Dá para começar vendendo com CPF nas duas plataformas. Mas, conforme as vendas crescem, o CNPJ passa a ser exigido e traz vantagens: mais confiança, acesso a programas da plataforma e organização do dinheiro.' },
          {
            t: 'list',
            items: [
              'O MEI é o jeito mais simples e barato de ter CNPJ, com um imposto fixo por mês (DAS).',
              'Veja com um contador ou no Portal do Empreendedor qual atividade (CNAE) se encaixa melhor no seu caso: a lista de atividades permitidas ao MEI muda de tempos em tempos.',
              'Com CNPJ, você emite nota fiscal eletrônica. Várias prefeituras e estados oferecem emissor gratuito, e há sistemas de gestão (ERPs) que emitem a nota direto do pedido.',
              'A Shopee exige CNPJ e nota fiscal a partir de um certo faturamento anual. O Mercado Livre também pede nota para vendedores com volume.',
            ],
          },
          { t: 'tip', x: 'Abra uma conta bancária separada só para a loja. Fica muito mais fácil saber se você está tendo lucro de verdade.' },
          { t: 'warn', x: 'Este conteúdo é orientação geral. Para a sua situação específica (cidade, estado, faturamento), confirme com um contador.' },
        ],
      },
    ],
  },
  {
    id: 'm2',
    n: 2,
    title: 'Sua loja no Mercado Livre',
    promise: 'Conta configurada, envios certos e reputação protegida desde o primeiro dia.',
    color: '#eab308',
    icon: 'store',
    lessons: [
      {
        id: 'ml-conta',
        title: 'Criando e configurando a conta',
        minutes: 10,
        summary: 'Do cadastro aos dados que deixam sua loja pronta para vender.',
        blocks: [
          {
            t: 'steps',
            items: [
              ['Cadastro', 'Crie a conta com CPF ou CNPJ. Use um e-mail só da loja e confirme o telefone.'],
              ['Dados fiscais e endereço', 'Preencha o endereço de onde os pacotes saem. Ele define o frete e os pontos de postagem.'],
              ['Mercado Pago', 'É onde o dinheiro das vendas cai. Cadastre a conta bancária para transferir.'],
              ['Nome da loja', 'Escolha um nome fácil de lembrar, ligado ao que você vende. Evite nomes de marcas famosas.'],
              ['Mercado Envios', 'Ative o envio pelo Mercado Livre. Anúncios com envio da plataforma ganham mais visibilidade e confiança.'],
            ],
          },
          { t: 'tip', x: 'Na primeira semana, publique poucos anúncios e cuide de cada venda como se fosse a mais importante. As primeiras avaliações e o primeiro mês definem o ritmo da sua reputação.' },
        ],
      },
      {
        id: 'ml-envios',
        title: 'Formas de envio: Agência, Coleta, Flex e Full',
        minutes: 9,
        summary: 'Qual modalidade usar em cada fase da loja.',
        blocks: [
          {
            t: 'table',
            head: ['Modalidade', 'Como funciona', 'Quando usar'],
            rows: [
              ['Agência', 'Você leva o pacote a um ponto de postagem', 'Começo da loja, poucas vendas por dia'],
              ['Coleta', 'O Mercado Livre busca os pacotes na sua casa', 'Quando você passa a ter vendas todo dia'],
              ['Flex', 'Você ou um entregador faz a entrega na sua cidade no mesmo dia', 'Para vender mais na sua região, com entrega rápida'],
              ['Full', 'Você envia estoque para o centro de distribuição e eles cuidam de tudo', 'Produtos que já vendem bem e de forma constante'],
            ],
          },
          { t: 'p', x: 'Cada modalidade tem custos diferentes. Em 2026 o Mercado Livre mudou a cobrança para produtos baratos: em vendas por Agência, Coleta e Full, o valor depende do peso e das medidas do pacote; no Flex, há um custo fixo por unidade em produtos abaixo de R$ 79.' },
          { t: 'warn', x: 'Cadastre peso e medidas reais do pacote JÁ embalado. Medida errada gera cobrança extra e problemas no envio.' },
          { t: 'tool', tool: 'calculadora', x: 'Simule na calculadora quanto sobra em cada forma de venda.' },
        ],
      },
      {
        id: 'ml-reputacao',
        title: 'Reputação: o termômetro que manda nas suas vendas',
        minutes: 8,
        summary: 'Como chegar ao verde e nunca mais sair dele.',
        blocks: [
          { t: 'p', x: 'A reputação é calculada principalmente por três coisas: reclamações, atrasos no envio e vendas canceladas por você. Quanto melhor a reputação, mais o Mercado Livre mostra seus anúncios.' },
          {
            t: 'list',
            items: [
              'Só anuncie o que você consegue produzir dentro do prazo. Configure um prazo de fabricação realista no anúncio.',
              'Poste no mesmo dia ou no dia seguinte da venda.',
              'Nunca cancele uma venda por falta de produto: deixe uma margem de filamento em estoque.',
              'Responda perguntas e mensagens rápido, de preferência em menos de 1 hora no horário comercial.',
              'Resolva problemas na conversa antes que o cliente abra uma reclamação.',
            ],
          },
          { t: 'tool', tool: 'respostas', x: 'Use as respostas prontas para atender rápido e com educação.' },
        ],
      },
    ],
  },
  {
    id: 'm3',
    n: 3,
    title: 'Sua loja na Shopee',
    promise: 'Seller Centre configurado, frete certo e loja com cara profissional.',
    color: '#f97316',
    icon: 'bag',
    lessons: [
      {
        id: 'shopee-conta',
        title: 'Abrindo a loja no Seller Centre',
        minutes: 9,
        summary: 'Cadastro, dados, envio e a vitrine da loja.',
        blocks: [
          {
            t: 'steps',
            items: [
              ['Cadastro', 'Crie a conta de vendedor no Seller Centre com CPF ou CNPJ e confirme os dados.'],
              ['Endereço de coleta', 'Informe de onde os pacotes saem.'],
              ['Canais de envio', 'Ative os canais de envio disponíveis para a sua região e veja os pontos de postagem perto de você.'],
              ['Conta bancária', 'Cadastre a conta para receber os repasses.'],
              ['Perfil da loja', 'Coloque logo, capa e uma descrição curta dizendo o que você vende e que cada peça é feita sob encomenda com cuidado.'],
            ],
          },
          { t: 'tip', x: 'Na Shopee a loja funciona como uma vitrine: o cliente entra e navega. Organize os produtos em categorias da loja (ex.: Decoração, Organização, Personalizados).' },
        ],
      },
      {
        id: 'shopee-diferencas',
        title: 'Shopee x Mercado Livre: o que muda na prática',
        minutes: 7,
        summary: 'Público, preço, fotos e comissões de cada plataforma.',
        blocks: [
          {
            t: 'table',
            head: ['', 'Mercado Livre', 'Shopee'],
            rows: [
              ['Público', 'Busca o produto e compara muito', 'Navega, descobre e compra por impulso'],
              ['Faixa de preço forte', 'Ticket médio maior', 'Produtos mais baratos e kits'],
              ['Foto principal', 'Fundo branco, sem texto', 'Mais livre: pode ter destaque e selos'],
              ['Comissão', 'Percentual por categoria e tipo de anúncio', 'Percentual + valor fixo por item, por faixa de preço'],
            ],
          },
          { t: 'p', x: 'Por causa do valor fixo por item, a Shopee pesa mais em produtos muito baratos. Por isso, kits e combos costumam funcionar melhor por lá: em vez de vender 1 chaveiro, venda kits com 5 ou 10.' },
          { t: 'tool', tool: 'calculadora', x: 'Compare o lucro do mesmo produto nas duas plataformas.' },
        ],
      },
    ],
  },
  {
    id: 'm4',
    n: 4,
    title: 'Produto vencedor',
    promise: 'Encontre o que as pessoas já procuram e que você consegue fazer melhor.',
    color: '#8b5cf6',
    icon: 'search',
    lessons: [
      {
        id: 'pesquisa-demanda',
        title: 'Pesquisa de demanda em 15 minutos',
        minutes: 11,
        summary: 'Use a própria busca das plataformas para descobrir o que vende.',
        blocks: [
          {
            t: 'steps',
            items: [
              ['Barra de busca', 'Digite uma palavra (ex.: “suporte”, “organizador”, “vaso”) e anote as sugestões que aparecem. Elas são o que as pessoas mais buscam.'],
              ['Mais vendidos', 'Veja as listas de mais vendidos das categorias de casa, decoração, organização e presentes.'],
              ['Quantidade de vendas', 'Abra os anúncios e veja quantas unidades já foram vendidas. Muitos vendedores vendendo bem = demanda comprovada.'],
              ['Avaliações ruins', 'Leia as reclamações dos concorrentes. Cada reclamação é uma ideia de melhoria para o seu produto.'],
              ['Planilha', 'Anote: produto, preço médio, vendas dos líderes, o que dá para melhorar.'],
            ],
          },
          { t: 'tip', x: 'O produto ideal para começar: tem demanda, pode ser impresso em menos de 4 horas, não precisa de suporte complicado, cabe numa caixa pequena e não quebra fácil no transporte.' },
          { t: 'tool', tool: 'ideias', x: 'Veja a lista de 60 ideias de produtos para começar a sua pesquisa.' },
        ],
      },
      {
        id: 'validar',
        title: 'Validando antes de investir',
        minutes: 8,
        summary: 'Teste rápido e barato para não perder tempo com produto que não vende.',
        blocks: [
          {
            t: 'list',
            items: [
              'Imprima uma unidade e teste de verdade: resistência, acabamento e tempo real de impressão.',
              'Calcule o preço na calculadora. Se o lucro for menor que R$ 5 por unidade, procure uma variação de maior valor (kit, tamanho maior, personalização).',
              'Publique e acompanhe visitas e vendas por 14 dias.',
              'Muitas visitas e nenhuma venda: o problema é preço, foto ou título. Poucas visitas: o problema é o título ou a palavra-chave.',
            ],
          },
          { t: 'h', x: 'Seu diferencial' },
          { t: 'p', x: 'Na impressão 3D você vence o produto chinês genérico com personalização (nome, cor, tamanho), entrega rápida e qualidade de acabamento. Use isso nos anúncios.' },
        ],
      },
    ],
  },
  {
    id: 'm5',
    n: 5,
    title: 'Preço que dá lucro',
    promise: 'Custos, taxas e frete na ponta do lápis, sem prejuízo escondido.',
    color: '#06b6d4',
    icon: 'calc',
    lessons: [
      {
        id: 'custos',
        title: 'Quanto custa cada peça de verdade',
        minutes: 9,
        summary: 'Filamento, energia, falhas, embalagem e o seu tempo.',
        blocks: [
          {
            t: 'table',
            head: ['Custo', 'Como calcular'],
            rows: [
              ['Filamento', 'Gramas da peça (o fatiador mostra) x preço do grama'],
              ['Energia', 'Potência da impressora (kW) x horas x preço do kWh'],
              ['Falhas', 'Some de 5% a 15% para as impressões que dão errado'],
              ['Embalagem', 'Caixa, plástico bolha, fita, etiqueta e cartão'],
              ['Desgaste', 'Bicos, mesa e peças: reserve uns centavos por hora'],
            ],
          },
          { t: 'p', x: 'Exemplo: peça de 60 g com filamento a R$ 110/kg dá R$ 6,60 de material. Em 3 horas, numa impressora de 150 W com energia a R$ 0,95 o kWh, são cerca de R$ 0,43 de energia.' },
          { t: 'tip', x: 'Anote o custo de cada produto numa planilha. Você vai precisar dele para cada decisão de preço.' },
        ],
      },
      {
        id: 'taxas',
        title: 'Taxas do Mercado Livre e da Shopee',
        minutes: 10,
        summary: 'Como funcionam as comissões e o que muda para produtos baratos.',
        blocks: [
          { t: 'warn', x: `As taxas mudam com frequência. Valores de referência de ${'dezembro de 2026'}: confira sempre nas páginas oficiais de tarifas de cada plataforma antes de definir o preço. Na calculadora você pode editar cada taxa.` },
          { t: 'h', x: 'Mercado Livre' },
          {
            t: 'list',
            items: [
              'Anúncio Clássico: comissão em torno de 10% a 14%, conforme a categoria.',
              'Anúncio Premium: comissão em torno de 15% a 19% e oferece parcelamento sem juros ao comprador.',
              'Produtos abaixo de R$ 79: há um custo extra por unidade. No Flex é um valor fixo (cerca de R$ 6,25 a R$ 7,75); nas outras formas de envio depende do peso e das medidas.',
              'Acima de R$ 79, o frete grátis para o comprador é obrigatório e parte dele é paga pelo vendedor.',
            ],
          },
          { t: 'h', x: 'Shopee' },
          {
            t: 'table',
            head: ['Preço do item', 'Comissão de referência'],
            rows: [
              ['Até R$ 79,99', '20% + R$ 4,50 por item'],
              ['R$ 80 a R$ 99,99', '14% + R$ 16'],
              ['R$ 100 a R$ 199,99', '14% + R$ 20'],
              ['A partir de R$ 200', '14% + R$ 26'],
            ],
          },
          { t: 'p', x: 'Contas CPF com volume alto de pedidos podem ter um valor adicional por item. Na Shopee, programas como frete grátis e cupons também podem ter taxa extra se você participar.' },
          { t: 'tool', tool: 'calculadora', x: 'Coloque seus números na calculadora e veja o lucro real em cada plataforma.' },
        ],
      },
      {
        id: 'estrategia-preco',
        title: 'Estratégias de preço que vendem',
        minutes: 8,
        summary: 'Kits, preço psicológico e onde ganhar margem.',
        blocks: [
          {
            t: 'list',
            items: [
              'Kits e combos: aumentam o ticket e diluem o custo fixo por item (muito forte na Shopee).',
              'Personalização cobra mais: o nome do cliente transforma um produto de R$ 15 em R$ 29.',
              'Preço terminado em 90 ou 99 (R$ 29,90) ainda funciona.',
              'Faixa de R$ 79: no Mercado Livre, ficar logo abaixo ou bem acima muda o custo de frete. Faça as contas dos dois lados.',
              'Não entre em guerra de preço. Ganhe no anúncio melhor, na foto melhor e na entrega rápida.',
            ],
          },
          { t: 'tip', x: 'Defina uma margem mínima (por exemplo, 30% de lucro sobre o preço de venda) e não publique nada abaixo dela.' },
        ],
      },
    ],
  },
  {
    id: 'm6',
    n: 6,
    title: 'Anúncio que vende',
    promise: 'Título que aparece na busca, foto que para o dedo e descrição que tira dúvidas.',
    color: '#ec4899',
    icon: 'camera',
    lessons: [
      {
        id: 'titulo',
        title: 'Título: aparecer na busca',
        minutes: 9,
        summary: 'A fórmula do título e as palavras que o cliente digita.',
        blocks: [
          { t: 'p', x: 'O título é a parte mais importante para ser encontrado. Ele deve ter as palavras que o cliente digita, na ordem que ele digita.' },
          { t: 'h', x: 'Fórmula' },
          { t: 'p', x: 'Produto + característica principal + uso/ambiente + diferencial (cor, tamanho, personalizado, kit).' },
          {
            t: 'table',
            head: ['Ruim', 'Bom'],
            rows: [
              ['Vaso lindo 3D promoção!!!', 'Vaso Decorativo Geométrico Low Poly Para Suculenta 12cm'],
              ['Organizador', 'Organizador De Gaveta Modular Kit 6 Peças Cozinha Escritório'],
              ['Chaveiro nome', 'Chaveiro Personalizado Com Nome Lembrancinha Kit 10 Unidades'],
            ],
          },
          { t: 'list', items: ['Mercado Livre: até 60 caracteres. Use todos.', 'Não use palavras como “promoção”, “barato”, “frete grátis” ou emojis.', 'Não use nomes de marcas que você não tem direito de usar.'] },
          { t: 'tool', tool: 'titulos', x: 'Gere títulos prontos no gerador de títulos.' },
        ],
      },
      {
        id: 'fotos',
        title: 'Fotos profissionais com o celular',
        minutes: 12,
        summary: 'Montando um estúdio caseiro e o roteiro das 7 fotos.',
        blocks: [
          {
            t: 'steps',
            items: [
              ['Luz', 'Fotografe perto de uma janela, com luz do dia indireta. Nada de flash.'],
              ['Fundo', 'Uma cartolina branca curvada (sem dobra) faz o fundo infinito.'],
              ['Celular', 'Limpe a lente, use a câmera normal (1x) e toque no produto para focar.'],
              ['Edição', 'Ajuste brilho e recorte quadrado (1:1) em 1200 x 1200 px.'],
            ],
          },
          { t: 'h', x: 'Roteiro das 7 fotos' },
          {
            t: 'list',
            items: [
              '1. Foto principal: produto inteiro, de frente, fundo branco (obrigatório no Mercado Livre: sem texto, sem logo e sem bordas).',
              '2. Ângulo de 45 graus mostrando o volume.',
              '3. Produto em uso no ambiente (mesa, sala, cozinha).',
              '4. Detalhe do acabamento de perto.',
              '5. Escala: ao lado de uma mão ou objeto conhecido, ou com régua.',
              '6. Variações de cor lado a lado.',
              '7. Medidas: uma imagem com as dimensões (na Shopee pode ser na foto principal; no ML, use nas fotos seguintes).',
            ],
          },
          { t: 'tip', x: 'Na Shopee, a primeira foto pode ter um selo discreto como “Feito sob medida” ou “Personalizado”. Teste e veja qual converte mais.' },
        ],
      },
      {
        id: 'descricao',
        title: 'Descrição e ficha técnica',
        minutes: 8,
        summary: 'Responda as dúvidas antes que o cliente pergunte.',
        blocks: [
          { t: 'p', x: 'A descrição convence quem já está interessado. Organize em blocos curtos: o que é, para que serve, medidas, material, cores, prazo de produção e cuidados.' },
          {
            t: 'list',
            items: [
              'Preencha TODA a ficha técnica (características). Ela ajuda o anúncio a aparecer nos filtros.',
              'Diga claramente que é impresso em 3D e qual o material (PLA, PETG...).',
              'Informe o prazo de produção e como funciona a personalização.',
              'Não coloque telefone, e-mail, redes sociais ou links externos: as plataformas proíbem.',
            ],
          },
          { t: 'tool', tool: 'descricao', x: 'Monte a descrição completa no gerador de descrição.' },
        ],
      },
      {
        id: 'variacoes',
        title: 'Variações, personalização e prazo',
        minutes: 7,
        summary: 'Um anúncio forte com cores e tamanhos em vez de vários anúncios fracos.',
        blocks: [
          { t: 'p', x: 'Use variações (cor, tamanho, quantidade) dentro do mesmo anúncio. As vendas de todas as variações somam no mesmo anúncio e ele sobe mais rápido na busca.' },
          {
            t: 'list',
            items: [
              'Personalização: peça o nome do cliente pelo chat depois da compra e deixe isso claro na descrição.',
              'Prazo de fabricação: configure no anúncio os dias que você precisa para produzir. Melhor prometer 3 dias e enviar em 1 do que o contrário.',
              'Comece com 3 a 5 cores que você tem sempre em estoque.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'm7',
    n: 7,
    title: 'Operação sem dor de cabeça',
    promise: 'Produção em lote, embalagem segura, envio no prazo e cliente satisfeito.',
    color: '#0ea5e9',
    icon: 'box',
    lessons: [
      {
        id: 'producao',
        title: 'Produção em lote e estoque mínimo',
        minutes: 8,
        summary: 'Imprima de forma inteligente e nunca atrase um pedido.',
        blocks: [
          {
            t: 'list',
            items: [
              'Mantenha um pequeno estoque pronto dos produtos que mais vendem (3 a 5 unidades).',
              'Aproveite a mesa inteira: imprima várias peças na mesma impressão, à noite.',
              'Tenha sempre filamento extra das cores que mais vendem.',
              'Faça manutenção preventiva: uma impressora parada no meio da semana atrasa todos os pedidos.',
            ],
          },
          { t: 'tip', x: 'Use o Prime Filament (da Loja 3D) para controlar o estoque de filamento e nunca ficar sem a cor que mais vende.' },
        ],
      },
      {
        id: 'embalagem',
        title: 'Embalagem que protege e encanta',
        minutes: 7,
        summary: 'Menos quebra, mais avaliação 5 estrelas.',
        blocks: [
          {
            t: 'list',
            items: [
              'Caixa do tamanho certo: sobra de espaço = peça balançando = quebra.',
              'Plástico bolha ou papel de seda em volta de partes finas.',
              'Feche bem com fita e confira a etiqueta antes de postar.',
              'Um cartão de agradecimento pedindo a avaliação aumenta muito as avaliações positivas.',
            ],
          },
          { t: 'tip', x: 'O Kit Embalagens Profissionais da Loja 3D faz cartões, etiquetas e lacres com a sua marca.' },
        ],
      },
      {
        id: 'atendimento',
        title: 'Atendimento, avaliações e devoluções',
        minutes: 9,
        summary: 'Como transformar problemas em clientes fiéis.',
        blocks: [
          {
            t: 'steps',
            items: [
              ['Responda rápido', 'Perguntas respondidas em minutos viram vendas.'],
              ['Seja educado e claro', 'Mesmo com cliente irritado. Outros compradores leem as respostas.'],
              ['Resolva primeiro', 'Peça quebrada? Ofereça reenvio ou reembolso antes que vire reclamação.'],
              ['Peça avaliação', 'Depois da entrega, um agradecimento simples incentiva o cliente a avaliar.'],
            ],
          },
          { t: 'tool', tool: 'respostas', x: 'Copie as respostas prontas para as situações mais comuns.' },
        ],
      },
    ],
  },
  {
    id: 'm8',
    n: 8,
    title: 'Escala: vender todos os dias',
    promise: 'Anúncios pagos, campanhas e novos produtos para multiplicar as vendas.',
    color: '#ef4444',
    icon: 'trend',
    lessons: [
      {
        id: 'ads',
        title: 'Anúncios pagos (Product Ads e Shopee Ads)',
        minutes: 10,
        summary: 'Quando ligar, quanto investir e como ler os resultados.',
        blocks: [
          { t: 'p', x: 'Os anúncios pagos colocam seus produtos no topo da busca. Funcionam muito bem, mas só depois que o anúncio já tem boas fotos, bom título e algumas vendas.' },
          {
            t: 'list',
            items: [
              'Comece com um orçamento pequeno por dia, só nos 2 ou 3 produtos que mais vendem.',
              'Acompanhe o ACOS/ROAS: quanto você gastou em anúncio para cada real vendido.',
              'Se o anúncio pago come todo o lucro, ajuste o preço ou pause.',
              'Datas fortes (Dia das Mães, Dia dos Pais, Black Friday, Natal) pedem orçamento maior com antecedência.',
            ],
          },
        ],
      },
      {
        id: 'crescer',
        title: 'Campanhas, kits e novos produtos',
        minutes: 8,
        summary: 'O ciclo que faz a loja crescer todo mês.',
        blocks: [
          {
            t: 'steps',
            items: [
              ['Analise', 'Todo mês, veja os 5 produtos que mais venderam e os que não venderam.'],
              ['Expanda', 'Crie variações e kits dos campeões (novas cores, tamanhos, combos).'],
              ['Corte', 'Pause o que não vende há 60 dias e troque por novos testes.'],
              ['Participe', 'Entre nas campanhas das plataformas quando a margem permitir.'],
              ['Calendário', 'Prepare produtos temáticos 30 a 45 dias antes de cada data comemorativa.'],
            ],
          },
          { t: 'tip', x: 'Quando um produto vende todo dia, avalie mandar estoque para o Full no Mercado Livre: ele ganha destaque e entrega muito mais rápida.' },
        ],
      },
      {
        id: 'proximos-passos',
        title: 'Encerramento e próximos passos',
        minutes: 5,
        summary: 'Revise seu checklist e defina a meta dos próximos 90 dias.',
        blocks: [
          { t: 'p', x: 'Parabéns por chegar até aqui! Agora o jogo é constância: um novo anúncio por semana, atendimento rápido e envio no prazo. Em 90 dias, a sua loja será outra.' },
          {
            t: 'list',
            items: ['Meta 1: 10 anúncios ativos em cada plataforma.', 'Meta 2: reputação verde no Mercado Livre e boa nota na Shopee.', 'Meta 3: um produto campeão com vendas toda semana.'],
          },
          { t: 'tool', tool: 'checklist', x: 'Confira se todos os itens do checklist de lançamento estão marcados.' },
        ],
      },
    ],
  },
];

export const ALL_LESSONS = MODULES.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleId: m.id, moduleN: m.n, moduleTitle: m.title, color: m.color })));
export const TOTAL_MINUTES = ALL_LESSONS.reduce((a, l) => a + l.minutes, 0);
