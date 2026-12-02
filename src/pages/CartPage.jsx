import { Link } from "react-router-dom";
import { Trash2, ArrowRight } from "lucide-react";
import { useCart } from "../context/CartContext";

function CartPage() {
  const { cart, increment, decrement, removeFromCart, totalPrice, totalProducts } =
    useCart();

  const discount = 0.2;
  const tax = 0.1;
  const orderTotal = totalPrice - totalPrice * discount + parseInt(totalPrice * tax);

  if (cart.length === 0) {
    return (
      <div className="px-6 py-6">
        <h1 className="text-2xl mb-4">Cart</h1>
        <div className="flex flex-col items-start gap-5">
          <h2 className="text-xl">Your cart is empty</h2>
          <p className="max-w-[400px]">
            Once you add something to your bag, it will appear here. Ready to
            get started?
          </p>
          <Link
            to="/"
            className="bg-[#222] text-white text-xl border-2 border-white px-5 py-2.5 no-underline hover:no-underline hover:text-white flex items-center gap-2"
          >
            get started <ArrowRight size={18} />
          </Link>
          <img
            src="/img/payment-methods.JPG"
            alt="payment methods"
            className="w-full mix-blend-color-burn"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="px-6 py-6">
      <h1 className="text-2xl mb-4">Cart</h1>
      <div className="flex flex-col lg:flex-row-reverse gap-5">
        {/* payment summary */}
        <div className="bg-gradient-to-br from-[#e3e3e3] to-[#c5c5c5] text-[#222] min-w-[300px] h-auto lg:h-[400px] p-10 rounded-[25px] flex flex-col justify-between shrink-0">
          <div className="space-y-3 font-bold">
            <p>total Products: {totalProducts}</p>
            <p>total Price: ${totalPrice}</p>
            <p>discount: 20%</p>
            <p>taxes: 10%</p>
            <p>order Total: ${orderTotal}</p>
          </div>
          <Link
            to="/checkout"
            className="bg-[#ff5656] border-none font-bold py-2.5 px-5 rounded-[15px] text-black text-center no-underline hover:text-white mt-4 block"
          >
            check Out
          </Link>
        </div>

        {/* cart items */}
        <div className="flex-1 border border-gray-200">
          {cart.map((item) => (
            <div
              key={item.productId}
              className="flex justify-between items-center border-b border-gray-200"
            >
              <Link
                to={`/product/${item.productId}`}
                className="flex items-center p-8 text-black no-underline flex-1"
              >
                <img
                  src={item.product.image}
                  alt={item.product.name}
                  className="w-[100px]"
                />
                <div className="flex flex-col justify-between ml-5 h-[100px]">
                  <h3 className="text-lg m-0">{item.product.name}</h3>
                  <h5 className="font-normal text-gray-600">
                    quantity: {item.quantity}
                  </h5>
                  <h3 className="text-lg font-bold text-[#eeb90c]">
                    ${item.product.price}
                  </h3>
                </div>
              </Link>
              <button
                onClick={() => removeFromCart(item.productId)}
                className="border-none bg-transparent text-[#cf2f2f] cursor-pointer px-5"
              >
                <Trash2 size={25} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CartPage;