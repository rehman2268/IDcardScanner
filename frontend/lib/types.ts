export type CardType = 'student' | 'office' | 'other' | 'not_a_card';

export type CardField = {
  label: string;
  value: string;
};

export type CardRecord = {
  id: string;
  owner: string;
  cardType: Exclude<CardType, 'not_a_card'>;
  fields: CardField[];
  image: Blob;
  createdAt: string;
  updatedAt: string;
};

export type ExtractionResult = {
  card_type: CardType;
  fields: CardField[];
};
