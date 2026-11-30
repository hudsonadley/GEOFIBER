import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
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
} from '../../types/network';
import { CABLE_TYPE_CATALOG, NODE_TYPE_CATALOG } from '../../constants/catalog';
import { calculatePolylineMeters, formatCoords, formatMeters } from '../../utils/geo';
import { createNodeDivIcon } from './nodeIconFactory';
import { RotatedFloorplanLayer } from './RotatedFloorplanLayer';

interface NetworkMapProps {
  project: Project;
  nodes: NetworkNode[];
  cables: NetworkCable[];
  floorplan: FloorplanOverlay | null;
  geoLayers: ImportedGeoLayer[];
  baseLayerMode: BaseLayerMode;
  toolMode: MapToolMode;
  activeNodeType: NodeType;
  activeCableType: CableType;
  selectedEntity: SelectedEntity;
  focusGeoLayerSignal: { layerId: string; nonce: number } | null;
  focusCenterSignal: { lat: number; lng: number; zoom?: number; nonce: number } | null;
  onSelectEntity: (entity: SelectedEntity) => void;
  onCreateNode: (type: NodeType, lat: number, lng: number) => void;
  onMoveNode: (nodeId: string, lat: number, lng: number) => void;
  onNodeDoubleClick: (node: NetworkNode) => void;
  onCreateCable: (input: {
    type: CableType;
    points: GeoPoint[];
    sourceNodeId: string | null;
    targetNodeId: string | null;
  }) => void;
  onUpdateFloorplanPosition: (lat: number, lng: number) => void;
  onChangeToolMode: (mode: MapToolMode) => void;
  onViewportChange: (lat: number, lng: number, zoom: number) => void;
  onOpenFloorplanUpload: () => void;
}

interface DraftCableState {
  points: GeoPoint[];
  sourceNodeId: string | null;
  targetNodeId: string | null;
}

