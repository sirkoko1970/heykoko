import {useEffect, useState} from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

declare global {
  interface Window {
    __kokoDeferredPrompt?: BeforeInstallPromptEvent | null;
    __kokoAppInstalled?: boolean;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__kokoDeferredPrompt ?? null : null
  );
  const [isInstalled, setIsInstalled] = useState(() =>
    typeof window !== 'undefined' ? Boolean(window.__kokoAppInstalled) : false
  );
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);
  const [swReady, setSwReady] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    const isStandalone =
      Boolean(window.__kokoAppInstalled) ||
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as {standalone?: boolean}).standalone === true;
    setIsInstalled(isStandalone);

    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    const ua = window.navigator.userAgent || '';
    const uaLower = ua.toLowerCase();
    const ios = /iphone|ipad|ipod/.test(uaLower);
    const android = /android/.test(uaLower);
    // Detect Android WebView / Google App / social in-app browsers where PWA install is blocked
    const inApp =
      /\bwv\b|; wv\)/i.test(ua) ||
      /\b(fbav|fban|instagram|line|snapchat|twitter|gsa|micromessenger|tiktok)\b/i.test(uaLower);

    setIsIOS(ios);
    setIsAndroid(android);
    setIsInAppBrowser(inApp);

    if (window.__kokoDeferredPrompt) {
      setDeferredPrompt(window.__kokoDeferredPrompt);
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => setSwReady(true))
        .catch(() => {});
    }

    const syncEarlyPrompt = () => {
      if (window.__kokoDeferredPrompt) {
        setDeferredPrompt(window.__kokoDeferredPrompt);
      }
    };

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__kokoDeferredPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const onInstalled = () => {
      window.__kokoDeferredPrompt = null;
      window.__kokoAppInstalled = true;
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('koko:pwa-prompt-ready', syncEarlyPrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('koko:pwa-installed', onInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('koko:pwa-prompt-ready', syncEarlyPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('koko:pwa-installed', onInstalled);
    };
  }, []);

  const triggerPrompt = async (promptEvent: BeforeInstallPromptEvent): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    try {
      await promptEvent.prompt();
      const {outcome} = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        window.__kokoDeferredPrompt = null;
        window.__kokoAppInstalled = true;
        setIsInstalled(true);
        setDeferredPrompt(null);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  };

  // Triggers native Chrome install immediately if ready, or waits briefly for SW activation within user gesture window
  const install = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const immediate = deferredPrompt || window.__kokoDeferredPrompt || null;
    if (immediate) {
      return triggerPrompt(immediate);
    }

    if (typeof window === 'undefined' || isInIframe || isIOS || isInAppBrowser) {
      return 'unavailable';
    }

    setIsInstalling(true);
    try {
      const waitedPrompt = await new Promise<BeforeInstallPromptEvent | null>((resolve) => {
        let settled = false;
        const finish = (ev: BeforeInstallPromptEvent | null) => {
          if (settled) return;
          settled = true;
          window.removeEventListener('koko:pwa-prompt-ready', onReady);
          window.removeEventListener('beforeinstallprompt', onNative);
          clearTimeout(timer);
          resolve(ev);
        };
        const onReady = () => finish(window.__kokoDeferredPrompt ?? null);
        const onNative = (e: Event) => {
          e.preventDefault();
          const pe = e as BeforeInstallPromptEvent;
          window.__kokoDeferredPrompt = pe;
          setDeferredPrompt(pe);
          finish(pe);
        };
        window.addEventListener('koko:pwa-prompt-ready', onReady, {once: true});
        window.addEventListener('beforeinstallprompt', onNative, {once: true});
        const timer = setTimeout(() => finish(window.__kokoDeferredPrompt ?? null), 900);
      });

      if (!waitedPrompt) return 'unavailable';
      return await triggerPrompt(waitedPrompt);
    } finally {
      setIsInstalling(false);
    }
  };

  const getChromeIntentUrl = (path = '/') => {
    if (typeof window === 'undefined') return path;
    const host = window.location.host;
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const fallbackUrl = encodeURIComponent(`${window.location.origin}${normalizedPath}`);
    return `intent://${host}${normalizedPath}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${fallbackUrl};end`;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isInstalling,
    isIOS,
    isAndroid,
    isInAppBrowser,
    isInIframe,
    swReady,
    install,
    getChromeIntentUrl,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
