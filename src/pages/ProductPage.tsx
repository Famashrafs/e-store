import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Heart, ShoppingCart, Share2, Star } from "lucide-react";
import { cartApi } from "../api/cart";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useProduct } from "../hooks/useProduct";
import { useProducts } from "../hooks/useProducts";
import { imageUrl } from "../lib/imageUrl";
import { pickRelatedProducts } from "../lib/relatedProducts";
import ProductCard from "../components/ProductCard";
import { categories } from "../data/products";

const RELATED_LIMIT = 4;

function ProductPage() {
  const { id } = useParams();
  const { product, loading, error, notFound } = useProduct(id);
  const { products } = useProducts();
  const { cart, addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [activeImg, setActiveImg] = useState(0);
  /** Set when the picked colourway has its own photo. */
  const [colorImage, setColorImage] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  // Colour and size come from the product record. A product with no colours or
  // no sizes shows neither row, instead of inventing three swatches.
  const colors = product?.colors ?? [];
  const sizes = product?.sizes ?? [];
  // The shopper's pick is the only thing stored; the default is derived from
  // the record, so the first colour reads as chosen the moment the product
  // arrives instead of a render later.
  const [pickedColor, setPickedColor] = useState<string | null>(null);
  const [pickedSize, setPickedSize] = useState<string | null>(null);
  const selectedColor = pickedColor ?? colors[0]?.name ?? null;
  const selectedSize = pickedSize ?? sizes[0] ?? null;
  const [addMessage, setAddMessage] = useState("");
  const [addMessageTone, setAddMessageTone] = useState<"ok" | "error">("ok");
  const [shareMessage, setShareMessage] = useState("");
  const messageTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      window.clearTimeout(messageTimer.current);
    };
  }, []);

  useEffect(() => {
    setPickedColor(null);
    setPickedSize(null);
    setColorImage(null);
    setActiveImg(0);
  }, [product?.id]);

  if (loading) {
    return (
      <div className="px-6 py-20">
        <p className="text-lg">Loading product…</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="px-6 py-20 max-w-[600px] mx-auto">
        <h1 className="text-2xl font-bold m-0">Product not found</h1>
        <p className="text-muted mt-3">
          {notFound || !error
            ? "There is no product with this id. It may have been removed."
            : "We could not load this product. Check your connection and try again."}
        </p>
        <Link
          to="/shop"
          className="inline-block mt-4 bg-ink rounded-[10px] text-cream px-4 py-2 font-bold no-underline"
        >
          Browse all products
        </Link>
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;
  const onSale =
    product.compareAtPrice !== null && product.compareAtPrice > product.price;
  const categoryLabel =
    categories.find((category) => category.id === product.category)?.label ??
    product.category;
  const images = product.images.length > 0 ? product.images : [product.image];
  // The credit belongs to the picture on screen, so an uploaded picture with
  // no credit of its own shows no credit line at all.
  const shownImage = colorImage ?? images[activeImg] ?? images[0] ?? product.image;
  const metaFor = (url: string) =>
    (product.imageMeta ?? []).find((entry) => entry.url === url);
  const legacyCredits = product.imageCredits ?? [];
  const shownCredit =
    metaFor(shownImage)?.credit ??
    legacyCredits.find((credit) => credit.image === shownImage) ??
    legacyCredits.filter((credit) => !credit.image)[activeImg];
  const relatedProducts = pickRelatedProducts(product, products, RELATED_LIMIT);
  const filledStars = Math.round(product.rating);

  function changeQuantity(next: number) {
    if (!product) {
      return;
    }

    setQuantity(Math.min(Math.max(1, next), Math.max(1, product.stock)));
  }

  function showAddMessage(message: string, tone: "ok" | "error" = "ok") {
    setAddMessageTone(tone);
    setAddMessage(message);
    window.clearTimeout(messageTimer.current);
    messageTimer.current = window.setTimeout(() => setAddMessage(""), 5000);
  }

  async function handleAddToCart() {
    if (!product || outOfStock) {
      return;
    }

    const inCart =
      cart.find((item) => item.productId === product.id)?.quantity ?? 0;
    const wanted = inCart + quantity;
    let available = product.stock;

    try {
      // Ask the server how many are actually left right now, so the refusal
      // happens at the click instead of at payment.
      const result = await cartApi.validate({
        items: [{ productId: product.id, quantity: wanted }],
      });
      const line = result.lines[0];

      if (line) {
        available = line.available;

        if (!line.ok) {
          showAddMessage(
            line.available === 0
              ? "Out of stock"
              : `Only ${line.available} left${
                  inCart > 0 ? `, and ${inCart} is already in your cart` : ""
                }`,
            "error"
          );
          return;
        }
      }
    } catch {
      // The check can fail offline; the stock this page loaded with still
      // stops an obvious over-order, and the server refuses at submit.
      if (wanted > available) {
        showAddMessage(`Only ${available} left`, "error");
        return;
      }
    }

    addToCart(product, quantity);
    showAddMessage(
      quantity === 1 ? "Added to your cart" : `Added ${quantity} to your cart`
    );
  }

  async function handleShare() {
    const url = window.location.href;

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: product?.name, url });
        setShareMessage("Shared");
        return;
      } catch (caught) {
        // Closing the share sheet is not an error worth reporting.
        if (caught instanceof DOMException && caught.name === "AbortError") {
          return;
        }
      }
    }

    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
        setShareMessage("Link copied");
        return;
      } catch {
        // Clipboard access can be refused; show the link instead.
      }
    }

    setShareMessage(`Copy this link: ${url}`);
  }

  return (
    <div className="w-full">
      {/* breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex gap-2 mx-6 my-6 text-sm font-bold"
      >
        <Link to="/" className="text-ink no-underline hover:text-muted">
          Home
        </Link>
        <span>/</span>
        <Link
          to={`/shop?category=${product.category}`}
          className="text-ink no-underline hover:text-muted"
        >
          {categoryLabel}
        </Link>
        <span>/</span>
        <span className="text-ink">{product.name}</span>
      </nav>

      {/* product detail */}
      <div className="mx-auto flex w-full max-w-[76rem] flex-col items-start justify-center gap-8 px-6 lg:flex-row lg:gap-12 xl:gap-16">
        {/* images */}
        <div className="w-full lg:max-w-[500px] lg:flex-1">
          <div className="overflow-hidden">
            <div
              className="flex"
              style={{
                transform: `translateX(-${activeImg * 100}%)`,
                transition: "all 0.5s ease",
              }}
            >
              {(colorImage ? [colorImage] : images).map((img, index) => (
                <img
                  key={`${img}-${index}`}
                  src={imageUrl(img, "medium")}
                  alt={
                    colorImage
                      ? `${product.name} in ${selectedColor}`
                      : metaFor(img)?.alt ?? `${product.name}, picture ${index + 1}`
                  }
                  className="min-w-full object-cover"
                />
              ))}
            </div>
          </div>
          {images.length > 1 ? (
            <div className="flex justify-evenly mt-2">
              {images.map((img, index) => (
                <button
                  key={`${img}-${index}`}
                  onClick={() => {
                    setColorImage(null);
                    setActiveImg(index);
                  }}
                  aria-label={`Show image ${index + 1} of ${images.length}`}
                  aria-pressed={index === activeImg}
                  className="cursor-pointer bg-transparent border-0 p-0 hover:opacity-70 transition-opacity"
                >
                  <img
                    src={imageUrl(img, "small")}
                    alt=""
                    className={`h-[100px] md:h-[130px] object-cover ${index === activeImg ? "opacity-100" : "opacity-60"}`}
                  />
                </button>
              ))}
            </div>
          ) : null}
          {shownCredit ? (
            <p className="mt-3 text-center text-[0.7rem] uppercase tracking-[0.14em] text-ink/50">
              Photo by{" "}
              <a
                href={shownCredit.url}
                target="_blank"
                rel="noreferrer"
                className="text-ink/70 no-underline hover:text-ink"
              >
                {shownCredit.name}
              </a>
            </p>
          ) : null}
        </div>

        {/* info */}
        <div className="w-full min-w-0 max-w-[600px] lg:flex-1 lg:max-w-none">
          <h1 className="text-3xl md:text-[3rem] capitalize font-bold relative text-ink mb-4">
            {product.name}
            <span className="block h-1 w-20 bg-ink mt-1" />
          </h1>

          <p className="m-0 mb-2 text-sm">
            <Link
              to={`/shop?brand=${encodeURIComponent(product.brand)}`}
              className="text-ink no-underline font-bold"
            >
              {product.brand}
            </Link>
          </p>

          <div className="flex items-center gap-1 mb-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star
                key={index}
                size={18}
                className={
                  index < filledStars
                    ? "fill-gold text-gold"
                    : "text-muted"
                }
              />
            ))}
            <span className="ml-2 text-sm font-bold text-muted">
              {product.rating.toFixed(1)} out of 5 · {product.ratingCount} ratings
            </span>
          </div>

          <span
            className={`inline-block font-bold px-3 py-0.5 mb-3 ${
              outOfStock
                ? "text-sale bg-sale/10"
                : "text-success bg-success/10"
            }`}
          >
            {outOfStock ? "out of stock" : `${product.stock} in stock`}
          </span>

          <div className="flex items-baseline gap-3">
            <h3 className="font-bold text-2xl my-2 m-0">${product.price}</h3>
            {onSale ? (
              <>
                <s className="text-muted">${product.compareAtPrice}</s>
                <span className="bg-sale text-cream text-sm px-2 py-0.5">
                  sale
                </span>
              </>
            ) : null}
          </div>

          {/* colour: only for products that really come in more than one */}
          {colors.length > 0 ? (
            <div className="mb-4 mt-4">
              <h4 className="mb-2 font-bold">
                Colour
                <span className="ml-2 text-sm font-normal text-muted">
                  {selectedColor}
                </span>
              </h4>
              <div className="flex flex-wrap gap-3">
                {colors.map((color) => (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => {
                      setPickedColor(color.name);
                      // A colourway with its own photo shows it; one without
                      // keeps the product's picture rather than a wrong one.
                      if (color.image) {
                        setActiveImg(0);
                        setColorImage(color.image);
                      } else {
                        setColorImage(null);
                      }
                    }}
                    aria-label={`Colour ${color.name}`}
                    aria-pressed={selectedColor === color.name}
                    title={color.name}
                    style={{ backgroundColor: color.hex }}
                    className={`h-8 w-8 cursor-pointer rounded-full border-2 ${
                      selectedColor === color.name
                        ? "border-ink ring-2 ring-ink/30 ring-offset-2 ring-offset-card"
                        : "border-line"
                    }`}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {/* size: only for products that really come in sizes */}
          {sizes.length > 0 ? (
            <div className="mb-6 mt-6">
              <h4 className="mb-2 font-bold">Size</h4>
              <div className="flex flex-wrap gap-2">
                {sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setPickedSize(size)}
                    aria-label={`Size ${size}`}
                    aria-pressed={selectedSize === size}
                    className={`min-w-10 cursor-pointer border px-3 py-1.5 text-sm font-bold ${
                      selectedSize === size
                        ? "border-ink bg-ink text-cream"
                        : "border-line bg-transparent text-ink hover:border-ink"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* quantity */}
          <div className="flex items-center">
            <button
              onClick={() => changeQuantity(quantity - 1)}
              disabled={outOfStock || quantity <= 1}
              aria-label="Decrease quantity"
              className="bg-ink text-cream text-xl font-bold px-2.5 py-2 rounded-md border-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              -
            </button>
            <span aria-live="polite" className="text-xl font-bold mx-6">
              {quantity}
            </span>
            <button
              onClick={() => changeQuantity(quantity + 1)}
              disabled={outOfStock || quantity >= product.stock}
              aria-label="Increase quantity"
              className="bg-ink text-cream text-xl font-bold px-2.5 py-2 rounded-md border-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              +
            </button>
          </div>

          {/* buttons */}
          <div className="flex items-center mt-8 gap-4 flex-wrap">
            <button
              onClick={handleAddToCart}
              disabled={outOfStock}
              className="flex items-center bg-ink border-none rounded-[35px] text-cream text-[15px] px-6 py-2.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingCart size={18} className="mr-2" />
              add to cart
            </button>
            <p
              aria-live="polite"
              className={`m-0 font-bold ${
                addMessageTone === "error" ? "text-sale" : "text-success"
              }`}
            >
              {addMessage}
            </p>
          </div>

          {/* wishlist / share */}
          <div className="flex gap-6 mt-8">
            <button
              onClick={() => toggleWishlist(product.id)}
              aria-pressed={wishlisted}
              className="flex items-center gap-1.5 bg-transparent border-none cursor-pointer font-bold"
            >
              {wishlisted ? (
                <Heart size={22} fill="black" />
              ) : (
                <Heart size={22} />
              )}
              WISHLIST
            </button>
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 bg-transparent border-none cursor-pointer font-bold"
            >
              <Share2 size={22} />
              SHARE
            </button>
            <p aria-live="polite" className="m-0 text-muted self-center">
              {shareMessage}
            </p>
          </div>

          {/* details accordion */}
          <div className="mt-6">
            <details className="mb-8">
              <summary className="font-bold text-2xl relative list-none cursor-pointer marker:hidden">
                information
              </summary>
              <div className="accordion-body mt-4">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 m-0 text-sm">
                  <dt className="font-bold">Brand</dt>
                  <dd className="m-0">{product.brand}</dd>
                  <dt className="font-bold">Category</dt>
                  <dd className="m-0">{categoryLabel}</dd>
                  <dt className="font-bold">Product code</dt>
                  <dd className="m-0">
                    EST-{String(product.id).padStart(4, "0")}
                  </dd>
                  <dt className="font-bold">Availability</dt>
                  <dd className="m-0">
                    {outOfStock ? "Out of stock" : `${product.stock} in stock`}
                  </dd>
                  <dt className="font-bold">Rating</dt>
                  <dd className="m-0">
                    {product.rating.toFixed(1)} out of 5 ({product.ratingCount}{" "}
                    ratings)
                  </dd>
                </dl>
              </div>
            </details>

            <details className="mb-8">
              <summary className="font-bold text-2xl relative list-none cursor-pointer marker:hidden">
                description
              </summary>
              <div className="accordion-body mt-4">
                <p className="max-w-[575px]">{product.description}</p>
              </div>
            </details>

            <details className="mb-8">
              <summary className="font-bold text-2xl relative list-none cursor-pointer marker:hidden">
                reviews
              </summary>
              <div className="accordion-body mt-4">
                <div className="flex items-center gap-5">
                  <p className="font-bold text-3xl m-0">
                    {product.rating.toFixed(1)}
                  </p>
                  <p className="font-bold m-0">
                    {product.ratingCount} ratings · {product.rating.toFixed(1)} out
                    of 5
                  </p>
                </div>
                <p className="max-w-[575px] mt-4">
                  Written reviews are not collected on this site yet. The rating
                  shown here is the one recorded for this product.
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>

      {/* related products */}
      {relatedProducts.length > 0 ? (
        <section className="mt-12">
          <h2 className="text-center text-2xl font-bold mb-6">
            Products related to this item
          </h2>
          <div className="flex flex-wrap justify-center gap-4 px-6">
            {relatedProducts.map((related) => (
              <ProductCard key={related.id} product={related} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default ProductPage;
