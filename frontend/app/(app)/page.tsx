'use client';

import { ChangeEvent, DragEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ImagePlus, LoaderCircle, X } from 'lucide-react';
import FieldEditor from '@/components/FieldEditor';
import { extractCard, getMe } from '@/lib/api';
import { compressImage } from '@/lib/image';
import { save } from '@/lib/storage';
import type { CardField, CardRecord, CardType } from '@/lib/types';

export default function ScanPage() {
  const [owner, setOwner] = useState('demo');
  const [image, setImage] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [extraFields, setExtraFields] = useState<string[]>(['Blood group']);
  const [extraInput, setExtraInput] = useState('');
  const [fields, setFields] = useState<CardField[]>([]);
  const [cardType, setCardType] = useState<Exclude<CardType, 'not_a_card'>>('student');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedCardId, setSavedCardId] = useState('');
  const [dirty, setDirty] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getMe().then((user) => setOwner(user.username)).catch(() => undefined);
  }, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => () => {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
  }, [imageUrl]);

  function updateFields(next: CardField[]) {
    setFields(next);
    setDirty(true);
  }

  async function processFile(file: File) {
    setError('');
    setLoading(true);
    setFields([]);
    try {
      const compressed = await compressImage(file);
      setImage(compressed);
      setImageUrl(URL.createObjectURL(compressed));
      const result = await extractCard(compressed, extraFields);
      if (result.card_type === 'not_a_card') throw new Error('This image does not appear to be an ID card.');
      setCardType(result.card_type);
      setFields(result.fields);
      setDirty(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not extract this card.');
    } finally {
      setLoading(false);
    }
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) void processFile(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) void processFile(file);
  }

  function addExtraField() {
    const value = extraInput.trim();
    if (!value || extraFields.length >= 20 || value.length > 50) return;
    setExtraFields([...extraFields, value]);
    setExtraInput('');
  }

  async function handleSave() {
    if (!image || fields.length === 0 || saving) return;
    const now = new Date().toISOString();
    const record: CardRecord = {
      id: crypto.randomUUID(),
      owner,
      cardType,
      fields,
      image,
      createdAt: now,
      updatedAt: now,
    };
    setSaving(true);
    setError('');
    try {
      await save(record);
      setDirty(false);
      setSavedCardId(record.id);
    } catch {
      setError('Could not save this card. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function startNewScan() {
    setSavedCardId('');
    setImage(null);
    setImageUrl('');
    setFields([]);
    setDirty(false);
    setError('');
  }

  return (
    <main className="app-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Card extraction</p>
          <h1>{image ? 'Review card' : 'Scan a card'}</h1>
        </div>
      </div>

      {!image ? (
        <section className="scan-shell">
          <div
            className="dropzone"
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click(); }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
          >
            {loading ? <LoaderCircle className="spin" size={28} /> : <ImagePlus size={28} />}
            <strong>{loading ? 'Extracting card...' : 'Drop an ID card here'}</strong>
            <span>JPG, PNG, or WEBP · one card at a time</span>
          </div>
          <input ref={inputRef} className="file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFile} />

          <div className="extra-fields">
            <span className="label">Also look for</span>
            <div className="tag-row">
              {extraFields.map((field) => (
                <button className="tag" type="button" key={field} onClick={() => setExtraFields(extraFields.filter((item) => item !== field))}>
                  {field} <X size={13} />
                </button>
              ))}
            </div>
            <div className="tag-input-row">
              <input value={extraInput} maxLength={50} placeholder="Add field name" onChange={(event) => setExtraInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addExtraField(); } }} />
              <button className="secondary-button" type="button" onClick={addExtraField}>Add</button>
            </div>
          </div>
        </section>
      ) : (
        <section className="review-grid">
          <aside className="preview-column">
            <div className="card-preview">
              {loading ? <div className="skeleton preview-skeleton" /> : <img src={imageUrl} alt="Uploaded ID card preview" />}
            </div>
            <button className="secondary-button replace-button" type="button" onClick={() => inputRef.current?.click()}>Replace image</button>
            <input ref={inputRef} className="file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFile} />
          </aside>
          <div className="editor-column">
            {loading ? (
              <div className="field-editor"><div className="skeleton field-skeleton" /><div className="skeleton field-skeleton" /><div className="skeleton field-skeleton" /></div>
            ) : (
              <FieldEditor fields={fields} onChange={updateFields} />
            )}
            <div className="editor-actions">
              <button className="secondary-button" type="button" onClick={() => setDirty(false)}>Reset changes</button>
              <button className="primary-button" type="button" disabled={!fields.length || loading || saving} onClick={handleSave}>
                {saving ? <><LoaderCircle className="spin" size={17} /> Saving...</> : 'Save card'}
              </button>
            </div>
          </div>
        </section>
      )}

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          {image && <button type="button" onClick={() => { if (image) void processFile(new File([image], 'card.jpg', { type: 'image/jpeg' })); }}>Retry</button>}
        </div>
      )}
      {savedCardId && (
        <div className="dialog-backdrop">
          <section className="success-dialog" role="dialog" aria-modal="true" aria-labelledby="saved-title" aria-describedby="saved-description">
            <CheckCircle2 className="success-dialog-icon" size={38} aria-hidden="true" />
            <h2 id="saved-title">Card saved</h2>
            <p id="saved-description">Your card is now in your saved cards library.</p>
            <div className="success-dialog-actions">
              <Link className="primary-button" href={`/cards/${savedCardId}`}>View saved card</Link>
              <button className="secondary-button" type="button" onClick={startNewScan}>Scan another</button>
            </div>
          </section>
        </div>
      )}
      <footer className="app-footer">Saved cards stay in this browser on this device.</footer>
    </main>
  );
}
