import { Injectable, signal } from '@angular/core';

/** opens photos full screen; the single <app-lightbox> lives in the app shell */
@Injectable({
  providedIn: 'root'
})
export class LightboxService {
  readonly photos = signal<string[]>([]);
  readonly index = signal(0);

  open(photoUuids: string[], index = 0) {
    if (!photoUuids.length) return;
    this.photos.set(photoUuids);
    this.index.set(Math.max(0, Math.min(index, photoUuids.length - 1)));
  }

  close() {
    this.photos.set([]);
  }

  move(step: number) {
    const count = this.photos().length;
    if (count) this.index.set((this.index() + step + count) % count);
  }
}
