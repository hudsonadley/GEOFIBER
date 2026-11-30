export enum NodeType {
  BUILDING = 'BUILDING',
  POP_DG = 'POP_DG',
  CEO = 'CEO',
  CTO = 'CTO',
  UNDERGROUND_BOX = 'UNDERGROUND_BOX',
  POLE = 'POLE',
  ANTENNA = 'ANTENNA',
}

export enum CableType {
  FIBER_6FO = 'FIBER_6FO',
  FIBER_12FO = 'FIBER_12FO',
  FIBER_24FO = 'FIBER_24FO',
  DROP = 'DROP',
  UTP = 'UTP',
}

export type BaseLayerMode = 'osm' | 'satellite' | 'floorplan';

export type MapToolMode =
  | 'select'
  | 'add_node'
  | 'draw_cable'
  | 'measure'
  | 'calibrate_floorplan';

export interface Project {
  id: string;
  name: string;
  description: string;
  centerLat: number;
  centerLng: number;
  zoom: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Sprint 2 Extension Hook:
 * `internalTopologyStub` holds metadata prepared for opening the internal
 * Cisco Packet Tracer-style schematic/rack/splice view on double-click.
 */
export interface InternalTopologyReference {
  readyForSprint2: boolean;
  recommendedView: 'rack_dg' | 'splice_enclosure' | 'terminal_box' | 'passive_pass' | 'wireless_sector';
  rackUnits?: number;
  maxPorts?: number;
}

export interface NetworkNode {
  id: string;
  projectId: string;
  name: string;
  type: NodeType;
  lat: number;
  lng: number;
  notes: string;
  internalRef?: InternalTopologyReference;
  createdAt: string;
  updatedAt: string;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface NetworkCable {
  id: string;
  projectId: string;
  name: string;
  type: CableType;
  sourceNodeId: string | null;
  targetNodeId: string | null;
  points: GeoPoint[];
  routeLengthMeters: number;
  slackMeters: number;
  totalLengthMeters: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface FloorplanOverlay {
  id: string;
  projectId: string;
  name: string;
  imageDataUrl: string;
  centerLat: number;
  centerLng: number;
  baseWidthMeters: number;
  baseHeightMeters: number;
  scale: number;
  rotationDeg: number;
  opacity: number;
  visible: boolean;
  updatedAt: string;
}

export type GeoLayerFormat = 'KML' | 'GEOJSON';

export interface ImportedGeoLayer {
  id: string;
  projectId: string;
  name: string;
  format: GeoLayerFormat;
  geojson: GeoJSON.FeatureCollection;
  visible: boolean;
  color: string;
  featureCount: number;
  createdAt: string;
}

export type SelectedEntity =
  | { kind: 'node'; id: string }
  | { kind: 'cable'; id: string }
  | null;
