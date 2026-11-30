import {
  FloorplanOverlay,
  ImportedGeoLayer,
  NetworkCable,
  NetworkNode,
  Project,
} from '../../types/network';

/**
 * Decoupled repository contract so Sprint 1 local persistence (IndexedDB + localStorage)
 * can be swapped for a REST/PostgreSQL adapter in subsequent phases without touching UI code.
 */
export interface INetworkRepository {
  init(): Promise<void>;

  // Projects
  listProjects(): Promise<Project[]>;
  saveProject(project: Project): Promise<void>;
  deleteProject(projectId: string): Promise<void>;
  getActiveProjectId(): string | null;
  setActiveProjectId(projectId: string): void;

  // Nodes
  listNodesByProject(projectId: string): Promise<NetworkNode[]>;
  saveNode(node: NetworkNode): Promise<void>;
  deleteNode(nodeId: string): Promise<void>;

  // Cables
  listCablesByProject(projectId: string): Promise<NetworkCable[]>;
  saveCable(cable: NetworkCable): Promise<void>;
  deleteCable(cableId: string): Promise<void>;

  // Floorplans
  getFloorplanByProject(projectId: string): Promise<FloorplanOverlay | null>;
  saveFloorplan(floorplan: FloorplanOverlay): Promise<void>;
  deleteFloorplan(projectId: string): Promise<void>;

  // Imported Geo Layers (KML / GeoJSON)
  listGeoLayersByProject(projectId: string): Promise<ImportedGeoLayer[]>;
  saveGeoLayer(layer: ImportedGeoLayer): Promise<void>;
  deleteGeoLayer(layerId: string): Promise<void>;
}
