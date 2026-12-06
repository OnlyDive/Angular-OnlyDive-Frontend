import { Injectable } from '@angular/core';
import { LatLng } from '../../model/lat-lng';

@Injectable({
  providedIn: 'root'
})
export class GeocodingService {

  /** opens the point in Google Maps in a new tab (a plain link: no API key needed), for directions */
  openInGoogleMaps(cords: LatLng) {
    window.open(`https://www.google.com/maps?q=${cords.lat},${cords.lng}`, '_blank', 'noopener');
  }
}
