import { MENU_LOCALES, type MenuLocaleMap } from "@cirnono/damee-contracts";

export type TranslationRow = { locale: string; name?: string | null; description?: string | null };

/** Supported translations default to empty; later nonempty translations replace earlier ones. */
export function mapTranslations<L extends string>(
  rows: readonly TranslationRow[],
  locales: readonly L[],
  field: "name" | "description",
): Record<L, string> {
  if (field !== "name" && field !== "description") throw new TypeError("Invalid translation field");
  const values = new Map<string, string>(locales.map((locale) => [locale, ""]));
  for (const row of rows) {
    if (!values.has(row.locale)) continue;
    const text = row[field];
    if (text == null || text === "") continue;
    if (typeof text !== "string") throw new TypeError("Invalid translation value");
    values.set(row.locale, text);
  }
  return Object.fromEntries(values) as Record<L, string>;
}

export function mapMenuTranslations(rows: readonly TranslationRow[]): {
  displayNames: MenuLocaleMap;
  descriptions: MenuLocaleMap;
} {
  return {
    displayNames: mapTranslations(rows, MENU_LOCALES, "name"),
    descriptions: mapTranslations(rows, MENU_LOCALES, "description"),
  };
}
