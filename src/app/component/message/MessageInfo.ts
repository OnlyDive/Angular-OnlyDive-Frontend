export type MessageType = 'error' | 'success' | 'info';

export interface MessageInfo {
  type: MessageType;
  text: string;
  enabled: boolean;
}
