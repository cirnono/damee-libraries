"use client";

import { useState } from "react";
import { menuSnapshotSchema } from "@cirnono/damee-contracts";
import { businessDateAt } from "@cirnono/damee-core/calendar";
import { parseMinorUnits } from "@cirnono/damee-core/money";

export default function Client() {
  const [result, setResult] = useState("waiting");
  return (
    <>
      <button
        onClick={() => {
          const ok = menuSnapshotSchema.safeParse({
            menuId: 1,
            locationIds: [],
            snapshotAt: "2026-12-22T00:00:00Z",
            categories: [],
            items: [],
          }).success;
          const date = businessDateAt(new Date("2026-04-05T14:00:00Z"), "Australia/Sydney");
          setResult(
            ok && date === "2026-04-06"
              ? String(parseMinorUnits("1.25", { fractionDigits: 2 }))
              : "error",
          );
        }}
      >
        Calculate
      </button>
      <p id="client">{result}</p>
    </>
  );
}
