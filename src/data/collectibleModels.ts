import type { ModelItem } from './catalogMeta';

type Collectible = [slug: string, title: string, section: string, fileId: string | null, format: string | null, size: string | null];

const items: Collectible[] = [
  ["popeye", "Popeye", "destaques-dashboard", "1bq5stn734l2-T--YqcEM2NydpW-ptO6W", "ZIP", "150.4 MB"],
  ["pica-pau", "Pica-Pau", "destaques-dashboard", "1D0IWD1c4XyBeVmcnM-YZ3M22mbb1U_me", "STL", "11.3 MB"],
  ["esqueleto", "Esqueleto (He-Man)", "destaques-dashboard", null, null, null],
  ["leon-re4", "Leon - Resident Evil 4", "destaques-dashboard", "1v0yglMSIGU13XcIWEAohCcszZkd-vQRK", "ZIP", "217.8 MB"],
  ["cooler", "Cooler - Dragon Ball", "dragonball", "1AEkDphzXI2McDODC2-bomnkVeoNz_zm4", "RAR", "14.2 MB"],
  ["homem-aranha", "Homem-Aranha", "destaques-dashboard", "172Fy258b66XQs5U2fGxm5k5ubjgnHwLh", "RAR", "544.7 MB"],
  ["jin-kazama", "Jin Kazama - Tekken", "destaques-dashboard", "1eFEZLOi90p33XfdvFC0C8iULcKMDOK1-", "RAR", "94.2 MB"],
  ["cerebro", "Cérebro (Pinky e o Cérebro)", "destaques-dashboard", "1PUoHFwGqMuaa35hNrMOf0BDjEqeiMS7j", "ZIP", "108.8 MB"],
  ["piccolo", "Piccolo - Dragon Ball Z", "dragonball", "1fl_4etCSaDdeZbYtO0MJpe2hBTSwqBpz", "7Z", "329.2 MB"],
  ["freeza", "Freeza - Dragon Ball Z", "dragonball", "1j2AaWOQ76ZYoM4T1xuxQqYdxBpImBn3U", "RAR", "771.7 MB"],
  ["charizard", "Charizard - Evolução", "pokemon", "1imQKYch5jDozDgRaLGmVKWg4U8Or22mN", "RAR", "282.2 MB"],
  ["squirtle-evolucao", "Squirtle - Evolução", "pokemon", "18Nj7Qkdrit8iN_n0Zz7XogYwcZJ2uGts", "RAR", "109.6 MB"],
  ["pokebola-charmander", "Pokébola Charmander", "pokemon", "1Mq6RHWywf-8EpSvVE48Ls5kZBGv3UkY2", "RAR", "38.5 MB"],
  ["raikou", "Raikou", "pokemon", "11XeyPzVal2SC1jFNYjcr1lhQXRmm77_i", "RAR", "11.0 MB"],
  ["teddiursa", "Teddiursa", "pokemon", "1h1oUvt3kMLE62HNvH_EHxkfkGDoU_aIA", "RAR", "16.1 MB"],
  ["mega-steelix", "Mega Steelix", "pokemon", "1L4_kZtXdOgLN9pp_gXZ0ElTjlgeK_zGt", "RAR", "30.3 MB"],
  ["pineco", "Pineco", "pokemon", "1zMd-sItshqABKbwamG4byp9LFMERx7Et", "RAR", "25.0 MB"],
  ["forretress", "Forretress", "pokemon", "1YhdXEGzPIMpsNp3CqXD0DSBjRgBk1T8V", "RAR", "32.0 MB"],
  ["lycanroc", "Lycanroc Diurno", "pokemon", "13f7dS6XHwOx5_rKfDY2cNRe1wx7YpPjN", "ZIP", "47.6 MB"],
  ["juggernaut-chibi", "Juggernaut Chibi", "destaques-dashboard", "1Xf6oLjEkmtrRoyPjlE2ZcQ59MlArkjPL", "7Z", "90.1 MB"],
];

export const COLLECTIBLE_MODELS: ModelItem[] = items.map(([slug, title, section, fileId, format, size]) => {
  const downloadUrl = fileId ? `https://drive.google.com/uc?export=download&id=${fileId}` : undefined;
  return {
    id: `colecionavel-${slug}`,
    title,
    sectionId: `sec-${section}`,
    category: section === 'pokemon' ? 'Pokémon 3D' : section === 'dragonball' ? 'Dragon Ball 3D' : 'Action Figures 3D',
    imageUrl: `/modelos/colecionaveis/${slug}.jpg`,
    badge: format ?? 'SEM STL',
    driveUrl: fileId ? `https://drive.google.com/file/d/${fileId}/view` : '#',
    stlId: fileId ?? undefined,
    fileSize: size ?? undefined,
    downloadUrl,
    stlFiles: downloadUrl && format
      ? [{ name: `${slug}.${format.toLowerCase()}`, url: downloadUrl, size: size ?? undefined }]
      : undefined,
  };
});
