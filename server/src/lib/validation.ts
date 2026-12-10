import type { FieldError } from "../../../shared/user";
import {
  CATEGORY_IDS,
  type CategoryId,
  type ProductColor,
  type ProductImageCredit,
  type ProductImageMeta,
} from "../../../shared/product";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
// bcrypt only hashes the first 72 bytes of a password.
const MAX_PASSWORD_LENGTH = 72;
const MAX_NAME_LENGTH = 80;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; fields: FieldError[] };

export interface SignupInput {
  email: string;
  password: string;
  name: string;
}

export interface LoginInput {
  email: string;
  password: string;
  /** Longer session when the "Remember me" box is ticked. */
  rememberMe: boolean;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function passwordFieldError(password: string): FieldError | null {
  if (password.length === 0) {
    return { field: "password", message: "Password is required" };
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      field: "password",
      message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    };
  }

  if (password.length > MAX_PASSWORD_LENGTH) {
    return {
      field: "password",
      message: `Password must be at most ${MAX_PASSWORD_LENGTH} characters`,
    };
  }

  return null;
}

export function validateSignup(payload: unknown): ValidationResult<SignupInput> {
  const body = (payload ?? {}) as Record<string, unknown>;
  const email = readString(body.email).trim().toLowerCase();
  const password = readString(body.password);
  const name = readString(body.name).trim();
  const fields: FieldError[] = [];

  if (email.length === 0) {
    fields.push({ field: "email", message: "Email is required" });
  } else if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    fields.push({ field: "email", message: "Enter a valid email address" });
  }

  if (password.length === 0) {
    fields.push({ field: "password", message: "Password is required" });
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    fields.push({
      field: "password",
      message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    });
  } else if (password.length > MAX_PASSWORD_LENGTH) {
    fields.push({
      field: "password",
      message: `Password must be at most ${MAX_PASSWORD_LENGTH} characters`,
    });
  }

  if (name.length > MAX_NAME_LENGTH) {
    fields.push({
      field: "name",
      message: `Name must be at most ${MAX_NAME_LENGTH} characters`,
    });
  }

  if (fields.length > 0) {
    return { ok: false, fields };
  }

  return { ok: true, value: { email, password, name } };
}

export function validateLogin(payload: unknown): ValidationResult<LoginInput> {
  const body = (payload ?? {}) as Record<string, unknown>;
  const email = readString(body.email).trim().toLowerCase();
  const password = readString(body.password);
  const rememberMe = body.rememberMe === true;
  const fields: FieldError[] = [];

  if (email.length === 0) {
    fields.push({ field: "email", message: "Email is required" });
  }

  if (password.length === 0) {
    fields.push({ field: "password", message: "Password is required" });
  }

  if (fields.length > 0) {
    return { ok: false, fields };
  }

  return { ok: true, value: { email, password, rememberMe } };
}

export interface StockUpdateInput {
  stock: number;
}

const MAX_STOCK = 100_000;

/** The dashboard edits stock as a whole number of units, never below zero. */
export function validateStockUpdate(
  payload: unknown
): ValidationResult<StockUpdateInput> {
  const body = (payload ?? {}) as Record<string, unknown>;
  const raw = body.stock;
  const stock =
    typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;

  if (typeof stock !== "number" || !Number.isInteger(stock)) {
    return {
      ok: false,
      fields: [{ field: "stock", message: "Stock must be a whole number" }],
    };
  }

  if (stock < 0) {
    return {
      ok: false,
      fields: [{ field: "stock", message: "Stock cannot be negative" }],
    };
  }

  if (stock > MAX_STOCK) {
    return {
      ok: false,
      fields: [
        { field: "stock", message: `Stock must be at most ${MAX_STOCK}` },
      ],
    };
  }

  return { ok: true, value: { stock } };
}

export interface NewsletterInput {
  email: string;
}

/** The newsletter form asks for one thing: an address to send to. */
export function validateNewsletter(
  payload: unknown
): ValidationResult<NewsletterInput> {
  const body = (payload ?? {}) as Record<string, unknown>;
  const email = readString(body.email).trim().toLowerCase();

  if (email.length === 0) {
    return {
      ok: false,
      fields: [{ field: "email", message: "Email is required" }],
    };
  }

  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return {
      ok: false,
      fields: [{ field: "email", message: "Enter a valid email address" }],
    };
  }

  return { ok: true, value: { email } };
}

export interface OrderItemInput {
  productId: number;
  quantity: number;
}

