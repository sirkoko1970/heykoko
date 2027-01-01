import React, {useState} from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Share2,
  Smartphone,
} from 'lucide-react';
import {QRCodeSVG} from 'qrcode.react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {AppLocale, TRANSLATIONS} from '../lib/i18n';

interface DownloadViewProps {
  onBack: () => void;
  locale: AppLocale;
}

export const DownloadView: React.FC<DownloadViewProps> = ({onBack, locale}) => {
  const t = TRANSLATIONS[locale].downloadPage;
  const pwaT = TRANSLATIONS[locale].pwa;
  const {
    isInstallable,
    isInstalled,
    isInstalling,
    isAndroid,
    isInAppBrowser,
    isInIframe,
    swReady,
    install,
    getChromeIntentUrl,
  } = usePWAInstall();
  const [copied, setCopied] = useState(false);
  const [highlightAndroid, setHighlightAndroid] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const downloadUrl = origin ? `${origin}/download` : '';
  const chromeIntentUrl = getChromeIntentUrl('/download');
  const pwabuilderUrl = origin
    ? `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(origin)}`
    : 'https://www.pwabuilder.com/';

  const handleCopy = () => {
    if (!downloadUrl) return;
    navigator.clipboard?.writeText(downloadUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = () => {
    if (!downloadUrl || typeof navigator === 'undefined' || !navigator.share) {
      handleCopy();
      return;
    }
    navigator
      .share({
        title: 'heykoko',
        text: t.subtitle,
        url: downloadUrl,
      })
      .catch(() => {});
  };

  const handleInstallClick = async () => {
    const result = await install();
    if (result === 'unavailable') {
      setHighlightAndroid(true);
      const el = document.getElementById('android-install-steps');
      el?.scrollIntoView({behavior: 'smooth', block: 'center'});
      setTimeout(() => setHighlightAndroid(false), 2500);
    }
  };

  const handleDownloadTwa = () => {
    if (!origin) return;
    const host = window.location.host;
    const config = {
      packageId: 'com.heykoko.app',
      host,
      name: 'heykoko',
      launcherName: 'heykoko',
      display: 'standalone',
      themeColor: '#0F1115',
      backgroundColor: '#0F1115',
      startUrl: '/',
      iconUrl: `${origin}/pwa-512x512.png`,
      maskableIconUrl: `${origin}/pwa-maskable-512x512.png`,
      webManifestUrl: `${origin}/manifest.webmanifest`,
      fullScopeUrl: `${origin}/`,
      appVersionName: '1.0.0',
      appVersionCode: 1,
      appVersion: '1.0.0',
      minSdkVersion: 21,
      generatorApp: 'bubblewrap-cli',
      fallbackType: 'customtabs',
      orientation: 'portrait',
      features: {
        locationDelegation: {enabled: true},
        playBilling: {enabled: false},
      },
    };
    const blob = new Blob([JSON.stringify(config, null, 2)], {type: 'application/json'});
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = 'twa-manifest.json';
    a.click();
    URL.revokeObjectURL(href);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#9AA0AD] hover:text-[#F2F0EC] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.back}</span>
      </button>

      <div className="flex flex-col sm:flex-row sm:items-center gap-6 pb-8 border-b border-white/[0.08]">
        <div className="flex-1 space-y-3">
          <div className="flex items-center gap-2.5 text-[#F5A623]">
            <Smartphone className="w-5 h-5" />
            <span className="text-xs font-mono uppercase tracking-wider">Android · iPhone</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F2F0EC]">
            {t.title}
          </h1>
          <p className="text-sm text-[#9AA0AD] leading-relaxed">{t.subtitle}</p>

          {isAndroid && isInAppBrowser && !isInstallable && (
            <p className="text-xs text-[#FFE3A8] bg-[#F5A623]/10 border border-[#F5A623]/30 rounded-xl px-3.5 py-2.5 leading-relaxed">
              {pwaT.inAppBrowserNote}
            </p>
          )}

          {isInIframe && !isInstallable && !(isAndroid && isInAppBrowser) && downloadUrl && (
            <p className="text-xs text-[#FFE3A8] bg-[#F5A623]/10 border border-[#F5A623]/30 rounded-xl px-3.5 py-2.5 leading-relaxed">
              {pwaT.iframeChromeNote}
            </p>
          )}

          {!isInstalled && !isInstallable && !isInIframe && !isInAppBrowser && (
            <p className="text-xs text-[#FFE3A8] bg-[#F5A623]/10 border border-[#F5A623]/25 rounded-xl px-3.5 py-2.5 leading-relaxed">
              {swReady ? pwaT.chromeReadyHint : pwaT.androidMenuHint}
            </p>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            {isInstalled ? (
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#5BD69F]/15 border border-[#5BD69F]/40 px-4 py-2.5 text-sm font-medium text-[#5BD69F]">
                <Check className="w-4 h-4" />
                <span>{t.installedLabel}</span>
              </div>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={() => {
                  void install();
                }}
                disabled={isInstalling}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F5A623] text-[#111317] px-5 py-3 text-sm font-semibold hover:bg-[#FFBE4D] active:scale-[0.98] transition-all cursor-pointer min-h-[46px] disabled:opacity-70"
              >
                <Download className="w-4 h-4" />
                <span>{t.installNow}</span>
              </button>
            ) : isAndroid && isInAppBrowser ? (
              <a
                href={chromeIntentUrl}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F5A623] text-[#111317] px-5 py-3 text-sm font-semibold hover:bg-[#FFBE4D] transition-colors min-h-[46px]"
              >
                <span>{pwaT.openInChromeApp}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            ) : isInIframe && downloadUrl ? (
              <a
                href={isAndroid ? chromeIntentUrl : downloadUrl}
                target={isAndroid ? undefined : '_blank'}
                rel={isAndroid ? undefined : 'noopener noreferrer'}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F5A623] text-[#111317] px-5 py-3 text-sm font-semibold hover:bg-[#FFBE4D] transition-colors min-h-[46px]"
              >
                <span>{isAndroid ? pwaT.openInChromeApp : pwaT.openInNewTab}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  void handleInstallClick();
                }}
                disabled={isInstalling}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F5A623] text-[#111317] px-5 py-3 text-sm font-semibold hover:bg-[#FFBE4D] active:scale-[0.98] transition-all cursor-pointer min-h-[46px] disabled:opacity-70"
              >
                <Download className="w-4 h-4" />
                <span>{t.installNow}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#F2F0EC] hover:bg-white/10 transition-colors cursor-pointer min-h-[44px]"
            >
              <Share2 className="w-4 h-4" />
              <span>{t.shareLink}</span>
            </button>
          </div>
        </div>

        {downloadUrl && (
          <div className="shrink-0 flex flex-col items-center gap-2.5 rounded-2xl bg-[#161920] border border-white/[0.08] p-4">
            <div className="rounded-xl bg-white p-2.5">
              <QRCodeSVG value={downloadUrl} size={148} level="M" includeMargin={false} />
            </div>
            <p className="text-[11px] text-[#9AA0AD] text-center max-w-[160px] leading-snug">
              {t.scanTitle}
            </p>
          </div>
        )}
      </div>

      {/* Direct download link box */}
      {downloadUrl && (
        <section className="space-y-2 pb-8 border-b border-white/[0.08]">
          <p className="text-xs text-[#9AA0AD]">{t.directLinkLabel}</p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <a
              href={downloadUrl}
              className="flex-1 min-w-0 truncate rounded-xl bg-[#161920] border border-white/10 px-4 py-3 text-sm font-mono text-[#FFBE4D] hover:border-[#F5A623]/50 transition-colors"
            >
              {downloadUrl}
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium text-[#F2F0EC] hover:bg-white/15 transition-colors cursor-pointer shrink-0 min-h-[44px]"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#5BD69F]" />
                  <span>{t.copiedLink}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>{t.copyLink}</span>
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* Step-by-step instructions */}
      <div className="grid sm:grid-cols-2 gap-6 pb-8 border-b border-white/[0.08]">
        <section
          id="android-install-steps"
          className={`rounded-2xl bg-[#161920] p-5 space-y-3 transition-colors ${
            highlightAndroid ? 'border border-[#F5A623]' : 'border border-white/[0.07]'
          }`}
        >
          <h2 className="font-display text-base font-semibold text-[#F2F0EC]">
            {t.androidHeading}
          </h2>
          <ol className="space-y-2.5 text-sm text-[#9AA0AD] leading-relaxed">
            {t.androidSteps.map((step, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="font-mono text-[#F5A623] tabular-nums shrink-0">{i + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-2xl bg-[#161920] border border-white/[0.07] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#F2F0EC]">
            {t.iphoneHeading}
          </h2>
          <ol className="space-y-2.5 text-sm text-[#9AA0AD] leading-relaxed">
            {t.iphoneSteps.map((step, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="font-mono text-[#F5A623] tabular-nums shrink-0">{i + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Android APK / Play Store packaging */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">
          {t.packageHeading}
        </h2>
        <p className="text-sm text-[#9AA0AD] leading-relaxed max-w-xl">{t.packageDesc}</p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href={pwabuilderUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#F5A623] text-[#111317] px-4 py-2.5 text-sm font-semibold hover:bg-[#FFBE4D] transition-colors min-h-[44px]"
          >
            <span>{t.pwabuilderBtn}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={handleDownloadTwa}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#F2F0EC] hover:bg-white/10 transition-colors cursor-pointer min-h-[44px]"
          >
            <Download className="w-4 h-4" />
            <span>{t.downloadTwaBtn}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
