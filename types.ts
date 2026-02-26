
export interface GroundingLink {
  title: string;
  uri: string;
}

export interface Transcription {
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  links?: GroundingLink[];
}

export enum ConnectionStatus {
  IDLE = 'IDLE',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR',
  CLOSED = 'CLOSED'
}

export interface AudioConfig {
  sampleRate: number;
  channels: number;
}
