import React, {useState} from 'react';
import {Check, Copy, Download, ExternalLink, Share, Smartphone, WifiOff, X} from 'lucide-react';
import {QRCodeSVG} from 'qrcode.react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';
import {AppLocale, TRANSLATIONS} from '../lib/i18n';

export const PWAInstallButton: React.FC<{
  compact?: boolean;
  locale?: AppLocale;
  onOpenDownload?: () => void;
}> = ({compact = false, locale = 'en', onOpenDownload}) => {
  const t = TRANSLATIONS[locale].pwa;
  const {
    isInstallable,
    isInstalled,
    isInstalling,
    isIOS,
    isAndroid,
    isInAppBrowser,
    isInIframe,
    swReady,
    install,
    getChromeIntentUrl,
  } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [platformTab, setPlatformTab] = useState<'android' | 'ios'>(isIOS ? 'ios' : 'android');
  const [copied, setCopied] = useState(false);

  if (isInstalled) return null;

  const appUrl = typeof window !== 'undefined' ? `${window.location.origin}/download` : '';
  const rootChromeIntent = getChromeIntentUrl('/');
  const activeTab = showGuide ? platformTab : isIOS ? 'ios' : 'android';
  const showQrOnDesktop = !isAndroid && !isIOS;

  const handleCopy = () => {
    if (!appUrl) return;
    navigator.clipboard?.writeText(appUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClickInstall = async () => {
    if (isIOS) {
      setPlatformTab('ios');
      setShowGuide(true);
      return;
    }

    const result = await install();
    if (result === 'unavailable') {
      setPlatformTab('android');
      setShowGuide(true);
    }
  };

  // On Android inside an embedded frame or in-app browser, tapping Install launches Chrome directly in 1 tap
  if (isAndroid && (isInAppBrowser || isInIframe) && !isInstallable) {
    return (
      <a
        href={rootChromeIntent}
        className={`inline-flex items-center gap-2 rounded-xl bg-[#F5A623] text-[#111317] font-semibold hover:bg-[#FFBE4D] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2 text-xs min-h-[38px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{t.installApp}</span>
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClickInstall}
        disabled={isInstalling}
        className={`inline-flex items-center gap-2 rounded-xl font-semibold active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70 ${
          isInstallable
            ? 'bg-[#F5A623] text-[#111317] hover:bg-[#FFBE4D]'
            : 'border border-[#F5A623]/45 bg-[#F5A623]/15 text-[#FFBE4D] hover:bg-[#F5A623]/25'
        } ${compact ? 'px-3 py-2 text-xs min-h-[36px]' : 'px-4 py-2.5 text-sm min-h-[44px]'}`}
      >
        {isIOS && !isInstallable ? (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Download className="w-4 h-4 shrink-0" />
        )}
        <span>{isIOS && !isInstallable ? t.installOnPhone : t.installApp}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#161920] border border-white/10 p-6 shadow-2xl max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-lg font-semibold text-[#F2F0EC]">
                {t.guideTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={t.closeAria}
                className="p-1.5 rounded-lg text-[#9AA0AD] hover:text-[#F2F0EC] hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInIframe && appUrl && (
              <div className="mt-4 rounded-xl bg-[#F5A623]/10 border border-[#F5A623]/30 p-3.5 space-y-2.5">
                <p className="text-xs text-[#FFE3A8] leading-snug">{t.iframeChromeNote}</p>
                <a
                  href={isAndroid ? rootChromeIntent : appUrl}
                  target={isAndroid ? undefined : '_blank'}
                  rel={isAndroid ? undefined : 'noopener noreferrer'}
                  className="inline-flex w-full items-center justify-center gap-2 py-2.5 rounded-xl bg-[#F5A623] text-[#111317] text-sm font-semibold hover:bg-[#FFBE4D] transition-colors"
                >
                  <span>{isAndroid ? t.openInChromeApp : t.openInNewTab}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}

            {isAndroid && !isInIframe && !isInAppBrowser && (
              <div className="mt-4 rounded-xl bg-[#0F1115] border border-[#F5A623]/25 p-3.5 space-y-1.5">
                <p className="text-xs text-[#FFE3A8] leading-relaxed">
                  {swReady ? t.chromeReadyHint : t.androidMenuHint}
                </p>
              </div>
            )}

            {showQrOnDesktop && appUrl && (
              <div className="mt-4 flex flex-col items-center gap-3 rounded-xl bg-[#0F1115] border border-white/[0.07] p-4">
                <div className="rounded-xl bg-white p-2.5 shadow-sm">
                  <QRCodeSVG value={appUrl} size={136} level="M" includeMargin={false} />
                </div>
                <p className="text-xs text-center text-[#9AA0AD] leading-snug max-w-[240px]">
                  {t.scanQrHint}
                </p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#F2F0EC] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#5BD69F]" />
                      <span>{t.copiedLink}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{t.copyLink}</span>
                    </>
                  )}
                </button>
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0F1115] border border-white/[0.06]">
              <button
                type="button"
                onClick={() => setPlatformTab('android')}
                className={`py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'android'
                    ? 'bg-[#252A35] text-[#F2F0EC]'
                    : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
                }`}
              >
                {t.androidTab}
              </button>
              <button
                type="button"
                onClick={() => setPlatformTab('ios')}
                className={`py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'ios'
                    ? 'bg-[#252A35] text-[#F2F0EC]'
                    : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
                }`}
              >
                {t.iphoneTab}
              </button>
            </div>

            <div className="mt-3.5 space-y-2.5 text-xs sm:text-sm text-[#9AA0AD] leading-relaxed">
              {activeTab === 'ios' ? (
                <>
                  <p className="flex items-start gap-2.5">
                    <span className="font-mono text-[#F5A623] tabular-nums">1.</span>
                    <span>
                      {t.iosStep1Prefix}{' '}
                      <Share className="inline w-4 h-4 text-[#F2F0EC] mx-0.5" /> {t.iosStep1Suffix}
                    </span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <span className="font-mono text-[#F5A623] tabular-nums">2.</span>
                    <span>{t.iosStep2}</span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <span className="font-mono text-[#F5A623] tabular-nums">3.</span>
                    <span>{t.iosStep3}</span>
                  </p>
                </>
              ) : (
                <>
                  <p className="flex items-start gap-2.5">
                    <span className="font-mono text-[#F5A623] tabular-nums">1.</span>
                    <span>{t.androidStep1}</span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <span className="font-mono text-[#F5A623] tabular-nums">2.</span>
                    <span>{t.androidStep2}</span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <span className="font-mono text-[#F5A623] tabular-nums">3.</span>
                    <span>{t.androidStep3}</span>
                  </p>
                </>
              )}
            </div>

            <div className="mt-5 flex flex-col gap-2">
              {!showQrOnDesktop && appUrl && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex w-full items-center justify-center gap-2 py-2.5 rounded-xl border border-white/15 bg-white/5 text-[#F2F0EC] text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer"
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
              )}
              <a
                href="/download"
                onClick={(e) => {
                  if (onOpenDownload) {
                    e.preventDefault();
                    setShowGuide(false);
                    onOpenDownload();
                  }
                }}
                className={`w-full text-center py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isInIframe || isInAppBrowser
                    ? 'border border-white/15 bg-white/5 text-[#F2F0EC] hover:bg-white/10'
                    : 'bg-[#F5A623] text-[#111317] hover:bg-[#FFBE4D]'
                }`}
              >
                {t.openDownloadPage}
              </a>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 rounded-xl bg-white/10 text-[#F2F0EC] text-sm font-medium hover:bg-white/15 transition-colors cursor-pointer"
              >
                {t.gotIt}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const MobileChromeInstallBar: React.FC<{locale?: AppLocale}> = ({locale = 'en'}) => {
  const t = TRANSLATIONS[locale].pwa;
  const {isInstallable, isInstalled, isAndroid, install} = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);

  if (isInstalled || dismissed || !isInstallable || !isAndroid) {
    return null;
  }

  return (
    <div className="md:hidden bg-[#191D26] border-b border-[#F5A623]/25 px-4 py-2.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <Smartphone className="w-4 h-4 text-[#F5A623] shrink-0" />
        <span className="text-xs font-medium text-[#F2F0EC] truncate">
          {t.installBannerTitle}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            void install();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A623] text-[#111317] px-3 py-1.5 text-xs font-semibold hover:bg-[#FFBE4D] active:scale-[0.98] transition-all cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t.installBannerAction}</span>
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={t.closeAria}
          className="p-1 rounded-md text-[#9AA0AD] hover:text-[#F2F0EC] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const OfflineIndicator: React.FC<{locale?: AppLocale}> = ({locale = 'en'}) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-50 inline-flex items-center gap-2 rounded-xl bg-[#2A1D12] border border-[#F5A623]/40 px-3.5 py-2 text-xs font-medium text-[#FFBE4D] shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{TRANSLATIONS[locale].pwa.offlineBanner}</span>
    </div>
  );
};
