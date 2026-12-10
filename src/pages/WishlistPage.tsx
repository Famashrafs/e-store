import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { imageUrl } from "../lib/imageUrl";

function WishlistPage() {
  const { products, count, loading, error, removeFromWishlist, refresh } =
    useWishlist();
  const { addToCart } = useCart();

  return (
    <div className="px-4 py-10 md:px-8 max-w-[1360px] mx-auto">
      <h1 className="text-2xl font-bold mb-2">Wishlist</h1>
      <p className="text-muted mb-6">
        {count === 1 ? "1 saved product" : `${count} saved products`}
      </p>

      {error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 border-2 border-sale bg-sale/10 p-4 mb-6"
        >
          <p className="font-bold text-sale">
            We could not load your wishlist. {error}
          </p>
          <button
            onClick={refresh}
            className="bg-ink border-none rounded-[10px] text-cream px-4 py-2 font-bold cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : null}

      {loading ? <p className="text-muted">Loading your wishlist…</p> : null}

      {!loading && !error && products.length === 0 ? (
        <div className="flex flex-col items-start gap-4 border border-line bg-sand p-8">
          <p className="text-lg">Your wishlist is empty</p>
          <Link
            to="/"
            className="bg-ink rounded-[10px] text-cream px-4 py-2 font-bold no-underline"
          >
            Browse products
          </Link>
        </div>
      ) : null}

      <ul className="flex flex-col gap-4 list-none m-0 p-0">
        {products.map((product) => (
          <li
            key={product.id}
            className="flex flex-col sm:flex-row items-start sm:items-center gap-4 border border-line bg-sand p-4 hover:border-ink transition-all duration-300"
          >
            <img
              src={imageUrl(product.image, "small")}
              alt={product.name}
              className="w-[110px] h-[110px] object-cover"
            />
            <div className="flex-1">
              <Link
                to={`/product/${product.id}`}
                className="text-ink font-bold no-underline"
              >
                {product.name}
              </Link>
              <p className="text-sm text-muted m-0">
                {product.rating} / 5 · {product.ratingCount} reviews
              </p>
              <p className="text-lg font-bold m-0">${product.price}</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => addToCart(product)}
                className="bg-ink border-none rounded-[35px] text-cream text-[15px] px-6 py-2.5 cursor-pointer"
              >
                Add to cart
              </button>
              <button
                onClick={() => removeFromWishlist(product.id)}
                title={`Remove ${product.name} from your wishlist`}
                className="flex items-center gap-1.5 bg-transparent border-none cursor-pointer text-sale font-bold"
              >
                <Trash2 size={18} />
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default WishlistPage;
