import { Component, OnInit, inject } from '@angular/core';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { I18nService } from '../../i18n/i18n.service';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MomentModule } from 'ngx-moment';
import moment from 'moment';
import { UserResponse } from '../../interface/UserResponse';
import { Spot } from '../../interface/spot';
import { UsersService } from '../service/users.service';
import { SpotService } from '../../map/service/spot.service';
import { AuthService } from '../../auth/service/auth.service';
import { MessageComponent } from '../../component/message/message.component';
import { MessageInfo } from '../../component/message/MessageInfo';
import { LICENCES } from '../../model/spot-details';
import { switchMap } from 'rxjs';
import { AvatarComponent } from '../../component/avatar/avatar.component';
import { PhotoComponent } from '../../map/component/photo/photo.component';
import { ImageService } from '../../map/service/image.service';
import { ErrorsService } from '../../error/errors.service';

/** display names for the licence codes the backend sends */
@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [FormsModule, RouterLink, MomentModule, MessageComponent, TranslatePipe, AvatarComponent, PhotoComponent],
  templateUrl: './user-profile.component.html',
  styleUrl: './user-profile.component.css'
})
export class UserProfileComponent implements OnInit {
  protected i18n = inject(I18nService);
  username = '';
  user?: UserResponse;
  notFound = false;
  spots: Spot[] = [];
  isOwnProfile = false;

  licences: string[] = [];

  /** editing name, bio and licence */
  editing = false;
  saving = false;
  form = { firstName: '', lastName: '', bio: '', licence: '' };
  profileMessage: MessageInfo = MessageComponent.success();

  /** which photo is being uploaded */
  uploading: 'avatar' | 'cover' | null = null;
  photoMessage: MessageInfo = MessageComponent.success();

  constructor(private route: ActivatedRoute,
              private usersService: UsersService,
              private spotService: SpotService,
              private authService: AuthService,
              private imageService: ImageService,
              private errorsService: ErrorsService) {}

  ngOnInit(): void {
    // the same component is reused when going from one profile to another
    this.route.paramMap.subscribe(params => this.load(params.get('username') || ''));
  }

  private load(username: string) {
    this.username = username;
    this.user = undefined;
    this.notFound = false;
    this.spots = [];
    this.editing = false;
    this.profileMessage = MessageComponent.success();
    this.photoMessage = MessageComponent.success();
    this.isOwnProfile = this.authService.isLoggedIn() && this.authService.getJWT().user === username;

    this.usersService.fetchUser(username).subscribe({
      next: user => this.user = user,
      error: () => this.notFound = true
    });
    this.spotService.getAllSpots().subscribe({
      next: spots => this.spots = spots.filter(s => s.creatorUsername === username),
      error: () => {}
    });
    if (this.isOwnProfile)
      this.usersService.getLicences().subscribe(l => this.licences = l);
  }

  get initials() {
    if (!this.user) return '';
    return ((this.user.firstName?.charAt(0) ?? '') + (this.user.lastName?.charAt(0) ?? '')).toUpperCase();
  }

  prettyLicence(licence?: string | null) {
    if (!licence) return '';
    return LICENCES[licence]
      ?? licence.split('_').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ');
  }

  parseDate(date: string) {
    return moment(date, 'YYYY-MM-DD HH:mm:ss');
  }

  startEdit() {
    if (!this.user) return;
    this.form = {
      firstName: this.user.firstName,
      lastName: this.user.lastName,
      bio: this.user.bio ?? '',
      licence: this.user.licence ?? ''
    };
    this.profileMessage = MessageComponent.success();
    this.editing = true;
  }

  saveProfile() {
    if (!this.form.firstName.trim() || !this.form.lastName.trim()) {
      this.profileMessage = MessageComponent.error(this.i18n.t('profile.errName'));
      return;
    }
    this.saving = true;
    this.usersService.updateMe(this.form).subscribe({
      next: user => {
        this.user = user;
        this.saving = false;
        this.editing = false;
        this.profileMessage = MessageComponent.success(this.i18n.t('profile.saved'));
      },
      error: e => {
        this.saving = false;
        this.profileMessage = MessageComponent.error(this.errorsService.getResponseErrors(e)[1].text);
      }
    });
  }

  /** uploads the picked photo (cropped to the right shape) and sets it as the profile or cover photo */
  pickPhoto(kind: 'avatar' | 'cover', input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.photoMessage = MessageComponent.error(this.i18n.t('profile.notImage'));
      return;
    }
    this.uploading = kind;
    this.photoMessage = MessageComponent.success();
    this.imageService.upload(file, kind).pipe(
      switchMap(image => this.usersService.setPhoto(kind, image.uuid))
    ).subscribe({
      next: user => this.onPhotoSaved(user),
      error: e => this.onPhotoFailed(e)
    });
  }

  removePhoto(kind: 'avatar' | 'cover') {
    this.uploading = kind;
    this.usersService.setPhoto(kind, null).subscribe({
      next: user => this.onPhotoSaved(user),
      error: e => this.onPhotoFailed(e)
    });
  }

  private onPhotoSaved(user: UserResponse) {
    this.uploading = null;
    this.user = { ...this.user!, avatarUuid: user.avatarUuid, coverUuid: user.coverUuid };
  }

  private onPhotoFailed(e: any) {
    this.uploading = null;
    this.photoMessage = MessageComponent.error(this.errorsService.getResponseErrors(e)[1].text);
  }
}
