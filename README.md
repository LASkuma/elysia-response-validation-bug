# Elysia Response Validation Bug Reproduction

Minimal reproduction for Elysia response validation bug: https://github.com/elysiajs/elysia/issues/1631

## Setup

This repo tests against Elysia rebuilt with [exact-mirror PR #26](https://github.com/elysiajs/exact-mirror/pull/26).

```bash
bun install
bun run start
```

## Test Results

### Original Simple Schema (FIXED by PR #26)

| Endpoint | Description | Result |
|----------|-------------|--------|
| `/fails` | Array + imported schema + local array + Date | ✅ PASSES |
| `/passes-no-date` | Same without Date field | ✅ PASSES |

### Complex Schema (STILL FAILS after PR #26)

| Endpoint | Description | Result |
|----------|-------------|--------|
| `/v2/brew` | Full complex schema (array) | ❌ FAILS |
| `/v2/brew/:id` | Full complex schema (single) | ✅ PASSES |
| `/v2/brew-no-grinder` | Array with grinder=null | ✅ PASSES |
| `/v2/grinder-only` | Single object with grinder | ✅ PASSES |
| `/v2/coffee-only` | Single object with coffee | ✅ PASSES |
| `/v2/flat-imports` | Array with flat imported schemas | ✅ PASSES |
| `/v2/array-with-nested-array-in-object` | Array with non-null grinder.levels | ✅ PASSES |
| `/v2/array-with-null-grinder` | Array with null grinder | ✅ PASSES |

## The Bug

The full `/v2/brew` endpoint fails validation even though isolated components pass. The schema includes:

- Multiple nullable arrays (`grinderSetting`, `pours`)
- Multiple imported schemas (`WeightSchema`, `TemperatureSchema`, `PourSchema`)
- Nested objects with arrays (`coffee.photos`, `grinder.levels`)
- Multiple `t.Date()` fields
- `t.Literal(true)` for success field

Error shows `"expected": { "data": [] }` but returns valid data.

## Schema Structure

```typescript
const BrewSchema = t.Object({
  id: t.String(),
  grinderSetting: t.Nullable(t.Array(t.Number())),
  coffeeWeight: WeightSchema,  // imported
  waterTemperature: t.Nullable(TemperatureSchema),  // imported
  pours: t.Nullable(t.Array(PourSchema)),  // imported with nested array
  coffee: CoffeeSchema,  // has photos array + nullable roaster
  grinder: t.Nullable(GrinderSchema),  // has levels array
  createdAt: t.Date(),
  updatedAt: t.Date(),
  // ... more fields
});

const ResponseSchema = t.Object({
  success: t.Literal(true),
  data: t.Array(BrewSchema),  // ← FAILS
});
```

## How to Test

```bash
# Original endpoints (fixed by PR #26)
curl http://localhost:3000/fails
curl http://localhost:3000/passes-no-date

# Complex endpoints (still failing)
curl http://localhost:3000/v2/brew
curl http://localhost:3000/v2/brew/123
curl http://localhost:3000/v2/brew-no-grinder
curl http://localhost:3000/v2/grinder-only
curl http://localhost:3000/v2/coffee-only
curl http://localhost:3000/v2/flat-imports
curl http://localhost:3000/v2/array-with-nested-array-in-object
curl http://localhost:3000/v2/array-with-null-grinder
```

## Environment

- Elysia: 1.4.19 (rebuilt with exact-mirror PR #26)
- Bun: 1.3.3
