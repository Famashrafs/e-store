import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { imageUrl } from "../lib/imageUrl";

interface CartMenuProps {
  onClose: () => void;
}

/**
 * The bag panel under the header. It has a fixed width and every row fits
 * inside it: the name truncates instead of pushing the row wider, so there is
 * never a horizontal scrollbar.
 */
function CartMenu({ onClose }: CartMenuProps) {
  const { cart, increment, decrement, removeFromCart } = useCart();

  return (
    <div
      className="absolute right-0 top-full z-[100000] w-[24rem] max-w-[92vw] border-2 border-ink bg-card shadow-xl"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="max-h-[24rem] min-h-[9rem] overflow-y-auto overflow-x-hidden">
        {cart.length === 0 && (
          <div className="p-8 text-center text-muted">Your cart is empty</div>
        )}
        {cart.map((item) => (
          <div
            key={item.productId}
            className="flex items-center gap-3 border-t border-line px-3 py-3"
          >
            <img
              src={imageUrl(item.product.image, "small")}
              alt={item.product.name}
              className="h-[72px] w-[72px] shrink-0 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="m-0 truncate text-sm font-bold text-ink">
                {item.product.name}
              </p>
              <p className="m-0 text-sm text-muted">${item.product.price}</p>
              <div className="mt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => decrement(item.productId)}
                  aria-label={`Decrease quantity of ${item.product.name}`}
                  className="h-7 w-7 shrink-0 cursor-pointer border border-line bg-transparent text-base font-bold leading-none text-ink"
                >
                  -
                </button>
                <span className="min-w-4 text-center text-sm font-bold text-ink">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => increment(item.productId)}
                  aria-label={`Increase quantity of ${item.product.name}`}
                  className="h-7 w-7 shrink-0 cursor-pointer border border-line bg-transparent text-base font-bold leading-none text-ink"
                >
                  +
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => removeFromCart(item.productId)}
              aria-label={`Remove ${item.product.name}`}
              className="shrink-0 cursor-pointer border-none bg-transparent text-sale"
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </div>

      {cart.length > 0 && (
        <div className="flex h-11">
          <Link
            to="/cart"
            className="flex w-1/2 items-center justify-center border-none bg-ink text-[0.7rem] font-bold uppercase tracking-[0.16em] text-cream no-underline transition-colors hover:bg-gold hover:text-night hover:no-underline"
            onClick={onClose}
          >
            Check out
          </Link>
          <button
            type="button"
            className="w-1/2 cursor-pointer border-none bg-night text-[0.7rem] font-bold uppercase tracking-[0.16em] text-on-night transition-colors hover:bg-gold hover:text-night"
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

export default CartMenu;
