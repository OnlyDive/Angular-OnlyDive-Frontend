import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild, inject } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { I18nService } from '../../../i18n/i18n.service';
import { FormsModule } from '@angular/forms';
import { forkJoin, of, switchMap } from 'rxjs';
import { SpotComment } from '../../../interface/SpotComment';
import { CommentService } from '../../service/comment.service';
import { ImageService } from '../../service/image.service';
import { ErrorsService } from '../../../error/errors.service';

const MAX_PHOTOS = 6;

interface PickedPhoto {
  file: File;
  preview: string;
}

/** popup that writes a comment (with optional photos) for a spot and emits the saved comment */
@Component({
  selector: 'app-add-comment',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  templateUrl: './add-comment.component.html',
  styleUrl: './add-comment.component.css'
})
export class AddCommentComponent implements AfterViewInit, OnDestroy {
  protected i18n = inject(I18nService);
  @Input({ required: true }) spotUuid!: string;
  @Input() spotName = '';
  @ViewChild('dialog') private dialog!: ElementRef<HTMLDialogElement>;
  @Output() created = new EventEmitter<SpotComment>();
  @Output() cancelled = new EventEmitter<void>();

  readonly maxPhotos = MAX_PHOTOS;
  name = '';
  description = '';
  photos: PickedPhoto[] = [];
  surfaceTemperature: number | null = null;
  depthTemperature: number | null = null;
  temperatureDepth: number | null = null;
  error = '';
  saving = false;

  constructor(private commentService: CommentService,
              private imageService: ImageService,
              private errorsService: ErrorsService) {}

  ngAfterViewInit() {
    // showModal puts the dialog in the top layer, above the map and the side panel
    this.dialog.nativeElement.showModal();
  }

  close() {
    if (this.saving) return;
    this.dialog.nativeElement.close();
    this.cancelled.emit();
  }

  /** Esc */
  onCancel(event: Event) {
    event.preventDefault();
    this.close();
  }

  /** a click on the dimmed area outside the form closes the popup */
  onBackdropClick(event: MouseEvent) {
    if (event.target === this.dialog.nativeElement) this.close();
  }

  onFilesPicked(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []).filter(f => f.type.startsWith('image/'));
    const room = MAX_PHOTOS - this.photos.length;
    if (files.length > room) this.error = this.i18n.t('comment.maxPhotos', { n: MAX_PHOTOS });
    for (const file of files.slice(0, room))
      this.photos.push({ file, preview: URL.createObjectURL(file) });
    input.value = '';
  }

  removePhoto(index: number) {
    URL.revokeObjectURL(this.photos[index].preview);
    this.photos.splice(index, 1);
    this.error = '';
  }

  onSubmit() {
    if (!this.name.trim()) {
      this.error = this.i18n.t('comment.errTitle');
      return;
    }
    const surface = this.number(this.surfaceTemperature);
    const atDepth = this.number(this.depthTemperature);
    const depth = this.number(this.temperatureDepth);
    if ([surface, atDepth].some(t => t != null && (t < -2 || t > 40))) {
      this.error = this.i18n.t('comment.errTemp');
      return;
    }
    if (depth != null && (depth < 0 || depth > 350)) {
      this.error = this.i18n.t('comment.errDepth');
      return;
    }
    if (atDepth != null && depth == null) {
      this.error = this.i18n.t('comment.errDepthMissing');
      return;
    }
    this.error = '';
    this.saving = true;

    const uploads = this.photos.map(p => this.imageService.upload(p.file));
    (uploads.length ? forkJoin(uploads) : of([])).pipe(
      switchMap(images => this.commentService.createComment({
        name: this.name.trim(),
        description: this.description.trim(),
        spotUuid: this.spotUuid,
        images,
        surfaceTemperature: surface,
        depthTemperature: atDepth,
        temperatureDepth: atDepth == null ? null : depth
      }))
    ).subscribe({
      next: comment => {
        this.saving = false;
        this.dialog.nativeElement.close();
        this.created.emit(comment);
      },
      error: e => {
        this.saving = false;
        this.error = this.errorsService.getResponseErrors(e)[1].text;
      }
    });
  }

  /** an empty number input gives null (or '' in some browsers) */
  private number(value: number | string | null): number | null {
    return value === null || value === '' || isNaN(Number(value)) ? null : Number(value);
  }

  ngOnDestroy() {
    if (this.dialog?.nativeElement.open) this.dialog.nativeElement.close();
    this.photos.forEach(p => URL.revokeObjectURL(p.preview));
  }
}
