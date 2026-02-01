export enum StyleType {
    SATIRE = 'Châm biếm',
    EDUCATIONAL = 'Giáo dục'
  }
  
  export enum AspectRatio {
    PORTRAIT = '9:16',
    LANDSCAPE = '16:9'
  }
  
  export enum VoiceType {
    MALE_YOUNG = 'Nam trẻ',
    FEMALE_YOUNG = 'Nữ trẻ',
    NEUTRAL = 'Trung tính'
  }

  export enum VoiceLanguage {
    VIETNAMESE = 'Tiếng Việt',
    ENGLISH = 'Tiếng Anh',
    CHINESE = 'Tiếng Trung',
    JAPANESE = 'Tiếng Nhật',
    KOREAN = 'Tiếng Hàn',
    FRENCH = 'Tiếng Pháp',
    GERMAN = 'Tiếng Đức',
    SPANISH = 'Tiếng Tây Ban Nha'
  }

  export type InputMode = 'text' | 'video';
  
  export interface PromptSettings {
    mode: InputMode;
    topic: string;
    customItems: string;
    style: StyleType;
    count: number;
    ratio: AspectRatio;
    duration: string;
    voice: VoiceType;
    voiceLanguage: VoiceLanguage; // New field
    humorLevel: number;
    context: string;
    forbidden: string;
  }
  
  export interface GeneratedPrompt {
    id: string;
    content: string;
    item: string;
    isValid: boolean;
    issues?: string[];
  }
  
  export interface GenerationState {
    isLoading: boolean;
    error: string | null;
    prompts: GeneratedPrompt[];
  }