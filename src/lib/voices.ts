import {VoiceOption} from '../types';

export interface RobotVoiceProfile {
  id: VoiceOption;
  group: 'classic' | 'asian_woman';
  label: string;
  vibe: string;
  stylePrompt: string;
  playbackRate: number;
  browserPitch: number;
  browserRate: number;
  sampleLine: {
    en: string;
    fr: string;
    es: string;
  };
}

export const ROBOT_VOICES: RobotVoiceProfile[] = [
  {
    id: 'Kore',
    group: 'classic',
    label: 'Kore · Warm',
    vibe: 'Gentle & friendly companion',
    stylePrompt: 'Warm, gentle, friendly companion voice with natural relaxed pacing',
    playbackRate: 1.0,
    browserPitch: 1.05,
    browserRate: 1.0,
    sampleLine: {
      en: 'Hey! I am Kore, your warm everyday voice.',
      fr: 'Salut ! Je suis Kore, ta voix chaleureuse du quotidien.',
      es: 'Hola, soy Kore, tu voz cálida de todos los días.',
    },
  },
  {
    id: 'Puck',
    group: 'classic',
    label: 'Puck · Bright',
    vibe: 'Energetic & upbeat robot',
    stylePrompt: 'Energetic, cheerful, lively playful robot voice with bright inflection',
    playbackRate: 1.05,
    browserPitch: 1.22,
    browserRate: 1.08,
    sampleLine: {
      en: 'Hi there! I am Puck, upbeat and ready to explore!',
      fr: 'Coucou ! Je suis Puck, plein d’énergie et prêt à chercher !',
      es: 'Hola, soy Puck, alegre y listo para explorar.',
    },
  },
  {
    id: 'Zephyr',
    group: 'classic',
    label: 'Zephyr · Crisp',
    vibe: 'Clear futuristic assistant',
    stylePrompt: 'Crisp, airy, ultra-clear futuristic smart robot assistant voice with precise diction',
    playbackRate: 1.02,
    browserPitch: 1.12,
    browserRate: 1.03,
    sampleLine: {
      en: 'Hello. I am Zephyr, crisp, calm, and clear.',
      fr: 'Bonjour. Je suis Zephyr, une voix claire et précise.',
      es: 'Hola. Soy Zephyr, clara, serena y precisa.',
    },
  },
  {
    id: 'Charon',
    group: 'classic',
    label: 'Charon · Deep',
    vibe: 'Steady low-pitched calm voice',
    stylePrompt: 'Deep, low, calm, steady baritone voice with unhurried thoughtful cadence',
    playbackRate: 0.94,
    browserPitch: 0.78,
    browserRate: 0.92,
    sampleLine: {
      en: 'Greetings. I am Charon, steady and easy to listen to.',
      fr: 'Salutations. Je suis Charon, calme et posé.',
      es: 'Saludos. Soy Charon, una voz profunda y tranquila.',
    },
  },
  {
    id: 'Fenrir',
    group: 'classic',
    label: 'Fenrir · Bold',
    vibe: 'Confident & resonant speaker',
    stylePrompt: 'Confident, resonant, expressive voice with bold articulation and presence',
    playbackRate: 0.98,
    browserPitch: 0.88,
    browserRate: 0.98,
    sampleLine: {
      en: 'Ready when you are. I am Fenrir, loud and clear.',
      fr: 'Prêt quand tu veux. Je suis Fenrir, clair et affirmé.',
      es: 'Listo cuando quieras. Soy Fenrir, firme y claro.',
    },
  },
  {
    id: 'Mei',
    group: 'asian_woman',
    label: 'Mei · Soft',
    vibe: 'Gentle East Asian woman voice',
    stylePrompt:
      'Soft, warm, gentle young East Asian woman voice with smooth melodic cadence and subtle Mandarin-influenced warmth',
    playbackRate: 1.01,
    browserPitch: 1.16,
    browserRate: 0.98,
    sampleLine: {
      en: 'Hello! I am Mei, soft, warm, and always happy to help you.',
      fr: 'Bonjour ! Je suis Mei, douce et chaleureuse, toujours là pour vous aider.',
      es: 'Hola, soy Mei, suave, cálida y siempre lista para ayudarte.',
    },
  },
  {
    id: 'Yuki',
    group: 'asian_woman',
    label: 'Yuki · Light',
    vibe: 'Polite crisp Japanese woman voice',
    stylePrompt:
      'Light-pitched, polite, airy young Japanese woman voice with crisp delicate articulation and calm sweetness',
    playbackRate: 1.03,
    browserPitch: 1.24,
    browserRate: 1.01,
    sampleLine: {
      en: 'Hi there. I am Yuki, calm, clear, and ready for your questions.',
      fr: 'Coucou. Je suis Yuki, claire, douce et prête pour vos questions.',
      es: 'Hola, soy Yuki, clara, tranquila y lista para tus preguntas.',
    },
  },
  {
    id: 'Sora',
    group: 'asian_woman',
    label: 'Sora · Lively',
    vibe: 'Cheerful modern Korean woman voice',
    stylePrompt:
      'Modern, cheerful, bright young Korean woman voice with expressive friendly rhythm and crisp clarity',
    playbackRate: 1.04,
    browserPitch: 1.2,
    browserRate: 1.05,
    sampleLine: {
      en: 'Hey! I am Sora, bright and excited to chat with you today!',
      fr: 'Salut ! Je suis Sora, vive et ravie de discuter avec vous !',
      es: 'Hola, soy Sora, alegre y emocionada de charlar contigo.',
    },
  },
  {
    id: 'Priya',
    group: 'asian_woman',
    label: 'Priya · Graceful',
    vibe: 'Articulate South Asian woman voice',
    stylePrompt:
      'Warm, articulate, confident South Asian woman voice with graceful musical pacing and subtle Indian-English elegance',
    playbackRate: 0.99,
    browserPitch: 1.08,
    browserRate: 0.99,
    sampleLine: {
      en: 'Welcome! I am Priya, thoughtful, clear, and here to assist you.',
      fr: 'Bienvenue ! Je suis Priya, posée, précise et là pour vous guider.',
      es: 'Bienvenida, soy Priya, serena, clara y aquí para ayudarte.',
    },
  },
];

export function getRobotVoice(id: VoiceOption): RobotVoiceProfile {
  return ROBOT_VOICES.find((v) => v.id === id) ?? ROBOT_VOICES[0];
}
