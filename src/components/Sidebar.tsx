import { STORE_NAME } from '../data/digitalProducts';
import React from 'react';
import { 
  Home, Folder, Rocket, Layers, Flame, Star, Download, BookOpen, Clock, TrendingUp, Settings, Box, ShoppingBag
} from 'lucide-react';
import { MemberUser } from '../types/auth';
import { PWAInstallButton } from './PWAInstallButton';
import { LanguageSwitch } from './LanguageSwitch';

export type TabKey = 'catalog' | 'mais-vendidos' | 'all-files' | 'aceleradores' | 'lembrancinhas' | 'plataformas' | 'favorites' | 'downloads' | 'explicacoes' | 'calculator' | 'video-aula' | 'bonus' | 'recentes' | 'settings';

interface SidebarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  selectedCategoryFilter: string;
  onSelectCategoryFilter: (catId: string) => void;
  favoritesCount: number;
  downloadsCount: number;
  currentUser?: MemberUser | null;
  onLogout?: () => void;
  onOpenSettings?: () => void;
  onOpenCalculator?: () => void;
}

const SidebarComponent: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  selectedCategoryFilter,
  onSelectCategoryFilter,
  favoritesCount,
  downloadsCount,
  currentUser,
  onLogout,
  onOpenSettings,
  onOpenCalculator
}) => {
  return (
    <aside className="w-64 shrink-0 bg-ink border-r border-raised flex flex-col h-full select-none text-left">
      {/* Top Header Logo Area (Exact match new_ref.png) */}
      <div className="p-5 pb-4 flex items-center justify-between border-b border-raised">
        <div 
          onClick={() => {
            onSelectTab('catalog');
            onSelectCategoryFilter('all');
          }}
          className="flex items-center gap-3 cursor-pointer group"
        >
          {/* Orange Vibrant App Icon (3D Cube) */}
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-neon via-neon to-lime-400 flex items-center justify-center text-black shadow-lg shadow-neon/30 transition-transform group-hover:scale-105">
            <Box className="w-5 h-5 stroke-[2.5]" />
          </div>

          <div className="flex flex-col leading-tight">
            <span className="text-base font-black tracking-wider text-white font-sans uppercase">
              CENTRAL
            </span>
            <span className="text-base font-black tracking-wider text-white font-sans uppercase -mt-0.5">
              3D
            </span>
            <span className="text-[9px] font-bold tracking-widest text-neutral-400 uppercase mt-0.5">
              ÁREA DE MEMBROS
            </span>
          </div>
        </div>

        {/* VITALÍCIO Badge Pill */}
        <div className="px-2.5 py-1 rounded-lg bg-raised border border-edge text-[10px] font-bold text-neutral-300 uppercase tracking-wider">
          VITALÍCIO
        </div>
      </div>

      {/* Navigation Links (Exact match new_ref.png) */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1 scrollbar-none font-sans">
        {/* 1. Dashboard (Active button with neon background and glow) */}
        <button
          type="button"
          onClick={() => {
            onSelectTab('catalog');
            onSelectCategoryFilter('all');
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-bold transition-all text-left cursor-pointer ${
            activeTab === 'catalog' && selectedCategoryFilter === 'all'
              ? 'bg-neon text-black shadow-[0_8px_20px_rgba(57,255,20,0.35)] font-extrabold'
              : 'text-neutral-300 hover:text-white hover:bg-panel'
          }`}
        >
          <Home className="w-4 h-4 stroke-[2.5]" />
          <span>Dashboard</span>
        </button>

        {/* 2. Todas Categorias (with '46' badge) */}
        <button
          type="button"
          onClick={() => {
            onSelectTab('all-files');
          }}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left cursor-pointer ${
            activeTab === 'all-files'
              ? 'text-white bg-raised font-bold'
              : 'text-neutral-300 hover:text-white hover:bg-panel'
          }`}
        >
          <div className="flex items-center gap-3">
            <Folder className="w-4 h-4 text-neutral-400 stroke-[2]" />
            <span>Todas Categorias</span>
          </div>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-raised text-neutral-400 border border-edge">
            43
          </span>
        </button>

        {/* 3. Aceleradores de Resultados */}
        <button
          type="button"
          onClick={() => {
            onSelectTab('aceleradores');
          }}
          title="Aceleradores de Resultados"
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left cursor-pointer ${
            activeTab === 'aceleradores'
              ? 'text-white bg-raised font-bold'
              : 'text-neutral-300 hover:text-white hover:bg-panel'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <Rocket className={`w-4 h-4 stroke-[2] shrink-0 ${activeTab === 'aceleradores' ? 'text-neon' : 'text-neutral-400'}`} />
            <span className="text-[13px] leading-tight">Aceleradores de Resultados</span>
          </div>
        </button>

        {/* Loja 3D (produtos de entrega única) — item em destaque */}
        <button
          type="button"
          onClick={() => onSelectTab('lembrancinhas')}
          className={`relative w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm text-left cursor-pointer transition-all border ${
            activeTab === 'lembrancinhas'
              ? 'bg-gradient-to-r from-neon to-lime-400 border-neon text-black shadow-[0_0_18px_rgba(57,255,20,0.45)]'
              : 'bg-gradient-to-r from-neon/15 to-neon/10 border-neon/50 text-neon hover:from-neon/25 hover:to-neon/20 shadow-[0_0_12px_rgba(57,255,20,0.18)]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <ShoppingBag className={`w-4 h-4 stroke-[2.4] shrink-0 ${activeTab === 'lembrancinhas' ? 'text-black' : 'text-neon'}`} />
            <span className="text-xs leading-tight font-extrabold text-balance">{STORE_NAME}</span>
          </div>
          <span
            className={`text-[9px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider ${
              activeTab === 'lembrancinhas' ? 'bg-black text-neon' : 'bg-neon text-black animate-pulse'
            }`}
          >
            NOVO
          </span>
        </button>

        {/* 4. Mais Vendidos (with 'NOVO' red badge) */}
        <button
          type="button"
          onClick={() => onSelectTab('mais-vendidos')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left cursor-pointer ${
            activeTab === 'mais-vendidos'
              ? 'text-white bg-raised font-bold'
              : 'text-neutral-300 hover:text-white hover:bg-panel'
          }`}
        >
          <div className="flex items-center gap-3">
            <Flame className={`w-4 h-4 stroke-[2] ${activeTab === 'mais-vendidos' ? 'text-neon' : 'text-neutral-400'}`} />
            <span>Mais Vendidos</span>
          </div>
          <span className="text-[9px] font-black px-2 py-0.5 rounded-md bg-[#e60026] text-white uppercase tracking-wider">
            NOVO
          </span>
        </button>

        {/* 5. Favoritos (with star icon) */}
        <button
          type="button"
          onClick={() => onSelectTab('favorites')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left cursor-pointer ${
            activeTab === 'favorites'
              ? 'text-white bg-raised font-bold'
              : 'text-neutral-300 hover:text-white hover:bg-panel'
          }`}
        >
          <div className="flex items-center gap-3">
            <Star className={`w-4 h-4 ${activeTab === 'favorites' ? 'text-neon fill-current' : 'text-neutral-400 stroke-[2]'}`} />
            <span>Favoritos</span>
          </div>
          {favoritesCount > 0 && (
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-raised text-neutral-400 border border-edge">
              {favoritesCount}
            </span>
          )}
        </button>

        {/* 6. Downloads */}
        <button
          type="button"
          onClick={() => onSelectTab('downloads')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left cursor-pointer ${
            activeTab === 'downloads'
              ? 'text-white bg-raised font-bold'
              : 'text-neutral-300 hover:text-white hover:bg-panel'
          }`}
        >
          <div className="flex items-center gap-3">
            <Download className="w-4 h-4 text-neutral-400 stroke-[2]" />
            <span>Downloads</span>
          </div>
          {downloadsCount > 0 && (
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-raised text-neutral-400 border border-edge">
              {downloadsCount}
            </span>
          )}
        </button>

        {/* 7. Explicações Passo a Passo */}
        <button
          type="button"
          onClick={() => onSelectTab('explicacoes')}
          title="Explicações Passo a Passo"
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left cursor-pointer ${
            activeTab === 'explicacoes'
              ? 'text-white bg-raised font-bold'
              : 'text-neutral-300 hover:text-white hover:bg-panel'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <BookOpen className={`w-4 h-4 stroke-[2] shrink-0 ${activeTab === 'explicacoes' ? 'text-neon' : 'text-neutral-400'}`} />
            <span className="text-[13px] leading-tight">Explicações Passo a Passo</span>
          </div>
        </button>

        {/* 8. Recentes */}
        <button
          type="button"
          onClick={() => {
            onSelectTab('catalog');
            onSelectCategoryFilter('all');
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-neutral-300 hover:text-white hover:bg-panel transition-colors text-left cursor-pointer"
        >
          <Clock className="w-4 h-4 text-neutral-400 stroke-[2]" />
          <span>Recentes</span>
        </button>

        {/* 8. Produtos Lucrativos */}
        <button
          type="button"
          onClick={() => {
            if (onOpenCalculator) onOpenCalculator();
            else onSelectTab('calculator');
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left cursor-pointer ${
            activeTab === 'calculator'
              ? 'text-white bg-raised font-bold'
              : 'text-neutral-300 hover:text-white hover:bg-panel'
          }`}
        >
          <TrendingUp className="w-4 h-4 text-neutral-400 stroke-[2]" />
          <span>Produtos Lucrativos</span>
        </button>

        {/* 9. Configurações */}
        <button
          type="button"
          onClick={() => {
            if (onOpenSettings) onOpenSettings();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-neutral-300 hover:text-white hover:bg-panel transition-colors text-left cursor-pointer"
        >
          <Settings className="w-4 h-4 text-neutral-400 stroke-[2]" />
          <span>Configurações</span>
        </button>

        {/* 10. Instalar no Celular (PWA) */}
        <PWAInstallButton variant="sidebar" />

        {/* 11. Idioma (Português / English) */}
        <div className="flex items-center justify-between px-3.5 pt-3">
          <span className="text-xs font-bold text-neutral-400">Idioma</span>
          <LanguageSwitch />
        </div>
      </div>

      {/* Footer Info if user is logged */}
      {currentUser && (
        <div className="p-3.5 border-t border-raised bg-black text-left">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-xs font-bold text-white block truncate">
                {currentUser.name}
              </span>
              <span className="text-[10px] text-neutral-400 block truncate">
                {currentUser.email}
              </span>
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title="Sair da conta"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition cursor-pointer"
              >
                <Home className="w-3.5 h-3.5 rotate-180" />
              </button>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};

export const Sidebar = React.memo(SidebarComponent);

