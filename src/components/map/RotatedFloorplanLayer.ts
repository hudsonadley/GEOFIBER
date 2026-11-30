import L from 'leaflet';
import { FloorplanOverlay } from '../../types/network';
import { metersToLatDelta, metersToLngDelta } from '../../utils/geo';

export class RotatedFloorplanLayer extends L.Layer {
  private floorplan: FloorplanOverlay;
  private img: HTMLImageElement | null = null;
  private draggableCalibration = false;
  private onPositionChange?: (lat: number, lng: number) => void;

  private isDragging = false;
  private dragStartClientX = 0;
  private dragStartClientY = 0;
  private dragStartCenterPoint: L.Point | null = null;

  constructor(
    floorplan: FloorplanOverlay,
    options?: {
      draggableCalibration?: boolean;
      onPositionChange?: (lat: number, lng: number) => void;
    }
  ) {
    super();
    this.floorplan = floorplan;
    this.draggableCalibration = options?.draggableCalibration ?? false;
    this.onPositionChange = options?.onPositionChange;
  }

  onAdd(map: L.Map): this {
    this._map = map;
    const pane = map.getPane('overlayPane');
    if (!pane) return this;

    const img = document.createElement('img');
    img.src = this.floorplan.imageDataUrl;
    img.alt = this.floorplan.name;
    img.draggable = false;
    img.style.position = 'absolute';
    img.style.top = '0';
    img.style.left = '0';
    img.style.transformOrigin = 'center center';
    img.style.maxWidth = 'none';
    img.style.userSelect = 'none';
    img.style.webkitUserSelect = 'none';

    img.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);

    this.img = img;
    pane.appendChild(img);

    map.on('viewreset zoom move zoomend moveend', this.updateTransform, this);
    this.updateTransform();
    return this;
  }

  onRemove(map: L.Map): this {
    map.off('viewreset zoom move zoomend moveend', this.updateTransform, this);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
    if (this.img) {
      this.img.removeEventListener('mousedown', this.handleMouseDown);
      this.img.remove();
      this.img = null;
    }
    return this;
  }

  updateFloorplan(
    floorplan: FloorplanOverlay,
    draggableCalibration: boolean
  ): void {
    const srcChanged = this.floorplan.imageDataUrl !== floorplan.imageDataUrl;
    this.floorplan = floorplan;
    this.draggableCalibration = draggableCalibration;
    if (this.img && srcChanged) {
      this.img.src = floorplan.imageDataUrl;
    }
    this.updateTransform();
  }

  private handleMouseDown = (e: MouseEvent): void => {
    if (!this.draggableCalibration || !this._map) return;
    e.preventDefault();
    e.stopPropagation();
    this._map.dragging.disable();
    this.isDragging = true;
    this.dragStartClientX = e.clientX;
    this.dragStartClientY = e.clientY;
    this.dragStartCenterPoint = this._map.latLngToLayerPoint([
      this.floorplan.centerLat,
      this.floorplan.centerLng,
    ]);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (!this.isDragging || !this._map || !this.dragStartCenterPoint) return;
    const dx = e.clientX - this.dragStartClientX;
    const dy = e.clientY - this.dragStartClientY;
    const nextPoint = L.point(
      this.dragStartCenterPoint.x + dx,
      this.dragStartCenterPoint.y + dy
    );
    const nextLatLng = this._map.layerPointToLatLng(nextPoint);
    this.floorplan = {
      ...this.floorplan,
      centerLat: nextLatLng.lat,
      centerLng: nextLatLng.lng,
    };
    this.updateTransform();
  };

  private handleMouseUp = (): void => {
    if (!this.isDragging || !this._map) return;
    this.isDragging = false;
    this._map.dragging.enable();
    if (this.onPositionChange) {
      this.onPositionChange(
        Number(this.floorplan.centerLat.toFixed(6)),
        Number(this.floorplan.centerLng.toFixed(6))
      );
    }
  };

  private updateTransform = (): void => {
    if (!this.img || !this._map) return;

    const fp = this.floorplan;
    const halfW = (fp.baseWidthMeters * fp.scale) / 2;
    const halfH = (fp.baseHeightMeters * fp.scale) / 2;

    const dLat = metersToLatDelta(halfH);
    const dLng = metersToLngDelta(halfW, fp.centerLat);

    const topLeft = this._map.latLngToLayerPoint([
      fp.centerLat + dLat,
      fp.centerLng - dLng,
    ]);
    const bottomRight = this._map.latLngToLayerPoint([
      fp.centerLat - dLat,
      fp.centerLng + dLng,
    ]);
    const centerPt = this._map.latLngToLayerPoint([fp.centerLat, fp.centerLng]);

    const pixelWidth = Math.max(10, Math.abs(bottomRight.x - topLeft.x));
    const pixelHeight = Math.max(10, Math.abs(bottomRight.y - topLeft.y));

    const left = centerPt.x - pixelWidth / 2;
    const top = centerPt.y - pixelHeight / 2;

    this.img.style.width = `${pixelWidth}px`;
    this.img.style.height = `${pixelHeight}px`;
    this.img.style.opacity = String(fp.opacity);
    this.img.style.pointerEvents = this.draggableCalibration ? 'auto' : 'none';
    this.img.style.cursor = this.draggableCalibration ? 'move' : 'default';
    this.img.style.outline = this.draggableCalibration
      ? '2px dashed #38bdf8'
      : 'none';
    this.img.style.transform = `translate3d(${left}px, ${top}px, 0) rotate(${fp.rotationDeg}deg)`;
  };
}
