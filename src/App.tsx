import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopBar } from './components/layout/TopBar';
import { LeftToolbar } from './components/map/LeftToolbar';
import { NetworkMap } from './components/map/NetworkMap';
import { CreateProjectModal } from './components/modals/CreateProjectModal';
import { Sprint2PreviewModal } from './components/modals/Sprint2PreviewModal';
import { RightInspectorPanel } from './components/panels/RightInspectorPanel';
import { networkService } from './services/networkService';
import {
  BaseLayerMode,
  CableType,
  FloorplanOverlay,
  GeoPoint,
  ImportedGeoLayer,
  MapToolMode,
  NetworkCable,
  NetworkNode,
  NodeType,
  Project,
  SelectedEntity,
} from './types/network';

interface NotificationState {
  type: 'info' | 'error';
  message: string;
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [nodes, setNodes] = useState<NetworkNode[]>([]);
  const [cables, setCables] = useState<NetworkCable[]>([]);
  const [floorplan, setFloorplan] = useState<FloorplanOverlay | null>(null);
  const [geoLayers, setGeoLayers] = useState<ImportedGeoLayer[]>([]);

  const [baseLayerMode, setBaseLayerMode] = useState<BaseLayerMode>('osm');
  const [toolMode, setToolMode] = useState<MapToolMode>('select');
  const [activeNodeType, setActiveNodeType] = useState<NodeType>(NodeType.CTO);
  const [activeCableType, setActiveCableType] = useState<CableType>(
    CableType.FIBER_12FO
  );
  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity>(null);

  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [sprint2Node, setSprint2Node] = useState<NetworkNode | null>(null);
  const [notification, setNotification] = useState<NotificationState | null>(null);

