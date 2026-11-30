import { CABLE_TYPE_CATALOG, KML_LAYER_PALETTE, NODE_TYPE_CATALOG } from '../constants/catalog';
import {
  CableType,
  FloorplanOverlay,
  GeoPoint,
  ImportedGeoLayer,
  NetworkCable,
  NetworkNode,
  NodeType,
  Project,
} from '../types/network';
import { calculatePolylineMeters, createId } from '../utils/geo';
import { parseGeoFile } from '../utils/geoParsers';
import { IndexedDbStorage } from './storage/IndexedDbStorage';
import { INetworkRepository } from './storage/StorageAdapter';

export interface ProjectWorkspaceData {
  project: Project;
  nodes: NetworkNode[];
  cables: NetworkCable[];
  floorplan: FloorplanOverlay | null;
  geoLayers: ImportedGeoLayer[];
}

class NetworkService {
  private repo: INetworkRepository;

  constructor(repository: INetworkRepository) {
    this.repo = repository;
  }

  async initialize(): Promise<{ projects: Project[]; activeProjectId: string }> {
    await this.repo.init();
    const projects = await this.repo.listProjects();
    let activeProjectId = this.repo.getActiveProjectId();
    if (!activeProjectId || !projects.some((p) => p.id === activeProjectId)) {
      activeProjectId = projects[0]?.id ?? '';
      if (activeProjectId) {
        this.repo.setActiveProjectId(activeProjectId);
      }
    }
    return { projects, activeProjectId };
  }

  setActiveProject(projectId: string): void {
    this.repo.setActiveProjectId(projectId);
  }

  async listProjects(): Promise<Project[]> {
    return this.repo.listProjects();
  }

  async createProject(input: {
    name: string;
    description: string;
    centerLat: number;
    centerLng: number;
    zoom?: number;
  }): Promise<Project> {
    const now = new Date().toISOString();
    const project: Project = {
      id: createId('proj'),
      name: input.name.trim(),
      description: input.description.trim(),
      centerLat: input.centerLat,
      centerLng: input.centerLng,
      zoom: input.zoom ?? 17,
      createdAt: now,
      updatedAt: now,
    };
    await this.repo.saveProject(project);
    this.repo.setActiveProjectId(project.id);
    return project;
  }

  async loadProjectWorkspace(projectId: string): Promise<ProjectWorkspaceData | null> {
    const projects = await this.repo.listProjects();
    const project = projects.find((p) => p.id === projectId);
    if (!project) return null;

    const [nodes, cables, floorplan, geoLayers] = await Promise.all([
      this.repo.listNodesByProject(projectId),
      this.repo.listCablesByProject(projectId),
      this.repo.getFloorplanByProject(projectId),
      this.repo.listGeoLayersByProject(projectId),
    ]);

    return { project, nodes, cables, floorplan, geoLayers };
  }

  async createNode(input: {
    projectId: string;
    type: NodeType;
    lat: number;
    lng: number;
    existingNodes: NetworkNode[];
  }): Promise<NetworkNode> {
    const def = NODE_TYPE_CATALOG[input.type];
    const countOfType = input.existingNodes.filter((n) => n.type === input.type).length + 1;
    const padded = String(countOfType).padStart(2, '0');
    const now = new Date().toISOString();

    const node: NetworkNode = {
      id: createId('node'),
      projectId: input.projectId,
      name: `${def.defaultPrefix}-${padded}`,
      type: input.type,
      lat: Number(input.lat.toFixed(6)),
      lng: Number(input.lng.toFixed(6)),
      notes: '',
      internalRef: { ...def.defaultInternalRef },
      createdAt: now,
      updatedAt: now,
    };

    await this.repo.saveNode(node);
    return node;
  }

