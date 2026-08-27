---
name: typed-error-flows
description: >
  Build typed neverthrow error flows with @lebedevna/neverthrow-utils. Load when using
  erro, erro.fmt, parseJson, safeFetch, or validate; composing Result and ResultAsync;
  parsing and validating fetched JSON; or narrowing the library's discriminated errors.
metadata:
  type: core
  library: '@lebedevna/neverthrow-utils'
  library_version: '0.3.0'
sources:
  - 'lebedev-nikita/neverthrow-utils:README.md'
  - 'lebedev-nikita/neverthrow-utils:src/erro.ts'
  - 'lebedev-nikita/neverthrow-utils:src/parseJson.ts'
  - 'lebedev-nikita/neverthrow-utils:src/safeFetch.ts'
  - 'lebedev-nikita/neverthrow-utils:src/validate.ts'
---

# Typed Error Flows

## Setup

Compose parsing and validation with `andThen`. `parseJson` intentionally returns `unknown`,
and `validate` turns it into the schema's inferred type.

```ts
import { parseJson, validate } from "@lebedevna/neverthrow-utils";
import { z } from "zod";

const settingsSchema = z.object({ enabled: z.boolean() });

const settings = parseJson('{"enabled":true}').andThen((value) =>
  validate(value, settingsSchema),
);

settings.match(
  (value) => console.log(value.enabled),
  (error) => console.error(error.type),
);
```

## Core Patterns

### Fetch, parse, and validate JSON

`safeFetch` returns a `ResultAsync` whose success value is response text. Synchronous
`Result` operations can be chained directly with `andThen`.

```ts
import { parseJson, safeFetch, validate } from "@lebedevna/neverthrow-utils";
import { z } from "zod";

const userSchema = z.object({ id: z.string(), email: z.email() });

const user = safeFetch("https://api.example.com/users/u_1")
  .andThen(parseJson)
  .andThen((value) => validate(value, userSchema));

await user.match(
  (value) => console.log(value.email),
  (error) => console.error(error.type),
);
```

The error union from this chain is discriminated by `type`: `"fetch error"`,
`"http error"`, `"invalid json"`, or `"validation error"`.

### Return domain errors

Use `erro` when a function must return a typed `Err`. Keep `type` as a literal discriminant;
the const generic preserves it without `as const`.

```ts
import { erro } from "@lebedevna/neverthrow-utils";
import { ok } from "neverthrow";

function requirePositive(value: number) {
  if (value <= 0) {
    return erro({ type: "not positive", value });
  }

  return ok(value);
}
```

Use `erro.fmt` only when an error object—not a `Result`—needs the library's JSON
`toString()` behavior.

```ts
import { erro } from "@lebedevna/neverthrow-utils";

const error = erro.fmt({ type: "not found", id: "post-42" });
console.error(String(error));
```

### Narrow fetch failures by type

Non-2xx responses are `HttpError`; failures before a response is produced are `FetchError`.

```ts
import { safeFetch } from "@lebedevna/neverthrow-utils";

const result = await safeFetch("https://api.example.com/posts/42");

result.match(
  (text) => console.log(text),
  (error) => {
    if (error.type === "http error") {
      console.error(error.status, error.statusText, error.text, error.bodyError);
      return;
    }

    console.error(error.isAbort ? "Request aborted" : error.cause);
  },
);
```

An HTTP error body is read once. `text` is optional, and `bodyError` records a failed body
read. Native `fetch` redirect behavior still applies through `RequestInit.redirect`.

### Stay within the public exports

In version 0.3.0 the public surface is `erro`, `parseJson`, `safeFetch`, `validate`,
`HttpError`, `FetchError`, `SafeFetchError`, and `ValidationError`. The repository's
`divide.ts` is not exported by the package.

## Common Mistakes

### HIGH Validate parsed JSON before accessing fields

Wrong:

```ts
import { parseJson } from "@lebedevna/neverthrow-utils";

type Settings = { enabled: boolean };

const settings = parseJson('{"enabled":"yes"}').map(
  (value) => value as Settings,
);
```

Correct:

```ts
import { parseJson, validate } from "@lebedevna/neverthrow-utils";
import { z } from "zod";

const settingsSchema = z.object({ enabled: z.boolean() });

const settings = parseJson('{"enabled":"yes"}').andThen((value) =>
  validate(value, settingsSchema),
);
```

`parseJson` proves only that the text is valid JSON; its success type remains `unknown`.

Source: `lebedev-nikita/neverthrow-utils:src/parseJson.ts`

### HIGH Use andThen instead of throwing in map

Wrong:

```ts
import { safeFetch } from "@lebedevna/neverthrow-utils";

const payload = safeFetch("https://api.example.com/config").map((text) =>
  JSON.parse(text),
);
```

Correct:

```ts
import { parseJson, safeFetch } from "@lebedevna/neverthrow-utils";

const payload = safeFetch("https://api.example.com/config").andThen(parseJson);
```

`JSON.parse` can throw inside the mapping callback, while `parseJson` represents invalid JSON
as an `Err` with type `"invalid json"`.

Source: `lebedev-nikita/neverthrow-utils:src/parseJson.ts`

### HIGH Keep HTTP and transport failures distinct

Wrong:

```ts
import { safeFetch } from "@lebedevna/neverthrow-utils";

const result = await safeFetch("https://api.example.com/posts/missing");

if (result.isErr()) {
  console.error("Network failed");
}
```

Correct:

```ts
import { safeFetch } from "@lebedevna/neverthrow-utils";

const result = await safeFetch("https://api.example.com/posts/missing");

if (result.isErr()) {
  if (result.error.type === "http error") {
    console.error(`HTTP ${result.error.status}`, result.error.text);
  } else {
    console.error(result.error.isAbort ? "Request aborted" : result.error.cause);
  }
}
```

`safeFetch` reserves `"fetch error"` for failures before a response and reports non-2xx
responses separately as `"http error"`.

Source: `lebedev-nikita/neverthrow-utils:src/safeFetch.ts`

### MEDIUM Copy before formatting shared error objects

Wrong:

```ts
import { erro } from "@lebedevna/neverthrow-utils";

const shared = { type: "not found", id: "post-42" };
const formatted = erro.fmt(shared);
```

Correct:

```ts
import { erro } from "@lebedevna/neverthrow-utils";

const shared = { type: "not found", id: "post-42" };
const formatted = erro.fmt({ ...shared });
```

`erro.fmt` changes the prototype of the provided object in place; copy first when the input
must remain untouched.

Source: `lebedev-nikita/neverthrow-utils:src/erro.ts`
