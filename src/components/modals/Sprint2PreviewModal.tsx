import React from 'react';
import { Cable, Cpu, X } from 'lucide-react';
import { CABLE_TYPE_CATALOG, NODE_TYPE_CATALOG } from '../../constants/catalog';
import { NetworkCable, NetworkNode } from '../../types/network';
import { formatCoords, formatMeters } from '../../utils/geo';

interface Sprint2PreviewModalProps {
  node: NetworkNode;
  connectedCables: NetworkCable[];
  onClose: () => void;
}

export const Sprint2PreviewModal: React.FC<Sprint2PreviewModalProps> = ({
  node,
  connectedCables,
  onClose,
}) => {
  const def = NODE_TYPE_CATALOG[node.type];

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sprint2-modal-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Cpu className="w-4 h-4 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] text-slate-400 font-mono-tabular">
                {def.shortCode} · Visão Interna (Sprint 2)
              </div>
              <h2
                id="sprint2-modal-title"
                className="text-sm font-semibold text-slate-100 truncate"
              >
                {node.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-md border border-slate-800 bg-slate-950/70 p-3.5 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Módulo Interno Alvo</span>
              <span className="font-medium text-sky-300">
                {def.sprint2ViewLabel}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Identificador do Nó</span>
              <span className="font-mono-tabular text-slate-200">{node.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Coordenadas</span>
              <span className="font-mono-tabular text-slate-200">
                {formatCoords(node.lat, node.lng)}
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
              <Cable className="w-3.5 h-3.5 text-slate-400" />
              <span>Cabos que chegam neste elemento ({connectedCables.length})</span>
            </h3>
            {connectedCables.length === 0 ? (
              <p className="text-xs text-slate-500 rounded border border-slate-800 bg-slate-950/50 p-3">
                Nenhum cabo externo conectado ainda. Os cabos vinculados na planta externa aparecerão automaticamente disponíveis para fusão ou terminação na Sprint 2.
              </p>
            ) : (
              <div className="divide-y divide-slate-800 rounded border border-slate-800 bg-slate-950/60">
                {connectedCables.map((c) => {
                  const cDef = CABLE_TYPE_CATALOG[c.type];
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2 w-2 rounded-sm shrink-0"
                          style={{ backgroundColor: cDef.color }}
                        />
                        <span className="text-slate-200 font-medium truncate">
                          {c.name}
                        </span>
                        <span className="text-slate-500 font-mono-tabular">
                          {cDef.shortLabel}
                        </span>
                      </div>
                      <span className="text-slate-400 font-mono-tabular shrink-0">
                        {formatMeters(c.totalLengthMeters)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <p className="text-xs leading-relaxed text-slate-400">
            Este ponto de entrada já está desacoplado via <span className="font-mono-tabular text-slate-300">onNodeDoubleClick</span> para abrir na Sprint 2 o editor interno de racks, DIOs, bandejas de fusão e splitters no estilo Cisco Packet Tracer.
          </p>
        </div>

        <div className="flex justify-end border-t border-slate-800 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-slate-800 border border-slate-700 px-4 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700 transition-colors"
          >
            Voltar ao Mapa Externo
          </button>
        </div>
      </div>
    </div>
  );
};
