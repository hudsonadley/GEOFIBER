import React, { useEffect, useState } from 'react';
import {
  Crosshair,
  Eye,
  EyeOff,
  FileCode2,
  Image as ImageIcon,
  Layers,
  Move,
  Network,
  RotateCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CABLE_TYPE_CATALOG,
  CABLE_TYPE_LIST,
  NODE_TYPE_CATALOG,
  NODE_TYPE_LIST,
} from '../../constants/catalog';
import {
  CableType,
  FloorplanOverlay,
  ImportedGeoLayer,
  MapToolMode,
  NetworkCable,
  NetworkNode,
  NodeType,
  Project,
  SelectedEntity,
} from '../../types/network';
import { formatMeters } from '../../utils/geo';

interface RightInspectorPanelProps {
  project: Project;
  nodes: NetworkNode[];
  cables: NetworkCable[];
  floorplan: FloorplanOverlay | null;
  geoLayers: ImportedGeoLayer[];
  selectedEntity: SelectedEntity;
  toolMode: MapToolMode;
  onSelectEntity: (entity: SelectedEntity) => void;
  onUpdateNode: (node: NetworkNode) => void;
  onDeleteNode: (nodeId: string) => void;
  onOpenNodeInternalView: (node: NetworkNode) => void;
  onUpdateCable: (cable: NetworkCable) => void;
  onDeleteCable: (cableId: string) => void;
  onUpdateFloorplan: (fp: FloorplanOverlay) => void;
  onDeleteFloorplan: () => void;
  onTriggerFloorplanUpload: () => void;
  onCenterOnFloorplan: () => void;
  onToggleCalibrateFloorplan: () => void;
  onToggleGeoLayerVisibility: (layer: ImportedGeoLayer) => void;
  onFocusGeoLayer: (layerId: string) => void;
  onDeleteGeoLayer: (layerId: string) => void;
  onTriggerGeoImport: () => void;
  onFocusNode: (node: NetworkNode) => void;
}

