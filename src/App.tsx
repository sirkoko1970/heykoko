import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  AlertCircle,
  BookOpen,
  Camera,
  History,
  Mic,
  MicOff,
  Radio,
  Search,
  Send,
  Settings,
  Square,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {auth, googleProvider, testFirestoreConnection} from './lib/firebase';
import {
  blobToBase64,
  pickBestAudioCodec,
  playBase64Audio,
  playBrowserSpeech,
  playSoftTick,
  playWakeChime,
  stopSpeaking,
  unlockAudioContext,
} from './lib/audio';
import {parseWakePhrase} from './lib/wakeWord';
import {getRobotVoice, ROBOT_VOICES} from './lib/voices';
import {resolveUiLocale, TRANSLATIONS} from './lib/i18n';
import {
  createCloudMemory,
  createCloudMessage,
  deleteCloudMemory,
  deleteCloudMessage,
  loadCloudMemories,
  loadCloudMessages,
  loadCloudPreferences,
  loadLocalMemories,
  loadLocalMessages,
  loadLocalPreferences,
  saveCloudPreferences,
  saveLocalMemories,
  saveLocalMessages,
  saveLocalPreferences,
  updateCloudMemory,
  updateCloudMessageFeedback,
} from './lib/storage';
import {
  AppTab,
  AttachedImage,
  ChatMessage,
  DEFAULT_PREFERENCES,
  LearnedMemory,
  MemoryCategory,
  MessageFeedback,
  RobotState,
  UserPreferences,
  VoiceOption,
} from './types';
import {KokoVisor} from './components/KokoVisor';
import {ConversationFeed} from './components/ConversationFeed';
import {MemoryView} from './components/MemoryView';
import {SettingsView} from './components/SettingsView';
import {PrivacyPolicyView} from './components/PrivacyPolicyView';
import {DownloadView} from './components/DownloadView';
import {
  MobileChromeInstallBar,
  OfflineIndicator,
  PWAInstallButton,
} from './components/PWAInstallButton';

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: {transcript: string};
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function getSttLang(pref: string): string {
  const map: Record<string, string> = {
    en: 'en-US',
    fr: 'fr-FR',
    es: 'es-ES',
    de: 'de-DE',
    it: 'it-IT',
    pt: 'pt-BR',
  };
  if (pref && pref !== 'auto' && map[pref]) return map[pref];
  return typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('companion');
  const [showPrivacy, setShowPrivacy] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.location.pathname === '/privacy' : false
  );
  const [showDownload, setShowDownload] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.location.pathname === '/download' : false
  );
  const [robotState, setRobotState] = useState<RobotState>('idle');
  const [amplitude, setAmplitude] = useState(0);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [textInput, setTextInput] = useState('');
  const [historyQuery, setHistoryQuery] = useState('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [isTestingVoice, setIsTestingVoice] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileExists, setProfileExists] = useState(false);

  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [memories, setMemories] = useState<LearnedMemory[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const locale = useMemo(
    () => resolveUiLocale(preferences.preferredLanguage),
    [preferences.preferredLanguage]
  );
  const t = TRANSLATIONS[locale];
  const localeRef = useRef(locale);
  useEffect(() => {
    localeRef.current = locale;
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<{release: () => Promise<void>} | null>(null);
  const wakeLockSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  const [attachedImage, setAttachedImage] = useState<AttachedImage | null>(null);
  const [thinkingMode, setThinkingMode] = useState<'quick' | 'deep'>(() => {
    try {
      return localStorage.getItem('heykoko_thinking_mode') === 'deep' ? 'deep' : 'quick';
    } catch {
      return 'quick';
    }
  });
  const [useLocation, setUseLocation] = useState<boolean>(() => {
    try {
      return localStorage.getItem('heykoko_use_location') === '1';
    } catch {
      return false;
    }
  });
  const coordsRef = useRef<{latitude: number; longitude: number} | null>(null);
  const attachedImageRef = useRef<AttachedImage | null>(null);
  const thinkingModeRef = useRef<'quick' | 'deep'>(thinkingMode);
  const useLocationRef = useRef<boolean>(useLocation);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  // Refs to keep async speech callbacks synced with latest React state
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recognitionModeRef = useRef<'none' | 'wake' | 'oneshot'>('none');
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commandArmedUntilRef = useRef<number>(0);
  const armedInterimTextRef = useRef<string>('');
  const armedSilenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const armedExpireTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoWakeLockRef = useRef<boolean>(false);
  const lastWakeTriggerRef = useRef<number>(0);
  const micDeniedRef = useRef<boolean>(false);
  const isBusyRef = useRef<boolean>(false);
  const prefsRef = useRef(preferences);
  const memoriesRef = useRef(memories);
  const messagesRef = useRef(messages);
  const userRef = useRef<User | null>(null);
  const profileExistsRef = useRef(false);
  const prefsSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micRafRef = useRef<number | null>(null);
  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const ttsAudioCacheRef = useRef<Map<string, string>>(new Map());
  const feedEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    attachedImageRef.current = attachedImage;
  }, [attachedImage]);
  useEffect(() => {
    thinkingModeRef.current = thinkingMode;
  }, [thinkingMode]);
  useEffect(() => {
    useLocationRef.current = useLocation;
    if (useLocation && !coordsRef.current && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          coordsRef.current = {latitude: pos.coords.latitude, longitude: pos.coords.longitude};
        },
        () => {},
        {timeout: 6000}
      );
    }
  }, [useLocation]);

  useEffect(() => {
    prefsRef.current = preferences;
  }, [preferences]);
  useEffect(() => {
    memoriesRef.current = memories;
  }, [memories]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  useEffect(() => {
    userRef.current = user;
  }, [user]);
  useEffect(() => {
    profileExistsRef.current = profileExists;
  }, [profileExists]);

  // Boot Firestore connection check & Auth listener
  useEffect(() => {
    testFirestoreConnection();

    const localPrefs = loadLocalPreferences();
    setPreferences(localPrefs);
    setMemories(loadLocalMemories());
    setMessages(loadLocalMessages());

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setProfileExists(false);
        setPreferences(loadLocalPreferences());
        setMemories(loadLocalMemories());
        setMessages(loadLocalMessages());
        return;
      }

      try {
        const [cloudPrefs, cloudMems, cloudMsgs] = await Promise.all([
          loadCloudPreferences(nextUser.uid),
          loadCloudMemories(nextUser.uid),
          loadCloudMessages(nextUser.uid),
        ]);

        if (cloudPrefs) {
          setProfileExists(true);
          setPreferences(cloudPrefs);
        } else {
          setProfileExists(false);
          const mergedPrefs = loadLocalPreferences();
          if (nextUser.displayName && !mergedPrefs.displayName) {
            mergedPrefs.displayName = nextUser.displayName.split(' ')[0].slice(0, 80);
          }
          setPreferences(mergedPrefs);
          await saveCloudPreferences(nextUser.uid, mergedPrefs, true);
          setProfileExists(true);
        }

        setMemories(cloudMems);
        setMessages(cloudMsgs);
      } catch (err) {
        console.error('Failed loading cloud state:', err);
        setErrorBanner(TRANSLATIONS[localeRef.current].errors.cloudLoadFailed);
      }
    });

    return () => unsub();
  }, []);

  // Scroll conversation feed when new messages arrive
  useEffect(() => {
    if (activeTab === 'companion') {
      feedEndRef.current?.scrollIntoView({behavior: 'smooth', block: 'end'});
    }
  }, [messages.length, activeTab]);

  // Cleanup helpers
  const stopMicMeter = useCallback(() => {
    if (micRafRef.current !== null) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (micAudioCtxRef.current) {
      micAudioCtxRef.current.close().catch(() => {});
      micAudioCtxRef.current = null;
    }
  }, []);

  const startMicMeter = useCallback(async () => {
    stopMicMeter();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
      micStreamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      micAudioCtxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      const src = ctx.createMediaStreamSource(stream);
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        if (!micStreamRef.current) return;
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        setAmplitude(Math.min(1, rms * 4.5));
        micRafRef.current = requestAnimationFrame(loop);
      };
      micRafRef.current = requestAnimationFrame(loop);
    } catch {
      // Non-fatal: speech recognition may still work
    }
  }, [stopMicMeter]);

  const clearArmedTimers = useCallback(() => {
    if (armedSilenceTimerRef.current) {
      clearTimeout(armedSilenceTimerRef.current);
      armedSilenceTimerRef.current = null;
    }
    if (armedExpireTimerRef.current) {
      clearTimeout(armedExpireTimerRef.current);
      armedExpireTimerRef.current = null;
    }
    commandArmedUntilRef.current = 0;
    armedInterimTextRef.current = '';
  }, []);

  const stopRecognition = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    clearArmedTimers();
    recognitionModeRef.current = 'none';
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.abort();
      } catch {
        // ignore
      }
    }
    stopMicMeter();
    setInterimTranscript('');
  }, [clearArmedTimers, stopMicMeter]);

  // Ref for recursive wake restart
  const startWakeListeningRef = useRef<() => void>(() => {});
  const handleAskRef = useRef<(question: string) => Promise<void>>(async () => {});

  const handleResumeIdleOrWake = useCallback(() => {
    isBusyRef.current = false;
    clearArmedTimers();
    setAmplitude(0);
    setSpeakingMessageId(null);
    if (prefsRef.current.wakeWordEnabled && !micDeniedRef.current && getSpeechRecognitionCtor()) {
      setRobotState('wake_listening');
      restartTimerRef.current = setTimeout(() => {
        startWakeListeningRef.current();
      }, 300);
    } else {
      setRobotState('idle');
    }
  }, [clearArmedTimers]);

  const speakText = useCallback(
    async (text: string, messageId: string | null, voiceOverride?: VoiceOption) => {
      const clean = text.trim();
      if (!clean) {
        handleResumeIdleOrWake();
        return;
      }

      stopRecognition();
      stopSpeaking();
      isBusyRef.current = true;
      setSpeakingMessageId(messageId);
      setRobotState('speaking');
      setErrorBanner(null);

      const prefs = prefsRef.current;
      const activeVoiceId = voiceOverride ?? prefs.preferredVoice;
      const profile = getRobotVoice(activeVoiceId);
      const cacheKey = `${activeVoiceId}|${prefs.preferredLanguage}|${prefs.communicationTone}|${clean}`;

      try {
        if (prefs.useCloudTts) {
          let audioBase64 = ttsAudioCacheRef.current.get(cacheKey);
          if (!audioBase64) {
            const res = await fetch('/api/tts', {
              method: 'POST',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify({
                text: clean,
                voice: activeVoiceId,
                language: prefs.preferredLanguage,
                tone: prefs.communicationTone,
                fast: thinkingModeRef.current !== 'deep',
              }),
            });
            const data = await res.json();
            if (!res.ok || !data.audioBase64) {
              throw new Error(data.error || 'Voice synthesis failed.');
            }
            audioBase64 = data.audioBase64 as string;
            if (clean.length <= 220) {
              if (ttsAudioCacheRef.current.size >= 30) {
                const oldest = ttsAudioCacheRef.current.keys().next().value;
                if (oldest) ttsAudioCacheRef.current.delete(oldest);
              }
              ttsAudioCacheRef.current.set(cacheKey, audioBase64);
            }
          }
          await playBase64Audio(audioBase64, {
            playbackRate: profile.playbackRate,
            onAmplitude: (lvl) => setAmplitude(lvl),
            onEnd: () => {
              handleResumeIdleOrWake();
            },
          });
        } else {
          await playBrowserSpeech(clean, prefs.preferredLanguage, {
            browserPitch: profile.browserPitch,
            browserRate: profile.browserRate,
            onAmplitude: (lvl) => setAmplitude(lvl),
            onEnd: () => {
              handleResumeIdleOrWake();
            },
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not synthesize voice.';
        console.error('TTS error:', msg);
        setErrorBanner(msg + TRANSLATIONS[localeRef.current].errors.voiceFallbackSuffix);
        try {
          await playBrowserSpeech(clean, prefs.preferredLanguage, {
            browserPitch: profile.browserPitch,
            browserRate: profile.browserRate,
            onAmplitude: (lvl) => setAmplitude(lvl),
            onEnd: () => handleResumeIdleOrWake(),
          });
        } catch {
          handleResumeIdleOrWake();
        }
      }
    },
    [handleResumeIdleOrWake, stopRecognition]
  );

  const handleStopSpeaking = useCallback(() => {
    stopSpeaking();
    setIsTestingVoice(false);
    handleResumeIdleOrWake();
  }, [handleResumeIdleOrWake]);

  const persistMemory = useCallback(
    async (category: MemoryCategory, fact: string, source: 'auto' | 'manual' | 'feedback') => {
      const cleanFact = fact.trim().slice(0, 240);
      if (cleanFact.length < 2) return null;

      // Avoid duplicates
      if (memoriesRef.current.some((m) => m.fact.toLowerCase() === cleanFact.toLowerCase())) {
        return null;
      }

      const activeUser = userRef.current;
      if (activeUser) {
        const created = await createCloudMemory(activeUser.uid, category, cleanFact, source);
        setMemories((prev) => [created, ...prev]);
        return created;
      } else {
        const now = Date.now();
        const created: LearnedMemory = {
          id: `mem-${now}-${Math.random().toString(36).slice(2, 7)}`,
          category,
          fact: cleanFact,
          source,
          createdAtMs: now,
          updatedAtMs: now,
        };
        setMemories((prev) => {
          const next = [created, ...prev];
          saveLocalMemories(next);
          return next;
        });
        return created;
      }
    },
    []
  );

  const handleAsk = useCallback(
    async (rawQuestion: string, imageOverride?: AttachedImage | null) => {
      const pendingImg = imageOverride !== undefined ? imageOverride : attachedImageRef.current;
      const question =
        rawQuestion.trim() ||
        (pendingImg ? TRANSLATIONS[localeRef.current].companion.defaultPhotoQuestion : '');
      if ((!question && !pendingImg) || isBusyRef.current) return;

      if (pendingImg) {
        setAttachedImage(null);
      }

      stopRecognition();
      stopSpeaking();
      isBusyRef.current = true;
      setErrorBanner(null);
      setRobotState('searching');
      setAmplitude(0);

      const activeUser = userRef.current;

      // Show user message immediately and persist to cloud in the background
      const tempUserId = `u-${Date.now()}`;
      const userMsg: ChatMessage = {
        id: tempUserId,
        role: 'user',
        text: question,
        spokenText: question,
        imagePreviewUrl: pendingImg?.previewUrl,
        sources: [],
        feedback: null,
        createdAtMs: Date.now(),
      };
      setMessages((prev) => {
        const next = [...prev, userMsg];
        if (!activeUser) {
          saveLocalMessages(next.map(({imagePreviewUrl: _omit, ...rest}) => rest));
        }
        return next;
      });
      if (activeUser) {
        createCloudMessage(activeUser.uid, {
          role: 'user',
          text: question,
          spokenText: question,
          sources: [],
          feedback: null,
        })
          .then((saved) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempUserId
                  ? {...saved, imagePreviewUrl: pendingImg?.previewUrl}
                  : m
              )
            );
          })
          .catch(() => {});
      }

      try {
        const historyPayload = messagesRef.current.slice(-6).map((m) => ({
          role: m.role,
          text: m.text,
        }));

        const res = await fetch('/api/ask/stream', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            question,
            imageBase64: pendingImg?.base64,
            imageMimeType: pendingImg?.mimeType,
            location: useLocationRef.current ? coordsRef.current : null,
            memories: memoriesRef.current.slice(0, 20).map((m) => ({
              category: m.category,
              fact: m.fact,
            })),
            history: historyPayload,
            preferences: {
              language: prefsRef.current.preferredLanguage,
              responseLength: prefsRef.current.responseLength,
              tone: prefsRef.current.communicationTone,
              thinkingMode: thinkingModeRef.current,
            },
          }),
        });

        if (!res.ok || !res.body) {
          let errMsg = 'Could not get an answer from the web.';
          try {
            const errData = await res.json();
            if (errData?.error) errMsg = errData.error;
          } catch {
            // keep default error message
          }
          throw new Error(errMsg);
        }

        const tempAssistantId = `a-${Date.now()}`;
        let assistantInserted = false;
        let streamedText = '';
        let sources: ChatMessage['sources'] = [];
        let toolsUsed: string[] = [];
        const deepThinking = thinkingModeRef.current === 'deep';
        let finalAnswer = '';
        let finalSpokenText = '';
        let streamError: string | null = null;

        const upsertAssistant = (textVal: string) => {
          if (!assistantInserted) {
            assistantInserted = true;
            const assistantMsg: ChatMessage = {
              id: tempAssistantId,
              role: 'assistant',
              text: textVal,
              spokenText: textVal,
              sources,
              feedback: null,
              toolsUsed,
              deepThinking,
              createdAtMs: Date.now(),
            };
            setMessages((prev) => [...prev, assistantMsg]);
          } else {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? {...m, text: textVal, sources, toolsUsed, deepThinking}
                  : m
              )
            );
          }
        };

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const {value, done} = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, {stream: true});

          let sepIdx = buffer.indexOf('\n\n');
          while (sepIdx !== -1) {
            const rawBlock = buffer.slice(0, sepIdx);
            buffer = buffer.slice(sepIdx + 2);
            sepIdx = buffer.indexOf('\n\n');

            if (!rawBlock.trim()) continue;
            let eventName = 'message';
            let dataLine = '';
            for (const line of rawBlock.split('\n')) {
              if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataLine += line.slice(5).trim();
              }
            }
            if (!dataLine) continue;

            let payload: Record<string, unknown>;
            try {
              payload = JSON.parse(dataLine) as Record<string, unknown>;
            } catch {
              continue;
            }

            if (eventName === 'meta') {
              sources = Array.isArray(payload.sources)
                ? (payload.sources as ChatMessage['sources'])
                : [];
              toolsUsed = Array.isArray(payload.toolsUsed)
                ? payload.toolsUsed.filter((x: unknown): x is string => typeof x === 'string')
                : [];
            } else if (eventName === 'delta') {
              const chunk = typeof payload.text === 'string' ? payload.text : '';
              if (chunk) {
                streamedText += chunk;
                upsertAssistant(streamedText);
              }
            } else if (eventName === 'done') {
              if (Array.isArray(payload.sources)) {
                sources = payload.sources as ChatMessage['sources'];
              }
              if (Array.isArray(payload.toolsUsed)) {
                toolsUsed = payload.toolsUsed.filter(
                  (x: unknown): x is string => typeof x === 'string'
                );
              }
              finalAnswer =
                typeof payload.answer === 'string' && payload.answer.trim()
                  ? payload.answer.trim()
                  : streamedText.trim();
              finalSpokenText =
                typeof payload.spokenText === 'string' && payload.spokenText.trim()
                  ? payload.spokenText.trim()
                  : finalAnswer;
            } else if (eventName === 'error') {
              streamError =
                typeof payload.error === 'string'
                  ? payload.error
                  : 'Could not get an answer from the web.';
            }
          }
        }

        if (streamError) {
          throw new Error(streamError);
        }

        const answer = (finalAnswer || streamedText).trim();
        if (!answer) {
          throw new Error('Could not get an answer from the web.');
        }
        const spokenText = finalSpokenText || answer;

        // Finalize assistant message & save locally once
        if (!assistantInserted) {
          const assistantMsg: ChatMessage = {
            id: tempAssistantId,
            role: 'assistant',
            text: answer,
            spokenText,
            sources,
            feedback: null,
            toolsUsed,
            deepThinking,
            createdAtMs: Date.now(),
          };
          setMessages((prev) => {
            const next = [...prev, assistantMsg];
            if (!activeUser) saveLocalMessages(next);
            return next;
          });
        } else {
          setMessages((prev) => {
            const next = prev.map((m) =>
              m.id === tempAssistantId
                ? {...m, text: answer, spokenText, sources, toolsUsed, deepThinking}
                : m
            );
            if (!activeUser) saveLocalMessages(next);
            return next;
          });
        }

        let assistantIdRef = tempAssistantId;
        if (activeUser) {
          createCloudMessage(activeUser.uid, {
            role: 'assistant',
            text: answer,
            spokenText,
            sources,
            feedback: null,
          })
            .then((saved) => {
              assistantIdRef = saved.id;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAssistantId
                    ? {...saved, toolsUsed, deepThinking, learnedCount: m.learnedCount}
                    : m
                )
              );
            })
            .catch(() => {});
        }

        // Background self-learning extraction (non-blocking)
        fetch('/api/learn', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            userMessage: question,
            assistantMessage: answer,
            existingFacts: memoriesRef.current.map((m) => m.fact),
          }),
        })
          .then((r) => (r.ok ? r.json() : {memories: []}))
          .then(async (learnedData) => {
            const items = Array.isArray(learnedData?.memories) ? learnedData.memories : [];
            let savedCount = 0;
            for (const item of items) {
              if (item && typeof item.fact === 'string' && typeof item.category === 'string') {
                try {
                  const resMem = await persistMemory(
                    item.category as MemoryCategory,
                    item.fact,
                    'auto'
                  );
                  if (resMem) savedCount++;
                } catch {
                  // ignore individual save error
                }
              }
            }
            if (savedCount > 0) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantIdRef || m.id === tempAssistantId
                    ? {...m, learnedCount: savedCount}
                    : m
                )
              );
            }
          })
          .catch(() => {});

        // Speak reply aloud immediately if autoSpeak enabled
        if (prefsRef.current.autoSpeak) {
          await speakText(spokenText, tempAssistantId);
        } else {
          handleResumeIdleOrWake();
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : TRANSLATIONS[localeRef.current].errors.askFailed;
        setErrorBanner(msg);
        setRobotState('error');
        isBusyRef.current = false;
        setTimeout(() => {
          handleResumeIdleOrWake();
        }, 2600);
      }
    },
    [handleResumeIdleOrWake, persistMemory, speakText, stopRecognition]
  );

  useEffect(() => {
    handleAskRef.current = handleAsk;
  }, [handleAsk]);

  // Continuous Wake-Word Listening ("Hey Koko") — supports same-sentence commands and paused follow-ups
  const startWakeListening = useCallback(() => {
    if (isBusyRef.current || micDeniedRef.current || !prefsRef.current.wakeWordEnabled) return;
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    const preserveArmed = Date.now() < commandArmedUntilRef.current;
    const savedArmedUntil = commandArmedUntilRef.current;

    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    recognitionModeRef.current = 'none';
    const prevRec = recognitionRef.current;
    recognitionRef.current = null;
    if (prevRec) {
      prevRec.onresult = null;
      prevRec.onerror = null;
      prevRec.onend = null;
      try {
        prevRec.abort();
      } catch {
        // ignore
      }
    }
    stopMicMeter();

    if (!preserveArmed) {
      clearArmedTimers();
      setInterimTranscript('');
    } else {
      commandArmedUntilRef.current = savedArmedUntil;
    }

    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = getSttLang(prefsRef.current.preferredLanguage);
    recognitionModeRef.current = 'wake';
    recognitionRef.current = rec;
    setRobotState(preserveArmed ? 'awake' : 'wake_listening');

    const submitArmedCommand = (rawCmd: string) => {
      const parsedCmd = parseWakePhrase(rawCmd);
      const clean = (parsedCmd.detected && parsedCmd.command ? parsedCmd.command : rawCmd).trim();
      clearArmedTimers();
      setInterimTranscript('');
      if (clean) {
        handleAskRef.current(clean);
      } else if (prefsRef.current.wakeWordEnabled && !isBusyRef.current) {
        setRobotState('wake_listening');
      }
    };

    const scheduleArmedSilenceSubmit = (cmdText: string) => {
      armedInterimTextRef.current = cmdText;
      if (armedExpireTimerRef.current) {
        clearTimeout(armedExpireTimerRef.current);
        armedExpireTimerRef.current = null;
      }
      if (armedSilenceTimerRef.current) {
        clearTimeout(armedSilenceTimerRef.current);
      }
      armedSilenceTimerRef.current = setTimeout(() => {
        const pending = armedInterimTextRef.current.trim();
        if (pending && !isBusyRef.current && recognitionModeRef.current === 'wake') {
          submitArmedCommand(pending);
        }
      }, 1350);
    };

    const armForFollowUp = (nowMs: number) => {
      lastWakeTriggerRef.current = nowMs;
      commandArmedUntilRef.current = nowMs + 10000;
      armedInterimTextRef.current = '';
      if (armedExpireTimerRef.current) clearTimeout(armedExpireTimerRef.current);
      armedExpireTimerRef.current = setTimeout(() => {
        if (!armedInterimTextRef.current.trim() && !isBusyRef.current && recognitionModeRef.current === 'wake') {
          clearArmedTimers();
          setInterimTranscript('');
          setRobotState('wake_listening');
        }
      }, 10000);
    };

    rec.onresult = (event) => {
      if (isBusyRef.current) return;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = (res[0]?.transcript || '').trim();
        if (!transcript) continue;

        const now = Date.now();

        // Already armed after "Hey Koko" — capture spoken question and auto-submit on final or 1.35s silence
        if (now < commandArmedUntilRef.current) {
          const parsed = parseWakePhrase(transcript);
          if (parsed.isStandaloneWake) {
            // User repeated "Hey Koko"; refresh armed window
            commandArmedUntilRef.current = now + 10000;
            continue;
          }
          const cmd = parsed.detected && parsed.command ? parsed.command : transcript;
          setInterimTranscript(cmd);
          if (res.isFinal) {
            submitArmedCommand(cmd);
            return;
          }
          scheduleArmedSilenceSubmit(cmd);
          continue;
        }

        const parsed = parseWakePhrase(transcript);
        if (!parsed.detected) continue;

        if (now - lastWakeTriggerRef.current > 1400) {
          playWakeChime();
          setRobotState('awake');
          armForFollowUp(now);
        }

        if (parsed.command) {
          setInterimTranscript(parsed.command);
          if (res.isFinal) {
            submitArmedCommand(parsed.command);
            return;
          }
          scheduleArmedSilenceSubmit(parsed.command);
          continue;
        }

        setInterimTranscript(TRANSLATIONS[localeRef.current].status.listeningForQuestion);
        if (res.isFinal) {
          return;
        }
      }
    };

    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        micDeniedRef.current = true;
        clearArmedTimers();
        setErrorBanner(TRANSLATIONS[localeRef.current].errors.micBlockedWake);
        updatePreferences({wakeWordEnabled: false});
        stopRecognition();
        setRobotState('idle');
      }
    };

    rec.onend = () => {
      const pending = armedInterimTextRef.current.trim();
      if (pending && !isBusyRef.current && prefsRef.current.wakeWordEnabled) {
        submitArmedCommand(pending);
        return;
      }
      if (
        recognitionModeRef.current === 'wake' &&
        prefsRef.current.wakeWordEnabled &&
        !isBusyRef.current &&
        !micDeniedRef.current
      ) {
        const fastRestart = Date.now() < commandArmedUntilRef.current;
        restartTimerRef.current = setTimeout(() => {
          startWakeListeningRef.current();
        }, fastRestart ? 50 : 220);
      }
    };

    try {
      rec.start();
    } catch {
      restartTimerRef.current = setTimeout(() => {
        if (prefsRef.current.wakeWordEnabled && !isBusyRef.current && !micDeniedRef.current) {
          startWakeListeningRef.current();
        }
      }, 450);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearArmedTimers, stopMicMeter, stopRecognition]);

  useEffect(() => {
    startWakeListeningRef.current = startWakeListening;
  }, [startWakeListening]);

  // Update preferences (debounced cloud save)
  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = {...prev, ...patch};
      saveLocalPreferences(next);

      const activeUser = userRef.current;
      if (activeUser) {
        if (prefsSaveTimerRef.current) clearTimeout(prefsSaveTimerRef.current);
        prefsSaveTimerRef.current = setTimeout(() => {
          saveCloudPreferences(activeUser.uid, next, !profileExistsRef.current)
            .then(() => setProfileExists(true))
            .catch((err) => console.error('Cloud preference save error:', err));
        }, 500);
      }
      return next;
    });
  }, []);

  const acquireWakeLock = useCallback(async (isAuto: boolean) => {
    if (!wakeLockSupported || wakeLockRef.current) return;
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    try {
      const nav = navigator as unknown as {
        wakeLock: {request: (type: 'screen') => Promise<{release: () => Promise<void>}>};
      };
      const sentinel = await nav.wakeLock.request('screen');
      wakeLockRef.current = sentinel;
      autoWakeLockRef.current = isAuto;
      setWakeLockActive(true);
    } catch {
      if (!isAuto) {
        setErrorBanner(TRANSLATIONS[localeRef.current].errors.wakeLockFailed);
      }
    }
  }, [wakeLockSupported]);

  // React to wakeWordEnabled toggle and language changes
  useEffect(() => {
    if (preferences.wakeWordEnabled) {
      micDeniedRef.current = false;
      void acquireWakeLock(true);
      if (!isBusyRef.current && recognitionModeRef.current !== 'oneshot') {
        startWakeListening();
      }
    } else {
      if (autoWakeLockRef.current && wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
        autoWakeLockRef.current = false;
        setWakeLockActive(false);
      }
      if (recognitionModeRef.current === 'wake') {
        stopRecognition();
        if (!isBusyRef.current) setRobotState('idle');
      }
    }
  }, [
    preferences.wakeWordEnabled,
    preferences.preferredLanguage,
    acquireWakeLock,
    startWakeListening,
    stopRecognition,
  ]);

  // Re-acquire wake lock and resume hands-free listening when returning to foreground
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && prefsRef.current.wakeWordEnabled) {
        void acquireWakeLock(true);
        if (!isBusyRef.current && recognitionModeRef.current !== 'wake' && !micDeniedRef.current) {
          startWakeListeningRef.current();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [acquireWakeLock]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopRecognition();
      stopSpeaking();
      wakeLockRef.current?.release().catch(() => {});
    };
  }, [stopRecognition]);

  // Fallback multi-codec MediaRecorder -> /api/transcribe for WebViews & browsers without SpeechRecognition
  const startCodecRecording = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErrorBanner(TRANSLATIONS[localeRef.current].errors.micUnsupported);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
      micStreamRef.current = stream;
      const mimeType = pickBestAudioCodec();
      const recorder = mimeType ? new MediaRecorder(stream, {mimeType}) : new MediaRecorder(stream);
      recordedChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      isBusyRef.current = true;
      setRobotState('recording');
      setInterimTranscript(TRANSLATIONS[localeRef.current].status.recordingFallbackHint);

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        micAudioCtxRef.current = ctx;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const loop = () => {
          if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') return;
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          setAmplitude(Math.min(1, Math.sqrt(sum / data.length) * 4.5));
          micRafRef.current = requestAnimationFrame(loop);
        };
        micRafRef.current = requestAnimationFrame(loop);
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const actualMime = recorder.mimeType || mimeType || 'audio/webm';
        mediaRecorderRef.current = null;
        stopMicMeter();
        setAmplitude(0);
        setInterimTranscript('');

        const blob = new Blob(recordedChunksRef.current, {type: actualMime});
        recordedChunksRef.current = [];
        if (blob.size < 400) {
          isBusyRef.current = false;
          handleResumeIdleOrWake();
          return;
        }

        try {
          setRobotState('searching');
          const audioBase64 = await blobToBase64(blob);
          const res = await fetch('/api/transcribe', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              audioBase64,
              mimeType: actualMime,
              language: prefsRef.current.preferredLanguage,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || TRANSLATIONS[localeRef.current].errors.transcribeFailed);
          }
          const transcript = typeof data.transcript === 'string' ? data.transcript.trim() : '';
          isBusyRef.current = false;
          if (transcript) {
            const parsed = parseWakePhrase(transcript);
            const cmd = parsed.detected && parsed.command ? parsed.command : transcript;
            handleAskRef.current(cmd);
          } else {
            handleResumeIdleOrWake();
          }
        } catch (err) {
          isBusyRef.current = false;
          setErrorBanner(
            err instanceof Error ? err.message : TRANSLATIONS[localeRef.current].errors.transcribeFailed
          );
          handleResumeIdleOrWake();
        }
      };

      recorder.start();
    } catch {
      stopMicMeter();
      isBusyRef.current = false;
      setErrorBanner(TRANSLATIONS[localeRef.current].errors.micDenied);
      handleResumeIdleOrWake();
    }
  }, [handleResumeIdleOrWake, stopMicMeter]);

  // One-shot tap-to-talk (SpeechRecognition with multi-codec MediaRecorder fallback)
  const startOneShotRecording = useCallback(() => {
    unlockAudioContext();
    stopSpeaking();
    stopRecognition();
    setErrorBanner(null);

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      playSoftTick();
      void startCodecRecording();
      return;
    }

    playSoftTick();
    isBusyRef.current = true;
    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = getSttLang(prefsRef.current.preferredLanguage);
    recognitionModeRef.current = 'oneshot';
    recognitionRef.current = rec;
    setRobotState('recording');
    setInterimTranscript('');
    startMicMeter();

    let capturedText = '';

    rec.onresult = (event) => {
      let interim = '';
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const t = res[0]?.transcript || '';
        if (res.isFinal) finalChunk += t;
        else interim += t;
      }
      if (finalChunk) capturedText = `${capturedText} ${finalChunk}`.trim();
      setInterimTranscript(finalChunk || interim || capturedText);
    };

    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        micDeniedRef.current = true;
        setErrorBanner(TRANSLATIONS[localeRef.current].errors.micDenied);
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setErrorBanner(`${TRANSLATIONS[localeRef.current].errors.micErrorPrefix} ${event.error}`);
      }
    };

    rec.onend = () => {
      stopMicMeter();
      recognitionModeRef.current = 'none';
      recognitionRef.current = null;
      const raw = capturedText.trim();
      setInterimTranscript('');
      isBusyRef.current = false;

      if (raw) {
        const parsed = parseWakePhrase(raw);
        const query = parsed.detected && parsed.command ? parsed.command : raw;
        handleAskRef.current(query);
      } else {
        handleResumeIdleOrWake();
      }
    };

    try {
      rec.start();
    } catch {
      isBusyRef.current = false;
      handleResumeIdleOrWake();
    }
  }, [handleResumeIdleOrWake, startCodecRecording, startMicMeter, stopMicMeter, stopRecognition]);

  const handleVisorTap = () => {
    unlockAudioContext();
    if (robotState === 'speaking') {
      handleStopSpeaking();
    } else if (robotState === 'recording') {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      } else {
        recognitionRef.current?.stop();
      }
    } else if (robotState === 'searching') {
      return;
    } else {
      startOneShotRecording();
    }
  };

  const setWakeWordActive = (enabled: boolean) => {
    unlockAudioContext();
    if (enabled && !speechSupported) {
      setErrorBanner(TRANSLATIONS[localeRef.current].errors.wakeUnsupported);
      return;
    }
    if (enabled) {
      playWakeChime();
      updatePreferences({wakeWordEnabled: true, autoSpeak: true});
    } else {
      updatePreferences({wakeWordEnabled: false});
    }
  };

  const handleToggleWakeLock = async () => {
    if (!wakeLockSupported) return;
    if (wakeLockActive) {
      await wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
      autoWakeLockRef.current = false;
      setWakeLockActive(false);
    } else {
      await acquireWakeLock(false);
    }
  };

  const handleChangeThinkingMode = (mode: 'quick' | 'deep') => {
    setThinkingMode(mode);
    try {
      localStorage.setItem('heykoko_thinking_mode', mode);
    } catch {
      // ignore
    }
  };

  const handleToggleLocation = () => {
    if (useLocation) {
      setUseLocation(false);
      coordsRef.current = null;
      try {
        localStorage.setItem('heykoko_use_location', '0');
      } catch {
        // ignore
      }
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorBanner(TRANSLATIONS[localeRef.current].errors.locationUnsupported);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        coordsRef.current = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setUseLocation(true);
        try {
          localStorage.setItem('heykoko_use_location', '1');
        } catch {
          // ignore
        }
      },
      () => {
        setErrorBanner(TRANSLATIONS[localeRef.current].errors.locationDenied);
      },
      {timeout: 8000}
    );
  };

  const handlePickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorBanner(TRANSLATIONS[localeRef.current].errors.invalidImage);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorBanner(TRANSLATIONS[localeRef.current].errors.imageTooLarge);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) return;
      setAttachedImage({
        base64: dataUrl.slice(commaIdx + 1),
        mimeType: file.type,
        previewUrl: dataUrl,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    unlockAudioContext();
    const trimmed = textInput.trim();
    if (!trimmed && !attachedImage) return;
    setTextInput('');
    handleAsk(trimmed, attachedImage);
  };

  const handleFeedback = async (messageId: string, feedback: MessageFeedback) => {
    setMessages((prev) => {
      const next = prev.map((m) => (m.id === messageId ? {...m, feedback} : m));
      if (!userRef.current) saveLocalMessages(next);
      return next;
    });

    if (userRef.current) {
      try {
        await updateCloudMessageFeedback(userRef.current.uid, messageId, feedback);
      } catch (err) {
        console.error('Feedback update error:', err);
      }
    }

    // Immediate adaptive learning from feedback
    if (feedback === 'too_long') {
      updatePreferences({responseLength: 'concise'});
      persistMemory('style', TRANSLATIONS[localeRef.current].errors.feedbackTooLong, 'feedback').catch(
        () => {}
      );
    } else if (feedback === 'too_short') {
      updatePreferences({responseLength: 'detailed'});
      persistMemory('style', TRANSLATIONS[localeRef.current].errors.feedbackTooShort, 'feedback').catch(
        () => {}
      );
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    const current = messagesRef.current;
    const idx = current.findIndex((m) => m.id === messageId);
    const idsToRemove = new Set<string>([messageId]);
    if (idx !== -1) {
      const target = current[idx];
      if (target.role === 'user' && current[idx + 1]?.role === 'assistant') {
        idsToRemove.add(current[idx + 1].id);
      } else if (target.role === 'assistant' && current[idx - 1]?.role === 'user') {
        idsToRemove.add(current[idx - 1].id);
      }
    }
    if (speakingMessageId && idsToRemove.has(speakingMessageId)) {
      stopSpeaking();
    }
    setMessages((prev) => {
      const next = prev.filter((m) => !idsToRemove.has(m.id));
      if (!userRef.current) saveLocalMessages(next);
      return next;
    });
    if (userRef.current) {
      for (const id of idsToRemove) {
        deleteCloudMessage(userRef.current.uid, id).catch((err) => {
          console.error('Delete message error:', err);
        });
      }
    }
  };

  const handleClearHistory = async () => {
    const toRemove = [...messagesRef.current];
    setMessages([]);
    if (!userRef.current) {
      saveLocalMessages([]);
      return;
    }
    for (const msg of toRemove) {
      deleteCloudMessage(userRef.current.uid, msg.id).catch(() => {});
    }
  };

  const handleTestVoice = async (voiceOverride?: VoiceOption) => {
    unlockAudioContext();
    setIsTestingVoice(true);
    const chosen = getRobotVoice(voiceOverride ?? prefsRef.current.preferredVoice);
    const langKey =
      prefsRef.current.preferredLanguage === 'es'
        ? 'es'
        : localeRef.current === 'fr'
          ? 'fr'
          : 'en';
    try {
      await speakText(chosen.sampleLine[langKey], null, chosen.id);
    } finally {
      setIsTestingVoice(false);
    }
  };

  const handleSignIn = async () => {
    try {
      setErrorBanner(null);
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorBanner(TRANSLATIONS[localeRef.current].errors.signInFailed);
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) => m.text.toLowerCase().includes(q));
  }, [historyQuery, messages]);

  const statusHeadline = useMemo(() => {
    switch (robotState) {
      case 'wake_listening':
        return t.status.wakeListening;
      case 'awake':
        return t.status.awake;
      case 'recording':
        return t.status.recording;
      case 'searching':
        return t.status.searching;
      case 'speaking':
        return t.status.speaking;
      case 'error':
        return t.status.error;
      default:
        return preferences.displayName
          ? t.status.readyWithName(preferences.displayName)
          : t.status.readyDefault;
    }
  }, [preferences.displayName, robotState, t]);

  const navItems: Array<{id: AppTab; label: string; icon: React.ComponentType<{className?: string}>}> = [
    {id: 'companion', label: t.nav.companion, icon: Radio},
    {id: 'history', label: t.nav.history, icon: History},
    {id: 'memory', label: t.nav.memory, icon: BookOpen},
    {id: 'settings', label: t.nav.settings, icon: Settings},
  ];

  const navigateToTab = (tab: AppTab) => {
    setShowPrivacy(false);
    setShowDownload(false);
    if (
      window.location.pathname === '/privacy' ||
      window.location.pathname === '/download'
    ) {
      window.history.replaceState(null, '', '/');
    }
    setActiveTab(tab);
  };

  const openDownloadPage = () => {
    setShowPrivacy(false);
    setShowDownload(true);
    window.history.replaceState(null, '', '/download');
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#0F1115] text-[#F2F0EC]">
      {/* Top Bar Contract: [Brand wordmark] — [4 concise nav links] — [EN/FR + primary action] */}
      <header className="sticky top-0 z-30 h-[56px] sm:h-[64px] bg-[#0F1115]/90 backdrop-blur-md border-b border-white/[0.06] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-6 pt-safe">
        <button
          type="button"
          onClick={() => navigateToTab('companion')}
          className="font-display text-xl font-bold tracking-tight text-[#F2F0EC] whitespace-nowrap shrink-0 cursor-pointer"
        >
          heykoko
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateToTab(item.id)}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                !showPrivacy && !showDownload && activeTab === item.id
                  ? 'border-[#F5A623] text-[#F2F0EC]'
                  : 'border-transparent text-[#9AA0AD] hover:text-[#F2F0EC]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <a
            href="/download"
            onClick={(e) => {
              e.preventDefault();
              openDownloadPage();
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              showDownload
                ? 'border-[#F5A623] text-[#F2F0EC]'
                : 'border-transparent text-[#FFBE4D] hover:text-[#FFE3A8]'
            }`}
          >
            {locale === 'fr' ? 'Télécharger' : 'Download'}
          </a>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {/* Compact EN / FR language switcher */}
          <div
            role="group"
            aria-label={t.nav.switchLangLabel}
            className="inline-flex items-center rounded-xl bg-[#161920] border border-white/10 p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => updatePreferences({preferredLanguage: 'en'})}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[28px] ${
                locale === 'en'
                  ? 'bg-[#F5A623] text-[#111317]'
                  : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => updatePreferences({preferredLanguage: 'fr'})}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[28px] ${
                locale === 'fr'
                  ? 'bg-[#F5A623] text-[#111317]'
                  : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
              }`}
            >
              FR
            </button>
          </div>

          <PWAInstallButton compact locale={locale} onOpenDownload={openDownloadPage} />
          {!user && authReady && (
            <button
              type="button"
              onClick={handleSignIn}
              className="hidden sm:inline-flex items-center rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F2F0EC] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.signIn}
            </button>
          )}
          {user && (
            <button
              type="button"
              onClick={() => navigateToTab('settings')}
              className="hidden sm:inline-flex items-center rounded-xl bg-white/5 border border-white/10 px-3 py-1.5 text-xs font-medium text-[#9AA0AD] hover:text-[#F2F0EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user.displayName?.split(' ')[0] || t.nav.account}
            </button>
          )}
        </div>
      </header>

      <MobileChromeInstallBar locale={locale} />

      {/* Error Notice */}
      {errorBanner && (
        <div className="px-4 sm:px-6 lg:px-8 pt-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 rounded-xl bg-[#2A1715] border border-[#F26B5B]/35 px-4 py-2.5 text-xs sm:text-sm text-[#F9B4AC]">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#F26B5B]" />
              <span className="truncate">{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-xs font-medium text-[#F2F0EC] hover:underline whitespace-nowrap cursor-pointer"
            >
              {t.common.dismiss}
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-[76px] md:pb-6">
        {showPrivacy ? (
          <PrivacyPolicyView
            locale={locale}
            onBack={() => {
              setShowPrivacy(false);
              if (window.location.pathname === '/privacy') {
                window.history.replaceState(null, '', '/');
              }
            }}
          />
        ) : showDownload ? (
          <DownloadView
            locale={locale}
            onBack={() => {
              setShowDownload(false);
              if (window.location.pathname === '/download') {
                window.history.replaceState(null, '', '/');
              }
            }}
          />
        ) : (
        <>
        {activeTab === 'companion' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10 grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch lg:min-h-[calc(100dvh-110px)]">
            {/* Left / Dominant Focal Stage: Robot Visor & Voice Controls */}
            <section className="lg:col-span-6 xl:col-span-7 flex flex-col items-center justify-center gap-6 sm:gap-7">
              <KokoVisor
                state={robotState}
                amplitude={amplitude}
                interimTranscript={interimTranscript}
                onTap={handleVisorTap}
                ariaLabel={t.companion.visorAria}
              />

              <div className="text-center space-y-1.5">
                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F2F0EC] text-balance">
                  {statusHeadline}
                </h1>
                <p className="text-xs sm:text-sm text-[#9AA0AD]">
                  {preferences.wakeWordEnabled
                    ? t.status.subWakeActive
                    : t.status.subDefault}
                </p>
              </div>

              {/* Primary tactile voice triggers */}
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={handleVisorTap}
                  aria-label={
                    robotState === 'recording'
                      ? t.companion.finishSpeaking
                      : robotState === 'speaking'
                        ? t.companion.stopSpeaking
                        : t.companion.talkToKoko
                  }
                  className={`w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE4D] ${
                    robotState === 'recording'
                      ? 'bg-[#FFD073] text-[#111317] scale-105'
                      : robotState === 'speaking'
                        ? 'bg-[#252A35] text-[#F5A623] border border-[#F5A623]/60'
                        : 'bg-[#F5A623] text-[#111317] hover:bg-[#FFBE4D]'
                  }`}
                >
                  {robotState === 'speaking' || robotState === 'recording' ? (
                    <Square className="w-6 h-6 fill-current" />
                  ) : (
                    <Mic className="w-7 h-7" />
                  )}
                </button>

                <div
                  role="group"
                  aria-label={t.companion.handsFreeAria}
                  className={`inline-flex items-center gap-2 rounded-2xl border p-1.5 pl-3 transition-colors min-h-[48px] ${
                    preferences.wakeWordEnabled
                      ? 'bg-[#F5A623]/10 border-[#F5A623]/55'
                      : 'bg-[#161920] border-white/10'
                  }`}
                >
                  {preferences.wakeWordEnabled ? (
                    <Mic className="w-4 h-4 text-[#F5A623] shrink-0" />
                  ) : (
                    <MicOff className="w-4 h-4 text-[#9AA0AD] shrink-0" />
                  )}
                  <span className="text-xs sm:text-sm font-medium text-[#F2F0EC] whitespace-nowrap">
                    {t.companion.wakeOn}
                  </span>
                  <div className="inline-flex items-center rounded-xl bg-[#0F1115] border border-white/[0.08] p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setWakeWordActive(true)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[30px] ${
                        preferences.wakeWordEnabled
                          ? 'bg-[#F5A623] text-[#111317]'
                          : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
                      }`}
                    >
                      {t.companion.activeOn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setWakeWordActive(false)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[30px] ${
                        !preferences.wakeWordEnabled
                          ? 'bg-[#252A35] text-[#F2F0EC]'
                          : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
                      }`}
                    >
                      {t.companion.activeOff}
                    </button>
                  </div>
                </div>
              </div>

              {/* Clean text + camera input bar */}
              <div className="w-full max-w-[440px] space-y-2">
                {attachedImage && (
                  <div className="inline-flex items-center gap-2 rounded-xl bg-[#161920] border border-white/10 p-1.5 pr-2.5">
                    <img
                      src={attachedImage.previewUrl}
                      alt={t.companion.photoAlt}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg object-cover"
                    />
                    <span className="text-xs text-[#C7CCD6]">{t.companion.photoAttached}</span>
                    <button
                      type="button"
                      onClick={() => setAttachedImage(null)}
                      aria-label={t.companion.removePhoto}
                      className="p-1 rounded-md text-[#9AA0AD] hover:text-[#F2F0EC] hover:bg-white/10 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <form
                  onSubmit={handleTextSubmit}
                  className="w-full flex items-center gap-1.5 rounded-2xl bg-[#161920] border border-white/10 p-1.5 focus-within:border-[#F5A623]/60 transition-colors"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handlePickImage}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label={t.companion.showPhotoAria}
                    title={t.companion.showPhotoAria}
                    className="w-10 h-10 rounded-xl text-[#9AA0AD] flex items-center justify-center hover:text-[#F5A623] hover:bg-white/5 transition-colors cursor-pointer shrink-0"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    maxLength={1000}
                    placeholder={
                      attachedImage
                        ? t.companion.placeholderPhoto
                        : t.companion.placeholderDefault
                    }
                    className="flex-1 bg-transparent px-2 py-2.5 text-sm text-[#F2F0EC] placeholder:text-[#6F7685] focus:outline-none min-w-0"
                  />
                  <button
                    type="submit"
                    disabled={(!textInput.trim() && !attachedImage) || robotState === 'searching'}
                    aria-label={t.companion.sendAria}
                    className="w-10 h-10 rounded-xl bg-white/10 text-[#F2F0EC] flex items-center justify-center hover:bg-[#F5A623] hover:text-[#111317] disabled:opacity-35 transition-colors cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>

                {/* Quick 5-voice selector + Fast/Deep reasoning toggle */}
                <div className="flex items-center justify-center gap-1.5 flex-wrap pt-1">
                  {ROBOT_VOICES.map((voice) => {
                    const active = preferences.preferredVoice === voice.id;
                    return (
                      <button
                        key={voice.id}
                        type="button"
                        onClick={() => {
                          unlockAudioContext();
                          updatePreferences({preferredVoice: voice.id});
                          handleTestVoice(voice.id);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                          active
                            ? 'bg-[#F5A623]/15 text-[#FFBE4D] border border-[#F5A623]/50'
                            : 'bg-white/[0.03] text-[#8E94A0] border border-white/[0.06] hover:text-[#F2F0EC] hover:border-white/15'
                        }`}
                      >
                        {voice.id}
                      </button>
                    );
                  })}

                  <div className="w-px h-5 bg-white/10 mx-0.5 hidden sm:block" aria-hidden="true" />

                  <div className="inline-flex items-center rounded-lg bg-white/[0.03] border border-white/[0.06] p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleChangeThinkingMode('quick')}
                      className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer min-h-[30px] ${
                        thinkingMode === 'quick'
                          ? 'bg-[#252A35] text-[#F2F0EC]'
                          : 'text-[#8E94A0] hover:text-[#F2F0EC]'
                      }`}
                    >
                      {t.companion.modeFast}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChangeThinkingMode('deep')}
                      className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer min-h-[30px] ${
                        thinkingMode === 'deep'
                          ? 'bg-[#F5A623]/15 text-[#FFBE4D]'
                          : 'text-[#8E94A0] hover:text-[#F2F0EC]'
                      }`}
                    >
                      {t.companion.modeDeep}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Right Column: Live Conversation & Grounded Sources */}
            <section className="lg:col-span-6 xl:col-span-5 flex flex-col rounded-3xl bg-[#13161C]/80 border border-white/[0.06] overflow-hidden min-h-[320px] lg:max-h-[calc(100dvh-140px)]">
              <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between gap-4">
                <span className="font-display text-sm font-semibold text-[#F2F0EC]">
                  {t.companion.conversationTitle}
                </span>
                <span className="text-xs text-[#6F7685] font-mono tabular-nums">
                  {t.companion.memoryCount(memories.length)}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto subtle-scroll p-5">
                <ConversationFeed
                  messages={messages}
                  speakingMessageId={speakingMessageId}
                  locale={locale}
                  onReplay={(msg) => speakText(msg.spokenText || msg.text, msg.id)}
                  onStopSpeaking={handleStopSpeaking}
                  onFeedback={handleFeedback}
                  onDelete={handleDeleteMessage}
                  onQuickAsk={(q) => {
                    unlockAudioContext();
                    handleAsk(q, null);
                  }}
                />
                <div ref={feedEndRef} />
              </div>

              {memories.length === 0 && messages.length > 0 && (
                <div className="px-5 py-2.5 border-t border-white/[0.06] flex items-center gap-2 text-xs text-[#9AA0AD]">
                  <Sparkles className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
                  <span>{t.companion.firstMemoryHint}</span>
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F2F0EC]">
                  {t.history.title}
                </h1>
                <p className="mt-1.5 text-sm text-[#9AA0AD]">
                  {t.history.subtitle(messages.length)}
                </p>
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 text-xs font-medium text-[#9AA0AD] hover:text-[#F26B5B] hover:border-[#F26B5B]/40 transition-colors cursor-pointer min-h-[38px]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.history.clearAll}</span>
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#6F7685] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historyQuery}
                onChange={(e) => setHistoryQuery(e.target.value)}
                placeholder={t.history.searchPlaceholder}
                className="w-full rounded-xl bg-[#161920] border border-white/10 pl-10 pr-4 py-2.5 text-sm text-[#F2F0EC] placeholder:text-[#6F7685] focus:outline-none focus:border-[#F5A623]/60 min-h-[44px]"
              />
            </div>

            <ConversationFeed
              messages={filteredHistory}
              speakingMessageId={speakingMessageId}
              locale={locale}
              onReplay={(msg) => speakText(msg.spokenText || msg.text, msg.id)}
              onStopSpeaking={handleStopSpeaking}
              onFeedback={handleFeedback}
              onDelete={handleDeleteMessage}
              emptyHint={historyQuery ? t.feed.emptyNoMatch : t.feed.emptyHistory}
            />
          </div>
        )}

        {activeTab === 'memory' && (
          <MemoryView
            memories={memories}
            locale={locale}
            onAdd={async (cat, fact) => {
              await persistMemory(cat, fact, 'manual');
            }}
            onUpdate={async (id, cat, fact) => {
              setMemories((prev) => {
                const next = prev.map((m) =>
                  m.id === id ? {...m, category: cat, fact, updatedAtMs: Date.now()} : m
                );
                if (!userRef.current) saveLocalMemories(next);
                return next;
              });
              if (userRef.current) {
                await updateCloudMemory(userRef.current.uid, id, cat, fact);
              }
            }}
            onDelete={async (id) => {
              setMemories((prev) => {
                const next = prev.filter((m) => m.id !== id);
                if (!userRef.current) saveLocalMemories(next);
                return next;
              });
              if (userRef.current) {
                await deleteCloudMemory(userRef.current.uid, id);
              }
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            preferences={preferences}
            user={user}
            authReady={authReady}
            wakeLockActive={wakeLockActive}
            wakeLockSupported={wakeLockSupported}
            isTestingVoice={isTestingVoice}
            thinkingMode={thinkingMode}
            useLocation={useLocation}
            locale={locale}
            onChangeThinkingMode={handleChangeThinkingMode}
            onToggleLocation={handleToggleLocation}
            onUpdatePrefs={updatePreferences}
            onTestVoice={handleTestVoice}
            onToggleWakeLock={handleToggleWakeLock}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onClearHistory={handleClearHistory}
            onOpenPrivacy={() => {
              setShowPrivacy(true);
              window.history.replaceState(null, '', '/privacy');
            }}
            onOpenDownload={openDownloadPage}
          />
        )}
        </>
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label={t.nav.mobileNavLabel}
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0F1115]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-4 pb-safe"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = !showPrivacy && !showDownload && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateToTab(item.id)}
              className={`flex flex-col items-center justify-center py-2.5 min-h-[56px] transition-colors cursor-pointer ${
                active ? 'text-[#F5A623]' : 'text-[#6F7685]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium mt-1 leading-none">
                {item.id === 'companion' ? t.nav.companionMobile : item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator locale={locale} />
    </div>
  );
}
