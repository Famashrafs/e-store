import { Link } from "react-router-dom";
import { Heart, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { useCart } from "../context/CartContext";
import type { Product } from "../types";

interface ProductCardProps {
  product: Product;
}

function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const [wishlist, setWishlist] = useState(false);

  return (
    <div className="relative flex flex-col items-start border-2 border-transparent bg-[hsl(0deg_0%_94.9%)] mx-0 my-4 p-0 hover:border-gray-400 transition-all duration-500 group w-full max-w-[280px]">
      {/* wishlist */}
      <button
        className={`absolute top-5 right-2.5 z-10 p-1 rounded bg-[#fffcfc57] cursor-pointer border-none ${wishlist ? "text-black" : "text-[#000000db]"}`}
        onClick={() => setWishlist((w) => !w)}
        data-tooltip={wishlist ? "added to favorite" : "add to favorite"}
        title={wishlist ? "added to favorite" : "add to favorite"}
      >
        {wishlist ? <Heart size={20} fill="black" /> : <Heart size={20} />}
      </button>

      {/* add to cart button */}
      <button
        onClick={() => addToCart(product)}
        className="hidden group-hover:flex items-center bg-[#ffffff49] py-2.5 px-3 absolute bottom-16 right-0 transition-all duration-500 border-none cursor-pointer"
      >
        <ShoppingCart size={16} />
        <span className="ml-1.5 text-black text-sm">add to cart</span>
      </button>

      <Link to={`/product/${product.id}`} className="text-black no-underline w-full">
        <div className="relative">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-[350px] object-cover"
          />
          <p className="text-[16px] px-2 py-0.5 bg-[#ababab85] text-white absolute bottom-0 left-0">
            ${product.price}
          </p>
        </div>
        <div className="flex flex-col items-start p-0.5">
          {/* rating */}
          <div className="flex items-center gap-0.5 my-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <span
                key={i}
                className="text-[14px] text-[#ff9c1a]"
              >
                ★
              </span>
            ))}
            <span className="text-xs text-gray-500 ml-1">
              {product.ratingCount}
            </span>
          </div>
          <h5 className="text-base font-normal m-0 px-1">{product.name}</h5>
        </div>
      </Link>
    </div>
  );
}

export default ProductCard;