import { Component, HostListener } from '@angular/core';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { AsyncPipe } from '@angular/common';
import { LightboxService } from './lightbox.service';
import { ImageService } from '../../map/service/image.service';

@Component({
  selector: 'app-lightbox',
  standalone: true,
  imports: [AsyncPipe, TranslatePipe],
  template: `
    @if (lightbox.photos().length) {
      <div class="backdrop" (click)="lightbox.close()" role="dialog" [attr.aria-label]="'lightbox.viewer' | t">
        <img [src]="images.url(lightbox.photos()[lightbox.index()]) | async" [alt]="'photo.alt' | t"
             (click)="$event.stopPropagation()">
        <button class="close" (click)="lightbox.close()" [attr.aria-label]="'common.close' | t">
          <svg viewBox="0 0 24 24"><path d="m6.4 19-1.4-1.4 5.6-5.6L5 6.4 6.4 5l5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19Z"/></svg>
        </button>
        @if (lightbox.photos().length > 1) {
          <button class="nav prev" (click)="$event.stopPropagation(); lightbox.move(-1)" [attr.aria-label]="'lightbox.prev' | t">
            <svg viewBox="0 0 24 24"><path d="m14 18-6-6 6-6 1.4 1.4-4.6 4.6 4.6 4.6L14 18Z"/></svg>
          </button>
          <button class="nav next" (click)="$event.stopPropagation(); lightbox.move(1)" [attr.aria-label]="'lightbox.next' | t">
            <svg viewBox="0 0 24 24"><path d="m10 18-1.4-1.4 4.6-4.6-4.6-4.6L10 6l6 6-6 6Z"/></svg>
          </button>
          <span class="counter">{{ lightbox.index() + 1 }} / {{ lightbox.photos().length }}</span>
        }
      </div>
    }
  `,
  styles: `
    .backdrop {
      position: fixed; inset: 0; z-index: 1000;
      display: grid; place-items: center;
      background: rgba(3, 10, 18, .92);
      animation: fade .15s ease-out;
    }
    img { max-width: 92vw; max-height: 86vh; border-radius: 10px; box-shadow: var(--shadow-lg); }
    button {
      position: absolute; display: grid; place-items: center;
      width: 44px; height: 44px; border: none; border-radius: 50%;
      background: rgba(255, 255, 255, .12); color: #fff; cursor: pointer;
    }
    button:hover { background: rgba(255, 255, 255, .22); }
    button svg { width: 24px; height: 24px; fill: currentColor; }
    .close { top: 18px; right: 18px; }
    .prev { left: 18px; top: 50%; transform: translateY(-50%); }
    .next { right: 18px; top: 50%; transform: translateY(-50%); }
    .counter { position: absolute; bottom: 20px; color: rgba(255, 255, 255, .8); font-size: 14px; }
    @keyframes fade { from { opacity: 0; } }
  `
})
export class LightboxComponent {
  constructor(public lightbox: LightboxService, public images: ImageService) {}

  @HostListener('document:keydown', ['$event'])
  onKey(event: KeyboardEvent) {
    if (!this.lightbox.photos().length) return;
    if (event.key === 'Escape') this.lightbox.close();
    if (event.key === 'ArrowLeft') this.lightbox.move(-1);
    if (event.key === 'ArrowRight') this.lightbox.move(1);
  }
}
