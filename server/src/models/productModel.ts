import mongoose, { Schema, type QueryFilter } from "mongoose";
import type {
  CategoryId,
  Product,
  ProductColor,
  ProductFacets,
  ProductImageCredit,
  ProductImageMeta,
  ProductSort,
} from "../../../shared/product";
import type { ProductFilter } from "../lib/productQuery";

/**
 * The shape the controllers depend on. The Mongoose implementation below is
 * the only thing that knows about MongoDB, so the persistence layer can be
 * swapped or faked without touching the routes or controllers.
 */
export interface ProductRepository {
  findAll(): Promise<Product[]>;
  findById(id: number): Promise<Product | null>;
  /** Only the products asked for, for cart checks that must stay cheap. */
  findByIds(ids: number[]): Promise<Product[]>;
  search(filter: ProductFilter): Promise<Product[]>;
  facets(): Promise<ProductFacets>;
  /**
   * Takes units out of stock only if that many are still available. The check
   * and the decrement are one atomic document update, so two callers can never
   * both take the last unit.
   */
  reserveStock(productId: number, quantity: number): Promise<boolean>;
  /** Puts reserved units back, used when an order cannot be completed. */
  releaseStock(productId: number, quantity: number): Promise<void>;
  /** Sets stock to an exact number of units, from the admin dashboard. */
  setStock(productId: number, stock: number): Promise<Product | null>;
  /** Adds a product, taking the next free id. */
  create(input: NewProductInput): Promise<Product>;
  /** Edits the fields the dashboard sends; anything left out is untouched. */
  update(id: number, patch: ProductPatch): Promise<Product | null>;
  /** Every picture address any product points at, for cleaning up uploads. */
  listImageUrls(): Promise<string[]>;
}

/** Everything the dashboard must supply for a new product. */
export interface NewProductInput {
  category: CategoryId;
  name: string;
  brand: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  image: string;
  /** The gallery, main picture first. Defaults to just `image`. */
  images?: string[];
  /** One credit per credited picture; pictures with none show no credit. */
  imageCredits?: ProductImageCredit[];
  /** Alt text and credit per picture. */
  imageMeta?: ProductImageMeta[];
  description: string;
}

export type ProductPatch = Partial<NewProductInput> & {
  images?: string[];
  colors?: ProductColor[];
  sizes?: string[];
};

const productSchema = new Schema<Product>({
  id: { type: Number, required: true, unique: true, index: true },
  category: {
    type: String,
    required: true,
    enum: ["best", "new", "sale"] satisfies CategoryId[],
    index: true,
  },
  name: { type: String, required: true, index: true },
  brand: { type: String, required: true, index: true },
  price: { type: Number, required: true },
  compareAtPrice: { type: Number, default: null },
  image: { type: String, required: true },
  rating: { type: Number, required: true },
  ratingCount: { type: String, required: true },
  stock: { type: Number, required: true, min: 0, default: 0 },
  images: { type: [String], default: undefined },
  colors: {
    type: [
      new Schema(
        {
          name: { type: String, required: true },
          hex: { type: String, required: true },
          image: { type: String, default: undefined },
        },
        { _id: false }
      ),
    ],
    default: undefined,
  },
  sizes: { type: [String], default: undefined },
  imageMeta: {
    type: [
      new Schema(
        {
          url: { type: String, required: true },
          alt: { type: String, default: undefined },
          credit: {
            type: new Schema(
              { name: { type: String, required: true }, url: { type: String, required: true } },
              { _id: false }
            ),
            default: undefined,
          },
        },
        { _id: false }
      ),
    ],
    default: undefined,
  },
  imageCredits: {
    type: [
      new Schema(
        {
          name: { type: String, required: true },
          url: { type: String, required: true },
          image: { type: String, default: undefined },
        },
        { _id: false }
      ),
    ],
    default: undefined,
  },
  description: { type: String, default: "" },
}, { versionKey: false });

export const ProductModel = mongoose.model<Product>("Product", productSchema);

/** Keep the API contract to the shared Product type, without Mongo internals. */
function toProduct(doc: Product): Product {
  return {
    id: doc.id,
    category: doc.category,
    name: doc.name,
    brand: doc.brand,
    price: doc.price,
    compareAtPrice: doc.compareAtPrice ?? null,
    image: doc.image,
    rating: doc.rating,
    ratingCount: doc.ratingCount,
    stock: doc.stock,
    images:
      Array.isArray(doc.images) && doc.images.length > 0
        ? doc.images
        : [doc.image],
    imageCredits: Array.isArray(doc.imageCredits) ? doc.imageCredits : [],
    imageMeta: Array.isArray(doc.imageMeta) ? doc.imageMeta : [],
    // Only carried when the product really has a choice, so the page can tell
    // "no colours" from "one colour".
    colors:
      Array.isArray(doc.colors) && doc.colors.length > 0
        ? doc.colors.map((color) => ({
            name: color.name,
            hex: color.hex,
            ...(color.image ? { image: color.image } : {}),
          }))
        : undefined,
    sizes:
      Array.isArray(doc.sizes) && doc.sizes.length > 0 ? doc.sizes : undefined,
    description: doc.description ?? "",
  };
}

