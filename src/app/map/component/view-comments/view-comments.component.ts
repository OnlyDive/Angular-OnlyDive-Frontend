import { AvatarComponent } from '../../../component/avatar/avatar.component';
import { Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { I18nService } from '../../../i18n/i18n.service';
import { RouterLink } from '@angular/router';
import { MomentModule } from 'ngx-moment';
import moment from 'moment';
import { SpotComment } from '../../../interface/SpotComment';
import { CommentService } from '../../service/comment.service';
import { AuthService } from '../../../auth/service/auth.service';
import { LightboxService } from '../../../component/lightbox/lightbox.service';
import { PhotoComponent } from '../photo/photo.component';

@Component({
  selector: 'app-view-comments',
  standalone: true,
  imports: [AvatarComponent, MomentModule, RouterLink, PhotoComponent, TranslatePipe],
  templateUrl: './view-comments.component.html',
  styleUrl: './view-comments.component.css'
})
export class ViewCommentsComponent implements OnInit {
  protected i18n = inject(I18nService);
  @Output() deleteEmitter = new EventEmitter<SpotComment>();
  @Input() comment!: SpotComment;
  isUserPermittedToDelete = false;

  constructor(private commentService: CommentService,
              private authService: AuthService,
              private lightbox: LightboxService) {}

  ngOnInit() {
    // the backend checks this again; here it only decides whether to show the button
    this.isUserPermittedToDelete = this.authService.isLoggedIn()
      && this.comment.username === this.authService.getJWT().user;
  }

  openPhoto(index: number) {
    this.lightbox.open((this.comment.images ?? []).map(i => i.uuid), index);
  }

  parseDate(date: string) {
    return moment(date, 'YYYY-MM-DD HH:mm:ss');
  }

  deleteComment() {
    if (!confirm(this.i18n.t('comment.confirmDelete'))) return;
    this.commentService.deleteComment(this.comment.uuid!).subscribe(
      () => this.deleteEmitter.emit(this.comment)
    );
  }
}
