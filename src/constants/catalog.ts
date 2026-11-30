import { CableType, InternalTopologyReference, NodeType } from '../types/network';

export interface NodeTypeDefinition {
  type: NodeType;
  label: string;
  shortCode: string;
  color: string;
  bgTint: string;
  defaultPrefix: string;
  sprint2ViewLabel: string;
  defaultInternalRef: InternalTopologyReference;
}

export const NODE_TYPE_CATALOG: Record<NodeType, NodeTypeDefinition> = {
  [NodeType.BUILDING]: {
    type: NodeType.BUILDING,
    label: 'Sala Técnica / Edificação',
    shortCode: 'ST',
    color: '#38bdf8',
    bgTint: 'rgba(56, 189, 248, 0.16)',
    defaultPrefix: 'ST',
    sprint2ViewLabel: 'Planta Interna de Rack / Sala Técnica',
    defaultInternalRef: {
      readyForSprint2: true,
      recommendedView: 'rack_dg',
      rackUnits: 42,
    },
  },
  [NodeType.POP_DG]: {
    type: NodeType.POP_DG,
    label: 'POP / DG',
    shortCode: 'DG',
    color: '#818cf8',
    bgTint: 'rgba(129, 140, 248, 0.16)',
    defaultPrefix: 'POP',
    sprint2ViewLabel: 'Topologia Interna de Rack OLT / DIO / Switch',
    defaultInternalRef: {
      readyForSprint2: true,
      recommendedView: 'rack_dg',
      rackUnits: 42,
    },
  },
  [NodeType.CEO]: {
    type: NodeType.CEO,
    label: 'Caixa de Emenda (CEO)',
    shortCode: 'CEO',
    color: '#10b981',
    bgTint: 'rgba(16, 185, 129, 0.16)',
    defaultPrefix: 'CEO',
    sprint2ViewLabel: 'Diagrama de Bandejas e Fusões Ópticas',
    defaultInternalRef: {
      readyForSprint2: true,
      recommendedView: 'splice_enclosure',
      maxPorts: 24,
    },
  },
  [NodeType.CTO]: {
    type: NodeType.CTO,
    label: 'Caixa de Atendimento (CTO)',
    shortCode: 'CTO',
    color: '#22d3ee',
    bgTint: 'rgba(34, 211, 238, 0.16)',
    defaultPrefix: 'CTO',
    sprint2ViewLabel: 'Splitter Óptico e Portas de Atendimento',
    defaultInternalRef: {
      readyForSprint2: true,
      recommendedView: 'terminal_box',
      maxPorts: 16,
    },
  },
  [NodeType.UNDERGROUND_BOX]: {
    type: NodeType.UNDERGROUND_BOX,
    label: 'Caixa Subterrânea',
    shortCode: 'CXS',
    color: '#f59e0b',
    bgTint: 'rgba(245, 158, 11, 0.16)',
    defaultPrefix: 'CXS',
    sprint2ViewLabel: 'Passagem de Dutos e Reserva Técnica',
    defaultInternalRef: {
      readyForSprint2: true,
      recommendedView: 'passive_pass',
    },
  },
  [NodeType.POLE]: {
    type: NodeType.POLE,
    label: 'Poste',
    shortCode: 'PT',
    color: '#94a3b8',
    bgTint: 'rgba(148, 163, 184, 0.16)',
    defaultPrefix: 'P',
    sprint2ViewLabel: 'Ferragens e Passagem Aérea',
    defaultInternalRef: {
      readyForSprint2: true,
      recommendedView: 'passive_pass',
    },
  },
  [NodeType.ANTENNA]: {
    type: NodeType.ANTENNA,
    label: 'Antena Outdoor',
    shortCode: 'ANT',
    color: '#f43f5e',
    bgTint: 'rgba(244, 63, 94, 0.16)',
    defaultPrefix: 'ANT',
    sprint2ViewLabel: 'Enlace Rádio / PTP e Interfaces PoE',
    defaultInternalRef: {
      readyForSprint2: true,
      recommendedView: 'wireless_sector',
      maxPorts: 2,
    },
  },
};

export const NODE_TYPE_LIST: NodeTypeDefinition[] = [
  NODE_TYPE_CATALOG[NodeType.BUILDING],
  NODE_TYPE_CATALOG[NodeType.POP_DG],
  NODE_TYPE_CATALOG[NodeType.CEO],
  NODE_TYPE_CATALOG[NodeType.CTO],
  NODE_TYPE_CATALOG[NodeType.UNDERGROUND_BOX],
  NODE_TYPE_CATALOG[NodeType.POLE],
  NODE_TYPE_CATALOG[NodeType.ANTENNA],
];

export interface CableTypeDefinition {
  type: CableType;
  label: string;
  shortLabel: string;
  fiberCount: number | null;
  color: string;
  weight: number;
  dashArray?: string;
  defaultSlackMeters: number;
  defaultPrefix: string;
}

export const CABLE_TYPE_CATALOG: Record<CableType, CableTypeDefinition> = {
  [CableType.FIBER_6FO]: {
    type: CableType.FIBER_6FO,
    label: 'Fibra 6FO',
    shortLabel: '6FO',
    fiberCount: 6,
    color: '#10b981',
    weight: 3.5,
    defaultSlackMeters: 15,
    defaultPrefix: 'CAB-6FO',
  },
  [CableType.FIBER_12FO]: {
    type: CableType.FIBER_12FO,
    label: 'Fibra 12FO',
    shortLabel: '12FO',
    fiberCount: 12,
    color: '#06b6d4',
    weight: 4,
    defaultSlackMeters: 20,
    defaultPrefix: 'CAB-12FO',
  },
  [CableType.FIBER_24FO]: {
    type: CableType.FIBER_24FO,
    label: 'Fibra 24FO',
    shortLabel: '24FO',
    fiberCount: 24,
    color: '#3b82f6',
    weight: 4.5,
    defaultSlackMeters: 30,
    defaultPrefix: 'CAB-24FO',
  },
  [CableType.DROP]: {
    type: CableType.DROP,
    label: 'Drop Óptico',
    shortLabel: 'DROP',
    fiberCount: 1,
    color: '#f59e0b',
    weight: 2.5,
    dashArray: '7 5',
    defaultSlackMeters: 5,
    defaultPrefix: 'DROP',
  },
  [CableType.UTP]: {
    type: CableType.UTP,
    label: 'Cabo UTP',
    shortLabel: 'UTP',
    fiberCount: null,
    color: '#a78bfa',
    weight: 2.8,
    dashArray: '4 4',
    defaultSlackMeters: 5,
    defaultPrefix: 'UTP',
  },
};

export const CABLE_TYPE_LIST: CableTypeDefinition[] = [
  CABLE_TYPE_CATALOG[CableType.FIBER_6FO],
  CABLE_TYPE_CATALOG[CableType.FIBER_12FO],
  CABLE_TYPE_CATALOG[CableType.FIBER_24FO],
  CABLE_TYPE_CATALOG[CableType.DROP],
  CABLE_TYPE_CATALOG[CableType.UTP],
];

export const KML_LAYER_PALETTE = [
  '#f472b6',
  '#a78bfa',
  '#fb923c',
  '#34d399',
  '#60a5fa',
];