const MAX_QUANTITY = 99;

export function validateOrderItems(
  payload: unknown
): ValidationResult<OrderItemInput[]> {
  const body = (payload ?? {}) as Record<string, unknown>;
  const rawItems = body.items;

  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return {
      ok: false,
      fields: [{ field: "items", message: "Your cart is empty" }],
    };
  }

  const fields: FieldError[] = [];
  const items: OrderItemInput[] = [];
  const seen = new Set<number>();

  rawItems.forEach((rawItem: unknown, index: number) => {
    const item = (rawItem ?? {}) as Record<string, unknown>;
    const { productId, quantity } = item;

    if (typeof productId !== "number" || !Number.isInteger(productId)) {
      fields.push({
        field: `items.${index}.productId`,
        message: "Product id must be a whole number",
      });
      return;
    }

    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      fields.push({
        field: `items.${index}.quantity`,
        message: "Quantity must be a whole number of at least 1",
      });
      return;
    }

    if (quantity > MAX_QUANTITY) {
      fields.push({
        field: `items.${index}.quantity`,
        message: `Quantity must be at most ${MAX_QUANTITY}`,
      });
      return;
    }

    if (seen.has(productId)) {
      fields.push({
        field: `items.${index}.productId`,
        message: "This product is already in the cart",
      });
      return;
    }

    seen.add(productId);
    items.push({ productId, quantity });
  });

  if (fields.length > 0) {
    return { ok: false, fields };
  }

  return { ok: true, value: items };
}

export interface ForgotPasswordInput {
  email: string;
}

/** Always answers the same way, so this never reveals whether an account exists. */
export function validateForgotPassword(
  payload: unknown
): ValidationResult<ForgotPasswordInput> {
  const body = (payload ?? {}) as Record<string, unknown>;
  const email = readString(body.email).trim().toLowerCase();
  const fields: FieldError[] = [];

  if (email.length === 0) {
    fields.push({ field: "email", message: "Email is required" });
  } else if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    fields.push({ field: "email", message: "Enter a valid email address" });
  }

  if (fields.length > 0) {
    return { ok: false, fields };
  }

  return { ok: true, value: { email } };
}

export interface ResetPasswordInput {
  token: string;
  password: string;
}

export function validateResetPassword(
  payload: unknown
): ValidationResult<ResetPasswordInput> {
  const body = (payload ?? {}) as Record<string, unknown>;
  const token = readString(body.token).trim();
  const password = readString(body.password);
  const fields: FieldError[] = [];

  if (token.length === 0) {
    fields.push({ field: "token", message: "This reset link is not valid" });
  }

  const passwordError = passwordFieldError(password);

  if (passwordError) {
    fields.push(passwordError);
  }

  if (fields.length > 0) {
    return { ok: false, fields };
  }

  return { ok: true, value: { token, password } };
}

export interface GoogleCredentialInput {
  credential: string;
}

export function validateGoogleCredential(
  payload: unknown
): ValidationResult<GoogleCredentialInput> {
  const body = (payload ?? {}) as Record<string, unknown>;
  const credential = readString(body.credential).trim();

  if (credential.length === 0) {
    return {
      ok: false,
      fields: [{ field: "credential", message: "Google did not return a credential" }],
    };
  }

  return { ok: true, value: { credential } };
}

export interface ProfileUpdateInput {
  name?: string;
  avatarUrl?: string | null;
}

/** A data URL the browser built from a picture the customer chose. */
const AVATAR_DATA_URL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
/** Roughly 500 KB of base64, which is a generous 320px square picture. */
const MAX_AVATAR_LENGTH = 700_000;

function avatarFieldError(avatarUrl: string): FieldError | null {
  if (avatarUrl.length > MAX_AVATAR_LENGTH) {
    return {
      field: "avatarUrl",
      message: "That picture is too large. Choose one under 500 KB.",
    };
  }

  const isHttps = avatarUrl.startsWith("https://");

  if (!isHttps && !AVATAR_DATA_URL.test(avatarUrl)) {
    return {
      field: "avatarUrl",
      message: "Use an https link or upload a PNG, JPEG or WebP picture.",
    };
  }

  return null;
}

/**
 * The account page sends only what changed. `avatarUrl: null` removes the
 * picture, so the header falls back to initials.
 */