  const [focusGeoLayerSignal, setFocusGeoLayerSignal] = useState<{
    layerId: string;
    nonce: number;
  } | null>(null);
  const [focusCenterSignal, setFocusCenterSignal] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    nonce: number;
  } | null>(null);

  const mapViewportRef = useRef<{ lat: number; lng: number; zoom: number }>({
    lat: -16.72125,
    lng: -49.23985,
    zoom: 17,
  });

  const geoFileInputRef = useRef<HTMLInputElement | null>(null);
  const floorplanFileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((type: 'info' | 'error', message: string) => {
    setNotification({ type, message });
  }, []);

  useEffect(() => {
    if (!notification) return;
    const timer = window.setTimeout(() => setNotification(null), 4200);
    return () => window.clearTimeout(timer);
  }, [notification]);

  const loadWorkspace = useCallback(async (projectId: string) => {
    const workspace = await networkService.loadProjectWorkspace(projectId);
    if (!workspace) return;
    setNodes(workspace.nodes);
    setCables(workspace.cables);
    setFloorplan(workspace.floorplan);
    setGeoLayers(workspace.geoLayers);
    setSelectedEntity(null);
    setToolMode('select');
    mapViewportRef.current = {
      lat: workspace.project.centerLat,
      lng: workspace.project.centerLng,
      zoom: workspace.project.zoom,
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const init = await networkService.initialize();
        if (!mounted) return;
        setProjects(init.projects);
        setActiveProjectId(init.activeProjectId);
        if (init.activeProjectId) {
          await loadWorkspace(init.activeProjectId);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadWorkspace]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null,
    [projects, activeProjectId]
  );

  const totalCableMeters = useMemo(
    () => cables.reduce((sum, c) => sum + c.totalLengthMeters, 0),
    [cables]
  );

  const handleSelectProject = async (projectId: string) => {
    networkService.setActiveProject(projectId);
    setActiveProjectId(projectId);
    await loadWorkspace(projectId);
  };

  const handleCreateProject = async (input: {
    name: string;
    description: string;
    centerLat: number;
    centerLng: number;
  }) => {
    const created = await networkService.createProject(input);
    const updatedList = await networkService.listProjects();
    setProjects(updatedList);
    setActiveProjectId(created.id);
    await loadWorkspace(created.id);
    showToast('info', `Projeto "${created.name}" criado.`);
  };

  const handleSelectNodeTool = (type: NodeType) => {
    setActiveNodeType(type);
    setToolMode('add_node');
    setSelectedEntity(null);
  };

  const handleSelectCableTool = (type: CableType) => {
    setActiveCableType(type);
    setToolMode('draw_cable');
    setSelectedEntity(null);
  };

  const handleCreateNode = useCallback(
    async (type: NodeType, lat: number, lng: number) => {
      if (!activeProject) return;
      const created = await networkService.createNode({
        projectId: activeProject.id,
        type,
        lat,
        lng,
        existingNodes: nodes,
      });
      setNodes((prev) => [...prev, created]);
      setSelectedEntity({ kind: 'node', id: created.id });
    },
    [activeProject, nodes]
  );

  const handleUpdateNode = useCallback(
    async (updated: NetworkNode) => {
      const prev = nodes.find((n) => n.id === updated.id);
      if (prev && (prev.lat !== updated.lat || prev.lng !== updated.lng)) {
        const result = await networkService.moveNodeAndSyncCables(
          updated,
          updated.lat,
          updated.lng,
          cables
        );
        setNodes((list) =>
          list.map((n) => (n.id === result.node.id ? result.node : n))
        );
        if (result.updatedCables.length > 0) {
          const updatedMap = new Map(result.updatedCables.map((c) => [c.id, c]));
          setCables((list) => list.map((c) => updatedMap.get(c.id) ?? c));
        }
        return;
      }

      const saved = await networkService.updateNode(updated);
      setNodes((list) => list.map((n) => (n.id === saved.id ? saved : n)));
    },
    [nodes, cables]
  );

  const handleMoveNode = useCallback(
    async (nodeId: string, lat: number, lng: number) => {
      const target = nodes.find((n) => n.id === nodeId);
      if (!target) return;
      const result = await networkService.moveNodeAndSyncCables(
        target,
        lat,
        lng,
        cables
      );
      setNodes((prev) =>
        prev.map((n) => (n.id === result.node.id ? result.node : n))
      );
      if (result.updatedCables.length > 0) {
        const updatedMap = new Map(result.updatedCables.map((c) => [c.id, c]));
        setCables((prev) => prev.map((c) => updatedMap.get(c.id) ?? c));
      }
    },
    [nodes, cables]
  );

  const handleDeleteNode = useCallback(
    async (nodeId: string) => {
      const affected = await networkService.deleteNode(nodeId, cables);
      setNodes((prev) => prev.filter((n) => n.id !== nodeId));
      if (affected.length > 0) {
        const affectedMap = new Map(affected.map((c) => [c.id, c]));
        setCables((prev) => prev.map((c) => affectedMap.get(c.id) ?? c));
      }
      setSelectedEntity(null);
      showToast('info', 'Elemento removido do mapa.');
    },
    [cables, showToast]
  );

  const handleCreateCable = useCallback(
    async (input: {
      type: CableType;
      points: GeoPoint[];
      sourceNodeId: string | null;
      targetNodeId: string | null;
    }) => {
      if (!activeProject) return;
      const created = await networkService.createCable({
        projectId: activeProject.id,
        type: input.type,
        points: input.points,
        sourceNodeId: input.sourceNodeId,
        targetNodeId: input.targetNodeId,
        existingCables: cables,
      });
      setCables((prev) => [...prev, created]);
      setSelectedEntity({ kind: 'cable', id: created.id });
    },
    [activeProject, cables]
  );

  const handleUpdateCable = useCallback(async (updated: NetworkCable) => {
    const saved = await networkService.updateCable(updated);
    setCables((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
  }, []);

  const handleDeleteCable = useCallback(
    async (cableId: string) => {
      await networkService.deleteCable(cableId);
      setCables((prev) => prev.filter((c) => c.id !== cableId));
      setSelectedEntity(null);
      showToast('info', 'Cabo removido do projeto.');
    },
    [showToast]
  );

  const handleGeoFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeProject) return;

    try {
      const imported = await networkService.importGeoLayer(
        activeProject.id,
        file,
        geoLayers.length
      );
      setGeoLayers((prev) => [...prev, imported]);
      setFocusGeoLayerSignal({ layerId: imported.id, nonce: Date.now() });
      showToast(
        'info',
        `Camada ${imported.format} "${imported.name}" importada (${imported.featureCount} elementos).`
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erro ao importar arquivo KML/GeoJSON.';
      showToast('error', message);
    }
  };

  const handleFloorplanFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeProject) return;

    try {
      const created = await networkService.importFloorplanImage({
        projectId: activeProject.id,
        file,
        centerLat: mapViewportRef.current.lat,
        centerLng: mapViewportRef.current.lng,
      });
      setFloorplan(created);
      setSelectedEntity(null);
      setFocusCenterSignal({
        lat: created.centerLat,
        lng: created.centerLng,
        nonce: Date.now(),
      });
      showToast('info', `Planta "${created.name}" carregada para calibração.`);
    } catch {
      showToast('error', 'Não foi possível importar a imagem da planta.');
    }
  };

  const handleUpdateFloorplan = useCallback(async (updated: FloorplanOverlay) => {
    const saved = await networkService.updateFloorplan(updated);
    setFloorplan(saved);
  }, []);

  const handleUpdateFloorplanPosition = useCallback(
    async (lat: number, lng: number) => {
      if (!floorplan) return;
      const saved = await networkService.updateFloorplan({
        ...floorplan,
        centerLat: lat,
        centerLng: lng,
      });
      setFloorplan(saved);
    },
    [floorplan]
  );

  const handleDeleteFloorplan = useCallback(async () => {
    if (!activeProject) return;
    await networkService.deleteFloorplan(activeProject.id);
    setFloorplan(null);
    if (toolMode === 'calibrate_floorplan') {
      setToolMode('select');
    }
    showToast('info', 'Planta removida do projeto.');
  }, [activeProject, toolMode, showToast]);

  const handleToggleGeoLayerVisibility = useCallback(
    async (layer: ImportedGeoLayer) => {
      const saved = await networkService.updateGeoLayer({
        ...layer,
        visible: !layer.visible,
      });
      setGeoLayers((prev) => prev.map((l) => (l.id === saved.id ? saved : l)));
    },
    []
  );

  const handleDeleteGeoLayer = useCallback(
    async (layerId: string) => {
      await networkService.deleteGeoLayer(layerId);
      setGeoLayers((prev) => prev.filter((l) => l.id !== layerId));
      showToast('info', 'Camada vetorial removida.');
    },
    [showToast]
  );

  const handleViewportChange = useCallback(
    (lat: number, lng: number, zoom: number) => {
      mapViewportRef.current = { lat, lng, zoom };
    },
    []
  );

  if (loading || !activeProject) {
    return (
      <div className="h-screen w-screen bg-slate-950 flex items-center justify-center text-xs text-slate-400">
        Carregando workspace GEOFIBER FGR...
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Hidden file inputs */}
      <input
        ref={geoFileInputRef}
        type="file"
        accept=".kml,.geojson,.json"
        className="hidden"
        onChange={handleGeoFileSelected}
      />
      <input
        ref={floorplanFileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFloorplanFileSelected}
      />

      <TopBar
        projects={projects}
        activeProject={activeProject}
        baseLayerMode={baseLayerMode}
        nodeCount={nodes.length}
        cableCount={cables.length}
        totalCableMeters={totalCableMeters}
        onSelectProject={handleSelectProject}
        onOpenNewProject={() => setShowNewProjectModal(true)}
        onChangeBaseLayer={setBaseLayerMode}
        onTriggerGeoImport={() => geoFileInputRef.current?.click()}
        onTriggerFloorplanImport={() => floorplanFileInputRef.current?.click()}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftToolbar
          toolMode={toolMode}
          activeNodeType={activeNodeType}
          activeCableType={activeCableType}
          onSelectToolMode={setToolMode}
          onSelectNodeTool={handleSelectNodeTool}
          onSelectCableTool={handleSelectCableTool}
        />

        <main className="relative flex-1 min-w-0 h-full">
          <NetworkMap
            project={activeProject}
            nodes={nodes}
            cables={cables}
            floorplan={floorplan}
            geoLayers={geoLayers}
            baseLayerMode={baseLayerMode}
            toolMode={toolMode}
            activeNodeType={activeNodeType}
            activeCableType={activeCableType}
            selectedEntity={selectedEntity}
            focusGeoLayerSignal={focusGeoLayerSignal}
            focusCenterSignal={focusCenterSignal}
            onSelectEntity={setSelectedEntity}
            onCreateNode={handleCreateNode}
            onMoveNode={handleMoveNode}
            onNodeDoubleClick={(node) => setSprint2Node(node)}
            onCreateCable={handleCreateCable}
            onUpdateFloorplanPosition={handleUpdateFloorplanPosition}
            onChangeToolMode={setToolMode}
            onViewportChange={handleViewportChange}
            onOpenFloorplanUpload={() => floorplanFileInputRef.current?.click()}
          />

          {notification && (
            <div
              className={`absolute top-4 left-1/2 -translate-x-1/2 z-[500] rounded-md border px-4 py-2 text-xs font-medium shadow-xl backdrop-blur-sm ${
                notification.type === 'error'
                  ? 'border-rose-500/50 bg-rose-950/95 text-rose-200'
                  : 'border-slate-700 bg-slate-900/95 text-slate-100'
              }`}
              role="status"
            >
              {notification.message}
            </div>
          )}
        </main>

        <RightInspectorPanel
          project={activeProject}
          nodes={nodes}
          cables={cables}
          floorplan={floorplan}
          geoLayers={geoLayers}
          selectedEntity={selectedEntity}
          toolMode={toolMode}
          onSelectEntity={setSelectedEntity}
          onUpdateNode={handleUpdateNode}
          onDeleteNode={handleDeleteNode}
          onOpenNodeInternalView={(node) => setSprint2Node(node)}
          onUpdateCable={handleUpdateCable}
          onDeleteCable={handleDeleteCable}
          onUpdateFloorplan={handleUpdateFloorplan}
          onDeleteFloorplan={handleDeleteFloorplan}
          onTriggerFloorplanUpload={() => floorplanFileInputRef.current?.click()}
          onCenterOnFloorplan={() => {
            if (!floorplan) return;
            setFocusCenterSignal({
              lat: floorplan.centerLat,
              lng: floorplan.centerLng,
              nonce: Date.now(),
            });
          }}
          onToggleCalibrateFloorplan={() =>
            setToolMode((prev) =>
              prev === 'calibrate_floorplan' ? 'select' : 'calibrate_floorplan'
            )
          }
          onToggleGeoLayerVisibility={handleToggleGeoLayerVisibility}
          onFocusGeoLayer={(layerId) =>
            setFocusGeoLayerSignal({ layerId, nonce: Date.now() })
          }
          onDeleteGeoLayer={handleDeleteGeoLayer}
          onTriggerGeoImport={() => geoFileInputRef.current?.click()}
          onFocusNode={(node) => {
            setSelectedEntity({ kind: 'node', id: node.id });
            setFocusCenterSignal({
              lat: node.lat,
              lng: node.lng,
              nonce: Date.now(),
            });
          }}
        />
      </div>

      {showNewProjectModal && (
        <CreateProjectModal
          currentMapCenter={mapViewportRef.current}
          onClose={() => setShowNewProjectModal(false)}
          onCreate={handleCreateProject}
        />
      )}

      {sprint2Node && (
        <Sprint2PreviewModal
          node={sprint2Node}
          connectedCables={cables.filter(
            (c) =>
              c.sourceNodeId === sprint2Node.id ||
              c.targetNodeId === sprint2Node.id
          )}
          onClose={() => setSprint2Node(null)}
        />
      )}
    </div>
  );
}
