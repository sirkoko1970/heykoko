export type AppLocale = 'en' | 'fr';

export function resolveUiLocale(preferredLanguage: string): AppLocale {
  if (preferredLanguage === 'fr') return 'fr';
  if (preferredLanguage === 'en') return 'en';
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('fr')) {
    return 'fr';
  }
  return 'en';
}

export interface Translations {
  nav: {
    companion: string;
    companionMobile: string;
    history: string;
    memory: string;
    settings: string;
    signIn: string;
    account: string;
    mobileNavLabel: string;
    switchLangLabel: string;
  };
  common: {
    dismiss: string;
    you: string;
    cancel: string;
    save: string;
  };
  status: {
    wakeListening: string;
    awake: string;
    recording: string;
    searching: string;
    speaking: string;
    error: string;
    readyWithName: (name: string) => string;
    readyDefault: string;
    subWakeActive: string;
    subDefault: string;
    listeningForQuestion: string;
    recordingFallbackHint: string;
  };
  companion: {
    visorAria: string;
    finishSpeaking: string;
    stopSpeaking: string;
    talkToKoko: string;
    wakeOn: string;
    wakeEnable: string;
    handsFreeLabel: string;
    activeOn: string;
    activeOff: string;
    handsFreeAria: string;
    photoAttached: string;
    photoAlt: string;
    removePhoto: string;
    showPhotoAria: string;
    placeholderDefault: string;
    placeholderPhoto: string;
    sendAria: string;
    conversationTitle: string;
    memoryCount: (n: number) => string;
    firstMemoryHint: string;
    defaultPhotoQuestion: string;
    modeFast: string;
    modeDeep: string;
  };
  feed: {
    emptyDefault: string;
    emptyNoMatch: string;
    emptyHistory: string;
    quickStarters: string[];
    learnedNotes: (n: number) => string;
    deepThinkingBadge: string;
    liveVerifiedBadge: string;
    webSources: string;
    speak: string;
    stop: string;
    helpful: string;
    helpfulAria: string;
    tooLong: string;
    inaccurateAria: string;
    deleteAria: string;
    deleteLabel: string;
    attachedPhotoAlt: string;
  };
  history: {
    title: string;
    subtitle: (n: number) => string;
    clearAll: string;
    searchPlaceholder: string;
  };
  memory: {
    title: string;
    description: string;
    categoryAria: string;
    placeholder: string;
    save: string;
    noteCount: (n: number) => string;
    emptyAll: string;
    emptyCategory: (label: string) => string;
    editAria: string;
    deleteAria: string;
    saveEditAria: string;
    cancelEditAria: string;
    categories: {
      all: string;
      profile: string;
      preference: string;
      interest: string;
      location: string;
      style: string;
    };
    sources: {
      auto: string;
      manual: string;
      feedback: string;
    };
  };
  voices: Record<
    'Kore' | 'Puck' | 'Zephyr' | 'Charon' | 'Fenrir' | 'Mei' | 'Yuki' | 'Sora' | 'Priya',
    {label: string; vibe: string}
  >;
  settings: {
    title: string;
    subtitle: string;
    accountTitle: string;
    signedInAs: (name: string) => string;
    guestMode: string;
    signedInDesc: string;
    guestDesc: string;
    signOut: string;
    signInGoogle: string;
    displayNameLabel: string;
    displayNamePlaceholder: string;
    voiceTitle: string;
    classicVoicesLabel: string;
    asianVoicesLabel: string;
    previewVoice: string;
    playing: string;
    hearSample: string;
    spokenLangLabel: string;
    langAuto: string;
    langEn: string;
    langFr: string;
    langEs: string;
    langDe: string;
    langIt: string;
    langPt: string;
    autoSpeak: string;
    cloudTtsTitle: string;
    cloudTtsDesc: string;
    commTitle: string;
    answerLength: string;
    lengthConcise: string;
    lengthBalanced: string;
    lengthDetailed: string;
    tone: string;
    toneFriendly: string;
    toneCalm: string;
    toneDirect: string;
    reasoningDepth: string;
    quickAnswers: string;
    deepThinking: string;
    useLocation: string;
    useLocationDesc: string;
    installTitle: string;
    installDesc: string;
    wakeTitle: string;
    wakeDesc: string;
    wakeLockTitle: string;
    wakeLockDesc: string;
    apkTitle: string;
    apkDesc: string;
    copyUrl: string;
    copiedUrl: string;
    downloadConfig: string;
    privacyTitle: string;
    clearHistoryDesc: string;
    clearHistoryBtn: string;
    playDisclosure: string;
    viewPrivacy: string;
  };
  pwa: {
    installApp: string;
    installOnPhone: string;
    guideTitle: string;
    closeAria: string;
    iosStep1Prefix: string;
    iosStep1Suffix: string;
    iosStep2: string;
    iosStep3: string;
    androidStep1: string;
    androidStep2: string;
    androidStep3: string;
    gotIt: string;
    offlineBanner: string;
    scanQrHint: string;
    copyLink: string;
    copiedLink: string;
    androidTab: string;
    iphoneTab: string;
    openDownloadPage: string;
    openInNewTab: string;
    openInChromeApp: string;
    iframeChromeNote: string;
    inAppBrowserNote: string;
    androidMenuHint: string;
    chromeReadyHint: string;
    installBannerTitle: string;
    installBannerAction: string;
  };
  downloadPage: {
    back: string;
    title: string;
    subtitle: string;
    installNow: string;
    howToInstallChrome: string;
    installedLabel: string;
    scanTitle: string;
    directLinkLabel: string;
    copyLink: string;
    copiedLink: string;
    shareLink: string;
    androidHeading: string;
    androidSteps: string[];
    iphoneHeading: string;
    iphoneSteps: string[];
    packageHeading: string;
    packageDesc: string;
    pwabuilderBtn: string;
    downloadTwaBtn: string;
  };
  privacy: {
    back: string;
    title: string;
    updated: string;
    sections: Array<{heading: string; body: string}>;
  };
  errors: {
    cloudLoadFailed: string;
    voiceFallbackSuffix: string;
    askFailed: string;
    micBlockedWake: string;
    micUnsupported: string;
    micDenied: string;
    micErrorPrefix: string;
    wakeUnsupported: string;
    wakeLockFailed: string;
    locationUnsupported: string;
    locationDenied: string;
    invalidImage: string;
    imageTooLarge: string;
    signInFailed: string;
    transcribeFailed: string;
    feedbackTooLong: string;
    feedbackTooShort: string;
  };
}

