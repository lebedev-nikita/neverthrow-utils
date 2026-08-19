# @lebedevna/neverthrow-utils

Small utilities for building typed error flows with [neverthrow](https://github.com/supermacro/neverthrow).

## Installation

```sh
pnpm add @lebedevna/neverthrow-utils neverthrow
```

`zod` is a peer dependency required when using `validate`:

```sh
pnpm add zod
```

## Usage

### Format errors with `erro`

`erro` creates a `neverthrow` `Err` and gives the error object a useful JSON string representation.

```ts
import { erro } from "@lebedevna/neverthrow-utils";

const result = erro({ type: "not found", id: "post-42" });

console.log(String(result.error));
// {
//   "type": "not found",
//   "id": "post-42"
// }
```

Use `erro.fmt` when you need the same JSON string representation without creating an `Err`. It formats the provided error object in place and returns it.

```ts
import { erro } from "@lebedevna/neverthrow-utils";

const error = erro.fmt({ type: "not found", id: "post-42" });

console.log(String(error));
// {
//   "type": "not found",
//   "id": "post-42"
// }
```

### Parse JSON safely

```ts
import { parseJson } from "@lebedevna/neverthrow-utils";

const result = parseJson('{"enabled":true}');

result.match(
  (value) => console.log(value.enabled),
  (error) => console.error(error.type), // "invalid json"
);
```

### Validate values with Zod

```ts
import { z } from "zod";
import { validate } from "@lebedevna/neverthrow-utils";

const user = z.object({ id: z.string(), email: z.email() });
const result = validate(user, { id: "u_1", email: "hello@example.com" });

result.match(
  (value) => console.log(value.email),
  (error) => console.error(error.type), // "validation error"
);
```

## Links

- [GitHub repository](https://github.com/lebedev-nikita/neverthrow-utils)
- [Issue tracker](https://github.com/lebedev-nikita/neverthrow-utils/issues)
- [neverthrow](https://github.com/supermacro/neverthrow)

## License

[ISC](./package.json)
