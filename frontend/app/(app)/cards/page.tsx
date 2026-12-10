'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Search, Trash2 } from 'lucide-react';
import { getMe } from '@/lib/api';
import { exportCardsCsv } from '@/lib/export';
import { list, remove } from '@/lib/storage';
import type { CardRecord } from '@/lib/types';

export default function CardsPage() {
  const [cards, setCards] = useState<CardRecord[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function deleteCard(card: CardRecord) {
    const name = card.fields.find((field) => /^name$/i.test(field.label))?.value || 'this card';
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    try {
      await remove(card.id);
      setCards((current) => current.filter((item) => item.id !== card.id));
    } catch {
      setError('Could not delete this card. Please try again.');
    }
  }

  useEffect(() => {
    getMe()
      .then((user) => list(user.username))
      .then((saved) => setCards(saved))
      .finally(() => setLoading(false));
  }, []);

  const filtered = cards.filter((card) => {
    const text = `${card.fields.map((field) => `${field.label} ${field.value}`).join(' ')} ${card.cardType}`.toLowerCase();
    return text.includes(query.toLowerCase());
  });

  return (
    <main className="app-page">
      <div className="page-heading cards-heading">
        <div><p className="eyebrow">Library</p><h1>Saved cards</h1></div>
        <button className="secondary-button" type="button" disabled={!cards.length} onClick={() => exportCardsCsv(cards)}>
          <Download size={17} /> Export CSV
        </button>
      </div>

      <div className="search-row">
        <Search size={18} />
        <input aria-label="Search cards" placeholder="Search by name or ID" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>

      {loading ? (
        <div className="card-grid">{[1, 2, 3].map((item) => <div className="skeleton card-skeleton" key={item} />)}</div>
      ) : filtered.length ? (
        <div className="card-grid">
          {filtered.map((card) => <CardTile card={card} key={card.id} onDelete={() => void deleteCard(card)} />)}
        </div>
      ) : (
        <section className="empty-state">
          <h2>{query ? 'No matching cards' : 'No saved cards yet'}</h2>
          <p>{query ? 'Try a different name or ID.' : 'Upload a card to build your library.'}</p>
          {!query && <Link className="primary-button" href="/">Scan a card</Link>}
        </section>
      )}
      {error && <div className="error-banner" role="alert">{error}</div>}
      <footer className="app-footer">Saved cards stay in this browser on this device.</footer>
    </main>
  );
}

function CardTile({ card, onDelete }: { card: CardRecord; onDelete: () => void }) {
  const [url, setUrl] = useState('');
  const name = card.fields.find((field) => /^name$/i.test(field.label))?.value || 'Unnamed card';

  useEffect(() => {
    const nextUrl = URL.createObjectURL(card.image);
    setUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [card.image]);

  return (
    <article className="card-tile">
      <Link className="card-tile-link" href={`/cards/${card.id}`}>
        <div className="thumbnail">{url ? <img src={url} alt="" /> : <div className="skeleton thumbnail-skeleton" />}</div>
        <div className="tile-copy">
          <h2>{name}</h2>
          <p>{card.cardType === 'other' ? 'Other' : `${card.cardType[0].toUpperCase()}${card.cardType.slice(1)}`} · {formatDate(card.updatedAt)}</p>
        </div>
      </Link>
      <button className="tile-delete-button" type="button" onClick={onDelete} aria-label={`Delete ${name}`} title="Delete card">
        <Trash2 size={17} />
      </button>
    </article>
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' }).format(new Date(value));
}
