import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { CardRecord } from './types';

interface CardDatabase extends DBSchema {
  cards: {
    key: string;
    value: CardRecord;
    indexes: { 'by-owner': string; 'by-updated': string };
  };
}

let databasePromise: Promise<IDBPDatabase<CardDatabase>> | null = null;

function database() {
  if (!databasePromise) {
    databasePromise = openDB<CardDatabase>('cardscan', 1, {
      upgrade(db) {
        const store = db.createObjectStore('cards', { keyPath: 'id' });
        store.createIndex('by-owner', 'owner');
        store.createIndex('by-updated', 'updatedAt');
      },
    });
  }
  return databasePromise;
}

export async function list(owner: string): Promise<CardRecord[]> {
  const db = await database();
  const cards = await db.getAllFromIndex('cards', 'by-owner', owner);
  return cards.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function get(id: string): Promise<CardRecord | undefined> {
  const db = await database();
  return db.get('cards', id);
}

export async function save(card: CardRecord): Promise<CardRecord> {
  const db = await database();
  await db.put('cards', card);
  return card;
}

export async function remove(id: string): Promise<void> {
  const db = await database();
  await db.delete('cards', id);
}
