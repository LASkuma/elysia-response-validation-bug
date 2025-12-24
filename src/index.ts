import { Elysia, t } from 'elysia';
import {
  CoffeeSchema,
  DripperSchema,
  GrinderSchema,
  PourSchema,
  TemperatureSchema,
  WeightSchema,
} from './shared';

// ========================================
// REPRODUCTION: Elysia Response Validation Bug
//
// This repo tests the exact-mirror PR #26 fix.
// - /fails, /passes-* endpoints: ORIGINAL simple reproduction (FIXED by PR #26)
// - /v2/* endpoints: MORE COMPLEX schema that STILL FAILS after PR #26
// ========================================

// ============ ORIGINAL SIMPLE REPRODUCTION (FIXED by PR #26) ============

const ResponseSchema = t.Object({
  data: t.Array(
    t.Object({
      id: t.String(),
      pours: t.Nullable(t.Array(PourSchema)),           // (1) Imported - contains nested array
      tags: t.Array(t.Object({ name: t.String() })),    // (2) Local nested array
      createdAt: t.Date(),                               // (3) Date field
    })
  ),
});

// ============ COMPLEX SCHEMA (STILL FAILS after PR #26) ============

// Full brew schema matching production use case
const BrewSchema = t.Object({
  id: t.String(),
  userId: t.String(),
  coffeeId: t.String(),
  userCoffeeId: t.Nullable(t.String()),

  // Brew setup
  brewMethod: t.String(),
  dripperId: t.Nullable(t.String()),

  // Grind (optional)
  grinderId: t.Nullable(t.String()),
  grinderSetting: t.Nullable(t.Array(t.Number())),

  // Recipe - uses imported schemas
  coffeeWeight: WeightSchema,
  waterWeight: t.Nullable(WeightSchema),
  waterTemperature: t.Nullable(TemperatureSchema),
  pours: t.Nullable(t.Array(PourSchema)),
  recipeNotes: t.Nullable(t.String()),

  // Result
  brewTime: t.Nullable(t.Number()),
  liquidWeight: t.Nullable(WeightSchema),
  dts: t.Nullable(t.Number()),
  ey: t.Nullable(t.Number()),

  // Feedback
  feedbackScore: t.Nullable(t.Number()),
  feedbackNotes: t.Nullable(t.String()),

  // Nested relations - arrays inside nullable objects
  coffee: CoffeeSchema,
  grinder: t.Nullable(GrinderSchema),  // Has levels array inside
  dripper: t.Nullable(DripperSchema),

  // Date fields
  createdAt: t.Date(),
  updatedAt: t.Date(),
});

const BrewListResponseSchema = t.Object({
  success: t.Literal(true),
  data: t.Array(BrewSchema),
});

const BrewResponseSchema = t.Object({
  success: t.Literal(true),
  data: BrewSchema,
});

// Sample data for complex schema
const sampleBrew = {
  id: '7e04ad4d-db2c-4db0-9190-f2fdd1886a86',
  userId: '91ef1403-6acc-43cd-9362-c864dedcdb54',
  coffeeId: '9f657e65-e1fe-457e-9d34-33242c82f5c9',
  userCoffeeId: 'af256c5b-3167-4231-9bde-68f2a27fdbaf',
  brewMethod: 'POUR_OVER',
  dripperId: null,
  grinderId: '7a22bfe1-9124-4bd9-a06e-ebdc1d5b0146',
  grinderSetting: [20],
  coffeeWeight: { unit: 'g' as const, amount: 15 },
  waterWeight: null,
  waterTemperature: { unit: 'C' as const, value: 96 },
  pours: null,
  recipeNotes: null,
  brewTime: null,
  liquidWeight: null,
  dts: null,
  ey: null,
  feedbackScore: 50,
  feedbackNotes: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  coffee: {
    id: '9f657e65-e1fe-457e-9d34-33242c82f5c9',
    name: 'Coffee #2 Depulped Yeast Gesha',
    photos: ['https://example.com/photo1.png'],
    roaster: {
      id: '0047bc9b-09b2-41fe-b3b8-635853c6d191',
      name: 'Hydrangea Coffee Roasters',
    },
  },
  grinder: {
    id: '7a22bfe1-9124-4bd9-a06e-ebdc1d5b0146',
    brand: 'Comandante',
    model: 'C40 MK4',
    levels: [{ max: 40, min: 0, name: 'clicks' }],
    micronMin: 0,
    micronsPerStep: 27.25,
  },
  dripper: null,
};

