import { useState, type FormEvent } from "react";
import { adminApi } from "../api/admin";
import { ApiError } from "../api/http";
import { ACCEPTED_TYPES, prepareImage } from "../lib/imageUpload";
import type { CategoryId, Product } from "../types";

const labelClass =
  "text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted";
const fieldClass =
  "w-full border border-line bg-card px-3 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-ink focus:outline-none";

const categories: { id: CategoryId; label: string }[] = [
  { id: "best", label: "Best seller" },
  { id: "new", label: "New arrival" },
  { id: "sale", label: "On sale" },
];

/** Colours an admin can pick without knowing any code. */
const COLOR_PALETTE: { name: string; hex: string }[] = [
  { name: "Black", hex: "#111111" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Stone", hex: "#D9D2C5" },
  { name: "Sand", hex: "#D9C7A7" },
  { name: "Camel", hex: "#B08968" },
  { name: "Crimson", hex: "#B3243B" },
  { name: "Rust", hex: "#A65A34" },
  { name: "Olive", hex: "#6B7043" },
  { name: "Forest green", hex: "#1F4D3A" },
  { name: "Sky", hex: "#1E87A4" },
  { name: "Navy", hex: "#1B2A4A" },
  { name: "Grey", hex: "#8A8F94" },
];

const HEX_VALUE = /^#[0-9a-fA-F]{6}$/;

/** A typed code is accepted with or without the #, and shown as #RRGGBB. */
function normaliseHex(value: string): string {
  const trimmed = value.trim().replace(/^#/, "");

  return HEX_VALUE.test(`#${trimmed}`) ? `#${trimmed.toUpperCase()}` : value.trim();
}

/** One picture in the gallery, with what we know about it. */
interface GalleryItem {
  url: string;
  alt: string;
  creditName: string;
  creditUrl: string;
}

/** What we already know about a picture: its own record first, then an older
 * positional credit if the product predates per-picture records. */
function initialMeta(product: Product | null, url: string, index: number) {
  const own = (product?.imageMeta ?? []).find((entry) => entry.url === url);

  if (own) {
    return {
      alt: own.alt ?? "",
      creditName: own.credit?.name ?? "",
      creditUrl: own.credit?.url ?? "",
    };
  }

  const legacy =
    (product?.imageCredits ?? []).find((credit) => credit.image === url) ??
    (product?.imageCredits ?? []).filter((credit) => !credit.image)[index];

  return {
    alt: "",
    creditName: legacy?.name ?? "",
    creditUrl: legacy?.url ?? "",
  };
}

interface ProductFormProps {
  /** The product being edited, or null to add a new one. */
  product: Product | null;
  onSaved: (product: Product) => void;
  onCancel: () => void;
}

/**
 * One form for adding and editing a product. Adding sends every field; editing
 * sends the same set, so the validator checks the whole record either way.
 */
export default function ProductForm({
  product,
  onSaved,
  onCancel,
}: ProductFormProps) {
  const [name, setName] = useState(product?.name ?? "");
  const [brand, setBrand] = useState(product?.brand ?? "");
  const [category, setCategory] = useState<CategoryId>(
    product?.category ?? "new"
  );
  const [price, setPrice] = useState(
    product ? String(product.price) : ""
  );
  const [compareAtPrice, setCompareAtPrice] = useState(
    product?.compareAtPrice ? String(product.compareAtPrice) : ""
  );
  const [stock, setStock] = useState(product ? String(product.stock) : "0");
  const [image, setImage] = useState(product?.image ?? "");
  // The gallery, main picture first. Uploaded pictures come back as
  // /api/images/<id>; a product that only has a link keeps that link here.
  // Each picture carries its own credit line so reordering moves both.
  const [gallery, setGallery] = useState<GalleryItem[]>(() =>
    (product?.images && product.images.length > 0
      ? product.images
      : product?.image
        ? [product.image]
        : []
    ).map((url, index) => ({ url, ...initialMeta(product, url, index) }))
  );
  // One row per file being sent, so a big pick shows which one is moving.
  const [uploads, setUploads] = useState<
    { key: number; name: string; percent: number }[]
  >([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const [description, setDescription] = useState(product?.description ?? "");
  // One row per colourway: a name, a picked colour, an optional picture of
  // that colourway. The hex can be typed when someone knows it exactly.
  const [colors, setColors] = useState<
    { name: string; hex: string; image: string }[]
  >(
    (product?.colors ?? []).map((color) => ({
      name: color.name,
      hex: color.hex,
      image: color.image ?? "",
    }))
  );
  const [sizes, setSizes] = useState((product?.sizes ?? []).join(", "));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  /**
   * Uploads the picked files one at a time, each with its own progress row.
   * A failure is reported next to the pictures and the rest still go through,
   * so one bad file does not lose the ones that worked.
   */
  async function addPictures(files: FileList | null) {
    if (!files || files.length === 0) {
      return;
    }

    setUploadError(null);

    const picked = Array.from(files);
    const rows = picked.map((file, index) => ({
      key: Date.now() + index,
      name: file.name,
      percent: 0,
    }));

    setUploads(rows);

    const added: GalleryItem[] = [];
    const failures: string[] = [];

    for (const [index, file] of picked.entries()) {
      const row = rows[index]!;

      try {
        const dataUrl = await prepareImage(file);
        const stored = await adminApi.uploadImage(dataUrl, (percent) => {
          setUploads((current) =>
            current.map((entry) =>
              entry.key === row.key ? { ...entry, percent } : entry
            )
          );
        });

        added.push({
          url: stored.url,
          alt: "",
          creditName: "",
          creditUrl: "",
        });
      } catch (caught) {
        const reason =
          caught instanceof ApiError
            ? caught.message
            : caught instanceof Error
              ? caught.message
              : "upload failed";

        failures.push(`${file.name}: ${reason}`);
      }
    }

    if (added.length > 0) {
      setGallery((current) => [...current, ...added].slice(0, 8));
    }

    setUploadError(
      failures.length > 0 ? `Could not add ${failures.join("; ")}` : null
    );
    setUploads([]);
  }

  /** Moves a picture, taking its credit line with it. */
  function movePicture(from: number, to: number) {
    setGallery((current) => {
      if (from === to || from < 0 || to < 0 || from >= current.length) {
        return current;
      }

      const next = [...current];
      const [picked] = next.splice(from, 1);

      if (!picked) {
        return current;
      }

      next.splice(Math.min(to, next.length), 0, picked);

      return next;
    });
  }

  /** Takes a picture out of the gallery and, if it was uploaded, deletes the
   * stored bytes. A picture a saved product still uses is kept by the server. */
  function removePicture(index: number) {
    setGallery((current) => {
      const item = current[index];

      if (item) {
        void adminApi.deleteUpload(item.url);
      }

      return current.filter((_, at) => at !== index);
    });
  }

  /** Edits one field of one picture. */
  function editPicture(index: number, patch: Partial<GalleryItem>) {
    setGallery((current) =>
      current.map((item, at) => (at === index ? { ...item, ...patch } : item))
    );
  }

  /** Edits one colourway row. */
  function editColor(index: number, patch: Partial<{ name: string; hex: string; image: string }>) {
    setColors((current) =>
      current.map((color, at) => (at === index ? { ...color, ...patch } : color))
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setSaving(true);

    const payload = {
      name: name.trim(),
      brand: brand.trim(),
      category,
      price: Number(price),
      compareAtPrice:
        compareAtPrice.trim() === "" ? null : Number(compareAtPrice),
      stock: Number(stock),
      image: gallery[0]?.url ?? image.trim(),
      images: gallery.map((item) => item.url),
      // One record per picture that has alt text or a credit. The older
      // positional credits are cleared: everything now lives with the picture.
      imageMeta: gallery.flatMap((item) => {
        const alt = item.alt.trim();
        const name = item.creditName.trim();
        const link = item.creditUrl.trim();
        const credit = name !== "" && link !== "" ? { name, url: link } : undefined;

        return alt !== "" || credit
          ? [{ url: item.url, ...(alt ? { alt } : {}), ...(credit ? { credit } : {}) }]
          : [];
      }),
      imageCredits: [],
      description: description.trim(),
      colors: colors
        .filter((color) => color.name.trim() !== "" || color.hex.trim() !== "")
        .map((color) => ({
          name: color.name.trim(),
          hex: normaliseHex(color.hex),
          ...(color.image.trim() ? { image: color.image.trim() } : {}),
        })),
      sizes: sizes
        .split(",")
        .map((size) => size.trim())
        .filter((size) => size !== ""),
    };

    try {
      const saved = product
        ? await adminApi.updateProduct(product.id, payload)
        : await adminApi.createProduct(payload);

      onSaved(saved);
    } catch (caught) {
      if (caught instanceof ApiError) {
        setFieldErrors(
          Object.fromEntries(
            caught.fields.map((field) => [field.field, field.message])
          )
        );
        setError(caught.fields[0]?.message ?? caught.message);
      } else {
        setError("The product could not be saved.");
      }
    } finally {
      setSaving(false);
    }
  }

  const errorFor = (field: string) =>
    fieldErrors[field] ? (
      <span className="text-xs font-bold text-sale">{fieldErrors[field]}</span>
    ) : null;

  return (
    <form
      onSubmit={submit}
      className="mt-4 border border-line bg-card p-6"
      aria-label={product ? `Edit ${product.name}` : "Add a product"}
      noValidate
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="m-0 text-sm font-bold uppercase tracking-[0.16em] text-ink">
          {product ? `Edit product #${product.id}` : "Add a product"}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer border-none bg-transparent p-0 text-xs font-bold uppercase tracking-[0.14em] text-muted hover:text-ink"
        >
          Cancel
        </button>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Name</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={fieldClass}
            required
          />
          {errorFor("name")}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Brand</span>
          <input
            type="text"
            value={brand}
            onChange={(event) => setBrand(event.target.value)}
            className={fieldClass}
            required
          />
          {errorFor("brand")}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Category</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as CategoryId)}
            className={fieldClass}
          >
            {categories.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.label}
              </option>
            ))}
          </select>
          {errorFor("category")}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Stock (units)</span>
          <input
            type="text"
            inputMode="numeric"
            value={stock}
            onChange={(event) => setStock(event.target.value)}
            className={fieldClass}
          />
          {errorFor("stock")}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Price</span>
          <input
            type="text"
            inputMode="decimal"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            placeholder="149"
            className={fieldClass}
            required
          />
          {errorFor("price")}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Old price (optional)</span>
          <input
            type="text"
            inputMode="decimal"
            value={compareAtPrice}
            onChange={(event) => setCompareAtPrice(event.target.value)}
            placeholder="199"
            className={fieldClass}
          />
          {errorFor("compareAtPrice")}
        </label>

        <div className="flex flex-col gap-2 md:col-span-2">
          <span className={labelClass}>Pictures</span>

          {gallery.length > 0 ? (
            <ul className="m-0 flex list-none flex-wrap gap-3 p-0">
              {gallery.map((item, index) => (
                <li
                  key={`${item.url}-${index}`}
                  draggable
                  onDragStart={(event) => {
                    setDragFrom(index);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", String(index));
                  }}
                  onDragEnd={() => {
                    setDragFrom(null);
                    setDragOver(null);
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragOver(index);
                  }}
                  onDragLeave={() =>
                    setDragOver((current) => (current === index ? null : current))
                  }
                  onDrop={(event) => {
                    event.preventDefault();
                    const from =
                      dragFrom ??
                      Number(event.dataTransfer.getData("text/plain"));

                    movePicture(from, index);
                    setDragFrom(null);
                    setDragOver(null);
                  }}
                  className={`w-[150px] cursor-grab border bg-card p-1 ${
                    dragOver === index
                      ? "border-ink ring-2 ring-gold"
                      : "border-line"
                  } ${dragFrom === index ? "opacity-40" : ""}`}
                >
                  <img
                    src={item.url}
                    alt={
                      index === 0
                        ? "Main product picture"
                        : `Product picture ${index + 1}`
                    }
                    draggable={false}
                    className="h-[96px] w-full object-cover"
                  />
                  <div className="mt-1 flex flex-col gap-1">
                    <input
                      type="text"
                      value={item.alt}
                      onChange={(event) =>
                        editPicture(index, { alt: event.target.value })
                      }
                      placeholder="Alt text"
                      aria-label={`Alt text for picture ${index + 1}`}
                      className="w-full border border-line bg-card px-1 py-0.5 text-[0.6rem] text-ink placeholder:text-muted/60 focus:border-ink focus:outline-none"
                    />
                    <input
                      type="text"
                      value={item.creditName}
                      onChange={(event) =>
                        editPicture(index, { creditName: event.target.value })
                      }
                      placeholder="Credit name"
                      aria-label={`Credit name for picture ${index + 1}`}
                      className="w-full border border-line bg-card px-1 py-0.5 text-[0.6rem] text-ink placeholder:text-muted/60 focus:border-ink focus:outline-none"
                    />
                    <input
                      type="text"
                      value={item.creditUrl}
                      onChange={(event) =>
                        editPicture(index, { creditUrl: event.target.value })
                      }
                      placeholder="https://credit-link"
                      aria-label={`Credit link for picture ${index + 1}`}
                      className="w-full border border-line bg-card px-1 py-0.5 text-[0.6rem] text-ink placeholder:text-muted/60 focus:border-ink focus:outline-none"
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-1">
                    {index === 0 ? (
                      <span className="text-[0.55rem] font-bold uppercase tracking-[0.12em] text-muted">
                        Main
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => movePicture(index, 0)}
                        className="cursor-pointer border-none bg-transparent p-0 text-[0.55rem] font-bold uppercase tracking-[0.12em] text-muted hover:text-ink"
                      >
                        Make main
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removePicture(index)}
                      aria-label={`Remove picture ${index + 1}`}
                      className="cursor-pointer border-none bg-transparent p-0 text-[0.55rem] font-bold uppercase tracking-[0.12em] text-sale hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-xs text-muted">No pictures yet.</p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <label
              className={`inline-flex cursor-pointer items-center gap-2 border border-ink bg-ink px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-cream ${
                uploads.length > 0 || gallery.length >= 8
                  ? "cursor-not-allowed opacity-60"
                  : "hover:bg-transparent hover:text-ink"
              }`}
            >
              <input
                type="file"
                accept={ACCEPTED_TYPES.join(",")}
                multiple
                disabled={uploads.length > 0 || gallery.length >= 8}
                onChange={(event) => {
                  void addPictures(event.target.files);
                  event.target.value = "";
                }}
                className="sr-only"
              />
              Add pictures
            </label>
            <span className="text-xs text-muted">
              Up to 8. Drag to reorder; the first one is the main picture. Alt
              text describes the picture; credit names the photographer.
            </span>
          </div>

          {uploads.length > 0 ? (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {uploads.map((row) => (
                <li
                  key={row.key}
                  className="flex items-center gap-2 text-xs text-muted"
                >
                  <span className="w-[150px] truncate">{row.name}</span>
                  <span className="h-1.5 w-[120px] overflow-hidden bg-sand">
                    <span
                      className="block h-full bg-ink transition-[width]"
                      style={{ width: `${row.percent}%` }}
                    />
                  </span>
                  <span className="w-9 text-right font-bold text-ink">
                    {row.percent}%
                  </span>
                </li>
              ))}
            </ul>
          ) : null}

          {uploadError ? (
            <span role="alert" className="text-xs font-bold text-sale">
              {uploadError}
            </span>
          ) : null}
          {errorFor("images")}

          {errorFor("imageMeta")}

          <label className="mt-1 flex flex-col gap-1.5">
            <span className="text-xs text-muted">
              Or use a link instead (kept for products that already point at one)
            </span>
            <input
              type="text"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              placeholder="https://… or /img/…"
              className={fieldClass}
              required={gallery.length === 0}
            />
            {errorFor("image")}
          </label>
        </div>

        <div className="flex flex-col gap-2 md:col-span-2">
          <span className={labelClass}>Colours</span>

          {colors.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2" aria-label="Colours on this product">
              {colors.map((color, index) => (
                <span
                  key={`chip-${index}`}
                  className="inline-flex items-center gap-1.5 border border-line bg-card py-1 pl-1.5 pr-1"
                >
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 rounded-full border border-line"
                    style={{
                      backgroundColor: HEX_VALUE.test(color.hex)
                        ? color.hex
                        : "transparent",
                    }}
                  />
                  <span className="text-[0.62rem] font-bold uppercase tracking-[0.1em] text-ink">
                    {color.name.trim() === "" ? "Unnamed" : color.name.trim()}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setColors((current) => current.filter((_, at) => at !== index))
                    }
                    aria-label={`Remove ${color.name.trim() === "" ? `colour ${index + 1}` : color.name.trim()}`}
                    className="cursor-pointer border-none bg-transparent px-1 text-sm leading-none text-muted hover:text-sale"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          {colors.length > 0 ? (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {colors.map((color, index) => (
                <li
                  key={index}
                  className="flex flex-wrap items-end gap-3 border border-line bg-sand/40 p-3"
                >
                  <label className="flex min-w-[140px] flex-1 flex-col gap-1">
                    <span className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-muted">
                      Colour name
                    </span>
                    <input
                      type="text"
                      value={color.name}
                      onChange={(event) =>
                        editColor(index, { name: event.target.value })
                      }
                      placeholder="Forest green"
                      aria-label={`Colour ${index + 1} name`}
                      className={fieldClass}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-muted">
                      Pick
                    </span>
                    <input
                      type="color"
                      value={HEX_VALUE.test(color.hex) ? color.hex : "#111111"}
                      onChange={(event) =>
                        editColor(index, { hex: event.target.value.toUpperCase() })
                      }
                      aria-label={`Colour ${index + 1} picker`}
                      className="h-9 w-12 cursor-pointer border border-line bg-card p-0.5"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-muted">
                      Code
                    </span>
                    <input
                      type="text"
                      value={color.hex}
                      onChange={(event) =>
                        editColor(index, { hex: event.target.value })
                      }
                      onBlur={(event) =>
                        editColor(index, { hex: normaliseHex(event.target.value) })
                      }
                      placeholder="#1F4D3A"
                      aria-label={`Colour ${index + 1} code`}
                      className="w-[110px] border border-line bg-card px-2 py-2 font-mono text-sm text-ink focus:border-ink focus:outline-none"
                    />
                  </label>

                  <label className="flex min-w-[160px] flex-1 flex-col gap-1">
                    <span className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-muted">
                      Picture of this colour (optional)
                    </span>
                    <input
                      type="text"
                      value={color.image}
                      onChange={(event) =>
                        editColor(index, { image: event.target.value })
                      }
                      placeholder="https://… or /img/…"
                      aria-label={`Colour ${index + 1} picture`}
                      className={fieldClass}
                    />
                  </label>

                  <div className="flex items-center gap-2 pb-2">
                    <span
                      aria-hidden="true"
                      className="h-7 w-7 rounded-full border border-line"
                      style={{
                        backgroundColor: HEX_VALUE.test(color.hex)
                          ? color.hex
                          : "transparent",
                      }}
                    />
                    <span className="text-xs text-muted">
                      {color.name.trim() === "" ? "Unnamed" : color.name.trim()}
                      {HEX_VALUE.test(color.hex) ? ` · ${color.hex}` : ""}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setColors((current) => current.filter((_, at) => at !== index))
                    }
                    aria-label={`Remove colour ${index + 1}`}
                    className="cursor-pointer border-none bg-transparent p-0 pb-2 text-[0.6rem] font-bold uppercase tracking-[0.12em] text-sale hover:underline"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-xs text-muted">
              No colour choice. Add one when the product comes in more than one
              colour.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setColors((current) => [...current, { name: "", hex: "#111111", image: "" }])
              }
              className="cursor-pointer border border-ink bg-ink px-4 py-2 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-cream hover:bg-transparent hover:text-ink"
            >
              Add colour
            </button>
            <span className="text-xs text-muted">or pick one:</span>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_PALETTE.map((entry) => (
                <button
                  key={entry.hex}
                  type="button"
                  title={entry.name}
                  aria-label={`Add ${entry.name}`}
                  onClick={() =>
                    setColors((current) => [
                      ...current,
                      { name: entry.name, hex: entry.hex, image: "" },
                    ])
                  }
                  className="h-7 w-7 cursor-pointer rounded-full border border-line hover:ring-2 hover:ring-ink"
                  style={{ backgroundColor: entry.hex }}
                />
              ))}
            </div>
          </div>

          <span className="text-xs text-muted">
            Pick from the palette, use the colour wheel, or type an exact code.
            Leave empty when the product comes in one colour.
          </span>
          {errorFor("colors")}
        </div>

        <label className="flex flex-col gap-1.5 md:col-span-2">
          <span className={labelClass}>Sizes</span>
          <input
            type="text"
            value={sizes}
            onChange={(event) => setSizes(event.target.value)}
            placeholder="S, M, L, XL"
            className={fieldClass}
          />
          <span className="text-xs text-muted">
            Comma separated. Leave empty when the product comes in one size.
          </span>
          {errorFor("sizes")}
        </label>

      <label className="flex flex-col gap-1.5 md:col-span-2">
          <span className={labelClass}>Description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            className={fieldClass}
          />
          {errorFor("description")}
        </label>
      </div>

      {error ? (
        <p role="alert" className="m-0 mt-4 text-sm font-bold text-sale">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={saving}
        className="mt-5 cursor-pointer border border-ink bg-ink px-6 py-2.5 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-cream transition-colors hover:bg-gold hover:text-night disabled:cursor-wait disabled:opacity-70"
      >
        {saving ? "Saving…" : product ? "Save product" : "Add product"}
      </button>
    </form>
  );
}
