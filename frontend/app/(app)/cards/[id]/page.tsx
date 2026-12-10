'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Trash2 } from 'lucide-react';
import FieldEditor from '@/components/FieldEditor';
import { exportCardJson } from '@/lib/export';
import { get, remove, save } from '@/lib/storage';
import type { CardField, CardRecord } from '@/lib/types';

export default function CardDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [card, setCard] = useState<CardRecord | null>(null);
  const [fields, setFields] = useState<CardField[]>([]);
  const [imageUrl, setImageUrl] = useState('');
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    let active = true;
    params.then(({ id }) => get(id).then((found) => {
      if (!active) return;
      setCard(found ?? null);
      setFields(found?.fields ?? []);
      if (found) setImageUrl(URL.createObjectURL(found.image));
    }));
    return () => {
      active = false;
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [params]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (!card) return <main className="app-page"><section className="empty-state"><h1>Card not found</h1><button className="primary-button" type="button" onClick={() => router.push('/cards')}>Back to cards</button></section></main>;

  function updateFields(next: CardField[]) {
    setFields(next);
    setDirty(true);
  }

  async function handleSave() {
    const updated = { ...card, fields, updatedAt: new Date().toISOString() } as CardRecord;
    await save(updated);
    setCard(updated);
    setDirty(false);
    setToast('Changes saved');
    window.setTimeout(() => setToast(''), 2600);
  }

  async function handleDelete() {
    if (!card) return;
    if (!window.confirm('Delete this card? This cannot be undone.')) return;
    await remove(card.id);
    router.push('/cards');
  }

  return (
    <main className="app-page">
      <div className="page-heading">
        <div><p className="eyebrow">Card detail</p><h1>{card.fields.find((field) => /^name$/i.test(field.label))?.value || 'Unnamed card'}</h1></div>
        <button className="secondary-button" type="button" onClick={() => exportCardJson(card)}><Download size={17} /> Export JSON</button>
      </div>
      <section className="review-grid">
        <aside className="preview-column">
          <div className="card-preview">{imageUrl ? <img src={imageUrl} alt="Saved ID card" /> : <div className="skeleton preview-skeleton" />}</div>
        </aside>
        <div className="editor-column">
          <FieldEditor fields={fields} onChange={updateFields} />
          <div className="editor-actions">
            <button className="danger-button" type="button" onClick={handleDelete}><Trash2 size={17} /> Delete</button>
            <button className="primary-button" type="button" onClick={handleSave} disabled={!dirty}>Save changes</button>
          </div>
        </div>
      </section>
      {toast && <div className="toast" role="status">{toast}</div>}
      <footer className="app-footer">Saved cards stay in this browser on this device.</footer>
    </main>
  );
}