export function validateProfileUpdate(
  payload: unknown
): ValidationResult<ProfileUpdateInput> {
  const body = (payload ?? {}) as Record<string, unknown>;
  const fields: FieldError[] = [];
  const value: ProfileUpdateInput = {};

  if (body.name !== undefined) {
    const name = readString(body.name).trim();

    if (name.length === 0) {
      fields.push({ field: "name", message: "Name is required" });
    } else if (name.length > MAX_NAME_LENGTH) {
      fields.push({
        field: "name",
        message: `Name must be at most ${MAX_NAME_LENGTH} characters`,
      });
    } else {
      value.name = name;
    }
  }

  if (body.avatarUrl !== undefined) {
    if (body.avatarUrl === null) {
      value.avatarUrl = null;
    } else {
      const avatarUrl = readString(body.avatarUrl).trim();

      if (avatarUrl.length === 0) {
        value.avatarUrl = null;
      } else {
        const error = avatarFieldError(avatarUrl);

        if (error) {
          fields.push(error);
        } else {
          value.avatarUrl = avatarUrl;
        }
      }
    }
  }

  if (fields.length > 0) {
    return { ok: false, fields };
  }

  if (value.name === undefined && value.avatarUrl === undefined) {
    return {
      ok: false,
      fields: [{ field: "name", message: "Nothing to update" }],
    };
  }

  return { ok: true, value };
}

export interface ProductInput {
  category: CategoryId;
  name: string;
  brand: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  image: string;
  /** The gallery, main picture first. Empty clears it. */
  images?: string[];
  /** One credit per credited picture; a picture with none shows no credit. */
  imageCredits?: ProductImageCredit[];
  /** Alt text and credit for each picture, keyed by the picture's address. */
  imageMeta?: ProductImageMeta[];
  description: string;
  /** The colourways the product comes in. Empty means no colour choice. */
  colors?: ProductColor[];
  /** The sizes the product comes in. Empty means no size choice. */
  sizes?: string[];
}

const MAX_PRICE = 1_000_000;
const MAX_NAME = 120;
const MAX_BRAND = 60;
const MAX_DESCRIPTION = 2000;

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

const MAX_IMAGES = 8;
const MAX_CREDIT_NAME = 60;
const MAX_ALT = 160;
const MAX_CREDIT_URL = 300;

/**
 * Per-picture alt text and credit. Each entry names the picture it belongs to,
 * so it travels with the picture when the gallery is reordered.
 */
function readImageMeta(value: unknown): ProductImageMeta[] | null {
  if (!Array.isArray(value) || value.length > MAX_IMAGES) {
    return null;
  }

  const meta: ProductImageMeta[] = [];

  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) {
      return null;
    }

    const record = entry as Record<string, unknown>;
    const url = readString(record.url).trim();

    if (!isImageSource(url)) {
      return null;
    }

    const alt = record.alt === undefined ? "" : readString(record.alt).trim();

    if (alt.length > MAX_ALT) {
      return null;
    }

    let credit: { name: string; url: string } | undefined;

    if (record.credit !== undefined && record.credit !== null) {
      const raw = record.credit as Record<string, unknown>;
      const name = readString(raw.name).trim();
      const link = readString(raw.url).trim();

      if (
        name === "" ||
        name.length > MAX_CREDIT_NAME ||
        !/^https?:\/\//i.test(link) ||
        link.length > MAX_CREDIT_URL
      ) {
        return null;
      }

      credit = { name, url: link };
    }

    if (alt === "" && credit === undefined) {
      continue;
    }

    meta.push({ url, ...(alt ? { alt } : {}), ...(credit ? { credit } : {}) });
  }

  return meta;
}

/**
 * Photo credits: who took the picture and where it was published. The picture
 * it belongs to is optional, because older records carry no picture and apply
 * to the gallery position instead.
 */
function readCredits(value: unknown): ProductImageCredit[] | null {
  if (!Array.isArray(value) || value.length > MAX_IMAGES) {
    return null;
  }

  const credits: ProductImageCredit[] = [];

  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) {
      return null;
    }

    const record = entry as Record<string, unknown>;
    const name = readString(record.name).trim();
    const url = readString(record.url).trim();
    const image = record.image === undefined ? "" : readString(record.image).trim();

    if (name === "" || name.length > MAX_CREDIT_NAME) {
      return null;
    }

    if (!/^https?:\/\//i.test(url) || url.length > MAX_CREDIT_URL) {
      return null;
    }

    if (image !== "" && !isImageSource(image)) {
      return null;
    }

    credits.push({ name, url, ...(image ? { image } : {}) });
  }

  return credits;
}