export const NetworkMap: React.FC<NetworkMapProps> = ({
  project,
  nodes,
  cables,
  floorplan,
  geoLayers,
  baseLayerMode,
  toolMode,
  activeNodeType,
  activeCableType,
  selectedEntity,
  focusGeoLayerSignal,
  focusCenterSignal,
  onSelectEntity,
  onCreateNode,
  onMoveNode,
  onNodeDoubleClick,
  onCreateCable,
  onUpdateFloorplanPosition,
  onChangeToolMode,
  onViewportChange,
  onOpenFloorplanUpload,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseTileRef = useRef<L.TileLayer | null>(null);
  const floorplanLayerRef = useRef<RotatedFloorplanLayer | null>(null);
  const geoLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const cableLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const nodeLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const draftLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const rulerLayerGroupRef = useRef<L.LayerGroup | null>(null);

  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number }>({
    lat: project.centerLat,
    lng: project.centerLng,
  });
  const [currentZoom, setCurrentZoom] = useState<number>(project.zoom);
  const [hoverPoint, setHoverPoint] = useState<GeoPoint | null>(null);
  const [draftCable, setDraftCable] = useState<DraftCableState>({
    points: [],
    sourceNodeId: null,
    targetNodeId: null,
  });
  const [rulerPoints, setRulerPoints] = useState<GeoPoint[]>([]);

  // Latest state refs for Leaflet native event listeners
  const stateRef = useRef({
    toolMode,
    activeNodeType,
    activeCableType,
    draftCable,
    rulerPoints,
    onCreateNode,
    onSelectEntity,
    onCreateCable,
    onChangeToolMode,
    onMoveNode,
    onNodeDoubleClick,
  });

  stateRef.current = {
    toolMode,
    activeNodeType,
    activeCableType,
    draftCable,
    rulerPoints,
    onCreateNode,
    onSelectEntity,
    onCreateCable,
    onChangeToolMode,
    onMoveNode,
    onNodeDoubleClick,
  };

  // Clear temporary drawing states when switching projects or tools
  useEffect(() => {
    setDraftCable({ points: [], sourceNodeId: null, targetNodeId: null });
    setRulerPoints([]);
    setHoverPoint(null);
  }, [project.id]);

  useEffect(() => {
    if (toolMode !== 'draw_cable') {
      setDraftCable({ points: [], sourceNodeId: null, targetNodeId: null });
    }
    if (toolMode !== 'measure') {
      setRulerPoints([]);
    }
    setHoverPoint(null);
  }, [toolMode]);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [project.centerLat, project.centerLng],
      zoom: project.zoom,
      maxZoom: 22,
      minZoom: 3,
      zoomControl: false,
      doubleClickZoom: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    geoLayerGroupRef.current = L.layerGroup().addTo(map);
    cableLayerGroupRef.current = L.layerGroup().addTo(map);
    nodeLayerGroupRef.current = L.layerGroup().addTo(map);
    draftLayerGroupRef.current = L.layerGroup().addTo(map);
    rulerLayerGroupRef.current = L.layerGroup().addTo(map);

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
      const mode = stateRef.current.toolMode;
      if (mode === 'draw_cable' || mode === 'measure') {
        setHoverPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    });

    map.on('moveend zoomend', () => {
      const center = map.getCenter();
      const z = map.getZoom();
      setCurrentZoom(z);
      onViewportChange(center.lat, center.lng, z);
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      const { toolMode: mode, activeNodeType: nodeType } = stateRef.current;

      if (mode === 'select') {
        stateRef.current.onSelectEntity(null);
        return;
      }

      if (mode === 'add_node') {
        stateRef.current.onCreateNode(nodeType, e.latlng.lat, e.latlng.lng);
        return;
      }

      if (mode === 'draw_cable') {
        const pt = {
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        };
        setDraftCable((prev) => ({
          ...prev,
          points: [...prev.points, pt],
          targetNodeId: prev.points.length > 0 ? null : prev.targetNodeId,
        }));
        return;
      }

      if (mode === 'measure') {
        const pt = {
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        };
        setRulerPoints((prev) => [...prev, pt]);
      }
    });

    map.on('dblclick', (e: L.LeafletMouseEvent) => {
      if (stateRef.current.toolMode === 'draw_cable') {
        L.DomEvent.stopPropagation(e);
        const current = stateRef.current.draftCable;
        if (current.points.length >= 2) {
          stateRef.current.onCreateCable({
            type: stateRef.current.activeCableType,
            points: current.points,
            sourceNodeId: current.sourceNodeId,
            targetNodeId: current.targetNodeId,
          });
          setDraftCable({ points: [], sourceNodeId: null, targetNodeId: null });
        }
      }
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard shortcuts during cable drawing / measurement
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (toolMode === 'draw_cable' && draftCable.points.length > 0) {
          setDraftCable({ points: [], sourceNodeId: null, targetNodeId: null });
        } else if (toolMode === 'measure' && rulerPoints.length > 0) {
          setRulerPoints([]);
        } else if (toolMode !== 'select') {
          onChangeToolMode('select');
        } else {
          onSelectEntity(null);
        }
      }

      if (e.key === 'Backspace') {
        if (toolMode === 'draw_cable' && draftCable.points.length > 0) {
          e.preventDefault();
          setDraftCable((prev) => ({
            ...prev,
            points: prev.points.slice(0, -1),
            targetNodeId: null,
          }));
        } else if (toolMode === 'measure' && rulerPoints.length > 0) {
          e.preventDefault();
          setRulerPoints((prev) => prev.slice(0, -1));
        }
      }

      if (e.key === 'Enter' && toolMode === 'draw_cable' && draftCable.points.length >= 2) {
        e.preventDefault();
        onCreateCable({
          type: activeCableType,
          points: draftCable.points,
          sourceNodeId: draftCable.sourceNodeId,
          targetNodeId: draftCable.targetNodeId,
        });
        setDraftCable({ points: [], sourceNodeId: null, targetNodeId: null });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    toolMode,
    draftCable,
    rulerPoints,
    activeCableType,
    onCreateCable,
    onChangeToolMode,
    onSelectEntity,
  ]);

  // Center map when active project changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([project.centerLat, project.centerLng], project.zoom, {
      animate: false,
    });
  }, [project.id]);

  // Explicit center signal (e.g. centering on floorplan or project)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCenterSignal) return;
    map.setView(
      [focusCenterSignal.lat, focusCenterSignal.lng],
      focusCenterSignal.zoom ?? map.getZoom(),
      { animate: true }
    );
  }, [focusCenterSignal]);

  // Base layer switching (OSM, Satellite, Floorplan Grid)
  useEffect(() => {
    const map = mapRef.current;
    const container = containerRef.current;
    if (!map || !container) return;

    if (baseTileRef.current) {
      map.removeLayer(baseTileRef.current);
      baseTileRef.current = null;
    }

    if (baseLayerMode === 'floorplan') {
      container.classList.add('floorplan-grid-bg');
      return;
    }

    container.classList.remove('floorplan-grid-bg');

    if (baseLayerMode === 'osm') {
      baseTileRef.current = L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          attribution: '&copy; OpenStreetMap',
          maxNativeZoom: 19,
          maxZoom: 22,
        }
      ).addTo(map);
    } else if (baseLayerMode === 'satellite') {
      baseTileRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: '&copy; Esri World Imagery',
          maxNativeZoom: 19,
          maxZoom: 22,
        }
      ).addTo(map);
    }
  }, [baseLayerMode]);

  // Disable double-click zoom while drawing cables
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (toolMode === 'draw_cable' || toolMode === 'measure') {
      map.doubleClickZoom.disable();
    } else {
      map.doubleClickZoom.enable();
    }
  }, [toolMode]);

  // Render Floorplan Overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const shouldShow =
      Boolean(floorplan) &&
      (floorplan!.visible || baseLayerMode === 'floorplan');

    if (!shouldShow || !floorplan) {
      if (floorplanLayerRef.current) {
        map.removeLayer(floorplanLayerRef.current);
        floorplanLayerRef.current = null;
      }
      return;
    }

    const isCalibrating = toolMode === 'calibrate_floorplan';

    if (!floorplanLayerRef.current) {
      const layer = new RotatedFloorplanLayer(floorplan, {
        draggableCalibration: isCalibrating,
        onPositionChange: onUpdateFloorplanPosition,
      });
      layer.addTo(map);
      floorplanLayerRef.current = layer;
    } else {
      floorplanLayerRef.current.updateFloorplan(floorplan, isCalibrating);
    }
  }, [floorplan, baseLayerMode, toolMode, onUpdateFloorplanPosition]);

  // Render Imported KML / GeoJSON Layers
  useEffect(() => {
    const group = geoLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const layer of geoLayers) {
      if (!layer.visible) continue;
      L.geoJSON(layer.geojson, {
        style: () => ({
          color: layer.color,
          weight: 2.2,
          opacity: 0.85,
          fillColor: layer.color,
          fillOpacity: 0.14,
          dashArray: '5 4',
        }),
        pointToLayer: (_feature, latlng) =>
          L.circleMarker(latlng, {
            radius: 5,
            color: layer.color,
            weight: 2,
            fillColor: '#090d16',
            fillOpacity: 0.9,
          }),
        onEachFeature: (feature, leafletLayer) => {
          const title = feature.properties?.name;
          const desc = feature.properties?.description;
          if (title || desc) {
            leafletLayer.bindTooltip(
              `${title ? title : layer.name}${desc ? ` — ${desc}` : ''}`,
              { className: 'geofiber-node-tooltip', sticky: true }
            );
          }
        },
      }).addTo(group);
    }
  }, [geoLayers]);

  // Fit bounds on imported GeoLayer when requested
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusGeoLayerSignal) return;
    const layer = geoLayers.find((g) => g.id === focusGeoLayerSignal.layerId);
    if (!layer) return;
    const temp = L.geoJSON(layer.geojson);
    const bounds = temp.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 19 });
    }
  }, [focusGeoLayerSignal, geoLayers]);

  // Render Network Cables
  useEffect(() => {
    const group = cableLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const cable of cables) {
      if (cable.points.length < 2) continue;
      const def = CABLE_TYPE_CATALOG[cable.type];
      const isSelected =
        selectedEntity?.kind === 'cable' && selectedEntity.id === cable.id;
      const latlngs = cable.points.map((p) => [p.lat, p.lng] as L.LatLngExpression);

      if (isSelected) {
        L.polyline(latlngs, {
          color: '#f8fafc',
          weight: def.weight + 5,
          opacity: 0.45,
          lineCap: 'round',
          lineJoin: 'round',
          interactive: false,
        }).addTo(group);
      }

      const visibleLine = L.polyline(latlngs, {
        color: def.color,
        weight: isSelected ? def.weight + 1.2 : def.weight,
        opacity: 0.95,
        dashArray: def.dashArray,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(group);

      // Wide invisible hit target for easy click selection
      const hitLine = L.polyline(latlngs, {
        color: '#000000',
        weight: 16,
        opacity: 0,
      }).addTo(group);

      hitLine.bindTooltip(
        `${cable.name} · ${def.shortLabel} · ${formatMeters(cable.totalLengthMeters)}`,
        {
          sticky: true,
          className: 'geofiber-node-tooltip',
          direction: 'top',
        }
      );

      hitLine.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (stateRef.current.toolMode === 'select') {
          stateRef.current.onSelectEntity({ kind: 'cable', id: cable.id });
        }
      });

      void visibleLine;
    }
  }, [cables, selectedEntity]);

  // Render Network Nodes
  useEffect(() => {
    const group = nodeLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const node of nodes) {
      const def = NODE_TYPE_CATALOG[node.type];
      const isSelected =
        selectedEntity?.kind === 'node' && selectedEntity.id === node.id;
      const isSnapTarget =
        toolMode === 'draw_cable' &&
        (draftCable.sourceNodeId === node.id || draftCable.targetNodeId === node.id);

      const marker = L.marker([node.lat, node.lng], {
        icon: createNodeDivIcon(node.type, isSelected, isSnapTarget),
        draggable: toolMode === 'select',
        zIndexOffset: isSelected ? 400 : 100,
      }).addTo(group);

      marker.bindTooltip(`${node.name} · ${def.shortCode}`, {
        direction: 'top',
        offset: [0, -14],
        className: 'geofiber-node-tooltip',
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        const mode = stateRef.current.toolMode;

        if (mode === 'select') {
          stateRef.current.onSelectEntity({ kind: 'node', id: node.id });
          return;
        }

        if (mode === 'draw_cable') {
          const snappedPt = { lat: node.lat, lng: node.lng };
          setDraftCable((prev) => {
            if (prev.points.length === 0) {
              return {
                points: [snappedPt],
                sourceNodeId: node.id,
                targetNodeId: null,
              };
            }
            return {
              points: [...prev.points, snappedPt],
              sourceNodeId: prev.sourceNodeId,
              targetNodeId: node.id,
            };
          });
          return;
        }

        if (mode === 'measure') {
          setRulerPoints((prev) => [...prev, { lat: node.lat, lng: node.lng }]);
        }
      });

      // Sprint 2 Hook: Double-click opens internal topology view (Cisco Packet Tracer style)
      marker.on('dblclick', (e) => {
        L.DomEvent.stopPropagation(e);
        if (stateRef.current.toolMode === 'select') {
          stateRef.current.onNodeDoubleClick(node);
        }
      });

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        stateRef.current.onMoveNode(node.id, pos.lat, pos.lng);
      });
    }
  }, [nodes, selectedEntity, toolMode, draftCable.sourceNodeId, draftCable.targetNodeId]);

  // Render Live Cable Drawing Preview
  useEffect(() => {
    const group = draftLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (toolMode !== 'draw_cable' || draftCable.points.length === 0) return;

    const def = CABLE_TYPE_CATALOG[activeCableType];
    const pts = draftCable.points;
    const previewPts = hoverPoint ? [...pts, hoverPoint] : pts;

    if (pts.length >= 2) {
      L.polyline(
        pts.map((p) => [p.lat, p.lng] as L.LatLngExpression),
        {
          color: def.color,
          weight: def.weight,
          opacity: 0.95,
          dashArray: def.dashArray,
          interactive: false,
        }
      ).addTo(group);
    }

    if (hoverPoint && pts.length >= 1) {
      const last = pts[pts.length - 1];
      L.polyline(
        [
          [last.lat, last.lng],
          [hoverPoint.lat, hoverPoint.lng],
        ],
        {
          color: '#38bdf8',
          weight: 2.5,
          dashArray: '6 5',
          opacity: 0.85,
          interactive: false,
        }
      ).addTo(group);
    }

    pts.forEach((p, idx) => {
      L.circleMarker([p.lat, p.lng], {
        radius: idx === 0 ? 5.5 : 4,
        color: '#f8fafc',
        weight: 1.8,
        fillColor: def.color,
        fillOpacity: 1,
        interactive: false,
      }).addTo(group);
    });

    if (previewPts.length >= 2 && hoverPoint) {
      const totalDraft = calculatePolylineMeters(previewPts);
      const cursorMarker = L.circleMarker([hoverPoint.lat, hoverPoint.lng], {
        radius: 3,
        color: '#38bdf8',
        weight: 1.5,
        fillOpacity: 0.8,
        interactive: false,
      }).addTo(group);
      cursorMarker
        .bindTooltip(`${formatMeters(totalDraft)}`, {
          permanent: true,
          direction: 'right',
          offset: [10, 0],
          className: 'geofiber-node-tooltip',
        })
        .openTooltip();
    }
  }, [toolMode, draftCable, hoverPoint, activeCableType]);

  // Render Distance Ruler
  useEffect(() => {
    const group = rulerLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (toolMode !== 'measure' || rulerPoints.length === 0) return;

    const fullPts = hoverPoint ? [...rulerPoints, hoverPoint] : rulerPoints;

    if (rulerPoints.length >= 2) {
      L.polyline(
        rulerPoints.map((p) => [p.lat, p.lng] as L.LatLngExpression),
        {
          color: '#f59e0b',
          weight: 3,
          opacity: 0.95,
          interactive: false,
        }
      ).addTo(group);
    }

    if (hoverPoint && rulerPoints.length >= 1) {
      const last = rulerPoints[rulerPoints.length - 1];
      L.polyline(
        [
          [last.lat, last.lng],
          [hoverPoint.lat, hoverPoint.lng],
        ],
        {
          color: '#fbbf24',
          weight: 2,
          dashArray: '6 5',
          opacity: 0.8,
          interactive: false,
        }
      ).addTo(group);
    }

    let running = 0;
    rulerPoints.forEach((pt, idx) => {
      if (idx > 0) {
        running += calculatePolylineMeters([rulerPoints[idx - 1], pt]);
      }
      const vertex = L.circleMarker([pt.lat, pt.lng], {
        radius: 4.5,
        color: '#fef3c7',
        weight: 2,
        fillColor: '#f59e0b',
        fillOpacity: 1,
        interactive: false,
      }).addTo(group);

      if (idx > 0) {
        vertex
          .bindTooltip(formatMeters(running), {
            permanent: true,
            direction: 'top',
            offset: [0, -8],
            className: 'geofiber-ruler-label',
          })
          .openTooltip();
      }
    });

    if (hoverPoint && fullPts.length >= 2) {
      const liveDist = calculatePolylineMeters(fullPts);
      const cursorTip = L.circleMarker([hoverPoint.lat, hoverPoint.lng], {
        radius: 3,
        color: '#fbbf24',
        weight: 1.5,
        fillOpacity: 0.9,
        interactive: false,
      }).addTo(group);
      cursorTip
        .bindTooltip(`Total: ${formatMeters(liveDist)}`, {
          permanent: true,
          direction: 'right',
          offset: [10, 0],
          className: 'geofiber-ruler-label',
        })
        .openTooltip();
    }
  }, [toolMode, rulerPoints, hoverPoint]);

  const draftRouteMeters = calculatePolylineMeters(draftCable.points);
  const rulerTotalMeters = calculatePolylineMeters(rulerPoints);

  const mapCursorClass =
    toolMode === 'add_node' || toolMode === 'draw_cable' || toolMode === 'measure'
      ? 'cursor-crosshair'
      : toolMode === 'calibrate_floorplan'
      ? 'cursor-move'
      : 'cursor-grab';

  const handleFinishCable = () => {
    if (draftCable.points.length < 2) return;
    onCreateCable({
      type: activeCableType,
      points: draftCable.points,
      sourceNodeId: draftCable.sourceNodeId,
      targetNodeId: draftCable.targetNodeId,
    });
    setDraftCable({ points: [], sourceNodeId: null, targetNodeId: null });
  };

  return (
    <div className={`relative w-full h-full overflow-hidden bg-slate-950 ${mapCursorClass}`}>
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Empty Floorplan Prompt in Floorplan Mode */}
      {baseLayerMode === 'floorplan' && !floorplan && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[400] p-6">
          <div className="pointer-events-auto max-w-md rounded-lg border border-slate-800 bg-slate-900/95 p-6 text-center shadow-2xl">
            <h3 className="text-base font-semibold text-slate-100">
              Nenhuma planta importada neste projeto
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Faça o upload de uma planta baixa ou implantação (PNG/JPG) para calibrar escala, rotação, opacidade e posição sobre a malha de engenharia.
            </p>
            <button
              type="button"
              onClick={onOpenFloorplanUpload}
              className="mt-4 inline-flex items-center justify-center rounded-md bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 transition-colors whitespace-nowrap"
            >
              Importar Planta (PNG/JPG)
            </button>
          </div>
        </div>
      )}

      {/* Active Tool Contextual HUD Bar */}
      {toolMode === 'add_node' && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-[450] flex items-center gap-4 rounded-lg border border-slate-700/80 bg-slate-900/95 px-4 py-2.5 shadow-2xl backdrop-blur-sm">
          <div className="text-xs text-slate-200 whitespace-nowrap">
            Clique no mapa para inserir:{' '}
            <span className="font-semibold text-sky-400">
              {NODE_TYPE_CATALOG[activeNodeType].label}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onChangeToolMode('select')}
            className="rounded border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            Encerrar (Esc)
          </button>
        </div>
      )}

      {toolMode === 'draw_cable' && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-[450] flex items-center gap-3 rounded-lg border border-slate-700/80 bg-slate-900/95 px-4 py-2.5 shadow-2xl backdrop-blur-sm">
          <div className="flex items-center gap-2 text-xs text-slate-200 whitespace-nowrap">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: CABLE_TYPE_CATALOG[activeCableType].color }}
            />
            <span className="font-semibold">
              {CABLE_TYPE_CATALOG[activeCableType].label}
            </span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-tabular text-slate-300">
              {draftCable.points.length} pontos
            </span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-tabular font-semibold text-sky-400">
              {formatMeters(draftRouteMeters)}
            </span>
          </div>
          <div className="flex items-center gap-2 border-l border-slate-800 pl-3">
            <button
              type="button"
              disabled={draftCable.points.length === 0}
              onClick={() =>
                setDraftCable((prev) => ({
                  ...prev,
                  points: prev.points.slice(0, -1),
                  targetNodeId: null,
                }))
              }
              className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              Desfazer
            </button>
            <button
              type="button"
              disabled={draftCable.points.length < 2}
              onClick={handleFinishCable}
              className="rounded bg-sky-600 px-3 py-1 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              Concluir Cabo (Enter)
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftCable({ points: [], sourceNodeId: null, targetNodeId: null });
                onChangeToolMode('select');
              }}
              className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {toolMode === 'measure' && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-[450] flex items-center gap-3 rounded-lg border border-amber-500/40 bg-slate-900/95 px-4 py-2.5 shadow-2xl backdrop-blur-sm">
          <div className="flex items-center gap-2 text-xs text-slate-200 whitespace-nowrap">
            <span className="font-semibold text-amber-400">Régua de Distância</span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-tabular text-slate-300">
              {rulerPoints.length} pontos
            </span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-tabular font-semibold text-amber-300">
              {formatMeters(rulerTotalMeters)}
            </span>
          </div>
          <div className="flex items-center gap-2 border-l border-slate-800 pl-3">
            <button
              type="button"
              disabled={rulerPoints.length === 0}
              onClick={() => setRulerPoints((prev) => prev.slice(0, -1))}
              className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              Desfazer
            </button>
            <button
              type="button"
              disabled={rulerPoints.length === 0}
              onClick={() => setRulerPoints([])}
              className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={() => {
                setRulerPoints([]);
                onChangeToolMode('select');
              }}
              className="rounded bg-slate-800 border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              Fechar Régua
            </button>
          </div>
        </div>
      )}

      {toolMode === 'calibrate_floorplan' && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-[450] flex items-center gap-3 rounded-lg border border-sky-500/50 bg-slate-900/95 px-4 py-2.5 shadow-2xl backdrop-blur-sm">
          <div className="text-xs text-slate-200 whitespace-nowrap">
            Arraste a planta diretamente no mapa para posicionar. Use o painel direito para escala, rotação e opacidade.
          </div>
          <button
            type="button"
            onClick={() => onChangeToolMode('select')}
            className="rounded bg-sky-600 px-3 py-1 text-xs font-semibold text-white hover:bg-sky-500 transition-colors whitespace-nowrap shrink-0"
          >
            Concluir Posição
          </button>
        </div>
      )}

      {/* Bottom-left Coordinate Readout */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded border border-slate-800/90 bg-slate-950/85 px-2.5 py-1 text-[11px] text-slate-400 font-mono-tabular backdrop-blur-sm">
        {formatCoords(cursorCoords.lat, cursorCoords.lng)} · Z{currentZoom}
      </div>
    </div>
  );
};
