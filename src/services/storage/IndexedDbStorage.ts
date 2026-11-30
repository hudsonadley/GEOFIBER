import { CABLE_TYPE_CATALOG, NODE_TYPE_CATALOG } from '../../constants/catalog';
import {
  CableType,
  FloorplanOverlay,
  ImportedGeoLayer,
  NetworkCable,
  NetworkNode,
  NodeType,
  Project,
} from '../../types/network';
import { calculatePolylineMeters } from '../../utils/geo';
import { INetworkRepository } from './StorageAdapter';

const DB_NAME = 'geofiber_fgr_db';
const DB_VERSION = 1;
const ACTIVE_PROJECT_KEY = 'geofiber_fgr_active_project_id';
const SEED_FLAG_KEY = 'geofiber_fgr_seeded_v1';

const STORES = {
  PROJECTS: 'projects',
  NODES: 'nodes',
  CABLES: 'cables',
  FLOORPLANS: 'floorplans',
  GEO_LAYERS: 'geo_layers',
} as const;

function buildSeedData(): {
  projects: Project[];
  nodes: NetworkNode[];
  cables: NetworkCable[];
} {
  const now = new Date().toISOString();

  const projBerlim: Project = {
    id: 'proj_berlim',
    name: 'Obra Berlim',
    description: 'Condomínio Residencial Berlim — Backbone óptico externo, caixas de passagem e atendimento FTTx.',
    centerLat: -16.72125,
    centerLng: -49.23985,
    zoom: 17,
    createdAt: now,
    updatedAt: now,
  };

  const projSede: Project = {
    id: 'proj_sede_fgr',
    name: 'Sede FGR',
    description: 'Campus Operacional Sede FGR — POP principal, interligação de blocos e enlaces outdoor.',
    centerLat: -16.6982,
    centerLng: -49.2615,
    zoom: 17,
    createdAt: now,
    updatedAt: now,
  };

  const makeNode = (
    id: string,
    projectId: string,
    name: string,
    type: NodeType,
    lat: number,
    lng: number,
    notes: string
  ): NetworkNode => ({
    id,
    projectId,
    name,
    type,
    lat,
    lng,
    notes,
    internalRef: NODE_TYPE_CATALOG[type].defaultInternalRef,
    createdAt: now,
    updatedAt: now,
  });

  const nodes: NetworkNode[] = [
    // Obra Berlim
    makeNode('node_b_pop', 'proj_berlim', 'POP-01 / DG Guarita', NodeType.POP_DG, -16.72245, -49.24125, 'Rack principal 42U com OLT e DIO de entrada.'),
    makeNode('node_b_st', 'proj_berlim', 'ST-01 / Administração', NodeType.BUILDING, -16.72202, -49.24035, 'Sala técnica do bloco administrativo.'),
    makeNode('node_b_cxs1', 'proj_berlim', 'CXS-01 / Trevo Principal', NodeType.UNDERGROUND_BOX, -16.72162, -49.24008, 'Caixa subterrânea R2 com reserva de 20m.'),
    makeNode('node_b_ceo1', 'proj_berlim', 'CEO-01 / Alameda Norte', NodeType.CEO, -16.72095, -49.23978, 'Emenda tronco 24FO derivação Quadras A e B.'),
    makeNode('node_b_p1', 'proj_berlim', 'P-01 / Poste Qd. A', NodeType.POLE, -16.72048, -49.24045, 'Poste circular 11m com ancoragem.'),
    makeNode('node_b_cto1', 'proj_berlim', 'CTO-01 / Qd. A Lote 12', NodeType.CTO, -16.72018, -49.24092, 'Splitter 1:16 desbalanceado.'),
    makeNode('node_b_cto2', 'proj_berlim', 'CTO-02 / Qd. B Lote 04', NodeType.CTO, -16.72055, -49.23892, 'Splitter 1:16 atendimento Alameda Leste.'),
    makeNode('node_b_ant1', 'proj_berlim', 'ANT-01 / Torre Portaria', NodeType.ANTENNA, -16.72262, -49.24148, 'Rádio PTP 5GHz backup de portaria.'),

    // Sede FGR
    makeNode('node_s_pop', 'proj_sede_fgr', 'POP-SEDE / NOC Central', NodeType.POP_DG, -16.69845, -49.26215, 'Núcleo óptico corporativo e servidores.'),
    makeNode('node_s_st1', 'proj_sede_fgr', 'ST-02 / Engenharia', NodeType.BUILDING, -16.69788, -49.26115, 'Sala técnica piso 2 engenharia.'),
    makeNode('node_s_ceo1', 'proj_sede_fgr', 'CEO-SEDE-01 / Pátio', NodeType.CEO, -16.69815, -49.26155, 'Caixa de emenda subterrânea de distribuição.'),
    makeNode('node_s_ant1', 'proj_sede_fgr', 'ANT-SEDE-01 / Cobertura', NodeType.ANTENNA, -16.69862, -49.26232, 'Enlace direcional para obras metropolitanas.'),
  ];

  const makeCable = (
    id: string,
    projectId: string,
    name: string,
    type: CableType,
    sourceNodeId: string | null,
    targetNodeId: string | null,
    points: { lat: number; lng: number }[],
    notes: string
  ): NetworkCable => {
    const routeLengthMeters = calculatePolylineMeters(points);
    const slackMeters = CABLE_TYPE_CATALOG[type].defaultSlackMeters;
    return {
      id,
      projectId,
      name,
      type,
      sourceNodeId,
      targetNodeId,
      points,
      routeLengthMeters,
      slackMeters,
      totalLengthMeters: Math.round((routeLengthMeters + slackMeters) * 10) / 10,
      notes,
      createdAt: now,
      updatedAt: now,
    };
  };

  const cables: NetworkCable[] = [
    makeCable(
      'cab_b_1',
      'proj_berlim',
      'TRK-01 (POP -> CEO-01)',
      CableType.FIBER_24FO,
      'node_b_pop',
      'node_b_ceo1',
      [
        { lat: -16.72245, lng: -49.24125 },
        { lat: -16.72202, lng: -49.24035 },
        { lat: -16.72162, lng: -49.24008 },
        { lat: -16.72095, lng: -49.23978 },
      ],
      'Duto PEAD 40mm subterrâneo pela via principal.'
    ),
    makeCable(
      'cab_b_2',
      'proj_berlim',
      'DIST-01 (CEO-01 -> CTO-01)',
      CableType.FIBER_12FO,
      'node_b_ceo1',
      'node_b_cto1',
      [
        { lat: -16.72095, lng: -49.23978 },
        { lat: -16.72048, lng: -49.24045 },
        { lat: -16.72018, lng: -49.24092 },
      ],
      'Derivação aérea em posteamento existente.'
    ),
    makeCable(
      'cab_b_3',
      'proj_berlim',
      'DIST-02 (CEO-01 -> CTO-02)',
      CableType.FIBER_6FO,
      'node_b_ceo1',
      'node_b_cto2',
      [
        { lat: -16.72095, lng: -49.23978 },
        { lat: -16.72074, lng: -49.23932 },
        { lat: -16.72055, lng: -49.23892 },
      ],
      'Alimentação Alameda Leste.'
    ),
    makeCable(
      'cab_b_4',
      'proj_berlim',
      'UTP-01 (POP -> ANT-01)',
      CableType.UTP,
      'node_b_pop',
      'node_b_ant1',
      [
        { lat: -16.72245, lng: -49.24125 },
        { lat: -16.72262, lng: -49.24148 },
      ],
      'Cabo Cat6 blindado PoE+.'
    ),
    makeCable(
      'cab_s_1',
      'proj_sede_fgr',
      'TRK-SEDE-01 (POP -> ST-02)',
      CableType.FIBER_24FO,
      'node_s_pop',
      'node_s_st1',
      [
        { lat: -16.69845, lng: -49.26215 },
        { lat: -16.69815, lng: -49.26155 },
        { lat: -16.69788, lng: -49.26115 },
      ],
      'Backbone redundante entre NOC e Engenharia.'
    ),
    makeCable(
      'cab_s_2',
      'proj_sede_fgr',
      'UTP-SEDE-01 (POP -> ANT)',
      CableType.UTP,
      'node_s_pop',
      'node_s_ant1',
      [
        { lat: -16.69845, lng: -49.26215 },
        { lat: -16.69862, lng: -49.26232 },
      ],
      'Uplink torre de rádio.'
    ),
  ];

  return {
    projects: [projBerlim, projSede],
    nodes,
    cables,
  };
}

