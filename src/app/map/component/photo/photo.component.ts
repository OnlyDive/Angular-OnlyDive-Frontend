import { Component, Input } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { AsyncPipe } from '@angular/common';
import { Observable } from 'rxjs';
import { ImageService } from '../../service/image.service';

/** a square photo thumbnail loaded through ImageService (the endpoint needs the JWT) */
@Component({
  selector: 'app-photo',
  standalone: true,
  imports: [AsyncPipe, TranslatePipe],
  template: `
    @if (src$ | async; as src) {
      <img [src]="src" [alt]="alt || ('photo.alt' | t)" loading="lazy">
    } @else {
      <span class="placeholder"></span>
    }
  `,
  styles: `
    :host { display: block; overflow: hidden; border-radius: var(--radius-sm); background: var(--surface-muted); }
    img, .placeholder { display: block; width: 100%; height: 100%; object-fit: cover; }
    .placeholder { background: linear-gradient(90deg, #eef2f6, #f8fafc, #eef2f6); background-size: 200% 100%;
                   animation: shimmer 1.2s linear infinite; }
    @keyframes shimmer { to { background-position: -200% 0; } }
  `
})
export class PhotoComponent {
  @Input() alt = '';
  src$?: Observable<string>;

  constructor(private images: ImageService) {}

  @Input({ required: true }) set uuid(uuid: string) {
    this.src$ = this.images.url(uuid);
  }
}
