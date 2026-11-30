import L from 'leaflet';
import { NODE_TYPE_CATALOG } from '../../constants/catalog';
import { NodeType } from '../../types/network';

function getInnerGlyphSvg(type: NodeType, color: string): string {
  switch (type) {
    case NodeType.BUILDING:
      return `<rect x="7" y="6" width="10" height="12" rx="1" stroke="${color}" stroke-width="1.8" fill="none"/><path d="M10 10h1M13 10h1M10 13h1M13 13h1M11 18v-2.5h2V18" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>`;
    case NodeType.POP_DG:
      return `<rect x="6.5" y="6" width="11" height="12" rx="1.2" stroke="${color}" stroke-width="1.8" fill="none"/><line x1="6.5" y1="10" x2="17.5" y2="10" stroke="${color}" stroke-width="1.4"/><line x1="6.5" y1="14" x2="17.5" y2="14" stroke="${color}" stroke-width="1.4"/><circle cx="9.5" cy="8" r="0.9" fill="${color}"/><circle cx="9.5" cy="12" r="0.9" fill="${color}"/><circle cx="9.5" cy="16" r="0.9" fill="${color}"/>`;
    case NodeType.CEO:
      return `<rect x="6" y="8" width="12" height="8" rx="3.5" stroke="${color}" stroke-width="1.8" fill="none"/><line x1="9" y1="12" x2="15" y2="12" stroke="${color}" stroke-width="1.8" stroke-linecap="round"/><circle cx="10" cy="12" r="1.2" fill="${color}"/><circle cx="14" cy="12" r="1.2" fill="${color}"/>`;
    case NodeType.CTO:
      return `<rect x="7" y="6.5" width="10" height="11" rx="1.5" stroke="${color}" stroke-width="1.8" fill="none"/><path d="M9.5 10.5h5M12 10.5v4M9.5 14.5h5" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>`;
    case NodeType.UNDERGROUND_BOX:
      return `<rect x="6.5" y="6.5" width="11" height="11" rx="1" stroke="${color}" stroke-width="1.8" fill="none"/><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="${color}" stroke-width="1.3" stroke-opacity="0.85"/>`;
    case NodeType.POLE:
      return `<circle cx="12" cy="12" r="5" stroke="${color}" stroke-width="1.8" fill="none"/><circle cx="12" cy="12" r="1.8" fill="${color}"/>`;
    case NodeType.ANTENNA:
      return `<path d="M12 18v-7M9.5 8.5a3.5 3.5 0 0 1 5 0M7.2 6.2a6.8 6.8 0 0 1 9.6 0" stroke="${color}" stroke-width="1.7" stroke-linecap="round" fill="none"/><circle cx="12" cy="11" r="1.4" fill="${color}"/>`;
  }
}

export function createNodeDivIcon(
  type: NodeType,
  isSelected: boolean,
  isCableSnapTarget = false
): L.DivIcon {
  const def = NODE_TYPE_CATALOG[type];
  const size = isSelected || isCableSnapTarget ? 38 : 32;
  const ringStroke = isCableSnapTarget
    ? '#38bdf8'
    : isSelected
    ? '#f8fafc'
    : def.color;
  const ringWidth = isSelected || isCableSnapTarget ? 2.4 : 1.5;

  const html = `
    <div style="
      width:${size}px;
      height:${size}px;
      display:flex;
      align-items:center;
      justify-content:center;
      position:relative;
      cursor:pointer;
      filter: drop-shadow(0 3px 8px rgba(0,0,0,0.65));
    ">
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="2" width="20" height="20" rx="5" fill="#0b1120" stroke="${ringStroke}" stroke-width="${ringWidth}" />
        ${getInnerGlyphSvg(type, def.color)}
      </svg>
    </div>
  `;

  return L.divIcon({
    className: 'geofiber-node-icon',
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    tooltipAnchor: [0, -size / 2],
  });
}
