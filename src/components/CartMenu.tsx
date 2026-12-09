import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";

interface CartMenuProps {
  onClose: () => void;
}

function CartMenu({ onClose }: CartMenuProps) {
  const { cart, increment, decrement, removeFromCart } = useCart();

  return (
    <div
      className="absolute right-0 top-full z-[100000] bg-white min-w-[350px] max-w-[420px] border-2 border-[#353935] shadow-xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="min-h-[150px] max-h-[400px] overflow-y-auto">
        {cart.length === 0 && (
          <div className="p-8 text-center text-gray-500">Your cart is empty</div>
        )}
        {cart.map((item) => (
          <div
            key={item.productId}
            className="flex items-center justify-around border-t border-gray-200 py-3"
          >
            <img
              src={item.product.image}
              alt={item.product.name}
              className="w-[100px] h-[100px] object-cover mx-5"
            />
            <div className="flex flex-col mr-5">
              <span className="text-[15px] max-w-[100px]">
                {item.product.name}
              </span>
              <span className="mt-0 font-bold">${item.product.price}</span>
            </div>
            <div className="flex items-center">
              <button
                onClick={() => decrement(item.productId)}
                className="text-xl font-bold border-none rounded-[30%] text-black w-[40px] h-[50px] bg-transparent cursor-pointer"
              >
                -
              </button>
              <span className="text-xl font-bold mx-5">{item.quantity}</span>
              <button
                onClick={() => increment(item.productId)}
                className="text-xl font-bold border-none rounded-[30%] text-black w-[40px] h-[50px] bg-transparent cursor-pointer"
              >
                +
              </button>
            </div>
            <button
              onClick={() => removeFromCart(item.productId)}
              className="mx-5 border-none bg-transparent text-[#cf2f2f] cursor-pointer"
            >
              <Trash2 size={20} />
            </button>
          </div>
        ))}
      </div>

      {cart.length > 0 && (
        <div className="flex justify-between h-[45px]">
          <Link
            to="/cart"
            className="bg-green text-white w-1/2 border-none font-bold flex items-center justify-center no-underline hover:no-underline hover:text-white"
            onClick={onClose}
          >
            Check Out
          </Link>
          <button
            className="bg-[#000000ba] font-bold text-white w-1/2 border-none cursor-pointer"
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