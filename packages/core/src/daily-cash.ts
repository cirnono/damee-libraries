import { sumDenominations } from "./money.js";

/** AUD notes and coins in cents. */
export const AUD_DENOMINATIONS = Object.freeze([
  10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5,
] as const);
export const DAILY_CASH_MAX_CENTS = 2_147_483_647;

export type DailyCashDenomination = { denominationCents: number; quantity: number };

export function countDailyCash(rows: readonly DailyCashDenomination[]): number {
  return sumDenominations(
    rows.map(({ denominationCents, quantity }) => {
      if (!AUD_DENOMINATIONS.some((denomination) => denomination === denominationCents)) {
        throw new RangeError("Unsupported AUD denomination");
      }
      return { denominationMinorUnits: denominationCents, quantity };
    }),
    DAILY_CASH_MAX_CENTS,
  );
}
