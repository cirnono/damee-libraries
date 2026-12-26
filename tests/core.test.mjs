import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import {
  businessDateAt,
  calendarWeekRange,
  isCalendarDate,
  parseMinorUnits,
  sumDenominations,
  AUD_DENOMINATIONS,
  DAILY_CASH_MAX_CENTS,
  countDailyCash,
} from "../packages/core/dist/esm/index.js";

test("Sydney business date switches at the actual DST boundary, independent of host timezone", () => {
  assert.equal(businessDateAt(new Date("2026-04-05T13:59:59Z"), "Australia/Sydney"), "2026-04-05");
  assert.equal(businessDateAt(new Date("2026-04-05T14:00:00Z"), "Australia/Sydney"), "2026-04-06");
  assert.equal(businessDateAt(new Date("2026-10-04T13:00:00Z"), "Australia/Sydney"), "2026-10-05");
  assert.equal(businessDateAt(new Date("2026-10-04T13:00:00Z"), "America/New_York"), "2026-10-04");
  assert.throws(() => businessDateAt(new Date(), undefined), RangeError);
  assert.throws(() => businessDateAt(new Date(), "Invalid/Timezone"), RangeError);
  assert.throws(() => businessDateAt(new Date(NaN), "UTC"), RangeError);
  assert.throws(() => businessDateAt(new Date("0000-12-31T00:00:00Z"), "UTC"), RangeError);
});

test("calendar week covers year transitions, Sunday starts, offsets and leap dates", () => {
  assert.deepEqual(calendarWeekRange("2026-01-01", 1), { from: "2025-12-29", to: "2026-01-04" });
  assert.deepEqual(calendarWeekRange("2026-01-04", 0), { from: "2026-01-04", to: "2026-01-10" });
  assert.deepEqual(calendarWeekRange("2026-01-04", 1, 1), { from: "2026-01-05", to: "2026-01-11" });
  assert.deepEqual(calendarWeekRange("2024-02-29", 1, -1), {
    from: "2024-02-19",
    to: "2024-02-25",
  });
  assert.equal(isCalendarDate("2024-02-29"), true);
  for (const date of ["2026-02-29", "2026-02-30", "2026-1-01", "0000-01-01", "2026-01-01Z", null])
    assert.equal(isCalendarDate(date), false);
  assert.throws(() => calendarWeekRange("2026-02-30", 1), RangeError);
  assert.throws(() => calendarWeekRange("2026-01-01", 7), RangeError);
  assert.throws(() => calendarWeekRange("2026-01-01", 1, 0.5), RangeError);
  assert.throws(() => calendarWeekRange("9999-12-31", 1), RangeError);
});

test("parse exact minor units for caller currency precision and sign policies", () => {
  const options = { fractionDigits: 2, maxMinorUnits: DAILY_CASH_MAX_CENTS };
  assert.equal(parseMinorUnits("12.34", options), 1234);
  assert.equal(parseMinorUnits("0001.2", options), 120);
  assert.equal(parseMinorUnits("0.", options), 0);
  assert.equal(parseMinorUnits("21474836.47", options), DAILY_CASH_MAX_CENTS);
  assert.equal(parseMinorUnits("10", { fractionDigits: 0 }), 10);
  assert.equal(parseMinorUnits("1.005", { fractionDigits: 3 }), 1005);
  assert.equal(parseMinorUnits("-0.01", { fractionDigits: 2, allowNegative: true }), -1);
  assert.equal(parseMinorUnits("-0", { fractionDigits: 2, allowNegative: true }), 0);
  for (const value of [
    "21474836.48",
    "1.005",
    "-1",
    "",
    ".1",
    " 10",
    "1e2",
    "1,000",
    "NaN",
    null,
    2.34,
  ]) {
    assert.throws(() => parseMinorUnits(value, options), RangeError);
  }
  assert.throws(() => parseMinorUnits("9007199254740992", { fractionDigits: 0 }), RangeError);
  assert.throws(() => parseMinorUnits("1", { fractionDigits: -1 }), RangeError);
});

test("denomination counting preserves integer bounds and current domain denominations", () => {
  assert.equal(AUD_DENOMINATIONS.length, 11);
  assert.equal(Object.isFrozen(AUD_DENOMINATIONS), true);
  assert.equal(
    countDailyCash([
      { denominationCents: 500, quantity: 3 },
      { denominationCents: 5, quantity: 2 },
    ]),
    1510,
  );
  assert.equal(countDailyCash([]), 0);
  assert.equal(sumDenominations([{ denominationMinorUnits: 3, quantity: 10 }]), 30);
  for (const rows of [
    [{ denominationCents: 3, quantity: 1 }],
    [{ denominationCents: 100, quantity: -1 }],
    [{ denominationCents: 100, quantity: 1.5 }],
    [{ denominationCents: 10000, quantity: DAILY_CASH_MAX_CENTS }],
  ])
    assert.throws(() => countDailyCash(rows), RangeError);
  assert.throws(
    () => sumDenominations([{ denominationMinorUnits: Number.MAX_SAFE_INTEGER, quantity: 2 }]),
    RangeError,
  );
  assert.throws(
    () => sumDenominations([{ denominationMinorUnits: 100, quantity: 2 }], 199),
    RangeError,
  );
});

