export type MinorUnitOptions = {
  fractionDigits: number;
  maxMinorUnits?: number;
  allowNegative?: boolean;
};

function validateMaximum(maximum: number) {
  if (!Number.isSafeInteger(maximum) || maximum < 0)
    throw new RangeError("Invalid minor unit bound");
}

/** Exact conversion from decimal text; no rounding, currency or locale assumptions. */
export function parseMinorUnits(value: string, options: MinorUnitOptions): number {
  const {
    fractionDigits,
    maxMinorUnits = Number.MAX_SAFE_INTEGER,
    allowNegative = false,
  } = options;
  validateMaximum(maxMinorUnits);
  if (typeof allowNegative !== "boolean") throw new RangeError("Invalid sign policy");
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 15) {
    throw new RangeError("Invalid fraction digits");
  }
  if (typeof value !== "string") throw new RangeError("Invalid decimal amount");
  const match = /^(-?)(\d+)(?:\.(\d*))?$/.exec(value);
  if (!match || (match[1] === "-" && !allowNegative))
    throw new RangeError("Invalid decimal amount");
  const fractional = match[3] ?? "";
  if (fractional.length > fractionDigits) throw new RangeError("Too many fractional digits");
  const magnitude = Number(`${match[2]}${fractional.padEnd(fractionDigits, "0")}`);
  if (!Number.isSafeInteger(magnitude) || magnitude > maxMinorUnits)
    throw new RangeError("Amount out of range");
  return match[1] === "-" && magnitude !== 0 ? -magnitude : magnitude;
}

export type DenominationQuantity = { denominationMinorUnits: number; quantity: number };

/** Counts physical currency using safe nonnegative integer arithmetic. */
export function sumDenominations(
  rows: readonly DenominationQuantity[],
  maximum = Number.MAX_SAFE_INTEGER,
): number {
  validateMaximum(maximum);
  let total = 0;
  for (const { denominationMinorUnits, quantity } of rows) {
    if (
      !Number.isSafeInteger(denominationMinorUnits) ||
      denominationMinorUnits <= 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity < 0
    ) {
      throw new RangeError("Invalid denomination or quantity");
    }
    total += denominationMinorUnits * quantity;
    if (!Number.isSafeInteger(total) || total > maximum)
      throw new RangeError("Denomination total out of range");
  }
  return total;
}
