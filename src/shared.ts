import { t } from 'elysia';

// Simulates schemas imported from another package (e.g., @myapp/shared)

const WEIGHT_UNITS = ['g', 'oz', 'lb', 'kg'] as const;
const TEMP_UNITS = ['C', 'F'] as const;

export const WeightSchema = t.Object({
  amount: t.Number(),
  unit: t.Union(WEIGHT_UNITS.map((v) => t.Literal(v))),
});

export const TemperatureSchema = t.Object({
  value: t.Number(),
  unit: t.Union(TEMP_UNITS.map((v) => t.Literal(v))),
});

// PourSchema contains nested objects
export const PourSchema = t.Object({
  weight: WeightSchema,
  time: t.Number(),
});

// Grinder with nested array of levels
export const GrinderSchema = t.Object({
  id: t.String(),
  brand: t.String(),
  model: t.String(),
  levels: t.Array(
    t.Object({
      name: t.String(),
      min: t.Number(),
      max: t.Number(),
    })
  ),
  micronMin: t.Number(),
  micronsPerStep: t.Number(),
});

// Coffee with nested array of photos and nullable roaster
export const CoffeeSchema = t.Object({
  id: t.String(),
  name: t.String(),
  photos: t.Optional(t.Array(t.String())),
  roaster: t.Nullable(
    t.Object({
      id: t.String(),
      name: t.String(),
    })
  ),
});

// Dripper schema
export const DripperSchema = t.Object({
  id: t.String(),
  name: t.String(),
  brand: t.Nullable(t.String()),
});
