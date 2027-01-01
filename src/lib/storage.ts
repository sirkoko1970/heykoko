import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from './firebase';
import {
  ChatMessage,
  DEFAULT_PREFERENCES,
  LearnedMemory,
  MemoryCategory,
  MessageFeedback,
  SourceCitation,
  UserPreferences,
} from '../types';

const LS_KEYS = {
  prefs: 'heykoko_prefs_v1',
  memories: 'heykoko_memories_v1',
  messages: 'heykoko_messages_v1',
};

const VALID_VOICES = new Set([
  'Kore',
  'Puck',
  'Charon',
  'Fenrir',
  'Zephyr',
  'Mei',
  'Yuki',
  'Sora',
  'Priya',
]);
const VALID_LANGS = new Set(['auto', 'en', 'fr', 'es', 'de', 'it', 'pt']);
const VALID_LENGTHS = new Set(['concise', 'balanced', 'detailed']);
const VALID_TONES = new Set(['friendly', 'calm', 'direct']);
const VALID_CATEGORIES = new Set(['profile', 'preference', 'interest', 'location', 'style']);

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function feedbackToDb(fb: MessageFeedback): string {
  return fb ?? 'none';
}

function feedbackFromDb(val: unknown): MessageFeedback {
  if (val === 'helpful' || val === 'too_long' || val === 'too_short' || val === 'inaccurate') {
    return val;
  }
  return null;
}

function sanitizePrefs(prefs: Partial<UserPreferences>): UserPreferences {
  return {
    displayName: (prefs.displayName ?? '').trim().slice(0, 80),
    preferredVoice: VALID_VOICES.has(prefs.preferredVoice ?? '')
      ? (prefs.preferredVoice as UserPreferences['preferredVoice'])
      : DEFAULT_PREFERENCES.preferredVoice,
    preferredLanguage: VALID_LANGS.has(prefs.preferredLanguage ?? '')
      ? (prefs.preferredLanguage as string)
      : DEFAULT_PREFERENCES.preferredLanguage,
    responseLength: VALID_LENGTHS.has(prefs.responseLength ?? '')
      ? (prefs.responseLength as UserPreferences['responseLength'])
      : DEFAULT_PREFERENCES.responseLength,
    communicationTone: VALID_TONES.has(prefs.communicationTone ?? '')
      ? (prefs.communicationTone as UserPreferences['communicationTone'])
      : DEFAULT_PREFERENCES.communicationTone,
    wakeWordEnabled: Boolean(prefs.wakeWordEnabled),
    autoSpeak: prefs.autoSpeak !== undefined ? Boolean(prefs.autoSpeak) : true,
    useCloudTts: prefs.useCloudTts !== undefined ? Boolean(prefs.useCloudTts) : true,
  };
}

// Local storage helpers (for instant guest experience before Google Sign-In)
export function loadLocalPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(LS_KEYS.prefs);
    if (!raw) return DEFAULT_PREFERENCES;
    return sanitizePrefs(JSON.parse(raw));
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function saveLocalPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(LS_KEYS.prefs, JSON.stringify(sanitizePrefs(prefs)));
  } catch {
    // ignore quota errors
  }
}

export function loadLocalMemories(): LearnedMemory[] {
  try {
    const raw = localStorage.getItem(LS_KEYS.memories);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 100) : [];
  } catch {
    return [];
  }
}

export function saveLocalMemories(items: LearnedMemory[]): void {
  try {
    localStorage.setItem(LS_KEYS.memories, JSON.stringify(items.slice(0, 100)));
  } catch {
    // ignore
  }
}

export function loadLocalMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(LS_KEYS.messages);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-80) : [];
  } catch {
    return [];
  }
}

export function saveLocalMessages(items: ChatMessage[]): void {
  try {
    localStorage.setItem(LS_KEYS.messages, JSON.stringify(items.slice(-80)));
  } catch {
    // ignore
  }
}

