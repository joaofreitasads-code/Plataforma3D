export interface StlFileEntry {
  name: string;
  url: string;
  size?: string;
}

export interface ModelItem {
  id: string;
  title: string;
  category: string;
  sectionId: string;
  badge?: string;
  isHot?: boolean;
  driveUrl: string;
  downloadUrl?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  images?: string[];
  imageId?: string;
  stlId?: string;
  fileSize?: string;
  weightGrams?: number;
  filamentGrams?: number;
  printTimeHours?: number;
  suggestedPrice?: number;
  scale?: string;
  dimensions?: string;
  infill?: string;
  walls?: number;
  supports?: string;
  amsSupport?: boolean;
  colorTheme?: string;
  description?: string;
  commercialPermitted?: boolean;
  stlFiles?: StlFileEntry[];
}

export interface SectionItem {
  id: string;
  title: string;
  shortTitle: string;
  count: number;
}

export interface LucrativeProduct {
  id: string;
  title: string;
  category: string;
  filamentGrams: number;
  salePrice: number;
  printHours: number;
  marginPercent: number;
}

export const LUCRATIVE_PRODUCTS: LucrativeProduct[] = [
  {
    id: 'luc-01',
    title: 'Charizard 3D',
    category: 'Pokémon 3D',
    filamentGrams: 160,
    salePrice: 120,
    printHours: 7.5,
    marginPercent: 78,
  },
  {
    id: 'luc-02',
    title: 'Gengar 3D',
    category: 'Pokémon 3D',
    filamentGrams: 140,
    salePrice: 95,
    printHours: 6,
    marginPercent: 75,
  },
  {
    id: 'luc-03',
    title: 'Lego Batman 500%',
    category: 'Lego 500%',
    filamentGrams: 320,
    salePrice: 180,
    printHours: 14,
    marginPercent: 68,
  },
  {
    id: 'luc-04',
    title: 'Funko Exclusivo',
    category: 'Funkos Exclusivos',
    filamentGrams: 85,
    salePrice: 65,
    printHours: 4.5,
    marginPercent: 82,
  },
];

export const VIP_DRIVE_MAIN_URL =
  'https://drive.google.com/drive/folders/1kJEzOZ-fOMzN31i8GMKR-hjxgWCHib4M?usp=sharing';