export const TRANSLATIONS: Record<AppLocale, Translations> = {
  en: {
    nav: {
      companion: 'Companion',
      companionMobile: 'Talk',
      history: 'History',
      memory: 'Memory',
      settings: 'Settings',
      signIn: 'Sign in',
      account: 'Account',
      mobileNavLabel: 'Mobile navigation',
      switchLangLabel: 'Switch language to French',
    },
    common: {
      dismiss: 'Dismiss',
      you: 'You',
      cancel: 'Cancel',
      save: 'Save',
    },
    status: {
      wakeListening: 'Active · Say "Hey Koko"',
      awake: "I'm listening…",
      recording: 'Hearing you now',
      searching: 'Searching the web…',
      speaking: 'Speaking back',
      error: 'Something interrupted me',
      readyWithName: (name) => `Ready, ${name}`,
      readyDefault: 'Tap to talk or say "Hey Koko"',
      subWakeActive:
        'Hands-free is ON — say "Hey Koko" and your question anytime for an automatic voice reply.',
      subDefault: 'Searches the live web and answers you by voice.',
      listeningForQuestion: 'Listening for your question…',
      recordingFallbackHint: 'Recording… tap Koko when finished',
    },
    companion: {
      visorAria: 'Tap Koko face to speak or stop',
      finishSpeaking: 'Finish speaking',
      stopSpeaking: 'Stop Koko speaking',
      talkToKoko: 'Talk to Koko',
      wakeOn: 'Active Koko',
      wakeEnable: 'Active Koko',
      handsFreeLabel: 'Hands-free Hey Koko',
      activeOn: 'ON',
      activeOff: 'OFF',
      handsFreeAria: 'Toggle hands-free Active Koko all the time',
      photoAttached: 'Photo attached',
      photoAlt: 'Photo ready to show Koko',
      removePhoto: 'Remove attached photo',
      showPhotoAria: 'Show Koko a photo',
      placeholderDefault: 'Ask anything, paste a link, or talk…',
      placeholderPhoto: 'Ask about this photo…',
      sendAria: 'Send question',
      conversationTitle: 'Conversation',
      memoryCount: (n) => `${n} ${n === 1 ? 'memory' : 'memories'}`,
      firstMemoryHint: 'Tell Koko your name or preferred style so it adapts to you.',
      defaultPhotoQuestion: 'What is in this photo? Explain clearly.',
      modeFast: 'Fast',
      modeDeep: 'Deep',
    },
    feed: {
      emptyDefault:
        'Say "Hey Koko", snap a photo, or ask a question below to search the live web and hear Koko speak back.',
      emptyNoMatch: 'No messages match your search.',
      emptyHistory: 'Your conversations with heykoko will appear here.',
      quickStarters: [
        'Let’s talk about anything — surprise me with a cool topic!',
        'Explain black holes in 2 simple sentences',
        "What's the weather like in Montreal right now?",
        'Tell me a witty joke or a short bedtime story',
      ],
      learnedNotes: (n) => `Learned ${n} ${n === 1 ? 'note' : 'notes'}`,
      deepThinkingBadge: 'Deep thought',
      liveVerifiedBadge: 'Live data',
      webSources: 'Web sources',
      speak: 'Speak',
      stop: 'Stop',
      helpful: 'Helpful',
      helpfulAria: 'Helpful answer',
      tooLong: 'Too long',
      inaccurateAria: 'Inaccurate answer',
      deleteAria: 'Delete conversation',
      deleteLabel: 'Delete',
      attachedPhotoAlt: 'Attached photo shown to Koko',
    },
    history: {
      title: 'Conversation History',
      subtitle: (n) =>
        `${n} saved ${n === 1 ? 'message' : 'messages'} with web sources and voice replay.`,
      clearAll: 'Clear all',
      searchPlaceholder: 'Search past questions and answers…',
    },
    memory: {
      title: 'What Koko remembers',
      description:
        'As you talk to heykoko, it picks up your preferences, interests, and communication style to give sharper answers over time. Edit or remove anything here.',
      categoryAria: 'Memory category',
      placeholder: 'Teach Koko something (e.g. Answer in French and keep replies brief)',
      save: 'Save',
      noteCount: (n) => `${n} ${n === 1 ? 'note' : 'notes'}`,
      emptyAll: 'No memories saved yet. Keep chatting with heykoko or teach it a preference above.',
      emptyCategory: (label) => `No ${label.toLowerCase()} memories yet.`,
      editAria: 'Edit memory',
      deleteAria: 'Delete memory',
      saveEditAria: 'Save edit',
      cancelEditAria: 'Cancel edit',
      categories: {
        all: 'All',
        profile: 'Profile',
        preference: 'Preference',
        interest: 'Interest',
        location: 'Location',
        style: 'Style',
      },
      sources: {
        auto: 'Learned from chat',
        manual: 'Added by you',
        feedback: 'From feedback',
      },
    },
    voices: {
      Kore: {label: 'Kore · Warm', vibe: 'Gentle & friendly companion'},
      Puck: {label: 'Puck · Bright', vibe: 'Energetic & upbeat robot'},
      Zephyr: {label: 'Zephyr · Crisp', vibe: 'Clear futuristic assistant'},
      Charon: {label: 'Charon · Deep', vibe: 'Steady low-pitched calm voice'},
      Fenrir: {label: 'Fenrir · Bold', vibe: 'Confident & resonant speaker'},
      Mei: {label: 'Mei · Soft', vibe: 'Gentle East Asian woman'},
      Yuki: {label: 'Yuki · Light', vibe: 'Polite crisp Japanese woman'},
      Sora: {label: 'Sora · Lively', vibe: 'Cheerful modern Korean woman'},
      Priya: {label: 'Priya · Graceful', vibe: 'Articulate South Asian woman'},
    },
    settings: {
      title: 'Settings',
      subtitle:
        "Customize Koko's voice, communication style, hands-free wake word, and phone installation.",
      accountTitle: 'Account & Cloud Memory',
      signedInAs: (name) => `Signed in as ${name}`,
      guestMode: 'Guest mode (saved on this device)',
      signedInDesc:
        'Your memories, conversation history, and voice preferences sync across your phone and desktop.',
      guestDesc:
        'Sign in with Google so Koko keeps what it learns across your phone and computer.',
      signOut: 'Sign out',
      signInGoogle: 'Sign in with Google',
      displayNameLabel: 'What should Koko call you?',
      displayNamePlaceholder: 'Your first name or nickname',
      voiceTitle: 'Voice & Speech',
      classicVoicesLabel: 'Classic robot voices',
      asianVoicesLabel: 'Asian woman voices',
      previewVoice: 'Preview active voice',
      playing: 'Playing…',
      hearSample: 'Hear sample',
      spokenLangLabel: 'App & spoken language',
      langAuto: 'Auto-detect',
      langEn: 'English',
      langFr: 'Français (French)',
      langEs: 'Español',
      langDe: 'Deutsch',
      langIt: 'Italiano',
      langPt: 'Português',
      autoSpeak: 'Auto-speak answers',
      cloudTtsTitle: 'Natural AI voice engine',
      cloudTtsDesc:
        'Uses Gemini speech synthesis for warm, expressive replies. Turn off for instant device voice.',
      commTitle: 'Communication Style',
      answerLength: 'Answer length',
      lengthConcise: 'Concise',
      lengthBalanced: 'Balanced',
      lengthDetailed: 'Detailed',
      tone: 'Tone',
      toneFriendly: 'Friendly',
      toneCalm: 'Calm',
      toneDirect: 'Direct',
      reasoningDepth: 'Reasoning depth',
      quickAnswers: 'Quick answers',
      deepThinking: 'Deep thinking',
      useLocation: 'Use my location',
      useLocationDesc: 'For local weather & nearby info',
      installTitle: 'Phone Install & Wake Word',
      installDesc:
        'Install heykoko on your phone home screen to open it full-screen like a dedicated robot companion. Keep the screen open with "Hey Koko" enabled for hands-free voice answers. Note: mobile browsers pause microphones when the screen locks.',
      wakeTitle: 'Hands-free "Hey Koko" wake word',
      wakeDesc:
        'Continuously listens for "Hey Koko" (English & French variants) while the app is open.',
      wakeLockTitle: 'Keep phone screen awake',
      wakeLockDesc:
        'Prevents your phone from sleeping while Koko is sitting on your desk listening.',
      apkTitle: 'Build an Android APK or Google Play bundle',
      apkDesc:
        'This server cannot compile binary `.apk` files directly, so download your Android setup config below and paste your live app URL into PWABuilder (free) to generate a signed `.apk` or Google Play `.aab` package in under a minute.',
      copyUrl: 'Copy app URL',
      copiedUrl: 'Copied!',
      downloadConfig: 'Download Android config',
      privacyTitle: 'Privacy & Data',
      clearHistoryDesc:
        'Clear your visible conversation history while keeping your saved memories intact.',
      clearHistoryBtn: 'Clear conversation history',
      playDisclosure:
        'Google Play Store compliant privacy disclosure for microphone, camera, and account data.',
      viewPrivacy: 'View Privacy Policy',
    },
    pwa: {
      installApp: 'Install App',
      installOnPhone: 'Install on Phone',
      guideTitle: 'Install heykoko on your phone',
      closeAria: 'Close install guide',
      iosStep1Prefix: 'Tap the',
      iosStep1Suffix: 'Share button in Safari.',
      iosStep2: 'Scroll down and select Add to Home Screen.',
      iosStep3: 'Open heykoko from your home screen, allow the microphone, and say Hey Koko.',
      androidStep1: 'Open this page in Chrome on Android or Edge/Chrome on desktop.',
      androidStep2: 'Open the browser menu and tap Install app or Add to Home Screen.',
      androidStep3: 'Launch heykoko full-screen and enable Hey Koko wake word.',
      gotIt: 'Got it',
      offlineBanner: 'Offline — live web search requires an internet connection.',
      scanQrHint: 'Scan with your phone camera to open and install heykoko.',
      copyLink: 'Copy link',
      copiedLink: 'Link copied',
      androidTab: 'Android',
      iphoneTab: 'iPhone / iPad',
      openDownloadPage: 'Open download page',
      openInNewTab: 'Open in Chrome tab to install',
      openInChromeApp: 'Open in Chrome app',
      iframeChromeNote:
        'Chrome blocks app installs inside embedded preview frames. Open heykoko in its own Chrome tab first, then tap Install.',
      inAppBrowserNote:
        'You are inside an in-app browser that blocks app installs. Open this link in Google Chrome to install heykoko on your phone.',
      androidMenuHint:
        'In Chrome on Android, tap the ⋮ menu (top right), then tap Install app or Add to Home screen.',
      chromeReadyHint:
        'Ready to install — if Chrome does not pop up automatically, tap ⋮ → Install app in Chrome.',
      installBannerTitle: 'Install heykoko on your phone',
      installBannerAction: 'Install',
    },
    downloadPage: {
      back: 'Back to heykoko',
      title: 'Download heykoko for Android & iPhone',
      subtitle:
        'Install heykoko directly onto your phone home screen for full-screen voice chat, instant web answers, and offline app loading.',
      installNow: 'Install heykoko on this device',
      howToInstallChrome: 'Install via Chrome ⋮ menu',
      installedLabel: 'heykoko is already installed on this device',
      scanTitle: 'Scan with your phone camera',
      directLinkLabel: 'Direct download link',
      copyLink: 'Copy link',
      copiedLink: 'Copied',
      shareLink: 'Share link',
      androidHeading: 'Install on Android (Chrome)',
      androidSteps: [
        'Tap the Install button above or open this link in Chrome on your Android phone.',
        'Tap the three-dot menu in Chrome, then choose Install app or Add to Home Screen.',
        'Open heykoko from your app drawer, allow the microphone, and say "Hey Koko".',
      ],
      iphoneHeading: 'Install on iPhone / iPad (Safari)',
      iphoneSteps: [
        'Open this link in Safari on your iPhone or iPad.',
        'Tap the Share icon at the bottom of the screen.',
        'Tap Add to Home Screen, then launch heykoko full-screen.',
      ],
      packageHeading: 'Android APK / Google Play bundle (.aab)',
      packageDesc:
        'To build a signed APK or Google Play App Bundle from your published URL, open PWABuilder (1-click) or download the Bubblewrap config below.',
      pwabuilderBtn: 'Build APK / AAB on PWABuilder',
      downloadTwaBtn: 'Download twa-manifest.json',
    },
    privacy: {
      back: 'Back to heykoko',
      title: 'Privacy Policy — heykoko',
      updated: 'Last updated: January 2027',
      sections: [
        {
          heading: '1. Voice & Microphone',
          body: 'heykoko accesses your microphone only after you grant permission, so it can detect "Hey Koko" and transcribe your spoken questions. Speech recognition runs through your device browser engine, and audio is not permanently stored by heykoko.',
        },
        {
          heading: '2. Photos & Camera',
          body: 'When you choose to attach a photo, it is sent securely to our server and the Gemini API solely to answer your question. Photos are not uploaded to permanent cloud storage.',
        },
        {
          heading: '3. Approximate Location',
          body: 'Location sharing is optional and disabled by default. If you turn it on in Settings, approximate coordinates are sent with your question to improve local weather and nearby answers. Coordinates are not saved in your account database.',
        },
        {
          heading: '4. Conversations & Learned Memory',
          body: 'In guest mode, your conversation history, preferences, and learned notes are stored locally on your device. If you sign in with Google, they are synced securely to your private Firebase Firestore space, isolated strictly to your account. You can edit or delete any memory or clear your history anytime from the app.',
        },
        {
          heading: '5. Third-Party Services',
          body: 'Questions and optional speech synthesis requests are processed by the Google Gemini API over HTTPS to generate answers, search grounded web information, and produce voice audio.',
        },
        {
          heading: '6. Data Deletion & Control',
          body: 'You may remove individual learned memories, delete messages, or clear your entire conversation history directly inside the Memory and Settings screens at any time.',
        },
      ],
    },
    errors: {
      cloudLoadFailed: 'Could not load cloud memory. Please check your connection and try again.',
      voiceFallbackSuffix: ' Playing with device voice instead.',
      askFailed: 'Something went wrong while searching.',
      micBlockedWake:
        'Microphone access was blocked. Allow microphone permission in your browser to use Hey Koko.',
      micUnsupported:
        'Microphone recording is not available in this browser. You can type your question below.',
      micDenied:
        'Microphone permission denied. Please allow microphone access to talk to heykoko.',
      micErrorPrefix: 'Microphone error:',
      wakeUnsupported: 'Continuous voice detection requires Chrome, Edge, or Safari.',
      wakeLockFailed: 'Could not keep the screen awake on this device.',
      locationUnsupported: 'Location is not available on this device.',
      locationDenied:
        'Location permission was denied. Enable it in browser settings for local answers.',
      invalidImage: 'Please select an image file (JPEG, PNG, or WebP).',
      imageTooLarge: 'Image is too large. Please pick a photo under 5 MB.',
      signInFailed: 'Google sign-in could not complete. Please try again.',
      transcribeFailed: 'Transcription failed.',
      feedbackTooLong: 'Prefers short, concise spoken replies',
      feedbackTooShort: 'Prefers fuller, more detailed explanations',
    },
  },
  fr: {
    nav: {
      companion: 'Compagnon',
      companionMobile: 'Parler',
      history: 'Historique',
      memory: 'Mémoire',
      settings: 'Réglages',
      signIn: 'Connexion',
      account: 'Compte',
      mobileNavLabel: 'Navigation mobile',
      switchLangLabel: 'Passer la langue en anglais',
    },
    common: {
      dismiss: 'Fermer',
      you: 'Vous',
      cancel: 'Annuler',
      save: 'Enregistrer',
    },
    status: {
      wakeListening: 'Actif · Dites « Hey Koko »',
      awake: 'Je vous écoute…',
      recording: 'Je vous entends',
      searching: 'Recherche sur le web…',
      speaking: 'Je réponds à voix haute',
      error: 'Un problème m’a interrompu',
      readyWithName: (name) => `Prêt, ${name}`,
      readyDefault: 'Appuyez pour parler ou dites « Hey Koko »',
      subWakeActive:
        'Mains libres ACTIVÉ — dites « Hey Koko » puis votre question pour une réponse vocale automatique.',
      subDefault: 'Cherche en direct sur le web et vous répond à voix haute.',
      listeningForQuestion: 'En attente de votre question…',
      recordingFallbackHint: 'Enregistrement… appuyez sur Koko pour terminer',
    },
    companion: {
      visorAria: 'Appuyer sur le visage de Koko pour parler ou arrêter',
      finishSpeaking: 'Terminer la phrase',
      stopSpeaking: 'Arrêter Koko',
      talkToKoko: 'Parler à Koko',
      wakeOn: 'Koko actif',
      wakeEnable: 'Koko actif',
      handsFreeLabel: 'Mains libres Hey Koko',
      activeOn: 'ON',
      activeOff: 'OFF',
      handsFreeAria: 'Activer ou désactiver Koko mains libres en continu',
      photoAttached: 'Photo jointe',
      photoAlt: 'Photo prête à montrer à Koko',
      removePhoto: 'Retirer la photo',
      showPhotoAria: 'Montrer une photo à Koko',
      placeholderDefault: 'Posez une question, collez un lien ou parlez…',
      placeholderPhoto: 'Posez une question sur cette photo…',
      sendAria: 'Envoyer la question',
      conversationTitle: 'Conversation',
      memoryCount: (n) => `${n} ${n <= 1 ? 'souvenir' : 'souvenirs'}`,
      firstMemoryHint: 'Dites à Koko votre prénom ou votre style préféré pour qu’il s’adapte à vous.',
      defaultPhotoQuestion: 'Que voit-on sur cette photo ? Explique clairement.',
      modeFast: 'Rapide',
      modeDeep: 'Profond',
    },
    feed: {
      emptyDefault:
        'Dites « Hey Koko », prenez une photo ou posez une question ci-dessous pour chercher sur le web et entendre Koko répondre.',
      emptyNoMatch: 'Aucun message ne correspond à votre recherche.',
      emptyHistory: 'Vos conversations avec heykoko apparaîtront ici.',
      quickStarters: [
        'Parlons de tout — surprends-moi avec un sujet passionnant !',
        'Explique les trous noirs en 2 phrases simples',
        'Quel temps fait-il à Montréal en ce moment ?',
        'Raconte-moi une blague ou une courte histoire',
      ],
      learnedNotes: (n) => `${n} ${n <= 1 ? 'note retenue' : 'notes retenues'}`,
      deepThinkingBadge: 'Réflexion approfondie',
      liveVerifiedBadge: 'Données en direct',
      webSources: 'Sources web',
      speak: 'Écouter',
      stop: 'Arrêter',
      helpful: 'Utile',
      helpfulAria: 'Réponse utile',
      tooLong: 'Trop long',
      inaccurateAria: 'Réponse inexacte',
      deleteAria: 'Supprimer la conversation',
      deleteLabel: 'Supprimer',
      attachedPhotoAlt: 'Photo envoyée à Koko',
    },
    history: {
      title: 'Historique des conversations',
      subtitle: (n) =>
        `${n} ${n <= 1 ? 'message enregistré' : 'messages enregistrés'} avec sources web et lecture vocale.`,
      clearAll: 'Tout effacer',
      searchPlaceholder: 'Rechercher dans les questions et réponses…',
    },
    memory: {
      title: 'Ce que Koko retient',
      description:
        'Au fil de vos échanges, heykoko retient vos préférences, vos centres d’intérêt et votre style pour mieux vous répondre. Modifiez ou supprimez librement chaque note ici.',
      categoryAria: 'Catégorie de mémoire',
      placeholder: 'Apprendre quelque chose à Koko (ex. Réponds en français et reste bref)',
      save: 'Ajouter',
      noteCount: (n) => `${n} ${n <= 1 ? 'note' : 'notes'}`,
      emptyAll:
        'Aucune mémoire enregistrée pour l’instant. Discutez avec heykoko ou ajoutez une préférence ci-dessus.',
      emptyCategory: (label) => `Aucune note dans « ${label} » pour l’instant.`,
      editAria: 'Modifier la note',
      deleteAria: 'Supprimer la note',
      saveEditAria: 'Enregistrer la modification',
      cancelEditAria: 'Annuler la modification',
      categories: {
        all: 'Tout',
        profile: 'Profil',
        preference: 'Préférence',
        interest: 'Intérêt',
        location: 'Lieu',
        style: 'Style',
      },
      sources: {
        auto: 'Appris en discussion',
        manual: 'Ajouté par vous',
        feedback: 'Selon vos retours',
      },
    },
    voices: {
      Kore: {label: 'Kore · Douce', vibe: 'Compagnon chaleureux et naturel'},
      Puck: {label: 'Puck · Vive', vibe: 'Robot énergique et joyeux'},
      Zephyr: {label: 'Zephyr · Claire', vibe: 'Assistant futuriste précis'},
      Charon: {label: 'Charon · Grave', vibe: 'Voix posée, calme et profonde'},
      Fenrir: {label: 'Fenrir · Affirmée', vibe: 'Voix confiante et résonnante'},
      Mei: {label: 'Mei · Douce', vibe: 'Femme d’Asie de l’Est, douce'},
      Yuki: {label: 'Yuki · Légère', vibe: 'Femme japonaise, claire et polie'},
      Sora: {label: 'Sora · Vive', vibe: 'Femme coréenne, moderne et joyeuse'},
      Priya: {label: 'Priya · Élégante', vibe: 'Femme sud-asiatique, articulée'},
    },
    settings: {
      title: 'Réglages',
      subtitle:
        'Personnalisez la voix de Koko, son style, le mot d’éveil mains libres et l’installation sur téléphone.',
      accountTitle: 'Compte et mémoire cloud',
      signedInAs: (name) => `Connecté en tant que ${name}`,
      guestMode: 'Mode invité (enregistré sur cet appareil)',
      signedInDesc:
        'Vos souvenirs, votre historique et vos préférences vocales sont synchronisés entre votre téléphone et votre ordinateur.',
      guestDesc:
        'Connectez-vous avec Google pour que Koko garde ce qu’il apprend sur tous vos appareils.',
      signOut: 'Déconnexion',
      signInGoogle: 'Se connecter avec Google',
      displayNameLabel: 'Comment Koko doit-il vous appeler ?',
      displayNamePlaceholder: 'Votre prénom ou surnom',
      voiceTitle: 'Voix et synthèse vocale',
      classicVoicesLabel: 'Voix classiques',
      asianVoicesLabel: 'Voix féminines asiatiques',
      previewVoice: 'Tester la voix active',
      playing: 'Lecture…',
      hearSample: 'Écouter',
      spokenLangLabel: 'Langue de l’app et de la voix',
      langAuto: 'Détection automatique',
      langEn: 'English (Anglais)',
      langFr: 'Français',
      langEs: 'Español',
      langDe: 'Deutsch',
      langIt: 'Italiano',
      langPt: 'Português',
      autoSpeak: 'Lire les réponses automatiquement',
      cloudTtsTitle: 'Voix IA naturelle',
      cloudTtsDesc:
        'Utilise la synthèse vocale Gemini pour des réponses expressives. Désactivez pour la voix instantanée de l’appareil.',
      commTitle: 'Style de communication',
      answerLength: 'Longueur des réponses',
      lengthConcise: 'Concis',
      lengthBalanced: 'Équilibré',
      lengthDetailed: 'Détaillé',
      tone: 'Ton',
      toneFriendly: 'Amical',
      toneCalm: 'Calme',
      toneDirect: 'Direct',
      reasoningDepth: 'Profondeur d’analyse',
      quickAnswers: 'Réponses rapides',
      deepThinking: 'Réflexion approfondie',
      useLocation: 'Utiliser ma position',
      useLocationDesc: 'Pour la météo et les infos locales',
      installTitle: 'Installation téléphone et mot d’éveil',
      installDesc:
        'Installez heykoko sur l’écran d’accueil de votre téléphone pour l’ouvrir en plein écran comme un vrai compagnon robot. Laissez l’écran ouvert avec « Hey Koko » activé pour parler sans les mains. Remarque : les navigateurs mobiles mettent le micro en pause quand l’écran se verrouille.',
      wakeTitle: 'Mot d’éveil mains libres « Hey Koko »',
      wakeDesc:
        'Écoute en continu « Hey Koko » (variantes françaises et anglaises) tant que l’app est ouverte.',
      wakeLockTitle: 'Garder l’écran allumé',
      wakeLockDesc:
        'Empêche le téléphone de se mettre en veille lorsque Koko est posé sur votre bureau.',
      apkTitle: 'Créer un APK Android ou un bundle Google Play',
      apkDesc:
        'Ce serveur ne peut pas compiler directement de fichier `.apk` binaire. Téléchargez la configuration Android ci-dessous et collez l’URL de votre app dans PWABuilder (gratuit) pour générer un `.apk` ou `.aab` signé pour Google Play en moins d’une minute.',
      copyUrl: 'Copier l’URL de l’app',
      copiedUrl: 'Copié !',
      downloadConfig: 'Télécharger la config Android',
      privacyTitle: 'Confidentialité et données',
      clearHistoryDesc:
        'Effacez votre historique visible tout en conservant vos souvenirs enregistrés.',
      clearHistoryBtn: 'Effacer l’historique',
      playDisclosure:
        'Déclaration de confidentialité conforme Google Play Store pour le micro, la caméra et le compte.',
      viewPrivacy: 'Voir la politique de confidentialité',
    },
    pwa: {
      installApp: 'Installer',
      installOnPhone: 'Installer sur téléphone',
      guideTitle: 'Installer heykoko sur votre téléphone',
      closeAria: 'Fermer le guide d’installation',
      iosStep1Prefix: 'Touchez le bouton',
      iosStep1Suffix: 'Partager dans Safari.',
      iosStep2: 'Faites défiler et choisissez Sur l’écran d’accueil.',
      iosStep3:
        'Ouvrez heykoko depuis l’écran d’accueil, autorisez le micro et dites Hey Koko.',
      androidStep1:
        'Ouvrez cette page dans Chrome sur Android ou dans Edge/Chrome sur ordinateur.',
      androidStep2:
        'Ouvrez le menu du navigateur puis appuyez sur Installer l’application ou Ajouter à l’écran d’accueil.',
      androidStep3: 'Lancez heykoko en plein écran et activez le mot d’éveil Hey Koko.',
      gotIt: 'Compris',
      offlineBanner: 'Hors ligne — la recherche web en direct nécessite une connexion Internet.',
      scanQrHint: 'Scannez avec la caméra de votre téléphone pour ouvrir et installer heykoko.',
      copyLink: 'Copier le lien',
      copiedLink: 'Lien copié',
      androidTab: 'Android',
      iphoneTab: 'iPhone / iPad',
      openDownloadPage: 'Ouvrir la page de téléchargement',
      openInNewTab: 'Ouvrir dans Chrome pour installer',
      openInChromeApp: 'Ouvrir dans l’app Chrome',
      iframeChromeNote:
        'Chrome bloque l’installation dans une fenêtre intégrée. Ouvrez d’abord heykoko dans son propre onglet Chrome, puis touchez Installer.',
      inAppBrowserNote:
        'Vous êtes dans un navigateur intégré qui bloque l’installation. Ouvrez ce lien dans Google Chrome pour installer heykoko.',
      androidMenuHint:
        'Dans Chrome sur Android, touchez le menu ⋮ (en haut à droite), puis Installer l’application ou Ajouter à l’écran d’accueil.',
      chromeReadyHint:
        'Prêt à installer — si la fenêtre Chrome ne s’ouvre pas automatiquement, touchez ⋮ → Installer l’application.',
      installBannerTitle: 'Installer heykoko sur votre téléphone',
      installBannerAction: 'Installer',
    },
    downloadPage: {
      back: 'Retour à heykoko',
      title: 'Télécharger heykoko sur Android et iPhone',
      subtitle:
        'Installez heykoko directement sur l’écran d’accueil de votre téléphone pour discuter en plein écran, obtenir des réponses web rapides et lancer l’app hors ligne.',
      installNow: 'Installer heykoko sur cet appareil',
      howToInstallChrome: 'Installer via le menu ⋮ Chrome',
      installedLabel: 'heykoko est déjà installé sur cet appareil',
      scanTitle: 'Scannez avec la caméra de votre téléphone',
      directLinkLabel: 'Lien direct de téléchargement',
      copyLink: 'Copier le lien',
      copiedLink: 'Copié',
      shareLink: 'Partager le lien',
      androidHeading: 'Installer sur Android (Chrome)',
      androidSteps: [
        'Appuyez sur le bouton Installer ci-dessus ou ouvrez ce lien dans Chrome sur votre téléphone Android.',
        'Touchez le menu à trois points dans Chrome, puis choisissez Installer l’application ou Ajouter à l’écran d’accueil.',
        'Ouvrez heykoko depuis vos applications, autorisez le micro et dites « Hey Koko ».',
      ],
      iphoneHeading: 'Installer sur iPhone / iPad (Safari)',
      iphoneSteps: [
        'Ouvrez ce lien dans Safari sur votre iPhone ou iPad.',
        'Touchez l’icône Partager en bas de l’écran.',
        'Touchez Sur l’écran d’accueil, puis lancez heykoko en plein écran.',
      ],
      packageHeading: 'APK Android / Paquet Google Play (.aab)',
      packageDesc:
        'Pour générer un APK signé ou un App Bundle Google Play à partir de votre URL publiée, ouvrez PWABuilder ou téléchargez la configuration Bubblewrap ci-dessous.',
      pwabuilderBtn: 'Générer APK / AAB sur PWABuilder',
      downloadTwaBtn: 'Télécharger twa-manifest.json',
    },
    privacy: {
      back: 'Retour à heykoko',
      title: 'Politique de confidentialité — heykoko',
      updated: 'Dernière mise à jour : janvier 2027',
      sections: [
        {
          heading: '1. Voix et microphone',
          body: 'heykoko accède à votre microphone uniquement après votre autorisation, afin de détecter « Hey Koko » et transcrire vos questions vocales. L’audio n’est pas conservé de façon permanente par heykoko.',
        },
        {
          heading: '2. Photos et caméra',
          body: 'Lorsque vous joignez une photo, elle est envoyée de manière sécurisée à notre serveur et à l’API Gemini uniquement pour répondre à votre question. Les photos ne sont pas stockées de façon permanente dans le cloud.',
        },
        {
          heading: '3. Position approximative',
          body: 'Le partage de position est facultatif et désactivé par défaut. S’il est activé dans les Réglages, des coordonnées approximatives sont transmises avec votre question pour améliorer la météo et les réponses locales, sans être enregistrées dans votre base de données.',
        },
        {
          heading: '4. Conversations et mémoire apprise',
          body: 'En mode invité, votre historique, vos préférences et vos notes sont stockés localement sur votre appareil. Si vous vous connectez avec Google, ils sont synchronisés de façon sécurisée dans votre espace privé Firebase Firestore, strictement isolé à votre compte. Vous pouvez tout modifier ou supprimer à tout moment.',
        },
        {
          heading: '5. Services tiers',
          body: 'Les questions et demandes de synthèse vocale optionnelles sont traitées par l’API Google Gemini via HTTPS pour générer les réponses, rechercher des informations sur le web et produire la voix.',
        },
        {
          heading: '6. Suppression et contrôle des données',
          body: 'Vous pouvez supprimer des notes individuelles, des messages ou tout votre historique directement depuis les onglets Mémoire et Réglages à tout moment.',
        },
      ],
    },
    errors: {
      cloudLoadFailed:
        'Impossible de charger la mémoire cloud. Vérifiez votre connexion et réessayez.',
      voiceFallbackSuffix: ' Lecture avec la voix de l’appareil à la place.',
      askFailed: 'Une erreur est survenue pendant la recherche.',
      micBlockedWake:
        'L’accès au microphone est bloqué. Autorisez le microphone dans votre navigateur pour utiliser Hey Koko.',
      micUnsupported:
        'L’enregistrement micro n’est pas disponible dans ce navigateur. Vous pouvez écrire votre question ci-dessous.',
      micDenied:
        'Autorisation micro refusée. Veuillez autoriser le microphone pour parler à heykoko.',
      micErrorPrefix: 'Erreur micro :',
      wakeUnsupported: 'La détection vocale continue nécessite Chrome, Edge ou Safari.',
      wakeLockFailed: 'Impossible de garder l’écran allumé sur cet appareil.',
      locationUnsupported: 'La localisation n’est pas disponible sur cet appareil.',
      locationDenied:
        'Autorisation de localisation refusée. Activez-la dans les réglages du navigateur pour des réponses locales.',
      invalidImage: 'Veuillez sélectionner une image (JPEG, PNG ou WebP).',
      imageTooLarge: 'Image trop volumineuse. Choisissez une photo de moins de 5 Mo.',
      signInFailed: 'La connexion Google n’a pas pu aboutir. Veuillez réessayer.',
      transcribeFailed: 'La transcription audio a échoué.',
      feedbackTooLong: 'Préfère des réponses vocales courtes et concises',
      feedbackTooShort: 'Préfère des explications plus complètes et détaillées',
    },
  },
};
