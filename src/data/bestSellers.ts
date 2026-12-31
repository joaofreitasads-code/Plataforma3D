/**
 * Seção "Mais Vendidos" da barra lateral: modelos em destaque, na ordem em que aparecem.
 * Mistura lançamentos e modelos já consagrados do acervo. Para mudar, edite esta lista
 * (cada item é o "slug" de um modelo de collectibleModels.ts).
 */
export const BEST_SELLER_SLUGS = [
  'goku-blue',
  'sasuke-chibi-v2',
  'popeye-justiceiro',
  'naruto-chibi-v2',
  'homem-aranha-chibi',
  'sonic-com-fones-45-cm-projeto-3mf',
  'vegeta-full-power',
  'capacete-darth-vader-samurai',
  'darth-vader-chibi',
  'blaidd-chibi-elden-ring',
  'gotenks-super-saiyajin-3',
  'mascara-miles-morales-homem-aranha',
  'sonic-mini',
  'super-vegeta-dragon-ball',
  'batman-chibi',
  'grogu-de-bone',
  'thanos-no-trono',
  'looney-tunes-diorama',
  'wolverine-chibi',
  'vegeta-chibi',
  'mandaloriano-chibi',
  'harry-potter-chibi',
  'coringa-chibi',
  'motoqueiro-fantasma-cosmico-e-baby-thanos',
];

export const BEST_SELLER_IDS = BEST_SELLER_SLUGS.map((slug) => `colecionavel-${slug}`);
