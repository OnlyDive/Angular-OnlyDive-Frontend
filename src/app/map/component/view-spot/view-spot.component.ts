import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MomentModule } from 'ngx-moment';
import moment from 'moment';
import { DiverTemperature, Spot, WaterTemperature } from '../../../interface/spot';
import { LICENCES } from '../../../model/spot-details';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { I18nService } from '../../../i18n/i18n.service';
import { SpotComment } from '../../../interface/SpotComment';
import { CommentService } from '../../service/comment.service';
import { SpotService } from '../../service/spot.service';
import { AuthService } from '../../../auth/service/auth.service';
import { GeocodingService } from '../../service/geocoding.service';
import { ViewCommentsComponent } from '../view-comments/view-comments.component';
import { AddCommentComponent } from '../add-comment/add-comment.component';
import { PhotoComponent } from '../photo/photo.component';
import { LightboxService } from '../../../component/lightbox/lightbox.service';

@Component({
  selector: 'app-view-spot',
  standalone: true,
  imports: [MomentModule, ViewCommentsComponent, AddCommentComponent, RouterLink, PhotoComponent, TranslatePipe],
  templateUrl: './view-spot.component.html',
  styleUrl: './view-spot.component.css'
})
export class ViewSpotComponent {
  @Output() ondeleteSpotEmitter = new EventEmitter<Spot>();
  @Output() closed = new EventEmitter<void>();
  @Output() edit = new EventEmitter<void>();

  readonly licences = LICENCES;

  spot!: Spot;
  spotComments: SpotComment[] = [];
  pageNumber = 0;
  isAddComment = false;
  isMoreCommentToLoad = true;
  loadingComments = false;
  isUserPermittedToDelete = false;
  confirmDelete = false;
  temperature?: WaterTemperature;
  loadingTemperature = false;

  constructor(private commentService: CommentService,
              private spotService: SpotService,
              private authService: AuthService,
              private geocodingService: GeocodingService,
              private lightbox: LightboxService,
              private i18n: I18nService) {}

  /** 4.5 -> "4,5" in Polish */
  degrees(value: number, digits: number) {
    return value.toLocaleString(this.i18n.lang(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }

  backend(message: string) {
    return this.i18n.backend(message);
  }

  /** every photo from the comments loaded so far, newest first */
  get photos(): string[] {
    return this.spotComments.flatMap(c => (c.images ?? []).map(i => i.uuid));
  }

  openPhoto(index: number) {
    this.lightbox.open(this.photos, index);
  }

  @Input() set onSelectedSpot(spot: Spot) {
    this.spot = spot;
    this.spotComments = [];
    this.isAddComment = false;
    this.confirmDelete = false;
    this.isMoreCommentToLoad = (spot.commentCount ?? 0) > 0;
    this.pageNumber = 0;
    this.temperature = undefined;
    this.isUserPermittedToDelete = this.authService.isLoggedIn()
      && spot.creatorUsername === this.authService.getJWT().user;
    // the region comes from OpenStreetMap when the spot is saved; older spots fall back to Google
    this.loadTemperature();
    if (this.isMoreCommentToLoad) this.loadComments();
  }

  /** latest measured water temperature near the spot (IMGW for lakes and rivers, Open-Meteo for the sea) */
  loadTemperature() {
    const spotUuid = this.spot.uuid!;
    this.loadingTemperature = true;
    this.spotService.waterTemperature(spotUuid).subscribe({
      next: t => {
        if (spotUuid !== this.spot.uuid) return;
        this.temperature = t;
        this.loadingTemperature = false;
      },
      error: () => this.loadingTemperature = false
    });
  }

  /** "2026-12-05 06:00:00" -> "5 Dec, 06:00" */
  measuredAt(date: string) {
    return moment(date, ['YYYY-MM-DD HH:mm:ss', 'YYYY-MM-DD HH:mm']).format('D MMM, HH:mm');
  }

  /** recent diver readings: the surface one first, then the one at depth */
  reports() {
    return [this.temperature?.reportedSurface, this.temperature?.reportedDepth].filter(r => !!r) as DiverTemperature[];
  }

  /** the backend sends "yyyy-MM-dd HH:mm:ss" in the server's local time */
  reportedAt(date: string) {
    return moment(date, 'YYYY-MM-DD HH:mm:ss');
  }

  /** the backend sends "yyyy-MM-dd HH:mm:ss" in the server's local time */
  parseDate(date: string) {
    return moment(date, 'YYYY-MM-DD HH:mm:ss');
  }

  loadComments() {
    this.loadingComments = true;
    this.commentService.getCommentsForSpotByPage(this.pageNumber, this.spot).subscribe({
      next: comments => {
        const known = new Set(this.spotComments.map(c => c.uuid));
        this.spotComments.push(...comments.filter(c => !known.has(c.uuid)));
        this.pageNumber++;
        this.isMoreCommentToLoad = comments.length > 0 && this.spotComments.length < (this.spot.commentCount ?? 0);
        this.loadingComments = false;
      },
      error: () => this.loadingComments = false
    });
  }

  toggleCommentAdd() {
    this.isAddComment = !this.isAddComment;
  }

  onCommentCreated(created: SpotComment) {
    this.spotComments.unshift(created);
    this.spot.commentCount = (this.spot.commentCount ?? 0) + 1;
    this.isAddComment = false;
  }

  deleteSpot() {
    this.spotService.deleteSpot(this.spot.uuid!).subscribe(
      () => this.ondeleteSpotEmitter.emit(this.spot)
    );
  }

  onDeletedComment(comment: SpotComment) {
    this.spotComments = this.spotComments.filter(c => c.uuid !== comment.uuid);
    this.spot.commentCount = Math.max(0, (this.spot.commentCount ?? 1) - 1);
  }

  openInGoogleMaps() {
    this.geocodingService.openInGoogleMaps({ lat: this.spot.latitude, lng: this.spot.longitude });
  }

}