  async updateNode(node: NetworkNode): Promise<NetworkNode> {
    const updated: NetworkNode = {
      ...node,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.saveNode(updated);
    return updated;
  }

  async moveNodeAndSyncCables(
    node: NetworkNode,
    newLat: number,
    newLng: number,
    projectCables: NetworkCable[]
  ): Promise<{ node: NetworkNode; updatedCables: NetworkCable[] }> {
    const updatedNode = await this.updateNode({
      ...node,
      lat: Number(newLat.toFixed(6)),
      lng: Number(newLng.toFixed(6)),
    });

    const updatedCables: NetworkCable[] = [];

    for (const cable of projectCables) {
      let modified = false;
      const nextPoints = cable.points.map((pt, idx) => {
        if (idx === 0 && cable.sourceNodeId === node.id) {
          modified = true;
          return { lat: updatedNode.lat, lng: updatedNode.lng };
        }
        if (idx === cable.points.length - 1 && cable.targetNodeId === node.id) {
          modified = true;
          return { lat: updatedNode.lat, lng: updatedNode.lng };
        }
        return pt;
      });

      if (modified) {
        const routeLengthMeters = calculatePolylineMeters(nextPoints);
        const totalLengthMeters =
          Math.round((routeLengthMeters + cable.slackMeters) * 10) / 10;
        const updatedCable: NetworkCable = {
          ...cable,
          points: nextPoints,
          routeLengthMeters,
          totalLengthMeters,
          updatedAt: new Date().toISOString(),
        };
        await this.repo.saveCable(updatedCable);
        updatedCables.push(updatedCable);
      }
    }

    return { node: updatedNode, updatedCables };
  }

  async deleteNode(
    nodeId: string,
    projectCables: NetworkCable[]
  ): Promise<NetworkCable[]> {
    const affectedCables: NetworkCable[] = [];
    for (const cable of projectCables) {
      if (cable.sourceNodeId === nodeId || cable.targetNodeId === nodeId) {
        const updated: NetworkCable = {
          ...cable,
          sourceNodeId: cable.sourceNodeId === nodeId ? null : cable.sourceNodeId,
          targetNodeId: cable.targetNodeId === nodeId ? null : cable.targetNodeId,
          updatedAt: new Date().toISOString(),
        };
        await this.repo.saveCable(updated);
        affectedCables.push(updated);
      }
    }
    await this.repo.deleteNode(nodeId);
    return affectedCables;
  }

  async createCable(input: {
    projectId: string;
    type: CableType;
    points: GeoPoint[];
    sourceNodeId: string | null;
    targetNodeId: string | null;
    existingCables: NetworkCable[];
    slackMeters?: number;
  }): Promise<NetworkCable> {
    const def = CABLE_TYPE_CATALOG[input.type];
    const countOfType = input.existingCables.filter((c) => c.type === input.type).length + 1;
    const padded = String(countOfType).padStart(2, '0');
    const routeLengthMeters = calculatePolylineMeters(input.points);
    const slackMeters = input.slackMeters ?? def.defaultSlackMeters;
    const totalLengthMeters = Math.round((routeLengthMeters + slackMeters) * 10) / 10;
    const now = new Date().toISOString();

    const cable: NetworkCable = {
      id: createId('cab'),
      projectId: input.projectId,
      name: `${def.defaultPrefix}-${padded}`,
      type: input.type,
      sourceNodeId: input.sourceNodeId,
      targetNodeId: input.targetNodeId,
      points: input.points,
      routeLengthMeters,
      slackMeters,
      totalLengthMeters,
      notes: '',
      createdAt: now,
      updatedAt: now,
    };

    await this.repo.saveCable(cable);
    return cable;
  }

  async updateCable(cable: NetworkCable): Promise<NetworkCable> {
    const routeLengthMeters = calculatePolylineMeters(cable.points);
    const slack = Math.max(0, Number(cable.slackMeters) || 0);
    const updated: NetworkCable = {
      ...cable,
      routeLengthMeters,
      slackMeters: slack,
      totalLengthMeters: Math.round((routeLengthMeters + slack) * 10) / 10,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.saveCable(updated);
    return updated;
  }

  async deleteCable(cableId: string): Promise<void> {
    await this.repo.deleteCable(cableId);
  }

  async importFloorplanImage(input: {
    projectId: string;
    file: File;
    centerLat: number;
    centerLng: number;
  }): Promise<FloorplanOverlay> {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Falha ao ler imagem da planta.'));
      reader.readAsDataURL(input.file);
    });

    const dimensions = await new Promise<{ width: number; height: number }>((resolve) => {
      const img = new Image();
      img.onload = () =>
        resolve({
          width: img.naturalWidth || 1000,
          height: img.naturalHeight || 750,
        });
      img.onerror = () => resolve({ width: 1000, height: 750 });
      img.src = dataUrl;
    });

    const baseWidthMeters = 320;
    const aspectRatio = dimensions.height / Math.max(1, dimensions.width);
    const baseHeightMeters = Math.round(baseWidthMeters * aspectRatio);

    const floorplan: FloorplanOverlay = {
      id: createId('fp'),
      projectId: input.projectId,
      name: input.file.name,
      imageDataUrl: dataUrl,
      centerLat: input.centerLat,
      centerLng: input.centerLng,
      baseWidthMeters,
      baseHeightMeters,
      scale: 1,
      rotationDeg: 0,
      opacity: 0.78,
      visible: true,
      updatedAt: new Date().toISOString(),
    };

    await this.repo.saveFloorplan(floorplan);
    return floorplan;
  }

  async updateFloorplan(floorplan: FloorplanOverlay): Promise<FloorplanOverlay> {
    const updated: FloorplanOverlay = {
      ...floorplan,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.saveFloorplan(updated);
    return updated;
  }

  async deleteFloorplan(projectId: string): Promise<void> {
    await this.repo.deleteFloorplan(projectId);
  }

  async importGeoLayer(
    projectId: string,
    file: File,
    existingCount: number
  ): Promise<ImportedGeoLayer> {
    const parsed = await parseGeoFile(file);
    const color = KML_LAYER_PALETTE[existingCount % KML_LAYER_PALETTE.length];

    const layer: ImportedGeoLayer = {
      id: createId('geo'),
      projectId,
      name: file.name,
      format: parsed.format,
      geojson: parsed.geojson,
      visible: true,
      color,
      featureCount: parsed.featureCount,
      createdAt: new Date().toISOString(),
    };

    await this.repo.saveGeoLayer(layer);
    return layer;
  }

  async updateGeoLayer(layer: ImportedGeoLayer): Promise<ImportedGeoLayer> {
    await this.repo.saveGeoLayer(layer);
    return layer;
  }

  async deleteGeoLayer(layerId: string): Promise<void> {
    await this.repo.deleteGeoLayer(layerId);
  }
}

export const networkService = new NetworkService(new IndexedDbStorage());