const app = new Elysia()
  // ============ ORIGINAL ENDPOINTS (FIXED by PR #26) ============

  // This now PASSES with the fix
  .get(
    '/fails',
    () => ({
      data: [{
        id: 'test-1',
        pours: null,
        tags: [{ name: 'test' }],
        createdAt: new Date(),
      }],
    }),
    { response: { 200: ResponseSchema } }
  )

  // Control: PASSES - no Date
  .get(
    '/passes-no-date',
    () => ({
      data: [{
        id: 'test-1',
        pours: null,
        tags: [{ name: 'test' }],
      }],
    }),
    {
      response: {
        200: t.Object({
          data: t.Array(t.Object({
            id: t.String(),
            pours: t.Nullable(t.Array(PourSchema)),
            tags: t.Array(t.Object({ name: t.String() })),
          })),
        }),
      },
    }
  )

  // ============ COMPLEX ENDPOINTS (STILL FAIL after PR #26) ============

  // Full brew list - FAILS
  .get(
    '/v2/brew',
    () => ({
      success: true as const,
      data: [sampleBrew],
    }),
    { response: { 200: BrewListResponseSchema } }
  )

  // Single brew - FAILS
  .get(
    '/v2/brew/:id',
    () => ({
      success: true as const,
      data: sampleBrew,
    }),
    { response: { 200: BrewResponseSchema } }
  )

  // Without grinder (no nested array in nullable) - test isolation
  .get(
    '/v2/brew-no-grinder',
    () => ({
      success: true as const,
      data: [{ ...sampleBrew, grinder: null }],
    }),
    { response: { 200: BrewListResponseSchema } }
  )

  // Just grinder with levels array + date
  .get(
    '/v2/grinder-only',
    () => ({
      success: true as const,
      data: {
        grinder: sampleBrew.grinder,
        createdAt: new Date(),
      },
    }),
    {
      response: {
        200: t.Object({
          success: t.Literal(true),
          data: t.Object({
            grinder: t.Nullable(GrinderSchema),
            createdAt: t.Date(),
          }),
        }),
      },
    }
  )

  // Just coffee with photos array + date
  .get(
    '/v2/coffee-only',
    () => ({
      success: true as const,
      data: {
        coffee: sampleBrew.coffee,
        createdAt: new Date(),
      },
    }),
    {
      response: {
        200: t.Object({
          success: t.Literal(true),
          data: t.Object({
            coffee: CoffeeSchema,
            createdAt: t.Date(),
          }),
        }),
      },
    }
  )

  // Multiple imported schemas + date (no deep nesting)
  .get(
    '/v2/flat-imports',
    () => ({
      success: true as const,
      data: [{
        id: 'test',
        coffeeWeight: sampleBrew.coffeeWeight,
        waterTemperature: sampleBrew.waterTemperature,
        createdAt: new Date(),
      }],
    }),
    {
      response: {
        200: t.Object({
          success: t.Literal(true),
          data: t.Array(t.Object({
            id: t.String(),
            coffeeWeight: WeightSchema,
            waterTemperature: t.Nullable(TemperatureSchema),
            createdAt: t.Date(),
          })),
        }),
      },
    }
  )

  // ISOLATION TEST: Array containing object with nested array inside nullable
  .get(
    '/v2/array-with-nested-array-in-object',
    () => ({
      success: true as const,
      data: [{
        id: 'test',
        grinder: sampleBrew.grinder,  // Non-null, has levels array
        createdAt: new Date(),
      }],
    }),
    {
      response: {
        200: t.Object({
          success: t.Literal(true),
          data: t.Array(t.Object({
            id: t.String(),
            grinder: t.Nullable(GrinderSchema),
            createdAt: t.Date(),
          })),
        }),
      },
    }
  )

  // ISOLATION TEST: Array containing object with nested array (grinder=null)
  .get(
    '/v2/array-with-null-grinder',
    () => ({
      success: true as const,
      data: [{
        id: 'test',
        grinder: null,
        createdAt: new Date(),
      }],
    }),
    {
      response: {
        200: t.Object({
          success: t.Literal(true),
          data: t.Array(t.Object({
            id: t.String(),
            grinder: t.Nullable(GrinderSchema),
            createdAt: t.Date(),
          })),
        }),
      },
    }
  )

  .listen(3000);

console.log(`Server running at http://localhost:3000`);
console.log(`
=== ORIGINAL ENDPOINTS (FIXED by exact-mirror PR #26) ===
  curl http://localhost:3000/fails           # NOW PASSES with fix
  curl http://localhost:3000/passes-no-date  # Control - always passed

=== COMPLEX ENDPOINTS (STILL FAIL after PR #26) ===
  curl http://localhost:3000/v2/brew           # Full schema - FAILS
  curl http://localhost:3000/v2/brew/123       # Single item - FAILS
  curl http://localhost:3000/v2/brew-no-grinder # Without grinder
  curl http://localhost:3000/v2/grinder-only   # Grinder + date
  curl http://localhost:3000/v2/coffee-only    # Coffee + date
  curl http://localhost:3000/v2/flat-imports   # Flat imports + date
`);
