import React, {useState} from 'react';
import {User} from 'firebase/auth';
import {LogIn, LogOut, Play, Smartphone, Volume2} from 'lucide-react';
import {UserPreferences, VoiceOption} from '../types';
import {ROBOT_VOICES} from '../lib/voices';
import {AppLocale, TRANSLATIONS} from '../lib/i18n';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsViewProps {
  preferences: UserPreferences;
  user: User | null;
  authReady: boolean;
  wakeLockActive: boolean;
  wakeLockSupported: boolean;
  isTestingVoice: boolean;
  thinkingMode: 'quick' | 'deep';
  useLocation: boolean;
  locale: AppLocale;
  onChangeThinkingMode: (mode: 'quick' | 'deep') => void;
  onToggleLocation: () => void;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onTestVoice: (voiceOverride?: VoiceOption) => void;
  onToggleWakeLock: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onClearHistory: () => void;
  onOpenPrivacy: () => void;
  onOpenDownload?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  preferences,
  user,
  authReady,
  wakeLockActive,
  wakeLockSupported,
  isTestingVoice,
  thinkingMode,
  useLocation,
  locale,
  onChangeThinkingMode,
  onToggleLocation,
  onUpdatePrefs,
  onTestVoice,
  onToggleWakeLock,
  onSignIn,
  onSignOut,
  onClearHistory,
  onOpenPrivacy,
  onOpenDownload,
}) => {
  const t = TRANSLATIONS[locale].settings;
  const voiceLabels = TRANSLATIONS[locale].voices;
  const [copiedUrl, setCopiedUrl] = useState(false);

  const languages = [
    {id: 'auto', label: t.langAuto},
    {id: 'en', label: t.langEn},
    {id: 'fr', label: t.langFr},
    {id: 'es', label: t.langEs},
    {id: 'de', label: t.langDe},
    {id: 'it', label: t.langIt},
    {id: 'pt', label: t.langPt},
  ];

  const lengthOptions: Array<{id: 'concise' | 'balanced' | 'detailed'; label: string}> = [
    {id: 'concise', label: t.lengthConcise},
    {id: 'balanced', label: t.lengthBalanced},
    {id: 'detailed', label: t.lengthDetailed},
  ];

  const toneOptions: Array<{id: 'friendly' | 'calm' | 'direct'; label: string}> = [
    {id: 'friendly', label: t.toneFriendly},
    {id: 'calm', label: t.toneCalm},
    {id: 'direct', label: t.toneDirect},
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F2F0EC]">
          {t.title}
        </h1>
        <p className="mt-2 text-sm text-[#9AA0AD] leading-relaxed">{t.subtitle}</p>
      </div>

      {/* Cloud Sync & Account */}
      <section className="space-y-4 pb-8 border-b border-white/[0.08]">
        <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">{t.accountTitle}</h2>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm text-[#F2F0EC]">
              {user
                ? t.signedInAs(user.displayName || user.email || 'Google')
                : t.guestMode}
            </p>
            <p className="text-xs text-[#9AA0AD] max-w-md leading-relaxed">
              {user ? t.signedInDesc : t.guestDesc}
            </p>
          </div>
          {authReady &&
            (user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#F2F0EC] hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.signOut}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5A623] px-4 py-2.5 text-sm font-semibold text-[#111317] hover:bg-[#FFBE4D] transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
              >
                <LogIn className="w-4 h-4" />
                <span>{t.signInGoogle}</span>
              </button>
            ))}
        </div>

        <div className="pt-2 max-w-sm">
          <label htmlFor="koko-display-name" className="block text-xs text-[#9AA0AD] mb-1.5">
            {t.displayNameLabel}
          </label>
          <input
            id="koko-display-name"
            type="text"
            value={preferences.displayName}
            maxLength={80}
            onChange={(e) => onUpdatePrefs({displayName: e.target.value})}
            placeholder={t.displayNamePlaceholder}
            className="w-full rounded-xl bg-[#161920] border border-white/10 px-3.5 py-2.5 text-sm text-[#F2F0EC] placeholder:text-[#6F7685] focus:outline-none focus:border-[#F5A623]/60 min-h-[44px]"
          />
        </div>
      </section>

      {/* Voice & Speech Engine */}
      <section className="space-y-5 pb-8 border-b border-white/[0.08]">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">{t.voiceTitle}</h2>
          <button
            type="button"
            onClick={() => onTestVoice(preferences.preferredVoice)}
            disabled={isTestingVoice}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F2F0EC] hover:bg-white/10 disabled:opacity-50 transition-colors cursor-pointer min-h-[38px]"
          >
            <Volume2 className="w-4 h-4 text-[#F5A623]" />
            <span>{isTestingVoice ? t.playing : t.previewVoice}</span>
          </button>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs text-[#9AA0AD]">{t.classicVoicesLabel}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {ROBOT_VOICES.filter((v) => v.group === 'classic').map((voice) => {
                const active = preferences.preferredVoice === voice.id;
                const localizedVoice = voiceLabels[voice.id];
                return (
                  <div
                    key={voice.id}
                    className={`rounded-xl p-3 flex flex-col justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[#F5A623]/15 border border-[#F5A623]/60 text-[#F2F0EC]'
                        : 'bg-[#161920] border border-white/[0.07] text-[#9AA0AD] hover:text-[#F2F0EC] hover:border-white/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdatePrefs({preferredVoice: voice.id})}
                      className="text-left cursor-pointer"
                    >
                      <div className="text-sm font-semibold">{localizedVoice.label}</div>
                      <div className="text-[11px] opacity-80 mt-0.5 leading-snug">
                        {localizedVoice.vibe}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdatePrefs({preferredVoice: voice.id});
                        onTestVoice(voice.id);
                      }}
                      disabled={isTestingVoice}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#F5A623] hover:text-[#FFBE4D] disabled:opacity-50 cursor-pointer w-fit"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>{t.hearSample}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs text-[#9AA0AD]">{t.asianVoicesLabel}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {ROBOT_VOICES.filter((v) => v.group === 'asian_woman').map((voice) => {
                const active = preferences.preferredVoice === voice.id;
                const localizedVoice = voiceLabels[voice.id];
                return (
                  <div
                    key={voice.id}
                    className={`rounded-xl p-3 flex flex-col justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[#F5A623]/15 border border-[#F5A623]/60 text-[#F2F0EC]'
                        : 'bg-[#161920] border border-white/[0.07] text-[#9AA0AD] hover:text-[#F2F0EC] hover:border-white/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdatePrefs({preferredVoice: voice.id})}
                      className="text-left cursor-pointer"
                    >
                      <div className="text-sm font-semibold">{localizedVoice.label}</div>
                      <div className="text-[11px] opacity-80 mt-0.5 leading-snug">
                        {localizedVoice.vibe}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdatePrefs({preferredVoice: voice.id});
                        onTestVoice(voice.id);
                      }}
                      disabled={isTestingVoice}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#F5A623] hover:text-[#FFBE4D] disabled:opacity-50 cursor-pointer w-fit"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>{t.hearSample}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-1">
          <div>
            <label htmlFor="koko-lang" className="block text-xs text-[#9AA0AD] mb-1.5">
              {t.spokenLangLabel}
            </label>
            <select
              id="koko-lang"
              value={preferences.preferredLanguage}
              onChange={(e) => onUpdatePrefs({preferredLanguage: e.target.value})}
              className="w-full rounded-xl bg-[#161920] border border-white/10 px-3.5 py-2.5 text-sm text-[#F2F0EC] focus:outline-none focus:border-[#F5A623]/60 min-h-[44px]"
            >
              {languages.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <label className="w-full flex items-center justify-between gap-3 rounded-xl bg-[#161920] border border-white/[0.07] px-3.5 py-2.5 min-h-[44px] cursor-pointer">
              <span className="text-sm text-[#F2F0EC]">{t.autoSpeak}</span>
              <input
                type="checkbox"
                checked={preferences.autoSpeak}
                onChange={(e) => onUpdatePrefs({autoSpeak: e.target.checked})}
                className="w-4 h-4 accent-[#F5A623] cursor-pointer"
              />
            </label>
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
            <div>
              <div className="text-sm text-[#F2F0EC]">{t.cloudTtsTitle}</div>
              <div className="text-xs text-[#9AA0AD]">{t.cloudTtsDesc}</div>
            </div>
            <input
              type="checkbox"
              checked={preferences.useCloudTts}
              onChange={(e) => onUpdatePrefs({useCloudTts: e.target.checked})}
              className="w-4 h-4 accent-[#F5A623] shrink-0 cursor-pointer"
            />
          </label>
        </div>
      </section>

      {/* Communication Style */}
      <section className="space-y-5 pb-8 border-b border-white/[0.08]">
        <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">{t.commTitle}</h2>
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <p className="text-xs text-[#9AA0AD] mb-2">{t.answerLength}</p>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#161920] border border-white/[0.06]">
              {lengthOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdatePrefs({responseLength: opt.id})}
                  className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[38px] ${
                    preferences.responseLength === opt.id
                      ? 'bg-[#252A35] text-[#F2F0EC]'
                      : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs text-[#9AA0AD] mb-2">{t.tone}</p>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#161920] border border-white/[0.06]">
              {toneOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdatePrefs({communicationTone: opt.id})}
                  className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[38px] ${
                    preferences.communicationTone === opt.id
                      ? 'bg-[#252A35] text-[#F2F0EC]'
                      : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-5 pt-2">
          <div>
            <p className="text-xs text-[#9AA0AD] mb-2">{t.reasoningDepth}</p>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#161920] border border-white/[0.06]">
              <button
                type="button"
                onClick={() => onChangeThinkingMode('quick')}
                className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[38px] ${
                  thinkingMode === 'quick'
                    ? 'bg-[#252A35] text-[#F2F0EC]'
                    : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
                }`}
              >
                {t.quickAnswers}
              </button>
              <button
                type="button"
                onClick={() => onChangeThinkingMode('deep')}
                className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[38px] ${
                  thinkingMode === 'deep'
                    ? 'bg-[#252A35] text-[#F2F0EC]'
                    : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
                }`}
              >
                {t.deepThinking}
              </button>
            </div>
          </div>

          <div className="flex items-end">
            <label className="w-full flex items-center justify-between gap-3 rounded-xl bg-[#161920] border border-white/[0.07] px-3.5 py-2.5 min-h-[44px] cursor-pointer">
              <div>
                <div className="text-sm text-[#F2F0EC]">{t.useLocation}</div>
                <div className="text-[11px] text-[#9AA0AD]">{t.useLocationDesc}</div>
              </div>
              <input
                type="checkbox"
                checked={useLocation}
                onChange={onToggleLocation}
                className="w-4 h-4 accent-[#F5A623] shrink-0 cursor-pointer"
              />
            </label>
          </div>
        </div>
      </section>

      {/* Phone Install & Wake Word */}
      <section className="space-y-4 pb-8 border-b border-white/[0.08]">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[#F2F0EC] flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-[#F5A623]" />
              <span>{t.installTitle}</span>
            </h2>
            <p className="text-xs text-[#9AA0AD] max-w-lg leading-relaxed">{t.installDesc}</p>
          </div>
          <PWAInstallButton locale={locale} onOpenDownload={onOpenDownload} />
        </div>

        <div className="flex items-center justify-between gap-4 py-2">
          <div>
            <div className="text-sm text-[#F2F0EC]">{t.wakeTitle}</div>
            <div className="text-xs text-[#9AA0AD]">{t.wakeDesc}</div>
          </div>
          <div
            role="group"
            aria-label={t.wakeTitle}
            className="inline-flex items-center rounded-xl bg-[#161920] border border-white/[0.08] p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => onUpdatePrefs({wakeWordEnabled: true, autoSpeak: true})}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[32px] ${
                preferences.wakeWordEnabled
                  ? 'bg-[#F5A623] text-[#111317]'
                  : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
              }`}
            >
              {TRANSLATIONS[locale].companion.activeOn}
            </button>
            <button
              type="button"
              onClick={() => onUpdatePrefs({wakeWordEnabled: false})}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[32px] ${
                !preferences.wakeWordEnabled
                  ? 'bg-[#252A35] text-[#F2F0EC]'
                  : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
              }`}
            >
              {TRANSLATIONS[locale].companion.activeOff}
            </button>
          </div>
        </div>

        {wakeLockSupported && (
          <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
            <div>
              <div className="text-sm text-[#F2F0EC]">{t.wakeLockTitle}</div>
              <div className="text-xs text-[#9AA0AD]">{t.wakeLockDesc}</div>
            </div>
            <input
              type="checkbox"
              checked={wakeLockActive}
              onChange={onToggleWakeLock}
              className="w-4 h-4 accent-[#F5A623] shrink-0 cursor-pointer"
            />
          </label>
        )}

        <div className="pt-3 mt-2 border-t border-white/[0.06] space-y-2.5">
          <p className="text-xs font-medium text-[#F2F0EC]">{t.apkTitle}</p>
          <p className="text-xs text-[#9AA0AD] leading-relaxed">{t.apkDesc}</p>
          <div className="flex items-center gap-2.5 flex-wrap pt-1">
            <a
              href="/download"
              onClick={(e) => {
                if (onOpenDownload) {
                  e.preventDefault();
                  onOpenDownload();
                }
              }}
              className="inline-flex items-center px-3.5 py-2 rounded-xl bg-[#F5A623] text-[#111317] text-xs font-semibold hover:bg-[#FFBE4D] transition-colors min-h-[38px]"
            >
              {TRANSLATIONS[locale].pwa.openDownloadPage}
            </a>
            <button
              type="button"
              onClick={() => {
                const url = `${window.location.origin}/download`;
                navigator.clipboard?.writeText(url).catch(() => {});
                setCopiedUrl(true);
                setTimeout(() => setCopiedUrl(false), 2000);
              }}
              className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-[#F2F0EC] hover:bg-white/10 transition-colors cursor-pointer min-h-[38px]"
            >
              {copiedUrl ? t.copiedUrl : t.copyUrl}
            </button>
            <button
              type="button"
              onClick={() => {
                const origin = window.location.origin;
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
                const blob = new Blob([JSON.stringify(config, null, 2)], {
                  type: 'application/json',
                });
                const href = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = href;
                a.download = 'twa-manifest.json';
                a.click();
                URL.revokeObjectURL(href);
              }}
              className="px-3.5 py-2 rounded-xl border border-[#F5A623]/40 bg-[#F5A623]/10 text-xs font-medium text-[#FFBE4D] hover:bg-[#F5A623]/20 transition-colors cursor-pointer min-h-[38px]"
            >
              {t.downloadConfig}
            </button>
          </div>
        </div>
      </section>

      {/* Privacy & Data */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">{t.privacyTitle}</h2>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <p className="text-xs text-[#9AA0AD]">{t.clearHistoryDesc}</p>
          <button
            type="button"
            onClick={onClearHistory}
            className="px-4 py-2 rounded-xl border border-[#F26B5B]/30 text-xs font-medium text-[#F26B5B] hover:bg-[#F26B5B]/10 transition-colors cursor-pointer min-h-[40px]"
          >
            {t.clearHistoryBtn}
          </button>
        </div>
        <div className="pt-2 flex items-center justify-between gap-4 flex-wrap border-t border-white/[0.06]">
          <p className="text-xs text-[#6F7685]">{t.playDisclosure}</p>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="text-xs font-medium text-[#F5A623] hover:text-[#FFBE4D] hover:underline cursor-pointer"
          >
            {t.viewPrivacy}
          </button>
        </div>
      </section>
    </div>
  );
};
