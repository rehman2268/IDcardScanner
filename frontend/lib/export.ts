import type { CardRecord } from './types';

function csvCell(value: string): string {
  let safe = value;
  if (/^[=+\-@]/.test(safe)) safe = `'${safe}`;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function exportCardJson(card: CardRecord): void {
  const payload = {
    id: card.id,
    cardType: card.cardType,
    fields: card.fields,
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
  };
  download(`card-${card.id}.json`, JSON.stringify(payload, null, 2), 'application/json');
}

export function exportCardsCsv(cards: CardRecord[]): void {
  const labels = Array.from(new Set(cards.flatMap((card) => card.fields.map((field) => field.label))));
  const rows = [[csvCell('Name'), csvCell('Card type'), csvCell('Date'), ...labels.map(csvCell)]];
  cards.forEach((card) => {
    const name = card.fields.find((field) => /^name$/i.test(field.label))?.value ?? '';
    const values = new Map(card.fields.map((field) => [field.label, field.value]));
    rows.push([csvCell(name), csvCell(card.cardType), csvCell(card.createdAt), ...labels.map((label) => csvCell(values.get(label) ?? ''))]);
  });
  download('cardscan-cards.csv', rows.map((row) => row.join(',')).join('\r\n'), 'text/csv;charset=utf-8');
}

function download(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
