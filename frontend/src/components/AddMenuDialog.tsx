import { useState, useEffect } from 'react';
import type { Menu } from '../types/menu';

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; slug: string; isActive: boolean }) => void;
  initial?: Menu | null; // null = adding, Menu = editing
}

export function AddMenuDialog({ open, onClose, onSubmit, initial }: Props) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initial) {
      setName(initial.name);
      setSlug(initial.slug || '');
      setIsActive(initial.isActive);
    } else {
      setName('');
    }
    setSlug('');
    setIsActive(true);
    setError('');
  }, [initial, open]);

  if (!open) return null;

  const handleSubmit = () => {
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    onSubmit({ name: name.trim(), slug: slug.trim() || '', isActive });
    onClose();
  };

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h2>{initial ? 'Edit Menu Item' : 'Add Menu Item'}</h2>

        <div className="form-group">
          <label htmlFor="menu-name">Name *</label>
          <input
            id="menu-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Home"
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          />
        </div>

        <div className="form-group">
          <label htmlFor="menu-slug">Slug (optional)</label>
          <input
            id="menu-slug"
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="e.g. home"
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          />
        </div>

        <div className="form-group">
          <div className="checkbox-group">
            <input
              id="menu-active"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            <label htmlFor="menu-active">Active</label>
          </div>
        </div>

        {error && <p className="error-text">{error}</p>}

        <div className="form-actions">
          <button onClick={onClose}>Cancel</button>
          <button className="primary" onClick={handleSubmit}>
            {initial ? 'Save' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
}
