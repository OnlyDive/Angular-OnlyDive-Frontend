import { Component, Input } from '@angular/core';
import { PhotoComponent } from '../../map/component/photo/photo.component';

/**
 * a round profile picture: the user's photo when they have one, otherwise their initials;
 * size and colours come from the class the parent puts on <app-avatar>
 */
@Component({
  selector: 'app-avatar',
  standalone: true,
  imports: [PhotoComponent],
  template: `
    @if (uuid) {
      <app-photo [uuid]="uuid" [alt]="text"></app-photo>
    } @else {
      {{ text }}
    }
  `,
  styles: `
    :host { overflow: hidden; border-radius: 50%; }
    app-photo { width: 100%; height: 100%; border-radius: 50%; }
  `
})
export class AvatarComponent {
  /** image uuid of the profile photo, if any */
  @Input() uuid?: string | null;
  /** initials shown without a photo */
  @Input() text = '';
}
