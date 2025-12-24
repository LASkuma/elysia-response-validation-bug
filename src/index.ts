import { Elysia, t } from 'elysia';
import { PourSchema, WeightSchema } from './shared';

// ========================================
// MINIMAL REPRODUCTION: Elysia Response Validation Bug
//
// Bug: Response validation fails when combining:
// 1. Imported schema containing t.Array(t.Object) (e.g., PourSchema)
// 2. Another local t.Array(t.Object) in the same response
// 3. t.Date() field
//
// Remove any ONE of these three and validation passes.
// ========================================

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

const app = new Elysia()
  // FAILS - all three conditions present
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
  // PASSES - no Date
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
  // PASSES - no local array
  .get(
    '/passes-no-local-array',
    () => ({
      data: [{
        id: 'test-1',
        pours: null,
        createdAt: new Date(),
      }],
    }),
    {
      response: {
        200: t.Object({
          data: t.Array(t.Object({
            id: t.String(),
            pours: t.Nullable(t.Array(PourSchema)),
            createdAt: t.Date(),
          })),
        }),
      },
    }
  )
  // PASSES - no imported schema with nested array
  .get(
    '/passes-no-import',
    () => ({
      data: [{
        id: 'test-1',
        weight: { amount: 15, unit: 'g' },
        tags: [{ name: 'test' }],
        createdAt: new Date(),
      }],
    }),
    {
      response: {
        200: t.Object({
          data: t.Array(t.Object({
            id: t.String(),
            weight: WeightSchema, // Simple object, no nested array
            tags: t.Array(t.Object({ name: t.String() })),
            createdAt: t.Date(),
          })),
        }),
      },
    }
  )
  .listen(3000);

console.log(`Server running at http://localhost:3000`);
console.log(`
Test endpoints:
  curl http://localhost:3000/fails              # FAILS - validation error
  curl http://localhost:3000/passes-no-date     # PASSES
  curl http://localhost:3000/passes-no-local-array  # PASSES
  curl http://localhost:3000/passes-no-import   # PASSES
`);
