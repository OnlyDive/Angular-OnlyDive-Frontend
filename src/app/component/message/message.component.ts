import { Component, Input } from '@angular/core';
import { MessageInfo, MessageType } from './MessageInfo';

@Component({
  selector: 'app-message',
  standalone: true,
  imports: [],
  templateUrl: './message.component.html',
  styleUrl: './message.component.css'
})
export class MessageComponent {
  @Input() text = '';
  @Input() type: MessageType = 'info';

  static error(text = ''): MessageInfo {
    return { type: 'error', text, enabled: text !== '' };
  }

  static success(text = ''): MessageInfo {
    return { type: 'success', text, enabled: text !== '' };
  }
}
