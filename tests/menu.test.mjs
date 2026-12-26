import assert from "node:assert/strict";
import test from "node:test";
import {
  adminMenuSnapshotSchema,
  menuSnapshotSchema,
} from "../packages/contracts/dist/esm/index.js";
import { mapMenuTranslations, mapTranslations } from "../packages/core/dist/esm/menu.js";

const localized = {
  id: 12,
  slug: "sample",
  displayNames: { en: "Sample", zh: "示例" },
  descriptions: { en: "", zh: "" },
  isActive: true,
};
const category = { ...localized, menuInfor: { isVisible: true, sortOrder: 0 } };
const item = {
  ...category,
  sku: "fixture",
  images: [
    {
      id: 3,
      s3Key: "sample",
      url: "/image",
      alt: "",
      isPrimary: true,
      sortOrder: 0,
      internal: "private",
    },
  ],
  categoryIds: [12],
  price: [{ mode: "ByWeight", price: 1299, priceUnit: "kg" }],
};
const raw = {
  locationIds: [7, 8],
  menuId: 9,
  snapshotAt: "2026-12-22T06:00:00.000Z",
  categories: [category],
  items: [item],
};

test("legacy POS snapshots normalize absent add-ons and strip private/unknown fields", () => {
  const menu = menuSnapshotSchema.parse({ ...raw, secret: "never expose" });
  assert.deepEqual(menu.addOns, []);
  assert.deepEqual(menu.addOnGroups, []);
  assert.deepEqual(menu.items[0].price, item.price);
  assert.equal("secret" in menu, false);
  assert.equal("internal" in menu.items[0].images[0], false);
  assert.deepEqual(menu.locationIds, [7, 8]);
});

test("Admin read variant requires slug and retains current add-on structures", () => {
  assert.equal(adminMenuSnapshotSchema.safeParse(raw).success, false);
  const addOn = {
    ...localized,
    id: 13,
    categoryIds: [12],
    priceCents: 0,
    showInGrid: true,
    sortOrder: 0,
  };
  const addOnGroup = {
    ...localized,
    id: 14,
    categoryIds: [12],
    entries: [{ id: 15, type: "addOn", refId: 13, sortOrder: 0 }],
    sortOrder: 0,
  };
  const parsed = adminMenuSnapshotSchema.parse({
    ...raw,
    menuName: "Fixture",
    menuSlug: "fixture",
    addOns: [addOn],
    addOnGroups: [addOnGroup],
  });
  assert.deepEqual(parsed.addOnGroups, [addOnGroup]);
  assert.deepEqual(parsed.addOns, [addOn]);
});

test("read schema rejects malformed input without acting as a write validator", () => {
  for (const invalid of [
    { ...raw, menuId: -1 },
    { ...raw, snapshotAt: "2026-12-22" },
    { ...raw, categories: [{ ...category, displayNames: { en: "Sample" } }] },
    { ...raw, items: [{ ...item, price: [{ ...item.price[0], price: 1.2 }] }] },
    { ...raw, items: [{ ...item, price: [{ ...item.price[0], priceUnit: "unknown" }] }] },
    { ...raw, addOns: null },
  ])
    assert.equal(menuSnapshotSchema.safeParse(invalid).success, false);
});

test("menu map preserves last nonempty translation and existing empty-value contract", () => {
  const rows = [
    { locale: "en", name: "First", description: "Example" },
    { locale: "en", name: "Second", description: null },
    { locale: "en", name: "", description: "" },
    { locale: "zh", name: "示例" },
    { locale: "fr", name: "Ignored" },
  ];
  assert.deepEqual(mapMenuTranslations(rows), {
    displayNames: { en: "Second", zh: "示例" },
    descriptions: { en: "Example", zh: "" },
  });
  assert.deepEqual(mapTranslations(rows, ["fr", "de"], "name"), { fr: "Ignored", de: "" });
  assert.deepEqual(mapTranslations([], ["en"], "description"), { en: "" });
  assert.equal(
    Object.hasOwn(
      mapTranslations([{ locale: "__proto__", name: "safe" }], ["__proto__"], "name"),
      "__proto__",
    ),
    true,
  );
});

test("a synthetic snapshot permits multiple prices, an omitted title and signed add-ons", () => {
  const snapshot = {
    ...raw,
    menuSlug: "sample",
    items: [{ ...item, price: [...item.price, { mode: "ByEach", price: 0, priceUnit: "box" }] }],
    addOns: [
      { ...localized, id: 13, categoryIds: [12], priceCents: -25, showInGrid: false, sortOrder: 1 },
    ],
    addOnGroups: [
      {
        ...localized,
        categoryIds: [12],
        entries: [{ id: 1, type: "item", refId: item.id, sortOrder: 1 }],
        sortOrder: 1,
      },
    ],
  };
  const menu = adminMenuSnapshotSchema.parse(snapshot);
  assert.equal(menu.menuName, undefined);
  assert.deepEqual(menu.items[0].price, snapshot.items[0].price);
  assert.equal(menu.addOns[0].priceCents, -25);
  assert.equal(menu.addOnGroups[0].entries[0].type, "item");
  assert.equal(
    adminMenuSnapshotSchema.safeParse({ ...snapshot, menuSlug: undefined }).success,
    false,
  );
  assert.equal(menuSnapshotSchema.safeParse({ ...snapshot, items: [{}] }).success, false);
});

test("translation mapper cannot return non-string fields from malformed rows", () => {
  assert.throws(() => mapTranslations([{ locale: "en", name: 42 }], ["en"], "name"), TypeError);
  assert.throws(
    () => mapTranslations([{ locale: "en", description: {} }], ["en"], "description"),
    TypeError,
  );
  assert.throws(() => mapTranslations([], ["en"], "unknown"), TypeError);
  assert.deepEqual(mapTranslations([{ locale: "ignored", name: 42 }], ["en"], "name"), { en: "" });
});
