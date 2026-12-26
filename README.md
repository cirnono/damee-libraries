# Damee Libraries

Platform-neutral TypeScript packages for normalized menu snapshots, calendar dates, minor units and translations. Version **0.1.0** is published on **GitHub Packages**. Both packages are Public. Installing them requires GitHub npm registry authentication. See the [release evidence](docs/release.md).

| Package                                                                                           | API                                                                                 |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [@cirnono/damee-contracts](https://github.com/users/cirnono/packages/npm/package/damee-contracts) | Zod schemas and inferred types for menu snapshots                                   |
| [@cirnono/damee-core](https://github.com/users/cirnono/packages/npm/package/damee-core)           | Pure functions and subpath exports for calendar, money, daily cash and menu helpers |

## Installation

Use the [consumer guide](docs/consumer.md) to configure the scope and authenticate. Anonymous npm and pnpm installs returned HTTP 401 in clean projects.

```sh
pnpm add -E @cirnono/damee-contracts@0.1.0 @cirnono/damee-core@0.1.0 zod@4.6.7
```

```ts
import { parseMinorUnits } from "@cirnono/damee-core/money";
import { menuSnapshotSchema } from "@cirnono/damee-contracts";

const cents = parseMinorUnits("12.34", { fractionDigits: 2 }); // 1234
const readMenu = (input: unknown) => menuSnapshotSchema.safeParse(input);
```

## Local verification

Use Node 22 and the locked pnpm version. Run `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm smoke:next` and `pnpm smoke:expo`. Use `pnpm pack:local` for local archive inspection. Consumer fixtures use synthetic examples.

[Architecture decision](docs/adr/0001-workspace-and-exports.md) · [Release process](docs/release.md) · [Contributor rules](AGENTS.md)

## Rights

The packages retain `UNLICENSED`. No open-source license has been selected. Public distribution does not grant an additional license to reuse or redistribute this code. Third-party components retain their own terms.
