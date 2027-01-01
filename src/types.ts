export type RobotState =
  | 'idle'
  | 'wake_listening'
  | 'awake'
  | 'recording'
  | 'searching'
  | 'speaking'
  | 'error';

export type AppTab = 'companion' | 'history' | 'memory' | 'settings';

export type VoiceOption =
  | 'Kore'
  | 'Puck'
  | 'Charon'
  | 'Fenrir'
  | 'Zephyr'
  | 'Mei'
  | 'Yuki'
  | 'Sora'
  | 'Priya';

export type MemoryCategory = 'profile' | 'preference' | 'interest' | 'location' | 'style';

export type MessageFeedback = 'helpful' | 'too_long' | 'too_short' | 'inaccurate' | null;

export interface SourceCitation {
  url: string;
  title: string;
}

export interface AttachedImage {
  base64: string;
  mimeType: string;
  previewUrl: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  spokenText?: string;
  imagePreviewUrl?: string;
  sources: SourceCitation[];
  feedback: MessageFeedback;
  learnedCount?: number;
  toolsUsed?: string[];
  deepThinking?: boolean;
  createdAtMs: number;
}

export interface LearnedMemory {
  id: string;
  category: MemoryCategory;
  fact: string;
  source: 'auto' | 'manual' | 'feedback';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserPreferences {
  displayName: string;
  preferredVoice: VoiceOption;
  preferredLanguage: string; // 'auto' | 'en' | 'fr' | 'es' | 'de' | 'it' | 'pt'
  responseLength: 'concise' | 'balanced' | 'detailed';
  communicationTone: 'friendly' | 'calm' | 'direct';
  wakeWordEnabled: boolean;
  autoSpeak: boolean;
  useCloudTts: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  displayName: '',
  preferredVoice: 'Kore',
  preferredLanguage: 'auto',
  responseLength: 'concise',
  communicationTone: 'friendly',
  wakeWordEnabled: false,
  autoSpeak: true,
  useCloudTts: true,
};
