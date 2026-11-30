import { GeoLayerFormat } from '../types/network';

export interface ParsedGeoResult {
  format: GeoLayerFormat;
  geojson: GeoJSON.FeatureCollection;
  featureCount: number;
}

function parseKmlCoordinates(coordText: string): number[][] {
  return coordText
    .trim()
    .split(/\s+/)
    .map((tuple) => {
      const parts = tuple.split(',').map((n) => Number(n.trim()));
      if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
        return parts.length >= 3 && Number.isFinite(parts[2])
          ? [parts[0], parts[1], parts[2]]
          : [parts[0], parts[1]];
      }
      return null;
    })
    .filter((c): c is number[] => c !== null);
}

function getDirectText(parent: Element, tagName: string): string {
  const el = parent.getElementsByTagName(tagName)[0];
  return el?.textContent?.trim() ?? '';
}

function extractGeometryFromElement(el: Element): GeoJSON.Geometry | null {
  const tag = el.localName || el.tagName;

  if (tag === 'Point') {
    const coordsText = getDirectText(el, 'coordinates');
    const coords = parseKmlCoordinates(coordsText);
    if (coords.length === 0) return null;
    return { type: 'Point', coordinates: coords[0] };
  }

  if (tag === 'LineString') {
    const coordsText = getDirectText(el, 'coordinates');
    const coords = parseKmlCoordinates(coordsText);
    if (coords.length < 2) return null;
    return { type: 'LineString', coordinates: coords };
  }

  if (tag === 'Polygon') {
    const rings: number[][][] = [];
    const outer = el.getElementsByTagName('outerBoundaryIs')[0];
    if (outer) {
      const coords = parseKmlCoordinates(getDirectText(outer, 'coordinates'));
      if (coords.length >= 3) rings.push(coords);
    }
    const inners = Array.from(el.getElementsByTagName('innerBoundaryIs'));
    for (const inner of inners) {
      const coords = parseKmlCoordinates(getDirectText(inner, 'coordinates'));
      if (coords.length >= 3) rings.push(coords);
    }
    if (rings.length === 0) return null;
    return { type: 'Polygon', coordinates: rings };
  }

  if (tag === 'MultiGeometry') {
    const geometries: GeoJSON.Geometry[] = [];
    for (const child of Array.from(el.children)) {
      const geom = extractGeometryFromElement(child);
      if (geom) geometries.push(geom);
    }
    if (geometries.length === 0) return null;
    return { type: 'GeometryCollection', geometries };
  }

  return null;
}

export function parseKmlString(kmlText: string): GeoJSON.FeatureCollection {
  const parser = new DOMParser();
  const doc = parser.parseFromString(kmlText, 'text/xml');
  const parserError = doc.getElementsByTagName('parsererror')[0];
  if (parserError) {
    throw new Error('Arquivo KML inválido ou malformado.');
  }

  const placemarks = Array.from(doc.getElementsByTagName('Placemark'));
  const features: GeoJSON.Feature[] = [];

  for (const pm of placemarks) {
    const name = getDirectText(pm, 'name');
    const description = getDirectText(pm, 'description');

    const geometryCandidates = ['Point', 'LineString', 'Polygon', 'MultiGeometry'];
    let geometry: GeoJSON.Geometry | null = null;

    for (const child of Array.from(pm.children)) {
      const childName = child.localName || child.tagName;
      if (geometryCandidates.includes(childName)) {
        geometry = extractGeometryFromElement(child);
        if (geometry) break;
      }
    }

    if (geometry) {
      features.push({
        type: 'Feature',
        properties: {
          name: name || undefined,
          description: description || undefined,
        },
        geometry,
      });
    }
  }

  if (features.length === 0) {
    throw new Error('Nenhuma geometria válida encontrada no arquivo KML.');
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}

export function parseGeoJsonString(rawText: string): GeoJSON.FeatureCollection {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Arquivo GeoJSON inválido.');
  }

  if (parsed.type === 'FeatureCollection' && Array.isArray(parsed.features)) {
    return parsed as GeoJSON.FeatureCollection;
  }

  if (parsed.type === 'Feature' && parsed.geometry) {
    return {
      type: 'FeatureCollection',
      features: [parsed as GeoJSON.Feature],
    };
  }

  if (
    parsed.type &&
    ['Point', 'MultiPoint', 'LineString', 'MultiLineString', 'Polygon', 'MultiPolygon', 'GeometryCollection'].includes(
      parsed.type
    )
  ) {
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: parsed as GeoJSON.Geometry,
        },
      ],
    };
  }

  throw new Error('Estrutura GeoJSON não reconhecida.');
}

export async function parseGeoFile(file: File): Promise<ParsedGeoResult> {
  const text = await file.text();
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.kml') || text.trim().startsWith('<')) {
    const geojson = parseKmlString(text);
    return {
      format: 'KML',
      geojson,
      featureCount: geojson.features.length,
    };
  }

  const geojson = parseGeoJsonString(text);
  return {
    format: 'GEOJSON',
    geojson,
    featureCount: geojson.features.length,
  };
}
