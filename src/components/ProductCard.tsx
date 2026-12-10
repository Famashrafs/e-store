import { Link } from "react-router-dom";
import { Heart, ShoppingCart } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import type { Product } from "../types";
import { imageUrl } from "../lib/imageUrl";

interface ProductCardProps {
  product: Product;
}

function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;
  const onSale =
    product.compareAtPrice !== null && product.compareAtPrice > product.price;

  return (
    <div className="group relative mx-auto flex w-full max-w-[280px] flex-col items-start border border-line bg-card p-0 transition-colors duration-300 hover:border-ink">
      {/* wishlist */}
      <button
        className={`absolute top-5 right-2.5 z-10 cursor-pointer rounded border-none bg-cream/80 p-1 backdrop-blur-sm transition-colors hover:text-gold ${wishlisted ? "text-ink" : "text-ink/70"}`}
        onClick={() => toggleWishlist(product.id)}
        aria-pressed={wishlisted}
        aria-label={wishlisted ? "added to favorite" : "add to favorite"}
        data-tooltip={wishlisted ? "added to favorite" : "add to favorite"}
        title={wishlisted ? "added to favorite" : "add to favorite"}
      >
        {wishlisted ? <Heart size={20} fill="black" /> : <Heart size={20} />}
      </button>

      {/* add to cart button */}
      {!outOfStock ? (
        <button
          onClick={() => addToCart(product)}
          className="absolute bottom-16 right-0 hidden cursor-pointer items-center gap-1.5 border border-line bg-cream/95 px-3 py-2.5 group-hover:flex group-focus-within:flex"
        >
          <ShoppingCart size={16} />
          <span className="text-sm font-bold uppercase tracking-[0.12em] text-ink">
            add to cart
          </span>
        </button>
      ) : null}

      <Link to={`/product/${product.id}`} className="text-ink no-underline w-full">
        <div className="relative">
          <img
            src={imageUrl(product.image, "small")}
            alt={product.name}
            className="w-full h-[350px] object-cover"
          />
          <p className="absolute bottom-0 left-0 flex items-center gap-2 bg-ink/85 px-2 py-0.5 text-[16px] text-cream">
            {onSale ? (
              <s className="opacity-80">${product.compareAtPrice}</s>
            ) : null}
            <span>${product.price}</span>
          </p>
          {outOfStock ? (
            <p className="absolute top-5 left-0 m-0 bg-night px-2 py-0.5 text-sm text-on-night">
              out of stock
            </p>
          ) : null}
          {onSale ? (
            <p className="absolute bottom-16 left-0 m-0 bg-sale px-2 py-0.5 text-sm text-cream">
              sale
            </p>
          ) : null}
        </div>
        <div className="flex flex-col items-start p-0.5">
          {/* rating */}
          <div className="flex items-center gap-0.5 my-1">
            {Array.from({ length: 5 }).map((_, index) => (
              <span
                key={index}
                className={`text-[14px] ${
                  index < Math.round(product.rating)
                    ? "text-gold"
                    : "text-faint"
                }`}
              >
                ★
              </span>
            ))}
            <span className="ml-1 text-xs text-muted">
              {product.rating.toFixed(1)}
            </span>
            <span className="ml-1 text-xs text-muted">
              {product.ratingCount}
            </span>
          </div>
          <h5 className="m-0 px-1 text-base font-normal text-ink">{product.name}</h5>
          {product.brand ? (
            <span className="px-1 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted">
              {product.brand}
            </span>
          ) : null}
        </div>
      </Link>
    </div>
  );
}

export default ProductCard;
