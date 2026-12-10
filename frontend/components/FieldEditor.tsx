'use client';

import { Plus, Trash2 } from 'lucide-react';
import type { CardField } from '@/lib/types';

export default function FieldEditor({ fields, onChange }: { fields: CardField[]; onChange: (fields: CardField[]) => void }) {
  function update(index: number, key: 'label' | 'value', value: string) {
    onChange(fields.map((field, fieldIndex) => fieldIndex === index ? { ...field, [key]: value } : field));
  }

  function remove(index: number) {
    onChange(fields.filter((_, fieldIndex) => fieldIndex !== index));
  }

  return (
    <div className="field-editor">
      {fields.map((field, index) => (
        <div className="field-row" key={`${index}-${field.label}`}>
          <label>
            <span>Label</span>
            <input value={field.label} onChange={(event) => update(index, 'label', event.target.value)} />
          </label>
          <label>
            <span>Value</span>
            <input value={field.value} onChange={(event) => update(index, 'value', event.target.value)} />
          </label>
          <button className="remove-button" type="button" onClick={() => remove(index)} aria-label={`Delete ${field.label || 'field'}`}>
            <Trash2 size={17} />
          </button>
        </div>
      ))}
      <button className="secondary-button" type="button" onClick={() => onChange([...fields, { label: '', value: '' }])}>
        <Plus size={17} /> Add field
      </button>
    </div>
  );
}