// Firestore cloud persistence helpers (strictly scoped under /users/{uid})
export async function loadCloudPreferences(uid: string): Promise<UserPreferences | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return sanitizePrefs({
      displayName: data.displayName,
      preferredVoice: data.preferredVoice,
      preferredLanguage: data.preferredLanguage,
      responseLength: data.responseLength,
      communicationTone: data.communicationTone,
      wakeWordEnabled: data.wakeWordEnabled,
      autoSpeak: data.autoSpeak,
      useCloudTts: data.useCloudTts,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudPreferences(
  uid: string,
  prefs: UserPreferences,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}`;
  const clean = sanitizePrefs(prefs);
  try {
    const ref = doc(db, 'users', uid);
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCloudMemories(uid: string): Promise<LearnedMemory[]> {
  const path = `users/${uid}/memories`;
  try {
    const q = query(
      collection(db, 'users', uid, 'memories'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        category: VALID_CATEGORIES.has(data.category) ? (data.category as MemoryCategory) : 'interest',
        fact: String(data.fact ?? '').slice(0, 240),
        source: data.source === 'manual' || data.source === 'feedback' ? data.source : 'auto',
        createdAtMs: toMs(data.createdAt),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudMemory(
  uid: string,
  category: MemoryCategory,
  fact: string,
  source: 'auto' | 'manual' | 'feedback'
): Promise<LearnedMemory> {
  const path = `users/${uid}/memories`;
  const cleanCategory: MemoryCategory = VALID_CATEGORIES.has(category) ? category : 'interest';
  const cleanFact = fact.trim().slice(0, 240);
  if (cleanFact.length < 2) {
    throw new Error('Memory fact must be at least 2 characters.');
  }
  try {
    const ref = await addDoc(collection(db, 'users', uid, 'memories'), {
      ownerId: uid,
      category: cleanCategory,
      fact: cleanFact,
      source,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id: ref.id,
      category: cleanCategory,
      fact: cleanFact,
      source,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudMemory(
  uid: string,
  memoryId: string,
  category: MemoryCategory,
  fact: string
): Promise<void> {
  const path = `users/${uid}/memories/${memoryId}`;
  const cleanCategory: MemoryCategory = VALID_CATEGORIES.has(category) ? category : 'interest';
  const cleanFact = fact.trim().slice(0, 240);
  try {
    await updateDoc(doc(db, 'users', uid, 'memories', memoryId), {
      category: cleanCategory,
      fact: cleanFact,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudMemory(uid: string, memoryId: string): Promise<void> {
  const path = `users/${uid}/memories/${memoryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'memories', memoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadCloudMessages(uid: string): Promise<ChatMessage[]> {
  const path = `users/${uid}/messages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'messages'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const urls = Array.isArray(data.sourceUrls) ? data.sourceUrls : [];
        const titles = Array.isArray(data.sourceTitles) ? data.sourceTitles : [];
        const sources: SourceCitation[] = urls
          .slice(0, 8)
          .map((u: unknown, idx: number) => ({
            url: typeof u === 'string' ? u : '',
            title: typeof titles[idx] === 'string' ? titles[idx] : String(u),
          }))
          .filter((s: SourceCitation) => s.url.startsWith('https://') || s.url.startsWith('http://'));
        return {
          id: d.id,
          role: (data.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
          text: String(data.text ?? '').slice(0, 4000),
          spokenText: typeof data.spokenText === 'string' ? data.spokenText : undefined,
          sources,
          feedback: feedbackFromDb(data.feedback),
          createdAtMs: toMs(data.createdAt),
        };
      })
      .reverse();
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudMessage(
  uid: string,
  msg: Omit<ChatMessage, 'id' | 'createdAtMs'>
): Promise<ChatMessage> {
  const path = `users/${uid}/messages`;
  const cleanText = msg.text.trim().slice(0, 4000);
  const cleanSpoken = (msg.spokenText ?? cleanText).slice(0, 2000);
  const safeSources = (msg.sources ?? [])
    .filter((s) => s.url && (s.url.startsWith('https://') || s.url.startsWith('http://')))
    .slice(0, 8);
  const sourceUrls = safeSources.map((s) => s.url.slice(0, 500));
  const sourceTitles = safeSources.map((s) => (s.title || s.url).slice(0, 120));

  try {
    const ref = await addDoc(collection(db, 'users', uid, 'messages'), {
      ownerId: uid,
      role: msg.role,
      text: cleanText,
      spokenText: cleanSpoken,
      sourceUrls,
      sourceTitles,
      feedback: feedbackToDb(msg.feedback),
      createdAt: serverTimestamp(),
    });
    return {
      ...msg,
      id: ref.id,
      text: cleanText,
      spokenText: cleanSpoken,
      sources: safeSources,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudMessageFeedback(
  uid: string,
  messageId: string,
  feedback: MessageFeedback
): Promise<void> {
  const path = `users/${uid}/messages/${messageId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'messages', messageId), {
      feedback: feedbackToDb(feedback),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudMessage(uid: string, messageId: string): Promise<void> {
  const path = `users/${uid}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
