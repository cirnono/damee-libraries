import { Text, View } from "react-native";
import { menuSnapshotSchema } from "@cirnono/damee-contracts";
import { businessDateAt, countDailyCash, mapMenuTranslations } from "@cirnono/damee-core";

export default function App() {
  const result = menuSnapshotSchema.parse({
    locationIds: [],
    menuId: 1,
    snapshotAt: "2026-12-22T00:00:00Z",
    categories: [],
    items: [],
  });
  const date = businessDateAt(new Date("2026-12-22T00:00:00Z"), "Australia/Sydney");
  const translations = mapMenuTranslations([{ locale: "en", name: "Fixture" }]);
  return (
    <View>
      <Text>
        {date} {result.addOns.length} {countDailyCash([{ denominationCents: 5, quantity: 2 }])}{" "}
        {translations.displayNames.en}
      </Text>
    </View>
  );
}