export class IndexedDbStorage implements INetworkRepository {
  private db: IDBDatabase | null = null;

  private openDb(): Promise<IDBDatabase> {
    if (this.db) return Promise.resolve(this.db);

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORES.PROJECTS)) {
          db.createObjectStore(STORES.PROJECTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.NODES)) {
          const store = db.createObjectStore(STORES.NODES, { keyPath: 'id' });
          store.createIndex('projectId', 'projectId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.CABLES)) {
          const store = db.createObjectStore(STORES.CABLES, { keyPath: 'id' });
          store.createIndex('projectId', 'projectId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.FLOORPLANS)) {
          db.createObjectStore(STORES.FLOORPLANS, { keyPath: 'projectId' });
        }
        if (!db.objectStoreNames.contains(STORES.GEO_LAYERS)) {
          const store = db.createObjectStore(STORES.GEO_LAYERS, { keyPath: 'id' });
          store.createIndex('projectId', 'projectId', { unique: false });
        }
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onerror = () => {
        reject(request.error ?? new Error('Erro ao abrir IndexedDB'));
      };
    });
  }

  private async getAll<T>(storeName: string): Promise<T[]> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  }

  private async getByIndex<T>(
    storeName: string,
    indexName: string,
    value: string
  ): Promise<T[]> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const index = tx.objectStore(storeName).index(indexName);
      const req = index.getAll(value);
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  }

  private async getOne<T>(storeName: string, key: string): Promise<T | null> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  }

  private async putOne<T>(storeName: string, value: T): Promise<void> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).put(value);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  private async deleteOne(storeName: string, key: string): Promise<void> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async init(): Promise<void> {
    await this.openDb();
    const existing = await this.listProjects();
    const alreadySeeded = localStorage.getItem(SEED_FLAG_KEY) === 'true';

    if (existing.length === 0 && !alreadySeeded) {
      const seed = buildSeedData();
      for (const p of seed.projects) await this.putOne(STORES.PROJECTS, p);
      for (const n of seed.nodes) await this.putOne(STORES.NODES, n);
      for (const c of seed.cables) await this.putOne(STORES.CABLES, c);
      localStorage.setItem(SEED_FLAG_KEY, 'true');
      localStorage.setItem(ACTIVE_PROJECT_KEY, seed.projects[0].id);
    }
  }

  getActiveProjectId(): string | null {
    return localStorage.getItem(ACTIVE_PROJECT_KEY);
  }

  setActiveProjectId(projectId: string): void {
    localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
  }

  async listProjects(): Promise<Project[]> {
    const all = await this.getAll<Project>(STORES.PROJECTS);
    return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async saveProject(project: Project): Promise<void> {
    await this.putOne(STORES.PROJECTS, project);
  }

  async deleteProject(projectId: string): Promise<void> {
    const nodes = await this.listNodesByProject(projectId);
    const cables = await this.listCablesByProject(projectId);
    const layers = await this.listGeoLayersByProject(projectId);
    for (const n of nodes) await this.deleteOne(STORES.NODES, n.id);
    for (const c of cables) await this.deleteOne(STORES.CABLES, c.id);
    for (const l of layers) await this.deleteOne(STORES.GEO_LAYERS, l.id);
    await this.deleteOne(STORES.FLOORPLANS, projectId);
    await this.deleteOne(STORES.PROJECTS, projectId);
  }

  async listNodesByProject(projectId: string): Promise<NetworkNode[]> {
    return this.getByIndex<NetworkNode>(STORES.NODES, 'projectId', projectId);
  }

  async saveNode(node: NetworkNode): Promise<void> {
    await this.putOne(STORES.NODES, node);
  }

  async deleteNode(nodeId: string): Promise<void> {
    await this.deleteOne(STORES.NODES, nodeId);
  }

  async listCablesByProject(projectId: string): Promise<NetworkCable[]> {
    return this.getByIndex<NetworkCable>(STORES.CABLES, 'projectId', projectId);
  }

  async saveCable(cable: NetworkCable): Promise<void> {
    await this.putOne(STORES.CABLES, cable);
  }

  async deleteCable(cableId: string): Promise<void> {
    await this.deleteOne(STORES.CABLES, cableId);
  }

  async getFloorplanByProject(projectId: string): Promise<FloorplanOverlay | null> {
    return this.getOne<FloorplanOverlay>(STORES.FLOORPLANS, projectId);
  }

  async saveFloorplan(floorplan: FloorplanOverlay): Promise<void> {
    await this.putOne(STORES.FLOORPLANS, floorplan);
  }

  async deleteFloorplan(projectId: string): Promise<void> {
    await this.deleteOne(STORES.FLOORPLANS, projectId);
  }

  async listGeoLayersByProject(projectId: string): Promise<ImportedGeoLayer[]> {
    return this.getByIndex<ImportedGeoLayer>(STORES.GEO_LAYERS, 'projectId', projectId);
  }

  async saveGeoLayer(layer: ImportedGeoLayer): Promise<void> {
    await this.putOne(STORES.GEO_LAYERS, layer);
  }

  async deleteGeoLayer(layerId: string): Promise<void> {
    await this.deleteOne(STORES.GEO_LAYERS, layerId);
  }
}
