# @cirnono/damee-contracts

Zod schemas for normalized menu snapshots. Install with Zod >=4.6.6 <5.
Use `menuSnapshotSchema.safeParse(input)` to obtain a read projection.
Missing add-on arrays default to empty arrays. The admin variant requires a slug.
Keep the original input for edits. Always validate authorization and prices on the server.

Published via GitHub Packages. Public visibility does not grant a license to redistribute the code.