const SORT_FIELDS: Record<ProductSort, Record<string, 1 | -1>> = {
  featured: { id: 1 },
  "price-asc": { price: 1, id: 1 },
  "price-desc": { price: -1, id: 1 },
  rating: { rating: -1, id: 1 },
  name: { name: 1, id: 1 },
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildProductQuery(
  filter: ProductFilter
): QueryFilter<Product> {
  const clauses: QueryFilter<Product>[] = [];

  if (filter.q) {
    const pattern = new RegExp(escapeRegex(filter.q), "i");
    clauses.push({ $or: [{ name: pattern }, { brand: pattern }] });
  }

  if (filter.category) {
    clauses.push({ category: filter.category });
  }

  if (filter.brands.length > 0) {
    clauses.push({ brand: { $in: filter.brands } });
  }

  if (filter.minPrice !== null) {
    clauses.push({ price: { $gte: filter.minPrice } });
  }

  if (filter.maxPrice !== null) {
    clauses.push({ price: { $lte: filter.maxPrice } });
  }

  if (filter.inStock) {
    clauses.push({ stock: { $gt: 0 } });
  }

  if (filter.onSale) {
    clauses.push({ compareAtPrice: { $ne: null } });
  }

  if (filter.minRating !== null) {
    clauses.push({ rating: { $gte: filter.minRating } });
  }

  return clauses.length > 0 ? { $and: clauses } : {};
}

export const productRepository: ProductRepository = {
  async findAll() {
    const docs = await ProductModel.find().sort({ id: 1 }).lean().exec();

    return docs.map(toProduct);
  },

  async findById(id) {
    const doc = await ProductModel.findOne({ id }).lean().exec();

    return doc ? toProduct(doc) : null;
  },

  async findByIds(ids) {
    if (ids.length === 0) {
      return [];
    }

    const docs = await ProductModel.find({ id: { $in: ids } })
      .lean()
      .exec();

    return docs.map(toProduct);
  },

  async search(filter) {
    const docs = await ProductModel.find(buildProductQuery(filter))
      .sort(SORT_FIELDS[filter.sort])
      // Name sorting ignores case, so "Earbuds" comes before "EEZEEY".
      .collation({ locale: "en", strength: 1 })
      .lean()
      .exec();

    return docs.map(toProduct);
  },

  async reserveStock(productId, quantity) {
    if (quantity <= 0) {
      return false;
    }

    const result = await ProductModel.updateOne(
      { id: productId, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } }
    ).exec();

    return result.modifiedCount === 1;
  },

  async create(input) {
    // Ids are the numbers the cart and the order lines carry, so a new product
    // takes the next one after the highest in use.
    const highest = await ProductModel.findOne()
      .sort({ id: -1 })
      .select("id")
      .lean<{ id: number }>()
      .exec();
    const id = (highest?.id ?? 0) + 1;

    const doc = await ProductModel.create({
      id,
      category: input.category,
      name: input.name,
      brand: input.brand,
      price: input.price,
      compareAtPrice: input.compareAtPrice,
      image: input.image,
      // A product nobody has rated yet starts empty rather than invented.
      rating: 0,
      ratingCount: "0",
      stock: input.stock,
      images:
        input.images && input.images.length > 0 ? input.images : [input.image],
      imageCredits: input.imageCredits ?? [],
      imageMeta: input.imageMeta ?? [],
      description: input.description,
    });

    return toProduct(doc as unknown as Product);
  },

  async update(id, patch) {
    const update: Record<string, unknown> = { ...patch };

    // A gallery sent by the dashboard wins; a new main image on its own
    // replaces the gallery.
    if (patch.images !== undefined) {
      const list = patch.images.length > 0 ? patch.images : [];
      update.images = list.length > 0 ? list : patch.image ? [patch.image] : [];

      if (patch.image === undefined && list.length > 0) {
        update.image = list[0];
      }
    } else if (patch.image !== undefined) {
      update.images = [patch.image];
    }

    const doc = await ProductModel.findOneAndUpdate(
      { id },
      { $set: update },
      { returnDocument: "after" }
    ).exec();

    return doc ? toProduct(doc as unknown as Product) : null;
  },

  async listImageUrls() {
    const docs = await ProductModel.find({})
      .select("image images colors")
      .lean<{ image?: string; images?: string[]; colors?: { image?: string }[] }[]>()
      .exec();

    const urls: string[] = [];

    for (const doc of docs) {
      if (doc.image) {
        urls.push(doc.image);
      }

      for (const image of doc.images ?? []) {
        urls.push(image);
      }

      for (const color of doc.colors ?? []) {
        if (color.image) {
          urls.push(color.image);
        }
      }
    }

    return urls;
  },

  async setStock(productId, stock) {
    const doc = await ProductModel.findOneAndUpdate(
      { id: productId },
      { $set: { stock } },
      { new: true }
    )
      .lean()
      .exec();

    return doc ? toProduct(doc) : null;
  },

  async releaseStock(productId, quantity) {
    if (quantity <= 0) {
      return;
    }

    await ProductModel.updateOne(
      { id: productId },
      { $inc: { stock: quantity } }
    ).exec();
  },

  async facets() {
    const [brands, price, total] = await Promise.all([
      ProductModel.distinct("brand").exec(),
      ProductModel.aggregate<{ min: number; max: number }>([
        {
          $group: {
            _id: null,
            min: { $min: "$price" },
            max: { $max: "$price" },
          },
        },
      ]).exec(),
      ProductModel.countDocuments().exec(),
    ]);

    return {
      brands: brands.map((brand) => String(brand)).sort((a, b) => a.localeCompare(b)),
      priceMin: price[0]?.min ?? 0,
      priceMax: price[0]?.max ?? 0,
      total,
    };
  },
};