test("time is explicit and never coerced from missing, null, numeric or text input", () => {
  for (const invalid of [undefined, null, 0, "2026-01-01T00:00Z", {}, new Date(NaN)]) {
    assert.throws(() => businessDateAt(invalid, "UTC"), RangeError);
  }
  assert.equal(
    businessDateAt(vm.runInNewContext('new Date("2026-01-01T00:00:00Z")'), "UTC"),
    "2026-01-01",
  );
  assert.equal(businessDateAt(new Date("2026-03-08T04:59:59Z"), "America/New_York"), "2026-03-07");
  assert.equal(businessDateAt(new Date("2026-03-08T05:00:00Z"), "America/New_York"), "2026-03-08");
  assert.equal(businessDateAt(new Date("2026-03-09T03:59:59Z"), "America/New_York"), "2026-03-08");
  assert.equal(businessDateAt(new Date("2026-03-09T04:00:00Z"), "America/New_York"), "2026-03-09");
});
test("calendar range stays seven days for all weekday starts across leap and year boundaries", () => {
  for (const value of ["2000-02-29", "2024-12-31", "2026-04-05", "2026-10-04", "2100-03-01"]) {
    for (let first = 0; first < 7; first++) {
      const base = calendarWeekRange(value, first);
      const from = Date.parse(base.from + "T00:00:00Z"),
        to = Date.parse(base.to + "T00:00:00Z");
      assert.equal(new Date(from).getUTCDay(), first);
      assert.equal(to - from, 6 * 86400000);
      assert.ok(base.from <= value && value <= base.to);
      for (const offset of [-53, -1, 0, 1, 53]) {
        const shifted = calendarWeekRange(value, first, offset);
        assert.equal(Date.parse(shifted.from + "T00:00:00Z") - from, offset * 7 * 86400000);
      }
    }
  }
});
test("exact decimal conversion matches integer oracle at safe-limit and scale boundaries", () => {
  const max = BigInt(Number.MAX_SAFE_INTEGER);
  for (let fractionDigits = 0; fractionDigits <= 15; fractionDigits++) {
    for (const expected of [0n, 1n, 10n, 2147483647n, max - 1n, max, max + 1n]) {
      const digits = expected.toString().padStart(fractionDigits + 1, "0");
      const text = fractionDigits
        ? digits.slice(0, -fractionDigits) + "." + digits.slice(-fractionDigits)
        : digits;
      for (const sign of ["", "-"]) {
        const call = () => parseMinorUnits(sign + text, { fractionDigits, allowNegative: true });
        if (expected > max) assert.throws(call, RangeError);
        else assert.equal(call(), Number(expected) * (sign === "-" && expected !== 0n ? -1 : 1));
      }
    }
  }
  for (const invalid of ["false", 1, null, {}])
    assert.throws(
      () => parseMinorUnits("-1", { fractionDigits: 2, allowNegative: invalid }),
      RangeError,
    );
  for (const invalid of [Infinity, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])
    assert.throws(
      () => parseMinorUnits("1", { fractionDigits: 2, maxMinorUnits: invalid }),
      RangeError,
    );
  assert.throws(() => parseMinorUnits("0.0000000000000001", { fractionDigits: 16 }), RangeError);
});
test("cash sums reject overflow both within a denomination and across rows", () => {
  const max = Number.MAX_SAFE_INTEGER;
  assert.equal(sumDenominations([{ denominationMinorUnits: max, quantity: 1 }]), max);
  assert.throws(
    () =>
      sumDenominations([
        { denominationMinorUnits: max, quantity: 1 },
        { denominationMinorUnits: 1, quantity: 1 },
      ]),
    RangeError,
  );
  assert.throws(() => sumDenominations([{ denominationMinorUnits: max, quantity: 2 }]), RangeError);
  assert.equal(countDailyCash([{ denominationCents: 5, quantity: 429496729 }]), 2147483645);
  assert.throws(() => countDailyCash([{ denominationCents: 5, quantity: 429496730 }]), RangeError);
  assert.equal(
    countDailyCash([
      { denominationCents: 100, quantity: 2 },
      { denominationCents: 100, quantity: 3 },
    ]),
    500,
  );
});