/**
 * The gallery: up to eight picture addresses, each an https link or a path
 * this site serves (uploaded pictures come back as /api/images/<id>). An empty
 * list clears the gallery.
 */
function readImages(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > MAX_IMAGES) {
    return null;
  }

  const images: string[] = [];

  for (const entry of value) {
    if (typeof entry !== "string") {
      return null;
    }

    const image = entry.trim();

    if (!isImageSource(image)) {
      return null;
    }

    if (!images.includes(image)) {
      images.push(image);
    }
  }

  return images;
}

function isImageSource(value: string): boolean {
  return value.startsWith("https://") || value.startsWith("/");
}

/**
 * One validator for both adding a product and editing one. With `partial`, a
 * field left out is simply not changed; without it, every field is required.
 */
const MAX_COLORS = 12;
const MAX_SIZES = 20;
const MAX_SIZE_LABEL = 12;
const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

/** Colourways from the dashboard, or null when the list is unusable. */
function readColors(payload: unknown): ProductColor[] | null {
  if (!Array.isArray(payload) || payload.length > MAX_COLORS) {
    return null;
  }

  const colors: ProductColor[] = [];

  for (const entry of payload) {
    const record = (entry ?? {}) as Record<string, unknown>;
    const name = readString(record.name).trim();
    const hex = readString(record.hex).trim();
    const image =
      record.image === undefined || record.image === null
        ? ""
        : readString(record.image).trim();

    if (name.length < 1 || name.length > 40) {
      return null;
    }

    if (!HEX_PATTERN.test(hex)) {
      return null;
    }

    if (image !== "" && !isImageSource(image)) {
      return null;
    }

    colors.push({ name, hex: hex.toUpperCase(), ...(image ? { image } : {}) });
  }

  return colors;
}

/** Size labels from the dashboard, or null when the list is unusable. */
function readSizes(payload: unknown): string[] | null {
  if (!Array.isArray(payload) || payload.length > MAX_SIZES) {
    return null;
  }

  const sizes: string[] = [];

  for (const entry of payload) {
    const size = readString(entry).trim();

    if (size.length < 1 || size.length > MAX_SIZE_LABEL) {
      return null;
    }

    sizes.push(size);
  }

  return sizes;
}

