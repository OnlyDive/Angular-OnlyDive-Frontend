import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, shareReplay } from 'rxjs';
import { Images } from '../../interface/Images';
import { httpOptionsForRaw } from '../../model/httpOptions';

/** photos are resized in the browser before upload, so they stay small */
const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.85;

/**
 * what the photo is for: a comment photo keeps its shape; a profile photo is cut to a centred
 * square, a cover photo to a centred 3:1 strip
 */
export type PhotoKind = 'spot' | 'avatar' | 'cover';
const CROP: Record<PhotoKind, { ratio: number | null; maxWidth: number }> = {
  spot: { ratio: null, maxWidth: MAX_SIDE },
  avatar: { ratio: 1, maxWidth: 512 },
  cover: { ratio: 3, maxWidth: 1600 }
};

@Injectable({
  providedIn: 'root'
})
export class ImageService {
  private apiUrl = 'http://localhost:8080/api/v1/image';
  /** object URLs of downloaded photos, one request per photo */
  private urls = new Map<string, Observable<string>>();

  constructor(private http: HttpClient) {}

  /** uploads one photo (resized first) and returns its metadata */
  upload(file: File, kind: PhotoKind = 'spot'): Observable<Images> {
    return new Observable<Images>(subscriber => {
      let inner: { unsubscribe(): void } | undefined;
      (kind === 'spot' ? this.shrink(file) : this.crop(file, kind)).then(blob => {
        const form = new FormData();
        form.append('file', blob, this.jpegName(file.name, blob));
        // server folders: "spot" for comment photos, "user" for profile photos (ImageDirectoryEnum)
        const folder = kind === 'spot' ? 'spot' : 'user';
        inner = this.http.post<Images>(`${this.apiUrl}/upload/${folder}`, form).subscribe(subscriber);
      });
      return () => inner?.unsubscribe();
    });
  }

  /**
   * The file endpoint needs the JWT, so an <img src> cannot load it directly:
   * download it through HttpClient (the interceptor adds the token) and use an object URL.
   */
  url(uuid: string): Observable<string> {
    let url$ = this.urls.get(uuid);
    if (!url$) {
      url$ = this.http.get(`${this.apiUrl}/file/${uuid}`, { responseType: 'blob' }).pipe(
        map(blob => URL.createObjectURL(blob)),
        shareReplay(1)
      );
      this.urls.set(uuid, url$);
    }
    return url$;
  }

  delete(uuid: string) {
    this.urls.delete(uuid);
    return this.http.delete<string>(`${this.apiUrl}/delete/${uuid}`, httpOptionsForRaw);
  }

  /** scales the photo down to MAX_SIDE and re-encodes it as JPEG; returns the original if that fails */
  private async shrink(file: File): Promise<Blob> {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
      if (scale === 1 && file.type === 'image/jpeg' && file.size < 1_500_000) return file;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
      return blob ?? file;
    } catch {
      return file;
    }
  }

  /** cuts the centre of the photo to the kind's shape and scales it down; the original if that fails */
  private async crop(file: File, kind: PhotoKind): Promise<Blob> {
    const { ratio, maxWidth } = CROP[kind];
    try {
      const bitmap = await createImageBitmap(file);
      let sw = bitmap.width, sh = bitmap.height;
      if (ratio) {
        if (sw / sh > ratio) sw = Math.round(sh * ratio);
        else sh = Math.round(sw / ratio);
      }
      const sx = Math.round((bitmap.width - sw) / 2), sy = Math.round((bitmap.height - sh) / 2);
      const scale = Math.min(1, maxWidth / sw);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(sw * scale);
      canvas.height = Math.round(sh * scale);
      canvas.getContext('2d')!.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
      return blob ?? file;
    } catch {
      return file;
    }
  }

  private jpegName(name: string, blob: Blob) {
    return blob.type === 'image/jpeg' ? name.replace(/\.[^.]+$/, '') + '.jpg' : name;
  }
}
