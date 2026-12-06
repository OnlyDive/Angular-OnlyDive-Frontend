import { Component, DestroyRef, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap, tap } from 'rxjs';
import { MapService } from '../../service/map.service';
import { SpotService } from '../../service/spot.service';
import { Spot, SpotLookup } from '../../../interface/spot';
import { MessageComponent } from '../../../component/message/message.component';
import { NgTemplateOutlet } from '@angular/common';
import { ENTRY_TYPES, LICENCES, SITE_TYPES, WATER_TYPES, options } from '../../../model/spot-details';
import { TranslatePipe } from '../../../i18n/translate.pipe';

type AutoField = 'name' | 'siteType' | 'waterType' | 'maxDepth' | 'entryType' | 'region';

/** panel that creates a new spot, or edits one when `spot` is given */
@Component({
  selector: 'app-add-spot',
  standalone: true,
  imports: [FormsModule, MessageComponent, NgTemplateOutlet, TranslatePipe],
  templateUrl: './add-spot.component.html',
  styleUrl: './add-spot.component.css'
})
export class AddSpotComponent implements OnInit {
  @Output() onAddSpot = new EventEmitter<Spot>();
  @Output() closed = new EventEmitter<void>();

  readonly siteTypes = SITE_TYPES;
  readonly waterTypes = WATER_TYPES;
  readonly entryTypes = ENTRY_TYPES;
  readonly licences = options(LICENCES);

  spotRequest: Spot = this.empty();
  editing = false;
  spotWasSelected = false;
  /** a translation key */
  error = '';
  /** fields the user changed by hand; a lookup never overwrites them */
  touched = new Set<AutoField>();
  /** fields filled from open data, marked "auto" in the form */
  auto = new Set<AutoField>();
  lookupState: 'idle' | 'loading' | 'done' | 'failed' = 'idle';
  /** false when the chosen point is not on or next to water; such a spot cannot be saved */
  onWater: boolean | null = null;
  lookupSources: string[] = [];
  private destroyRef = inject(DestroyRef);

  constructor(private mapService: MapService, private spotService: SpotService) {}

  @Input() set spot(spot: Spot | undefined) {
    if (!spot) return;
    this.editing = true;
    this.spotRequest = { ...spot };
    this.spotWasSelected = true;
    // what the creator saved before counts as their own choice
    (['name', 'siteType', 'waterType', 'maxDepth', 'entryType'] as AutoField[])
      .filter(f => spot[f] != null && spot[f] !== '')
      .forEach(f => this.touched.add(f));
    this.mapService.showPreview({ lat: spot.latitude, lng: spot.longitude });
  }

  ngOnInit() {
    this.mapService.mapClicked$.pipe(
      tap(cords => {
        this.spotRequest.latitude = cords.lat;
        this.spotRequest.longitude = cords.lng;
        this.spotWasSelected = true;
        this.error = '';
        this.lookupState = 'loading';
        this.onWater = null;
        // what the previous place filled in is wrong for this one: clear it until the new data arrives
        this.clearAuto();
        this.mapService.showPreview(cords);
      }),
      // a newer click cancels the lookup of the previous one
      switchMap(cords => this.spotService.lookup(cords.lat, cords.lng).pipe(catchError(() => of(null)))),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(found => this.applyLookup(found));
  }

  private empty(): Spot {
    return { name: '', longitude: 0, latitude: 0, siteType: '', waterType: '', entryType: '',
             maxDepth: null, recommendedLicence: '', description: '', region: null };
  }

  private applyLookup(found: SpotLookup | null) {
    if (!found) {
      this.lookupState = 'failed';
      return;
    }
    this.lookupState = 'done';
    this.lookupSources = found.sources;
    this.onWater = found.onWater;
    this.fill('region', found.region);
    this.fill('name', found.suggestedName);
    this.fill('siteType', found.siteType);
    this.fill('waterType', found.waterType);
    this.fill('maxDepth', found.maxDepth);
    // most Polish sites are dived from the shore; the sea mostly from a boat
    this.fill('entryType', !found.siteType ? null : found.siteType === 'SEA' ? 'BOAT' : 'SHORE');
  }

  /** empties the fields that were filled from open data; values the user typed or picked stay */
  private clearAuto() {
    this.auto.forEach(field =>
      (this.spotRequest as any)[field] = field === 'maxDepth' || field === 'region' ? null : '');
    this.auto.clear();
    this.lookupSources = [];
  }

  private fill(field: AutoField, value: string | number | null) {
    if (this.touched.has(field)) return;
    (this.spotRequest as any)[field] = value ?? (field === 'maxDepth' || field === 'region' ? null : '');
    if (value != null && value !== '') this.auto.add(field);
    else this.auto.delete(field);
  }

  /** the user typed or picked a value: keep it */
  edited(field: AutoField) {
    this.touched.add(field);
    this.auto.delete(field);
  }

  onSubmit() {
    if (!this.spotRequest.name.trim()) {
      this.error = 'form.errName';
      return;
    }
    if (!this.spotWasSelected) {
      this.error = 'form.errLocation';
      return;
    }
    if (this.lookupState === 'loading') {
      this.error = 'form.errWait';
      return;
    }
    if (this.onWater === false) {
      this.error = 'form.errWater';
      return;
    }
    const depth = this.spotRequest.maxDepth;
    if (depth != null && (depth < 0 || depth > 400)) {
      this.error = 'form.errDepth';
      return;
    }
    this.onAddSpot.emit({ ...this.spotRequest, name: this.spotRequest.name.trim() });
  }
}