export const RightInspectorPanel: React.FC<RightInspectorPanelProps> = ({
  project,
  nodes,
  cables,
  floorplan,
  geoLayers,
  selectedEntity,
  toolMode,
  onSelectEntity,
  onUpdateNode,
  onDeleteNode,
  onOpenNodeInternalView,
  onUpdateCable,
  onDeleteCable,
  onUpdateFloorplan,
  onDeleteFloorplan,
  onTriggerFloorplanUpload,
  onCenterOnFloorplan,
  onToggleCalibrateFloorplan,
  onToggleGeoLayerVisibility,
  onFocusGeoLayer,
  onDeleteGeoLayer,
  onTriggerGeoImport,
  onFocusNode,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setConfirmDeleteId(null);
  }, [selectedEntity?.id, selectedEntity?.kind]);

  const selectedNode =
    selectedEntity?.kind === 'node'
      ? nodes.find((n) => n.id === selectedEntity.id) ?? null
      : null;

  const selectedCable =
    selectedEntity?.kind === 'cable'
      ? cables.find((c) => c.id === selectedEntity.id) ?? null
      : null;

  if (selectedNode) {
    const def = NODE_TYPE_CATALOG[selectedNode.type];
    const connectedCables = cables.filter(
      (c) => c.sourceNodeId === selectedNode.id || c.targetNodeId === selectedNode.id
    );

    return (
      <aside className="w-[340px] shrink-0 border-l border-slate-800 bg-slate-950 flex flex-col h-full overflow-y-auto">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-slate-400 font-mono-tabular">
              {def.shortCode} · Elemento Externo
            </div>
            <h2 className="text-sm font-semibold text-slate-100 truncate">
              {selectedNode.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onSelectEntity(null)}
            className="p-1.5 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            title="Fechar inspetor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 flex-1">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Nome / Identificação
            </label>
            <input
              type="text"
              value={selectedNode.name}
              onChange={(e) =>
                onUpdateNode({ ...selectedNode, name: e.target.value })
              }
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Tipo de Elemento
            </label>
            <select
              value={selectedNode.type}
              onChange={(e) => {
                const nextType = e.target.value as NodeType;
                onUpdateNode({
                  ...selectedNode,
                  type: nextType,
                  internalRef: NODE_TYPE_CATALOG[nextType].defaultInternalRef,
                });
              }}
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
            >
              {NODE_TYPE_LIST.map((t) => (
                <option key={t.type} value={t.type}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Latitude
              </label>
              <input
                type="number"
                step="0.000001"
                value={selectedNode.lat}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (Number.isFinite(val)) {
                    onUpdateNode({ ...selectedNode, lat: val });
                  }
                }}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 font-mono-tabular focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Longitude
              </label>
              <input
                type="number"
                step="0.000001"
                value={selectedNode.lng}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (Number.isFinite(val)) {
                    onUpdateNode({ ...selectedNode, lng: val });
                  }
                }}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 font-mono-tabular focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Observações Técnicas
            </label>
            <textarea
              rows={3}
              value={selectedNode.notes}
              placeholder="Ex: altura do poste, ocupação de duto, identificação física..."
              onChange={(e) =>
                onUpdateNode({ ...selectedNode, notes: e.target.value })
              }
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none resize-y"
            />
          </div>

          <div className="pt-2 border-t border-slate-800/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-300">
                Cabos Conectados
              </span>
              <span className="text-xs text-slate-500 font-mono-tabular">
                {connectedCables.length}
              </span>
            </div>
            {connectedCables.length === 0 ? (
              <p className="text-xs text-slate-500">
                Nenhum cabo vinculado diretamente a este nó.
              </p>
            ) : (
              <div className="space-y-1.5">
                {connectedCables.map((c) => {
                  const cDef = CABLE_TYPE_CATALOG[c.type];
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectEntity({ kind: 'cable', id: c.id })}
                      className="w-full flex items-center justify-between rounded border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-left hover:border-slate-700 hover:bg-slate-900 transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2 w-2 rounded-sm shrink-0"
                          style={{ backgroundColor: cDef.color }}
                        />
                        <span className="text-xs text-slate-200 truncate">
                          {c.name}
                        </span>
                      </span>
                      <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                        {formatMeters(c.totalLengthMeters)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sprint 2 Internal View Hook */}
          <div className="pt-2 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => onOpenNodeInternalView(selectedNode)}
              className="w-full flex items-center justify-center gap-2 rounded-md border border-sky-500/40 bg-sky-600/15 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-600/25 transition-colors"
            >
              <Network className="w-3.5 h-3.5" />
              <span>Abrir Visão Interna (Sprint 2)</span>
            </button>
            <p className="mt-1.5 text-[11px] text-slate-500">
              {def.sprint2ViewLabel}
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-950">
          {confirmDeleteId === selectedNode.id ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-rose-400">Confirmar exclusão?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteNode(selectedNode.id)}
                  className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Excluir
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeleteId(selectedNode.id)}
              className="w-full flex items-center justify-center gap-1.5 rounded-md border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-950/60 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Excluir Elemento</span>
            </button>
          )}
        </div>
      </aside>
    );
  }

  if (selectedCable) {
    const def = CABLE_TYPE_CATALOG[selectedCable.type];
    const sourceNode = selectedCable.sourceNodeId
      ? nodes.find((n) => n.id === selectedCable.sourceNodeId)
      : null;
    const targetNode = selectedCable.targetNodeId
      ? nodes.find((n) => n.id === selectedCable.targetNodeId)
      : null;

    return (
      <aside className="w-[340px] shrink-0 border-l border-slate-800 bg-slate-950 flex flex-col h-full overflow-y-auto">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-slate-400 font-mono-tabular">
              {def.shortLabel} · Cabo / Lance
            </div>
            <h2 className="text-sm font-semibold text-slate-100 truncate">
              {selectedCable.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onSelectEntity(null)}
            className="p-1.5 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            title="Fechar inspetor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 flex-1">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Nome / Código do Lance
            </label>
            <input
              type="text"
              value={selectedCable.name}
              onChange={(e) =>
                onUpdateCable({ ...selectedCable, name: e.target.value })
              }
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Tipo de Cabo
            </label>
            <select
              value={selectedCable.type}
              onChange={(e) =>
                onUpdateCable({
                  ...selectedCable,
                  type: e.target.value as CableType,
                })
              }
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
            >
              {CABLE_TYPE_LIST.map((t) => (
                <option key={t.type} value={t.type}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* Metragem Calculada + Reserva Técnica */}
          <div className="rounded-md border border-slate-800 bg-slate-900/70 p-3 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Traçado no Mapa</span>
              <span className="font-mono-tabular font-medium text-slate-200">
                {formatMeters(selectedCable.routeLengthMeters)}
              </span>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Reserva Técnica (metros)
              </label>
              <input
                type="number"
                min={0}
                step={1}
                value={selectedCable.slackMeters}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onUpdateCable({ ...selectedCable, slackMeters: val });
                }}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 font-mono-tabular focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">
                Metragem Total
              </span>
              <span className="font-mono-tabular text-sm font-semibold text-sky-400">
                {formatMeters(selectedCable.totalLengthMeters)}
              </span>
            </div>
          </div>

          {/* Extremidades */}
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between py-1 border-b border-slate-800/70">
              <span className="text-slate-400">Origem</span>
              <span className="text-slate-200 font-medium truncate max-w-[190px]">
                {sourceNode ? sourceNode.name : 'Ponto geográfico livre'}
              </span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-800/70">
              <span className="text-slate-400">Destino</span>
              <span className="text-slate-200 font-medium truncate max-w-[190px]">
                {targetNode ? targetNode.name : 'Ponto geográfico livre'}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-400">Vértices no traçado</span>
              <span className="font-mono-tabular text-slate-300">
                {selectedCable.points.length}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Observações do Lançamento
            </label>
            <textarea
              rows={3}
              value={selectedCable.notes}
              placeholder="Ex: duto PEAD 40mm, espinado em cordoalha, profundidade 80cm..."
              onChange={(e) =>
                onUpdateCable({ ...selectedCable, notes: e.target.value })
              }
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none resize-y"
            />
          </div>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-950">
          {confirmDeleteId === selectedCable.id ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-rose-400">Confirmar exclusão?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCable(selectedCable.id)}
                  className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Excluir
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeleteId(selectedCable.id)}
              className="w-full flex items-center justify-center gap-1.5 rounded-md border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-950/60 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Excluir Cabo</span>
            </button>
          )}
        </div>
      </aside>
    );
  }

  // Default Inspector State: Project Overview, Floorplan Calibration & KML/GeoJSON Layers
  return (
    <aside className="w-[340px] shrink-0 border-l border-slate-800 bg-slate-950 flex flex-col h-full overflow-y-auto">
      <div className="px-4 py-3 border-b border-slate-800">
        <div className="text-[11px] font-medium text-slate-400">
          Projeto Ativo
        </div>
        <h2 className="text-sm font-semibold text-slate-100 truncate">
          {project.name}
        </h2>
        {project.description && (
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            {project.description}
          </p>
        )}
      </div>

      {/* Floorplan Calibration Section */}
      <div className="p-4 border-b border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-200 flex items-center gap-2">
            <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
            <span>Planta Importada (Overlay)</span>
          </h3>
          <button
            type="button"
            onClick={onTriggerFloorplanUpload}
            className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
          >
            <Upload className="w-3 h-3" />
            <span>{floorplan ? 'Substituir' : 'Enviar'}</span>
          </button>
        </div>

        {!floorplan ? (
          <p className="text-xs text-slate-500 leading-relaxed">
            Importe uma imagem PNG ou JPG de planta baixa ou implantação para calibrar escala, rotação e posição sobre o mapa.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-300 truncate font-medium">
                {floorplan.name}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateFloorplan({
                      ...floorplan,
                      visible: !floorplan.visible,
                    })
                  }
                  className="p-1.5 rounded border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
                  title={floorplan.visible ? 'Ocultar planta' : 'Exibir planta'}
                >
                  {floorplan.visible ? (
                    <Eye className="w-3.5 h-3.5 text-sky-400" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onCenterOnFloorplan}
                  className="p-1.5 rounded border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
                  title="Centralizar mapa na planta"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onDeleteFloorplan}
                  className="p-1.5 rounded border border-slate-800 bg-slate-900 text-rose-400 hover:bg-slate-800"
                  title="Remover planta"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleCalibrateFloorplan}
              className={`w-full flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium border transition-colors ${
                toolMode === 'calibrate_floorplan'
                  ? 'bg-sky-600 text-white border-sky-500'
                  : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              <span>
                {toolMode === 'calibrate_floorplan'
                  ? 'Arrastando Planta no Mapa...'
                  : 'Mover Posição no Mapa'}
              </span>
            </button>

            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>Opacidade</span>
                <span className="font-mono-tabular text-slate-200">
                  {Math.round(floorplan.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.02}
                value={floorplan.opacity}
                onChange={(e) =>
                  onUpdateFloorplan({
                    ...floorplan,
                    opacity: Number(e.target.value),
                  })
                }
                className="w-full accent-sky-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>Escala (Largura base {floorplan.baseWidthMeters}m)</span>
                <span className="font-mono-tabular text-slate-200">
                  {floorplan.scale.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.15}
                max={5}
                step={0.05}
                value={floorplan.scale}
                onChange={(e) =>
                  onUpdateFloorplan({
                    ...floorplan,
                    scale: Number(e.target.value),
                  })
                }
                className="w-full accent-sky-500"
              />
            </div>

            <div>
              <div className="flex justify-between items-center text-[11px] text-slate-400 mb-1">
                <span className="flex items-center gap-1">
                  <RotateCw className="w-3 h-3" />
                  <span>Rotação</span>
                </span>
                <span className="font-mono-tabular text-slate-200">
                  {floorplan.rotationDeg}°
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={floorplan.rotationDeg}
                  onChange={(e) =>
                    onUpdateFloorplan({
                      ...floorplan,
                      rotationDeg: Number(e.target.value),
                    })
                  }
                  className="flex-1 accent-sky-500"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateFloorplan({ ...floorplan, rotationDeg: 0 })
                  }
                  className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-400 hover:text-slate-200"
                >
                  0°
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* KML / GeoJSON Layers Section */}
      <div className="p-4 border-b border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-200 flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            <span>Camadas KML / GeoJSON</span>
          </h3>
          <button
            type="button"
            onClick={onTriggerGeoImport}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
          >
            <FileCode2 className="w-3 h-3" />
            <span>Importar</span>
          </button>
        </div>

        {geoLayers.length === 0 ? (
          <p className="text-xs text-slate-500">
            Nenhuma camada vetorial importada neste projeto.
          </p>
        ) : (
          <div className="space-y-1.5">
            {geoLayers.map((layer) => (
              <div
                key={layer.id}
                className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-slate-900/70 px-2.5 py-1.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: layer.color }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-200 truncate">
                      {layer.name}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono-tabular">
                      {layer.format} · {layer.featureCount} itens
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleGeoLayerVisibility(layer)}
                    className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                    title={layer.visible ? 'Ocultar' : 'Mostrar'}
                  >
                    {layer.visible ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onFocusGeoLayer(layer.id)}
                    className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                    title="Enquadrar camada"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteGeoLayer(layer.id)}
                    className="p-1 rounded text-rose-400 hover:bg-slate-800"
                    title="Remover camada"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Element Inventory */}
      <div className="p-4 space-y-2.5 flex-1">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-200">
            Inventário Rápido
          </h3>
          <span className="text-[11px] text-slate-500 font-mono-tabular">
            {nodes.length} nós · {cables.length} cabos
          </span>
        </div>

        {nodes.length === 0 && cables.length === 0 ? (
          <p className="text-xs text-slate-500">
            Selecione uma ferramenta na barra lateral esquerda e clique no mapa para cadastrar elementos ou traçar cabos.
          </p>
        ) : (
          <div className="space-y-1">
            {nodes.map((node) => {
              const def = NODE_TYPE_CATALOG[node.type];
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => onFocusNode(node)}
                  className="w-full flex items-center justify-between gap-2 rounded px-2 py-1.5 text-left hover:bg-slate-900 transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2 w-2 rounded-sm shrink-0"
                      style={{ backgroundColor: def.color }}
                    />
                    <span className="text-xs text-slate-200 truncate">
                      {node.name}
                    </span>
                  </span>
                  <span className="text-[10px] font-mono-tabular text-slate-500 shrink-0">
                    {def.shortCode}
                  </span>
                </button>
              );
            })}
            {cables.map((cable) => {
              const cDef = CABLE_TYPE_CATALOG[cable.type];
              return (
                <button
                  key={cable.id}
                  type="button"
                  onClick={() => onSelectEntity({ kind: 'cable', id: cable.id })}
                  className="w-full flex items-center justify-between gap-2 rounded px-2 py-1.5 text-left hover:bg-slate-900 transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-0.5 w-3 shrink-0"
                      style={{ backgroundColor: cDef.color }}
                    />
                    <span className="text-xs text-slate-300 truncate">
                      {cable.name}
                    </span>
                  </span>
                  <span className="text-[10px] font-mono-tabular text-slate-500 shrink-0">
                    {formatMeters(cable.totalLengthMeters)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
