import type { ModelItem } from './catalogMeta';

type Collectible = [slug: string, title: string, section: string, fileId: string | null, format: string | null, size: string | null, extension?: 'png' | 'jpg'];

const items: Collectible[] = [
  ["clayface-chibi", "Clayface Chibi", "destaques-dashboard", "1Qvs0J6jhAEI6uHV_gpgG8ZddW4gSTZ3y", "7Z", "133.5 MB", "png"],
  ["mini-darth-maul", "Mini Darth Maul • Star Wars", "destaques-dashboard", "1accYhHTeddksN2b-lvGSzrOLaIyfoK8t", "ZIP", "44.8 MB", "png"],
  ["capitao-patria-chibi", "Capitão Pátria Chibi • Homelander", "destaques-dashboard", "1mgpzDGlCSCCFvftUPtAu6CMqvxQmHfhE", "ZIP", "92.7 MB", "png"],
  ["geleia-chibi", "Geleia Chibi • Slimer", "destaques-dashboard", "1TNkgV5rOUmsHgEYq8OMQiuhjzq82X6D9", "ZIP", "63.7 MB", "png"],
  ["juiz-dredd-chibi", "Juiz Dredd Chibi", "destaques-dashboard", "1iU_upEK1ayxaaN93Bgrtmp8oNfRRl2Ij", "ZIP", "185.5 MB", "png"],
  ["hunk-chibi", "Hunk Chibi • Resident Evil", "destaques-dashboard", "1GrNmRq32fzxfSoePMfVOIci5yThhjjg_", "ZIP", "72.7 MB", "png"],
  ["pleinair-chibi", "Pleinair Chibi • Disgaea", "destaques-dashboard", "1_hkONdYzf06hlMVowc03soJEjrfjs9L9", "ZIP", "78.9 MB", "png"],
  ["mari", "Mari • Rubim", "destaques-dashboard", "1e0eQmXZaKbTolcRIAKw_CQAlAbCHwjLS", "RAR", "247.1 MB", "png"],
  ["scooby-doo-chibi", "Scooby-Doo Chibi", "destaques-dashboard", "1doD57vivESHVvEYn0ped2GwcWogvPgXQ", "7Z", "36.8 MB", "png"],
  ["fred-chibi", "Fred Chibi • Scooby-Doo", "destaques-dashboard", "1eEG1Sk4eDzLCY0dkZuY2hHVwbPuHVzTt", "ZIP", "97.3 MB", "png"],
  ["lord-raiden-chibi", "Lord Raiden Chibi • Mortal Kombat", "destaques-dashboard", "1MNbKzchGiNvv06zr76vsp_qCAJq8Vyyr", "RAR", "209.3 MB", "png"],
  ["venomario-chibi", "VenoMario Chibi", "destaques-dashboard", "1SwemnAEj17lpvsZrx3YCK7erHEuosaT8", "RAR", "175.7 MB", "png"],
  ["dark-helmet-chibi", "Dark Helmet Chibi • Spaceballs", "destaques-dashboard", "1hvMk6kadU8aJzfivjm0w9qL9fuLMm25i", "RAR", "264.8 MB", "png"],
  ["sekiro", "Sekiro", "destaques-dashboard", "1XccBXyvkrxj54kxBs2Ne3jKdqGMiA-ru", "RAR", "121.1 MB", "png"],
  ["sokka-chibi", "Sokka Chibi • Avatar", "destaques-dashboard", "1ubIyUo1IgeQh3NXq7KLlXB9ApSAFgySw", "RAR", "168.6 MB", "png"],
  ["flash-chibi", "Flash Chibi", "destaques-dashboard", "1faKSPticKprwqudTAa65vkIFGUYat67W", "ZIP", "41.3 MB", "png"],
  ["etrigan-chibi", "Etrigan Chibi", "destaques-dashboard", "19bbTI0FW02OROvtB3Te4CCIHfl15BDrg", "RAR", "213.8 MB", "png"],
  ["kraglin-chibi", "Kraglin Chibi", "destaques-dashboard", "1RiEIC_66Nxj9kxiaJBDcYR_J5Maupdx8", "ZIP", "154.0 MB", "png"],
  ["o-necrotico", "O Necrótico • Fallout", "destaques-dashboard", "1TXil7Mhst1HhNXUb7FwMuCSno2IJni6O", "ZIP", "136.3 MB", "png"],
  ["jinx-chibi", "Jinx Chibi • Arcane", "destaques-dashboard", "1mjzgSs_VcWJ76d5x_8Uqxzw8m1MW4_qE", "ZIP", "151.5 MB", "png"],
  ["harry-potter-chibi", "Harry Potter Chibi", "destaques-dashboard", "1_zRGpQfFw4pGUvJRidLV_J3cZfHplZtE", "ZIP", "259.4 MB", "png"],
  ["kakashi", "Kakashi • Naruto", "destaques-dashboard", "1th_rCmSZykpw4We28xotrvaUeFfpvygB", "ZIP", "115.1 MB", "png"],
  ["rock-lee", "Rock Lee • Naruto", "destaques-dashboard", "1Dl5EA59P_iE6BaYh8TzOVcnlIQ_vnDDZ", "RAR", "37.2 MB", "png"],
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

export const COLLECTIBLE_MODELS: ModelItem[] = items.map(([slug, title, section, fileId, format, size, extension = 'jpg']) => {
  const downloadUrl = fileId ? `https://drive.google.com/uc?export=download&id=${fileId}` : undefined;
  return {
    id: `colecionavel-${slug}`,
    title,
    sectionId: `sec-${section}`,
    category: section === 'pokemon' ? 'Pokémon 3D' : section === 'dragonball' ? 'Dragon Ball 3D' : 'Action Figures 3D',
    imageUrl: `/modelos/colecionaveis/${slug}.${extension}`,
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
