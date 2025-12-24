# Elysia Response Validation Bug

## Bug Description

Response validation fails with an empty `errors: []` when combining these three conditions:

1. **Imported schema** containing `t.Array(t.Object)` (e.g., a schema from another file/package that has a nested array)
2. **Local `t.Array(t.Object)`** in the same response schema
3. **`t.Date()`** field

Remove **any ONE** of these three and validation passes.

## Reproduction

```bash
bun install
bun run dev
```

Then test:

```bash
# FAILS - all three conditions present
curl http://localhost:3000/fails

# PASSES - removed t.Date()
curl http://localhost:3000/passes-no-date

# PASSES - removed local array
curl http://localhost:3000/passes-no-local-array

# PASSES - imported schema has no nested array
curl http://localhost:3000/passes-no-import
```

## Expected Behavior

`/fails` should return:
```json
{"data":[{"id":"test-1","pours":null,"tags":[{"name":"test"}],"createdAt":"2025-..."}]}
```

## Actual Behavior

`/fails` returns validation error with empty errors array:
```json
{
  "type": "validation",
  "on": "response",
  "property": "root",
  "expected": { "data": [] },
  "found": { "data": [...] },
  "errors": []
}
```

## Environment

- Elysia: 1.4.19
- Bun: 1.3.3

## Key Files

- `src/shared.ts` - Simulates schemas imported from another package
- `src/index.ts` - Four endpoints demonstrating the bug
