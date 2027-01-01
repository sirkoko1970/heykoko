import React, {useState} from 'react';
import {Check, Pencil, Plus, Trash2, X} from 'lucide-react';
import {LearnedMemory, MemoryCategory} from '../types';
import {AppLocale, TRANSLATIONS} from '../lib/i18n';

interface MemoryViewProps {
  memories: LearnedMemory[];
  locale: AppLocale;
  onAdd: (category: MemoryCategory, fact: string) => Promise<void>;
  onUpdate: (id: string, category: MemoryCategory, fact: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const CATEGORY_IDS: Array<'all' | MemoryCategory> = [
  'all',
  'profile',
  'preference',
  'interest',
  'location',
  'style',
];

export const MemoryView: React.FC<MemoryViewProps> = ({
  memories,
  locale,
  onAdd,
  onUpdate,
  onDelete,
}) => {
  const t = TRANSLATIONS[locale].memory;
  const [filter, setFilter] = useState<'all' | MemoryCategory>('all');
  const [newCategory, setNewCategory] = useState<MemoryCategory>('preference');
  const [newFact, setNewFact] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFact, setEditFact] = useState('');
  const [editCategory, setEditCategory] = useState<MemoryCategory>('preference');

  const filtered =
    filter === 'all' ? memories : memories.filter((m) => m.category === filter);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFact.trim();
    if (trimmed.length < 2 || saving) return;
    setSaving(true);
    try {
      await onAdd(newCategory, trimmed);
      setNewFact('');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (mem: LearnedMemory) => {
    setEditingId(mem.id);
    setEditFact(mem.fact);
    setEditCategory(mem.category);
  };

  const handleSaveEdit = async (id: string) => {
    const trimmed = editFact.trim();
    if (trimmed.length < 2) return;
    await onUpdate(id, editCategory, trimmed);
    setEditingId(null);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F2F0EC]">
          {t.title}
        </h1>
        <p className="mt-2 text-sm text-[#9AA0AD] max-w-xl leading-relaxed">{t.description}</p>
      </div>

      {/* Add new memory form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-[#161920] border border-white/[0.08] p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
            aria-label={t.categoryAria}
            className="rounded-xl bg-[#0F1115] border border-white/10 px-3 py-2.5 text-sm text-[#F2F0EC] focus:outline-none focus:border-[#F5A623]/60 sm:w-36 min-h-[44px]"
          >
            <option value="profile">{t.categories.profile}</option>
            <option value="preference">{t.categories.preference}</option>
            <option value="interest">{t.categories.interest}</option>
            <option value="location">{t.categories.location}</option>
            <option value="style">{t.categories.style}</option>
          </select>
          <input
            type="text"
            value={newFact}
            onChange={(e) => setNewFact(e.target.value)}
            maxLength={240}
            placeholder={t.placeholder}
            className="flex-1 rounded-xl bg-[#0F1115] border border-white/10 px-3.5 py-2.5 text-sm text-[#F2F0EC] placeholder:text-[#6F7685] focus:outline-none focus:border-[#F5A623]/60 min-h-[44px]"
          />
          <button
            type="submit"
            disabled={newFact.trim().length < 2 || saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5A623] px-4 py-2.5 text-sm font-semibold text-[#111317] hover:bg-[#FFBE4D] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>{t.save}</span>
          </button>
        </div>
      </form>

      {/* Interactive filter tabs */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#161920] border border-white/[0.06] overflow-x-auto max-w-full">
          {CATEGORY_IDS.map((catId) => (
            <button
              key={catId}
              type="button"
              onClick={() => setFilter(catId)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer min-h-[34px] ${
                filter === catId
                  ? 'bg-[#252A35] text-[#F2F0EC]'
                  : 'text-[#9AA0AD] hover:text-[#F2F0EC]'
              }`}
            >
              {t.categories[catId]}
            </button>
          ))}
        </div>
        <span className="text-xs text-[#6F7685] font-mono tabular-nums">
          {t.noteCount(filtered.length)}
        </span>
      </div>

      {/* Memory list */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#161920]/60 border border-white/[0.06] px-6 py-12 text-center">
          <p className="text-sm text-[#9AA0AD]">
            {filter === 'all' ? t.emptyAll : t.emptyCategory(t.categories[filter])}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06] border-t border-b border-white/[0.06]">
          {filtered.map((mem) => {
            const isEditing = editingId === mem.id;
            return (
              <div key={mem.id} className="py-4 flex items-start gap-4">
                {isEditing ? (
                  <div className="flex-1 flex flex-col sm:flex-row gap-2.5">
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as MemoryCategory)}
                      className="rounded-lg bg-[#0F1115] border border-white/15 px-2.5 py-2 text-xs text-[#F2F0EC] sm:w-32"
                    >
                      <option value="profile">{t.categories.profile}</option>
                      <option value="preference">{t.categories.preference}</option>
                      <option value="interest">{t.categories.interest}</option>
                      <option value="location">{t.categories.location}</option>
                      <option value="style">{t.categories.style}</option>
                    </select>
                    <input
                      type="text"
                      value={editFact}
                      onChange={(e) => setEditFact(e.target.value)}
                      maxLength={240}
                      className="flex-1 rounded-lg bg-[#0F1115] border border-white/15 px-3 py-2 text-sm text-[#F2F0EC]"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(mem.id)}
                        className="p-2 rounded-lg bg-[#F5A623] text-[#111317] hover:bg-[#FFBE4D] cursor-pointer"
                        aria-label={t.saveEditAria}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-2 rounded-lg bg-white/5 text-[#9AA0AD] hover:text-[#F2F0EC] cursor-pointer"
                        aria-label={t.cancelEditAria}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] text-[#F2F0EC] leading-snug break-words">
                        {mem.fact}
                      </p>
                      <p className="mt-1.5 text-xs text-[#6F7685] flex items-center gap-2 flex-wrap">
                        <span className="text-[#9AA0AD]">{t.categories[mem.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t.sources[mem.source]}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(mem)}
                        aria-label={t.editAria}
                        className="p-2 rounded-lg text-[#6F7685] hover:text-[#F2F0EC] hover:bg-white/5 transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(mem.id)}
                        aria-label={t.deleteAria}
                        className="p-2 rounded-lg text-[#6F7685] hover:text-[#F26B5B] hover:bg-white/5 transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
