import { t } from 'elysia';

// Simulates schemas imported from another package (e.g., @myapp/shared)

const WEIGHT_UNITS = ['g', 'oz', 'lb', 'kg'] as const;

export const WeightSchema = t.Object({
  amount: t.Number(),
  unit: t.Union(WEIGHT_UNITS.map((v) => t.Literal(v))),
});

// PourSchema contains a nested array (WeightSchema inside)
export const PourSchema = t.Object({
  weight: WeightSchema,
  time: t.Number(),
});
