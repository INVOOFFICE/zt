export const products = [
  {
    id: 'olive-250',
    legacyId: 1,
    priceMAD: 49,
    category: 'oil',
    image: './assets/images/portrait.webp',
    qtyDefault: 1,
  },
  {
    id: 'olive-500',
    legacyId: 2,
    priceMAD: 89,
    category: 'oil',
    image: './assets/images/table.webp',
    qtyDefault: 1,
  },
  {
    id: 'olive-1000',
    legacyId: 3,
    priceMAD: 159,
    category: 'oil',
    image: './assets/images/collection.webp',
    qtyDefault: 1,
  },
  {
    id: 'duo-discovery',
    legacyId: 4,
    priceMAD: 129,
    category: 'duo',
    image: './assets/images/gift.webp',
    qtyDefault: 1,
  },
];

export const productById = Object.fromEntries(products.map((p) => [p.id, p]));
