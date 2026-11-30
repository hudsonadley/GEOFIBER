import React from 'react';
import {
  Building2,
  Cable,
  Cylinder,
  MousePointer2,
  Network,
  Radio,
  Ruler,
  Server,
  SquareDot,
  Waypoints,
} from 'lucide-react';
import { CABLE_TYPE_LIST, NODE_TYPE_LIST } from '../../constants/catalog';
import { CableType, MapToolMode, NodeType } from '../../types/network';

interface LeftToolbarProps {
  toolMode: MapToolMode;
  activeNodeType: NodeType;
  activeCableType: CableType;
  onSelectToolMode: (mode: MapToolMode) => void;
  onSelectNodeTool: (type: NodeType) => void;
  onSelectCableTool: (type: CableType) => void;
}

function renderNodeLucideIcon(type: NodeType, color: string) {
  const props = { className: 'w-4 h-4 shrink-0', style: { color } };
  switch (type) {
    case NodeType.BUILDING:
      return <Building2 {...props} />;
    case NodeType.POP_DG:
      return <Server {...props} />;
    case NodeType.CEO:
      return <Waypoints {...props} />;
    case NodeType.CTO:
      return <Network {...props} />;
    case NodeType.UNDERGROUND_BOX:
      return <SquareDot {...props} />;
    case NodeType.POLE:
      return <Cylinder {...props} />;
    case NodeType.ANTENNA:
      return <Radio {...props} />;
  }
}

export const LeftToolbar: React.FC<LeftToolbarProps> = ({
  toolMode,
  activeNodeType,
  activeCableType,
  onSelectToolMode,
  onSelectNodeTool,
  onSelectCableTool,
}) => {
  return (
    <aside className="w-[236px] shrink-0 border-r border-slate-800 bg-slate-950 flex flex-col h-full overflow-y-auto select-none">
      {/* Navegação & Medição */}
      <div className="p-3 border-b border-slate-800/80">
        <h2 className="text-[11px] font-semibold tracking-wide text-slate-400 mb-2 px-1">
          Ferramentas de Mapa
        </h2>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onSelectToolMode('select')}
            className={`w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              toolMode === 'select'
                ? 'bg-sky-600/20 text-sky-300 border border-sky-500/40'
                : 'text-slate-300 hover:bg-slate-900 border border-transparent'
            }`}
          >
            <MousePointer2 className="w-4 h-4 shrink-0" />
            <span>Selecionar / Mover</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onSelectToolMode(toolMode === 'measure' ? 'select' : 'measure')
            }
            className={`w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              toolMode === 'measure'
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                : 'text-slate-300 hover:bg-slate-900 border border-transparent'
            }`}
          >
            <Ruler className="w-4 h-4 shrink-0 text-amber-400" />
            <span>Régua de Distância</span>
          </button>
        </div>
      </div>

      {/* Elementos Externos (Nós) */}
      <div className="p-3 border-b border-slate-800/80">
        <div className="flex items-center justify-between px-1 mb-2">
          <h2 className="text-[11px] font-semibold tracking-wide text-slate-400">
            Elementos Externos
          </h2>
          <span className="text-[10px] text-slate-500 font-mono-tabular">
            7 tipos
          </span>
        </div>

        <div className="space-y-1">
          {NODE_TYPE_LIST.map((item) => {
            const isActive =
              toolMode === 'add_node' && activeNodeType === item.type;
            return (
              <button
                key={item.type}
                type="button"
                onClick={() => onSelectNodeTool(item.type)}
                className={`w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium transition-colors text-left ${
                  isActive
                    ? 'bg-sky-600/20 text-slate-100 border border-sky-500/50'
                    : 'text-slate-300 hover:bg-slate-900 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {renderNodeLucideIcon(item.type, item.color)}
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="text-[10px] font-mono-tabular text-slate-500 shrink-0">
                  {item.shortCode}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Traçado de Cabos */}
      <div className="p-3 flex-1">
        <div className="flex items-center justify-between px-1 mb-2">
          <h2 className="text-[11px] font-semibold tracking-wide text-slate-400">
            Lançamento de Cabos
          </h2>
          <Cable className="w-3.5 h-3.5 text-slate-500" />
        </div>

        <div className="space-y-1">
          {CABLE_TYPE_LIST.map((cable) => {
            const isActive =
              toolMode === 'draw_cable' && activeCableType === cable.type;
            return (
              <button
                key={cable.type}
                type="button"
                onClick={() => onSelectCableTool(cable.type)}
                className={`w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium transition-colors text-left ${
                  isActive
                    ? 'bg-sky-600/20 text-slate-100 border border-sky-500/50'
                    : 'text-slate-300 hover:bg-slate-900 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-0.5 w-4 shrink-0 rounded-full"
                    style={{
                      backgroundColor: cable.color,
                      borderBottom: cable.dashArray
                        ? `2px dashed ${cable.color}`
                        : undefined,
                    }}
                  />
                  <span className="truncate">{cable.label}</span>
                </span>
                <span className="text-[10px] font-mono-tabular text-slate-500 shrink-0">
                  {cable.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-4 px-1 text-[11px] leading-relaxed text-slate-500">
          Dica: no modo Selecionar, dê duplo clique em um nó para acessar o gancho de visão interna (Sprint 2).
        </p>
      </div>
    </aside>
  );
};
