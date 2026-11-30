import React from 'react';
import {
  FileUp,
  ImagePlus,
  Layers,
  Map as MapIcon,
  Plus,
  Satellite,
} from 'lucide-react';
import { BaseLayerMode, Project } from '../../types/network';
import { formatMeters } from '../../utils/geo';

interface TopBarProps {
  projects: Project[];
  activeProject: Project;
  baseLayerMode: BaseLayerMode;
  nodeCount: number;
  cableCount: number;
  totalCableMeters: number;
  onSelectProject: (projectId: string) => void;
  onOpenNewProject: () => void;
  onChangeBaseLayer: (mode: BaseLayerMode) => void;
  onTriggerGeoImport: () => void;
  onTriggerFloorplanImport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  projects,
  activeProject,
  baseLayerMode,
  nodeCount,
  cableCount,
  totalCableMeters,
  onSelectProject,
  onOpenNewProject,
  onChangeBaseLayer,
  onTriggerGeoImport,
  onTriggerFloorplanImport,
}) => {
  return (
    <header className="h-14 w-full shrink-0 border-b border-slate-800 bg-slate-950 px-4 flex items-center justify-between gap-4 z-30">
      {/* Zone 1: Brand & Active Project Selector */}
      <div className="flex items-center gap-4 min-w-0">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            className="text-sky-400 shrink-0"
            aria-hidden="true"
          >
            <rect
              x="2"
              y="2"
              width="20"
              height="20"
              rx="4"
              stroke="currentColor"
              strokeWidth="1.75"
              fill="#0f172a"
            />
            <circle cx="8" cy="12" r="2" fill="currentColor" />
            <circle cx="16" cy="8" r="1.8" fill="#10b981" />
            <circle cx="16" cy="16" r="1.8" fill="#38bdf8" />
            <path
              d="M9.8 11.2L14.3 8.8M9.8 12.8L14.3 15.2"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span className="text-sm font-bold tracking-tight text-slate-100 whitespace-nowrap">
            GEOFIBER FGR
          </span>
        </div>

        <span className="h-5 w-px bg-slate-800 shrink-0" aria-hidden="true" />

        <div className="flex items-center gap-2 min-w-0">
          <label htmlFor="project-select" className="sr-only">
            Selecionar Projeto
          </label>
          <select
            id="project-select"
            value={activeProject.id}
            onChange={(e) => onSelectProject(e.target.value)}
            className="h-8 max-w-[220px] rounded-md border border-slate-700/90 bg-slate-900 px-2.5 text-xs font-semibold text-slate-100 focus:border-sky-500 focus:outline-none truncate"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenNewProject}
            className="h-8 inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:border-slate-600 transition-colors whitespace-nowrap shrink-0"
            title="Criar novo projeto / obra"
          >
            <Plus className="w-3.5 h-3.5 text-sky-400" />
            <span>Novo Projeto</span>
          </button>
        </div>

        <div className="hidden xl:flex items-center gap-2 text-xs text-slate-400 font-mono-tabular whitespace-nowrap shrink-0 pl-2">
          <span>{nodeCount} nós</span>
          <span aria-hidden="true">·</span>
          <span>{cableCount} cabos</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-300">{formatMeters(totalCableMeters)}</span>
        </div>
      </div>

      {/* Zone 2: Base Map Layer Switcher */}
      <div
        className="flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 p-1 shrink-0"
        role="group"
        aria-label="Camada base do mapa"
      >
        <button
          type="button"
          onClick={() => onChangeBaseLayer('osm')}
          className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            baseLayerMode === 'osm'
              ? 'bg-sky-600 text-white'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <MapIcon className="w-3.5 h-3.5" />
          <span>Mapa Padrão</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeBaseLayer('satellite')}
          className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            baseLayerMode === 'satellite'
              ? 'bg-sky-600 text-white'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <Satellite className="w-3.5 h-3.5" />
          <span>Satélite</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeBaseLayer('floorplan')}
          className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            baseLayerMode === 'floorplan'
              ? 'bg-sky-600 text-white'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Planta</span>
        </button>
      </div>

      {/* Zone 3: File Imports (KML/GeoJSON & Floorplan Image) */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onTriggerGeoImport}
          className="h-8 inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          title="Importar camada vetorial KML ou GeoJSON"
        >
          <FileUp className="w-3.5 h-3.5 text-emerald-400" />
          <span>KML / GeoJSON</span>
        </button>

        <button
          type="button"
          onClick={onTriggerFloorplanImport}
          className="h-8 inline-flex items-center gap-1.5 rounded-md bg-sky-600 px-3 text-xs font-semibold text-white hover:bg-sky-500 transition-colors whitespace-nowrap shrink-0"
          title="Importar imagem de planta baixa (PNG/JPG)"
        >
          <ImagePlus className="w-3.5 h-3.5" />
          <span>Importar Planta</span>
        </button>
      </div>
    </header>
  );
};
