import { menuSnapshotSchema } from "@cirnono/damee-contracts";
import { calendarWeekRange } from "@cirnono/damee-core/calendar";
import Client from "./client";

export const dynamic = "force-dynamic";

export default function Page() {
  const menu = menuSnapshotSchema.parse({
    menuId: 1,
    locationIds: [],
    snapshotAt: "2026-12-22T00:00:00Z",
    categories: [],
    items: [],
  });
  const week = calendarWeekRange("2026-12-22", 1);
  return (
    <main>
      <p id="server">
        server:{week.from}:{menu.addOns.length}
      </p>
      <Client />
    </main>
  );
}
