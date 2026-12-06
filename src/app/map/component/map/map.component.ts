import { AfterViewInit, Component, DestroyRef, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { I18nService } from '../../../i18n/i18n.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { MapService } from '../../service/map.service';
import { UiService } from '../../service/ui.service';
import { SpotService } from '../../service/spot.service';
import { MapSpotEnum } from '../../../model/MapSpotEnum';
import { Spot } from '../../../interface/spot';
import { AddSpotComponent } from '../add-spot/add-spot.component';
import { ViewSpotComponent } from '../view-spot/view-spot.component';
import { AuthService } from '../../../auth/service/auth.service';

@Component({
  selector: 'app-map',
  standalone: true,
  imports: [AddSpotComponent, ViewSpotComponent, RouterLink, TranslatePipe],
  templateUrl: './map.component.html',
  styleUrl: './map.component.css'
})
export class MapComponent implements OnInit, AfterViewInit {
  protected i18n = inject(I18nService);
  @ViewChild('mapElement') mapElement!: ElementRef<HTMLElement>;

  menuSpotMode = MapSpotEnum.DEFAULT;
  selectedSpot?: Spot;
  spotCount = 0;
  isLoggedIn = false;

  protected readonly MapSpotEnum = MapSpotEnum;
  private destroyRef = inject(DestroyRef);

  constructor(private mapService: MapService,
              private uiService: UiService,
              private spotService: SpotService,
              private authService: AuthService,
              private router: Router) {}

  ngOnInit(): void {
    this.isLoggedIn = this.authService.isLoggedIn();
    this.uiService.onToggle()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(mode => {
        this.menuSpotMode = mode;
        if (mode !== MapSpotEnum.VIEW) this.mapService.highlightSpot(undefined);
        if (!this.isPlacing(mode)) this.mapService.clearPreview();
      });
    this.mapService.spotClicked$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(uuid => {
        // while a spot is being added or edited, clicks outside its panel must not close it
        if (!this.isPlacing(this.menuSpotMode)) this.onSelectedSpot(uuid);
      });
    // a click on the map outside the spot panel closes it (when adding or editing, the click places the spot)
    this.mapService.mapClicked$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.menuSpotMode === MapSpotEnum.VIEW) this.uiService.toggleMenuMode(MapSpotEnum.DEFAULT);
      });
  }

  async ngAfterViewInit() {
    await this.mapService.initMap(this.mapElement.nativeElement);
    if (!this.isLoggedIn) return;
    this.spotService.getAllSpots().subscribe(spots => {
      this.spotCount = spots.length;
      spots.forEach(spot => this.mapService.addSpot(spot));
    });
  }

  /** modes in which a map click chooses the spot's position */
  private isPlacing(mode: MapSpotEnum) {
    return mode === MapSpotEnum.CREATE || mode === MapSpotEnum.EDIT;
  }

  toggleMenuMode(mode: MapSpotEnum) {
    // adding a spot needs an account; without one the request was rejected silently
    if (mode === MapSpotEnum.CREATE && !this.authService.isLoggedIn()) {
      this.router.navigate(['/logIn']);
      return;
    }
    this.uiService.toggleMenuMode(mode);
  }

  createSpot(spot: Spot) {
    this.spotService.createSpot(spot).subscribe({
      next: created => {
        this.mapService.addSpot(created).then(() => this.onSelectedSpot(created.uuid!));
        this.spotCount++;
      },
      error: e => this.onSaveError(e)
    });
  }

  updateSpot(spot: Spot) {
    this.spotService.updateSpot(spot).subscribe({
      // addSpot replaces the old marker, so a moved spot shows at its new place
      next: updated => this.mapService.addSpot(updated).then(() => this.onSelectedSpot(updated.uuid!)),
      error: e => this.onSaveError(e)
    });
  }

  /** leaving the edit panel goes back to the spot */
  cancelEdit() {
    if (this.selectedSpot?.uuid) this.onSelectedSpot(this.selectedSpot.uuid);
    else this.uiService.toggleMenuMode(MapSpotEnum.DEFAULT);
  }

  private onSaveError(e: any) {
    console.log(e);
    if (e.status === 401) this.router.navigate(['/logIn']);
    else alert(this.i18n.t(e.status === 403 ? 'map.onlyCreator' : 'map.saveFailed'));
  }

  onSelectedSpot(uuid: string) {
    this.spotService.getSpot(uuid).subscribe(spot => {
      this.selectedSpot = spot;
      this.uiService.toggleMenuMode(MapSpotEnum.VIEW);
      this.mapService.highlightSpot(uuid);
    });
  }

  removeSpot(spot: Spot) {
    this.mapService.removeSpot(spot);
    this.spotCount = Math.max(0, this.spotCount - 1);
    this.uiService.toggleMenuMode(MapSpotEnum.DEFAULT);
  }
}
