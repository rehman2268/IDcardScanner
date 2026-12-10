import type { ExtractionResult } from './types';

export type ApiError = Error & { status?: number };

export async function getMe(): Promise<{ username: string }> {
  const response = await fetch('/api/me', { cache: 'no-store' });
  if (!response.ok) throw Object.assign(new Error('Unauthorized'), { status: response.status });
  return response.json();
}

export async function login(username: string, password: string): Promise<void> {
  const response = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({ detail: 'Could not log in' }));
    throw new Error(body.detail ?? 'Could not log in');
  }
}

export async function logout(): Promise<void> {
  await fetch('/api/logout', { method: 'POST' });
}

export async function extractCard(image: Blob, extraFields: string[]): Promise<ExtractionResult> {
  const form = new FormData();
  form.append('image', image, 'card.jpg');
  form.append('extra_fields', JSON.stringify(extraFields));

  const response = await fetch('/api/extract', { method: 'POST', body: form });
  const body = await response.json().catch(() => ({ detail: 'Extraction failed' })) as ExtractionResult & { detail?: string };
  if (!response.ok) throw new Error(body.detail ?? 'Extraction failed');
  return body;
}
