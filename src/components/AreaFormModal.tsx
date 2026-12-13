import React, { useEffect, useState } from 'react';
import { HabitArea } from '../types/habit';
import { Trash2, X } from 'lucide-react';

interface AreaFormModalProps {
  open: boolean;
  onClose: () => void;
  initialArea?: HabitArea | null;
  nextSortOrder: number;
  onSave: (params: {
    areaId?: string;
    name: string;
    icon: string;
    color: string;
    sortOrder: number;
  }) => Promise<void>;
  onDelete?: (areaId: string) => Promise<void>;
}

const AREA_ICONS = ['🧘', '📚', '🏊', '💼', '💰', '❤️', '🌱', '🏠', '🎨', '⚡'];
const AREA_COLORS = ['#22D3EE', '#0284C7', '#10B981', '#059669', '#818CF8', '#F472B6'];

export const AreaFormModal: React.FC<AreaFormModalProps> = ({
  open,
  onClose,
  initialArea,
  nextSortOrder,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🧘');
  const [color, setColor] = useState('#22D3EE');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialArea) {
      setName(initialArea.name);
      setIcon(initialArea.icon);
      setColor(initialArea.color);
    } else {
      setName('');
      setIcon('🌱');
      setColor('#22D3EE');
    }
  }, [open, initialArea]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave({
        areaId: initialArea?.id,
        name: name.trim(),
        icon,
        color,
        sortOrder: initialArea?.sort_order ?? nextSortOrder,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 theme-backdrop backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-modal rounded-2xl w-full max-w-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-t-border">
          <h3 className="text-sm font-semibold text-t-primary">
            {initialArea ? 'Edit area' : 'New area'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-t-secondary hover:text-t-primary p-1 rounded-lg hover:bg-t-surface-hover cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-t-secondary mb-1.5">
              Area name
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="Health, Career, Mindfulness"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-t-secondary mb-1.5">
              Icon
            </label>
            <div className="flex flex-wrap gap-1.5">
              {AREA_ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setIcon(ic)}
                  className={`w-8 h-8 rounded-lg text-base flex items-center justify-center border transition-all cursor-pointer ${
                    icon === ic
                      ? 'bg-t-accent-soft border-t-accent-border'
                      : 'bg-t-surface border-t-border hover:border-t-border-strong'
                  }`}
                >
                  {ic}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-t-secondary mb-1.5">
              Color
            </label>
            <div className="flex gap-2">
              {AREA_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                    color === c
                      ? 'ring-2 ring-t-primary scale-110'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-t-border">
            {initialArea && onDelete ? (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(initialArea.id);
                  onClose();
                }}
                className="text-xs text-rose-500 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            ) : (
              <div />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl text-xs text-t-secondary hover:text-t-primary hover:bg-t-surface-hover cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-t-accent hover:bg-t-accent-hover text-t-accent-fg accent-glow cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save area'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
