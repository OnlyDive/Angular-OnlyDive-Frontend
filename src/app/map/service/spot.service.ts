import { Injectable } from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Spot, SpotLookup, WaterTemperature} from "../../interface/spot";
import {httpOptionsForJSON} from "../../model/httpOptions";

@Injectable({
  providedIn: 'root'
})
export class SpotService {
  private apiUrl: string = 'http://localhost:8080/api/v1/spot';

  constructor(private http: HttpClient) {}

  /** the fields the backend accepts when a spot is created or edited */
  private toDto(spot: Spot) {
    return {
      name: spot.name,
      longitude: spot.longitude,
      latitude: spot.latitude,
      siteType: spot.siteType || null,
      waterType: spot.waterType || null,
      entryType: spot.entryType || null,
      maxDepth: spot.maxDepth ?? null,
      recommendedLicence: spot.recommendedLicence || null,
      description: spot.description?.trim() || null,
      region: spot.region || null
    };
  }

  createSpot(spot: Spot){
    return this.http.post<Spot>(this.apiUrl + '/create', this.toDto(spot), httpOptionsForJSON);
  }

  updateSpot(spot: Spot){
    return this.http.put<Spot>(this.apiUrl + `/update/${spot.uuid}`, this.toDto(spot), httpOptionsForJSON);
  }

  /** suggested details for a point on the map */
  lookup(lat: number, lng: number){
    return this.http.get<SpotLookup>(this.apiUrl + '/lookup', { params: { lat, lng } });
  }

  waterTemperature(spotId: string){
    return this.http.get<WaterTemperature>(this.apiUrl + `/water-temperature/${spotId}`);
  }

  getAllSpots(){
    return this.http.get<Spot[]>(this.apiUrl + '/get/all',httpOptionsForJSON);
  }

  getSpot(spotId: string){
    return this.http.get<Spot>(this.apiUrl + `/get/${spotId}`,httpOptionsForJSON);
  }

  deleteSpot(spotId: string){
    return this.http.delete<string>(this.apiUrl + `/delete/${spotId}`, )
  }

}
