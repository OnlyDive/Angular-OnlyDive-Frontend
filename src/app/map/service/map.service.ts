import { Injectable, NgZone } from '@angular/core';
import { Subject } from 'rxjs';
import * as L from 'leaflet';
import { Spot } from '../../interface/spot';
import { LatLng } from '../../model/lat-lng';
import { VECTOR_ATTRIBUTION, loadDiveStyle } from '../theme/dive-map-style';

/**
 * Fallback when the vector map cannot be shown (style server down or no WebGL):
 * OpenStreetMap's own picture tiles (free, no API key, moderate traffic only).
 */
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

type PinState = 'normal' | 'selected' | 'preview';

/**
 * Owns the map (Leaflet), the spot markers and the "click on the map" events.
 * Markers are kept by spot uuid, so a spot can be removed or highlighted reliably.
 */
@Injectable({
  providedIn: 'root'
})
export class MapService {
  private map?: L.Map;
  private markers = new Map<string, L.Marker>();
  private previewMarker?: L.Marker;
  private selectedUuid?: string;

  private cordsSubject = new Subject<LatLng>();
  private spotClickedSubject = new Subject<string>();

  /** emits the coordinates of every click on the map */
  readonly mapClicked$ = this.cordsSubject.asObservable();
  /** emits the uuid of a clicked spot marker */
  readonly spotClicked$ = this.spotClickedSubject.asObservable();

  constructor(private zone: NgZone) {}

  async initMap(element: HTMLElement) {
    this.map?.remove();
    this.markers.clear();
    this.previewMarker = undefined;
    this.selectedUuid = undefined;
    // Leaflet's own listeners would run change detection on every mouse move; keep them outside Angular
    this.map = this.zone.runOutsideAngular(() => {
      const map = L.map(element, {
        center: [52.1, 19.4],
        zoom: 7,
        minZoom: 4,
        maxZoom: 19,
        zoomControl: false,
        attributionControl: true
      });
      // zoom buttons on the left, so they never sit under the "Add spot" button or the spot panel
      L.control.zoom({ position: 'bottomleft' }).addTo(map);
      map.attributionControl.setPrefix(false);
      return map;
    });
    const map = this.map;
    // not awaited: pins can be placed while the base map is still loading
    this.zone.runOutsideAngular(() => this.addBaseMap(map));
    this.map.on('click', (e: L.LeafletMouseEvent) => {
      const cords = { lat: e.latlng.lat, lng: e.latlng.lng };
      this.zone.run(() => this.cordsSubject.next(cords));
    });
  }

  /**
   * the styled vector map (colours and layers: map/theme/map-theme.ts); the libraries are
   * loaded only here, so they do not slow down the other pages
   */
  private async addBaseMap(map: L.Map) {
    try {
      const [style, { maplibreGL }] = await Promise.all([
        loadDiveStyle(),
        import('@maplibre/maplibre-gl-leaflet')
      ]);
      if (this.map !== map) return;
      maplibreGL({ style, attributionControl: false }).addTo(map);
      map.attributionControl.addAttribution(VECTOR_ATTRIBUTION);
    } catch (e) {
      console.warn('Vector map unavailable, using picture tiles', e);
      if (this.map === map) L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map);
    }
  }

  /** a teardrop pin drawn in SVG; the state changes its colour and size (see .od-pin in styles.css) */
  private icon(state: PinState) {
    const size = state === 'normal' ? 32 : 42;
    return L.divIcon({
      className: `od-pin od-pin-${state}`,
      html: `<svg viewBox="0 0 32 42" aria-hidden="true">
               <path class="od-pin-body" d="M16 1C7.7 1 1 7.6 1 15.8 1 27 16 41 16 41s15-14 15-25.2C31 7.6 24.3 1 16 1Z"/>
               <circle class="od-pin-dot" cx="16" cy="15.5" r="5.5"/>
             </svg>`,
      iconSize: [size, size * 42 / 32],
      iconAnchor: [size / 2, size * 42 / 32]
    });
  }

  async addSpot(spot: Spot) {
    if (!this.map || !spot.uuid) return;
    this.markers.get(spot.uuid)?.remove();
    const marker = L.marker([spot.latitude, spot.longitude], {
      icon: this.icon(spot.uuid === this.selectedUuid ? 'selected' : 'normal'),
      title: spot.name,
      alt: spot.name,
      riseOnHover: true
    }).addTo(this.map);
    marker.on('click', e => {
      // the click must not also reach the map (that would close the panel again)
      L.DomEvent.stopPropagation(e);
      this.zone.run(() => this.spotClickedSubject.next(spot.uuid!));
    });
    this.markers.set(spot.uuid, marker);
  }

  removeSpot(spot: Spot) {
    if (!spot.uuid) return;
    this.markers.get(spot.uuid)?.remove();
    this.markers.delete(spot.uuid);
  }

  /** enlarges and colours the marker of the open spot, and moves the map to it */
  async highlightSpot(uuid?: string) {
    if (this.selectedUuid) this.markers.get(this.selectedUuid)?.setIcon(this.icon('normal')).setZIndexOffset(0);
    this.selectedUuid = uuid;
    const marker = uuid ? this.markers.get(uuid) : undefined;
    if (!marker || !this.map) return;
    marker.setIcon(this.icon('selected')).setZIndexOffset(1000);
    // wait a frame, so the spot panel is on screen and its size is known
    requestAnimationFrame(() => this.panIntoFreeArea(marker.getLatLng()));
  }

  /**
   * centres the point in the part of the map that the spot panel does not cover
   * (the panel takes the right side on wide screens, the bottom on phones)
   */
  private panIntoFreeArea(target: L.LatLng) {
    const map = this.map!;
    const size = map.getSize();
    const panel = document.querySelector('.panel') as HTMLElement | null;
    const offset = L.point(0, 0);
    if (panel) {
      if (size.x > 600) offset.x = (panel.offsetWidth + 16) / 2;
      else offset.y = Math.min(panel.offsetHeight, size.y * 0.7) / 2;
    }
    const point = map.latLngToContainerPoint(target).add(offset);
    const centre = size.divideBy(2);
    if (point.distanceTo(centre) > 40) map.panBy(point.subtract(centre), { animate: true });
  }

  /** shows where a new spot will be placed */
  async showPreview(cords: LatLng) {
    if (!this.map) return;
    if (!this.previewMarker) {
      this.previewMarker = L.marker([cords.lat, cords.lng], {
        icon: this.icon('preview'),
        interactive: false,
        zIndexOffset: 2000
      });
    }
    this.previewMarker.setLatLng([cords.lat, cords.lng]).addTo(this.map);
    // a spot edited from far away: bring its pin into view
    if (!this.map.getBounds().pad(-0.1).contains([cords.lat, cords.lng]))
      requestAnimationFrame(() => this.panIntoFreeArea(L.latLng(cords.lat, cords.lng)));
  }

  clearPreview() {
    this.previewMarker?.remove();
  }
}
