import React from 'react';
import {
  ExternalLink,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
} from 'lucide-react';
import {ChatMessage, MessageFeedback} from '../types';
import {AppLocale, TRANSLATIONS} from '../lib/i18n';

interface ConversationFeedProps {
  messages: ChatMessage[];
  speakingMessageId: string | null;
  onReplay: (message: ChatMessage) => void;
  onStopSpeaking: () => void;
  onFeedback: (messageId: string, feedback: MessageFeedback) => void;
  onDelete?: (messageId: string) => void;
  onQuickAsk?: (question: string) => void;
  emptyHint?: string;
  locale: AppLocale;
}

function formatTime(ms: number, locale: AppLocale): string {
  try {
    return new Intl.DateTimeFormat(locale === 'fr' ? 'fr-FR' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export const ConversationFeed: React.FC<ConversationFeedProps> = ({
  messages,
  speakingMessageId,
  onReplay,
  onStopSpeaking,
  onFeedback,
  onDelete,
  onQuickAsk,
  emptyHint,
  locale,
}) => {
  const t = TRANSLATIONS[locale];
  const hint = emptyHint ?? t.feed.emptyDefault;

  if (messages.length === 0) {
    return (
      <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center px-6 py-8">
        <p className="text-sm text-[#9AA0AD] max-w-xs leading-relaxed">{hint}</p>
        {onQuickAsk && (
          <div className="mt-5 w-full max-w-sm flex flex-col gap-2">
            {t.feed.quickStarters.map((starter) => (
              <button
                key={starter}
                type="button"
                onClick={() => onQuickAsk(starter)}
                className="w-full text-left rounded-xl bg-[#161920] border border-white/[0.07] px-3.5 py-2.5 text-xs text-[#C7CCD6] hover:text-[#F2F0EC] hover:border-[#F5A623]/40 transition-colors cursor-pointer"
              >
                {starter}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {messages.map((msg) => {
        const isUser = msg.role === 'user';
        const isSpeaking = speakingMessageId === msg.id;

        return (
          <article
            key={msg.id}
            className={`group transition-opacity ${
              isUser ? 'pl-8 sm:pl-12' : 'pr-4 sm:pr-6'
            }`}
          >
            {/* Clean unboxed metadata row */}
            <div
              className={`flex items-center gap-2 text-xs text-[#6F7685] mb-1.5 ${
                isUser ? 'justify-end' : 'justify-start'
              }`}
            >
              <span className={isUser ? 'text-[#9AA0AD]' : 'text-[#F5A623] font-medium'}>
                {isUser ? t.common.you : 'heykoko'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatTime(msg.createdAtMs, locale)}</span>
              {!isUser && msg.toolsUsed && msg.toolsUsed.length > 0 ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#9AA0AD]">{t.feed.liveVerifiedBadge}</span>
                </>
              ) : null}
              {!isUser && msg.deepThinking ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#9AA0AD]">{t.feed.deepThinkingBadge}</span>
                </>
              ) : null}
              {!isUser && msg.learnedCount && msg.learnedCount > 0 ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#C79E54]">{t.feed.learnedNotes(msg.learnedCount)}</span>
                </>
              ) : null}
            </div>

            {/* Message surface */}
            <div
              className={`rounded-2xl px-4 py-3.5 text-[15px] leading-relaxed ${
                isUser
                  ? 'bg-[#222630] text-[#F2F0EC] ml-auto w-fit max-w-full'
                  : 'bg-[#161920] border border-white/[0.07] text-[#E8E6E1]'
              }`}
            >
              {msg.imagePreviewUrl && (
                <img
                  src={msg.imagePreviewUrl}
                  alt={t.feed.attachedPhotoAlt}
                  referrerPolicy="no-referrer"
                  className="mb-2.5 max-h-48 w-auto rounded-xl object-cover border border-white/10"
                />
              )}
              <p className="whitespace-pre-wrap break-words">{msg.text}</p>

              {/* Grounded web sources */}
              {!isUser && msg.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/[0.06] space-y-1.5">
                  <p className="text-xs text-[#6F7685]">{t.feed.webSources}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {msg.sources.map((src, idx) => (
                      <a
                        key={`${msg.id}-src-${idx}`}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#9AA0AD] hover:text-[#FFBE4D] transition-colors max-w-[220px]"
                      >
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Delete control for user turn */}
            {isUser && onDelete && (
              <div className="mt-1 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => onDelete(msg.id)}
                  aria-label={t.feed.deleteAria}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-[#6F7685] hover:text-[#F26B5B] hover:bg-white/5 transition-colors cursor-pointer min-h-[30px]"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{t.feed.deleteLabel}</span>
                </button>
              </div>
            )}

            {/* Functional action controls for assistant turns */}
            {!isUser && (
              <div className="mt-1.5 flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => (isSpeaking ? onStopSpeaking() : onReplay(msg))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-[#9AA0AD] hover:text-[#F2F0EC] hover:bg-white/5 transition-colors cursor-pointer min-h-[34px]"
                >
                  {isSpeaking ? (
                    <>
                      <Square className="w-3 h-3 fill-current text-[#F5A623]" />
                      <span className="text-[#F5A623]">{t.feed.stop}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{t.feed.speak}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onFeedback(msg.id, msg.feedback === 'helpful' ? null : 'helpful')
                  }
                  aria-label={t.feed.helpfulAria}
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs transition-colors cursor-pointer min-h-[34px] ${
                    msg.feedback === 'helpful'
                      ? 'text-[#F5A623] bg-[#F5A623]/10'
                      : 'text-[#6F7685] hover:text-[#F2F0EC] hover:bg-white/5'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>{t.feed.helpful}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onFeedback(msg.id, msg.feedback === 'too_long' ? null : 'too_long')
                  }
                  className={`px-2 py-1.5 rounded-lg text-xs transition-colors cursor-pointer min-h-[34px] ${
                    msg.feedback === 'too_long'
                      ? 'text-[#F5A623] bg-[#F5A623]/10'
                      : 'text-[#6F7685] hover:text-[#F2F0EC] hover:bg-white/5'
                  }`}
                >
                  {t.feed.tooLong}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onFeedback(msg.id, msg.feedback === 'inaccurate' ? null : 'inaccurate')
                  }
                  aria-label={t.feed.inaccurateAria}
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs transition-colors cursor-pointer min-h-[34px] ${
                    msg.feedback === 'inaccurate'
                      ? 'text-[#F26B5B] bg-[#F26B5B]/10'
                      : 'text-[#6F7685] hover:text-[#F2F0EC] hover:bg-white/5'
                  }`}
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                </button>

                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(msg.id)}
                    aria-label={t.feed.deleteAria}
                    className="ml-auto inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-[#9AA0AD] hover:text-[#F26B5B] hover:bg-[#F26B5B]/10 transition-colors cursor-pointer min-h-[34px]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.feed.deleteLabel}</span>
                  </button>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
};
