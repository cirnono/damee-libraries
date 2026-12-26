import { z } from "zod";

/** Supported translation keys for a menu snapshot. */
export const MENU_LOCALES = Object.freeze(["en", "zh"] as const);
export const menuLocaleSchema = z.enum(MENU_LOCALES);
export const priceUnitSchema = z.enum(["kg", "each", "box"]);
export const saleModeSchema = z.enum(["ByEach", "ByWeight"]);
export const menuLocaleMapSchema = z.object({ en: z.string(), zh: z.string() });

const persistedId = z.int().positive();
const localizedRecord = z.object({
  id: persistedId,
  slug: z.string(),
  displayNames: menuLocaleMapSchema,
  descriptions: menuLocaleMapSchema,
  isActive: z.boolean(),
});

export const menuInfoSchema = z.object({ isVisible: z.boolean(), sortOrder: z.int() });
export const menuImageSchema = z.object({
  id: persistedId,
  s3Key: z.string(),
  url: z.string(),
  alt: z.string(),
  isPrimary: z.boolean(),
  sortOrder: z.int(),
});
export const menuPriceSchema = z.object({
  mode: saleModeSchema,
  price: z.int(),
  priceUnit: priceUnitSchema,
});
export const menuCategorySchema = localizedRecord.extend({ menuInfor: menuInfoSchema });
export const menuItemSchema = localizedRecord.extend({
  sku: z.string(),
  images: z.array(menuImageSchema),
  categoryIds: z.array(persistedId),
  price: z.array(menuPriceSchema),
  menuInfor: menuInfoSchema,
});
export const menuAddOnSchema = localizedRecord.extend({
  categoryIds: z.array(persistedId),
  priceCents: z.int(),
  showInGrid: z.boolean(),
  sortOrder: z.int(),
});
export const menuAddOnGroupEntrySchema = z.object({
  id: persistedId,
  type: z.enum(["item", "addOn"]),
  refId: persistedId,
  sortOrder: z.int(),
});
export const menuAddOnGroupSchema = localizedRecord.extend({
  categoryIds: z.array(persistedId),
  entries: z.array(menuAddOnGroupEntrySchema),
  sortOrder: z.int(),
});

/** Normalized read model. Missing add-on arrays default to empty arrays. */
export const menuSnapshotSchema = z.object({
  locationIds: z.array(persistedId),
  menuId: persistedId,
  menuName: z.string().optional(),
  menuSlug: z.string().optional(),
  snapshotAt: z.iso.datetime({ offset: true }),
  categories: z.array(menuCategorySchema),
  items: z.array(menuItemSchema),
  addOns: z.array(menuAddOnSchema).default([]),
  addOnGroups: z.array(menuAddOnGroupSchema).default([]),
});

export const adminMenuSnapshotSchema = menuSnapshotSchema.extend({
  menuSlug: z.string(),
});

export type MenuLocale = z.infer<typeof menuLocaleSchema>;
export type MenuLocaleMap = z.infer<typeof menuLocaleMapSchema>;
export type PriceUnit = z.infer<typeof priceUnitSchema>;
export type SaleMode = z.infer<typeof saleModeSchema>;
export type MenuInfo = z.infer<typeof menuInfoSchema>;
export type MenuImage = z.infer<typeof menuImageSchema>;
export type MenuPrice = z.infer<typeof menuPriceSchema>;
export type MenuCategory = z.infer<typeof menuCategorySchema>;
export type MenuItem = z.infer<typeof menuItemSchema>;
export type MenuAddOn = z.infer<typeof menuAddOnSchema>;
export type MenuAddOnGroupEntry = z.infer<typeof menuAddOnGroupEntrySchema>;
export type MenuAddOnGroup = z.infer<typeof menuAddOnGroupSchema>;
export type MenuSnapshotInput = z.input<typeof menuSnapshotSchema>;
export type MenuSnapshot = z.output<typeof menuSnapshotSchema>;
export type AdminMenuSnapshot = z.output<typeof adminMenuSnapshotSchema>;