export function validateProduct(
  payload: unknown,
  options: { partial: boolean }
): ValidationResult<Partial<ProductInput>> {
  const body = (payload ?? {}) as Record<string, unknown>;
  const fields: FieldError[] = [];
  const value: Partial<ProductInput> = {};
  const has = (key: string) => body[key] !== undefined;

  if (!options.partial || has("name")) {
    const name = readString(body.name).trim();

    if (name.length < 2) {
      fields.push({ field: "name", message: "Product name is required" });
    } else if (name.length > MAX_NAME) {
      fields.push({ field: "name", message: `Name must be at most ${MAX_NAME} characters` });
    } else {
      value.name = name;
    }
  }

  if (!options.partial || has("brand")) {
    const brand = readString(body.brand).trim();

    if (brand.length === 0) {
      fields.push({ field: "brand", message: "Brand is required" });
    } else if (brand.length > MAX_BRAND) {
      fields.push({ field: "brand", message: `Brand must be at most ${MAX_BRAND} characters` });
    } else {
      value.brand = brand;
    }
  }

  if (!options.partial || has("category")) {
    const category = readString(body.category) as CategoryId;

    if (!CATEGORY_IDS.includes(category)) {
      fields.push({
        field: "category",
        message: `Category must be one of ${CATEGORY_IDS.join(", ")}`,
      });
    } else {
      value.category = category;
    }
  }

  if (!options.partial || has("price")) {
    const price = readNumber(body.price);

    if (price === null || price <= 0 || price > MAX_PRICE) {
      fields.push({ field: "price", message: "Price must be more than 0" });
    } else {
      value.price = Math.round(price * 100) / 100;
    }
  }

  if (has("compareAtPrice")) {
    if (body.compareAtPrice === null || body.compareAtPrice === "") {
      value.compareAtPrice = null;
    } else {
      const compareAtPrice = readNumber(body.compareAtPrice);

      if (compareAtPrice === null || compareAtPrice <= 0) {
        fields.push({
          field: "compareAtPrice",
          message: "The old price must be more than 0",
        });
      } else if (value.price !== undefined && compareAtPrice <= value.price) {
        fields.push({
          field: "compareAtPrice",
          message: "The old price must be higher than the price",
        });
      } else {
        value.compareAtPrice = Math.round(compareAtPrice * 100) / 100;
      }
    }
  } else if (!options.partial) {
    value.compareAtPrice = null;
  }

  if (!options.partial || has("stock")) {
    const stock = readNumber(body.stock);

    if (stock === null || !Number.isInteger(stock) || stock < 0) {
      fields.push({ field: "stock", message: "Stock must be a whole number of units" });
    } else {
      value.stock = stock;
    }
  }

  if (has("images")) {
    const images = readImages(body.images);

    if (images === null) {
      fields.push({
        field: "images",
        message: `Pictures must be at most ${MAX_IMAGES} links or paths that start with /`,
      });
    } else {
      value.images = images;
    }
  }

  if (!options.partial || has("image")) {
    let image = readString(body.image).trim();

    // The first gallery picture is the main picture when none was named.
    if (image === "" && Array.isArray(value.images) && value.images.length > 0) {
      image = value.images[0]!;
    }

    if (!isImageSource(image)) {
      fields.push({
        field: "image",
        message: "Image must be an https link or a path that starts with /",
      });
    } else {
      value.image = image;
    }
  }

  if (has("description")) {
    const description = readString(body.description).trim();

    if (description.length > MAX_DESCRIPTION) {
      fields.push({
        field: "description",
        message: `Description must be at most ${MAX_DESCRIPTION} characters`,
      });
    } else {
      value.description = description;
    }
  } else if (!options.partial) {
    value.description = "";
  }

  if (has("imageCredits")) {
    const credits = readCredits(body.imageCredits);

    if (credits === null) {
      fields.push({
        field: "imageCredits",
        message: "Each credit needs a name and an http(s) link",
      });
    } else {
      value.imageCredits = credits;
    }
  }

  if (has("imageMeta")) {
    const meta = readImageMeta(body.imageMeta);

    if (meta === null) {
      fields.push({
        field: "imageMeta",
        message: "Each picture's alt text and credit must be valid",
      });
    } else {
      value.imageMeta = meta;
    }
  }

  if (has("colors")) {
    const colors = readColors(body.colors);

    if (colors === null) {
      fields.push({
        field: "colors",
        message: "Each colour needs a name and a hex value like #1B2A4A",
      });
    } else {
      value.colors = colors;
    }
  }

  if (has("sizes")) {
    const sizes = readSizes(body.sizes);

    if (sizes === null) {
      fields.push({
        field: "sizes",
        message: "Sizes must be short labels, at most 20 of them",
      });
    } else {
      value.sizes = sizes;
    }
  }

  if (fields.length > 0) {
    return { ok: false, fields };
  }

  if (options.partial && Object.keys(value).length === 0) {
    return {
      ok: false,
      fields: [{ field: "name", message: "Nothing to update" }],
    };
  }

  return { ok: true, value };
}

export type ShippingAddressInput = {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string;
  notes: string;
};

const PHONE_PATTERN = /^[+()\d][\d\s()-]{6,19}$/;
const POSTAL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/;

/** The delivery details an order cannot ship without. */
export function validateShippingAddress(
  payload: unknown
): ValidationResult<ShippingAddressInput> {
  const body = (payload ?? {}) as Record<string, unknown>;
  const fields: FieldError[] = [];
  const value: ShippingAddressInput = {
    fullName: readString(body.fullName).trim(),
    phone: readString(body.phone).trim(),
    street: readString(body.street).trim(),
    city: readString(body.city).trim(),
    postalCode: readString(body.postalCode).trim(),
    notes: readString(body.notes).trim(),
  };

  if (value.fullName.length < 2 || value.fullName.length > 80) {
    fields.push({
      field: "fullName",
      message: "Enter the name the order is for",
    });
  }

  if (!PHONE_PATTERN.test(value.phone)) {
    fields.push({
      field: "phone",
      message: "Enter a phone number the courier can call",
    });
  }

  if (value.street.length < 4 || value.street.length > 140) {
    fields.push({
      field: "street",
      message: "Enter the street and building number",
    });
  }

  if (value.city.length < 2 || value.city.length > 60) {
    fields.push({ field: "city", message: "Enter the city" });
  }

  if (!POSTAL_PATTERN.test(value.postalCode)) {
    fields.push({ field: "postalCode", message: "Enter the postal code" });
  }

  if (value.notes.length > 300) {
    fields.push({
      field: "notes",
      message: "Keep the delivery note under 300 characters",
    });
  }

  if (fields.length > 0) {
    return { ok: false, fields };
  }

  return { ok: true, value };
}
