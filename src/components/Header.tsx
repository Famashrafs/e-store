import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  ChevronDown,
  User,
  Heart,
  ShoppingCart,
  Menu,
  X,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import CartMenu from "./CartMenu";

const womenCategory: Record<string, string[]> = {
  "women clothing": [
    "dresses",
    "top & tees",
    "jackets & coats",
    "pants & capris",
    "sweaters",
    "costumes",
    "hoodies & sweatshirts",
    "pajamas & robes",
    "shorts",
    "swimwear",
  ],
  jewelry: [
    "accessories",
    "bags & purses",
    "necklaces",
    "rings",
    "earring",
    "bracelets",
    "body jewelry",
  ],
  beauty: [
    "bath accessoris",
    "makeup & cosmetics",
    "skin care",
    "hair care",
    "essenital oils",
    "fragrances",
    "soaps & bath bombs",
    "face masks & covering",
    "spa kits & gifts",
  ],
};

const topBrandsA = ["nike", "hermes", "zalando", "zara", "cartier", "hurley"];
const topBrandsB = [
  "louis vuitton",
  "gucci",
  "tiffany & co.",
  "h&m",
  "chanel",
  "view all brands",
];

function Header() {
  const { totalProducts, totalPrice } = useCart();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      {/* top bar */}
      <div className="bg-[#000000db] text-xs text-gray-400 flex flex-col md:flex-row justify-between items-center px-4 md:px-28 py-2 gap-1">
        <ul className="flex list-none m-0 p-0">
          <li>
            <a href="#" className="px-2 hover:text-white no-underline text-gray-400">
              Blog
            </a>
          </li>
          <li>
            <a href="#" className="px-2 hover:text-white no-underline text-gray-400">
              Featured Products
            </a>
          </li>
          <li>
            <a href="#" className="px-2 hover:text-white no-underline text-gray-400">
              Wishlist
            </a>
          </li>
        </ul>
        <ul className="flex list-none m-0 p-0">
          <li>
            <a href="#" className="px-2 hover:text-white no-underline text-gray-400">
              My Account
            </a>
          </li>
          <li>
            <a href="#" className="px-2 hover:text-white no-underline text-gray-400">
              Order Tracking
            </a>
          </li>
          <li className="group relative">
            <a href="#" className="px-2 hover:text-white no-underline text-gray-400 flex items-center gap-1">
              USD <ChevronDown size={10} />
            </a>
            <ul className="hidden group-hover:flex flex-col absolute left-0 top-6 bg-[#222] z-50">
              {["USD", "EURO", "GBP", "INR"].map((c) => (
                <li key={c}>
                  <a
                    href="#"
                    className={`block text-center px-3 py-1 ${c === "USD" ? "bg-[#676464]" : ""}`}
                  >
                    {c}
                  </a>
                </li>
              ))}
            </ul>
          </li>
          <li className="group relative">
            <a href="#" className="px-2 hover:text-white no-underline text-gray-400 flex items-center gap-1">
              English <ChevronDown size={10} />
            </a>
            <ul className="hidden group-hover:flex flex-col absolute left-0 top-6 bg-[#222] z-50">
              {["English", "Arabic", "German", "Spanish"].map((c) => (
                <li key={c}>
                  <a
                    href="#"
                    className={`block text-center px-3 py-1 ${c === "English" ? "bg-[#676464]" : ""}`}
                  >
                    {c}
                  </a>
                </li>
              ))}
            </ul>
          </li>
        </ul>
      </div>

      {/* bottom header */}
      <div className="container mx-auto flex items-center justify-evenly border-b border-gray-200 relative">
        <Link to="/">
          <img src="/img/logo.png" alt="logo" className="w-[100px] h-[60px]" />
        </Link>

        {/* main nav */}
        <nav className="hidden lg:flex items-center h-[60px]">
          <ul className="flex flex-row justify-between">
            <li className="relative mx-2 my-7 font-bold cursor-pointer group">
              <Link to="/" className="text-[#212529] no-underline">
                home
              </Link>
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-navy group-hover:w-full transition-all duration-500" />
            </li>
            <li className="mx-2 my-7 font-bold cursor-pointer relative">
              shop
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-navy transition-all duration-500 hover:w-full" />
            </li>
            <li className="mx-2 my-7 font-bold cursor-pointer relative group">
              <div className="flex items-center gap-1">
                women
                <ChevronDown size={13} />
              </div>
              {/* dropdown */}
              <div className="hidden group-hover:block absolute right-[-745px] top-full z-[1000] bg-white border border-gray-100 shadow-lg">
                <div className="flex bg-white mt-5 p-2.5">
                  <ul className="menu--list flex list-none m-0 p-2.5 gap-8">
                    {Object.entries(womenCategory).map(([title, items]) => (
                      <div key={title} className="flex flex-col text-left mx-0 ml-12 first:ml-0">
                        <h6 className="uppercase font-bold mb-2">{title}</h6>
                        <ul className="list-none flex flex-col m-0 p-0">
                          {items.map((item) => (
                            <li
                              key={item}
                              className="capitalize font-medium my-0 mr-5 w-[170px] hover:text-gray-500 cursor-pointer"
                            >
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    <div className="flex flex-col ml-12">
                      <h6 className="uppercase font-bold mb-2">top brands</h6>
                      <div className="flex gap-8">
                        <ul className="list-none m-0 p-0">
                          {topBrandsA.map((b) => (
                            <li key={b} className="capitalize font-medium my-0 mr-5 w-[170px] hover:text-gray-500 cursor-pointer">
                              {b}
                            </li>
                          ))}
                        </ul>
                        <ul className="list-none m-0 p-0">
                          {topBrandsB.map((b) => (
                            <li key={b} className="capitalize font-medium my-0 mr-5 w-[170px] hover:text-gray-500 cursor-pointer">
                              {b}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </ul>
                  <div className="relative overflow-hidden top-[18px] w-[223px] shrink-0">
                    <img
                      src="/img/mostWanted.jpg"
                      alt="most Wanted"
                      className="w-[223px] hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute top-[38%] left-[10%] text-center">
                      <h4 className="text-navy font-bold mb-5">Most Wanted!</h4>
                      <a
                        href="#"
                        className="text-white bg-[#000000db] px-4 py-3 rounded-[20px] no-underline block w-max"
                      >
                        Order Now
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </li>
            <li className="mx-2 my-7 font-bold cursor-pointer">men</li>
            <li className="mx-2 my-7 font-bold cursor-pointer">sports</li>
          </ul>
        </nav>

        {/* search */}
        <div className="flex items-center justify-center px-2.5 pt-2.5">
          <input
            type="text"
            placeholder="type to search"
            className="bg-white border-none rounded-[10px] w-[200px] max-md:w-[150px] px-4 py-1 focus:outline-none"
          />
          <Search size={20} className="-ml-8" />
        </div>

        {/* cart icons */}
        <div className="flex items-center">
          <Link to="/login" className="text-[#000000db]">
            <User size={22} className="ml-8 max-lg:ml-3 cursor-pointer" />
          </Link>
          <Heart size={22} className="ml-8 max-lg:ml-3 cursor-pointer" />
          <div
            className="flex items-center relative cursor-pointer"
            onClick={() => setCartOpen((o) => !o)}
          >
            <ShoppingCart
              size={24}
              className="ml-8 max-lg:ml-3"
            />
            {totalProducts > 0 && (
              <span className="absolute -top-1 left-6 w-5 h-5 rounded-full bg-[#f13939] text-white text-center text-[13px] leading-[1.5]">
                {totalProducts}
              </span>
            )}
            <div className="ml-6 max-lg:hidden">
              <div className="text-[13px]">Total</div>
              <div className="text-[14px] font-bold">${totalPrice}</div>
            </div>
          </div>
        </div>

        <button
          className="lg:hidden cursor-pointer"
          onClick={() => setMobileMenu((m) => !m)}
        >
          {mobileMenu ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* mobile menu */}
      {mobileMenu && (
        <nav className="lg:hidden bg-white border-t">
          <ul className="flex flex-col text-center m-0 p-0">
            <li className="py-2.5 my-1 hover:bg-[#222] hover:text-white hover:pl-5 transition-all">
              <Link to="/" className="no-underline text-[#212529]">
                Home
              </Link>
            </li>
            <li className="py-2.5 my-1 hover:bg-[#222] hover:text-white hover:pl-5 transition-all">
              Shop
            </li>
            <li className="py-2.5 my-1 hover:bg-[#222] hover:text-white hover:pl-5 transition-all">
              Women
            </li>
            <li className="py-2.5 my-1 hover:bg-[#222] hover:text-white hover:pl-5 transition-all">
              Men
            </li>
            <li className="py-2.5 my-1 hover:bg-[#222] hover:text-white hover:pl-5 transition-all">
              Sports
            </li>
          </ul>
        </nav>
      )}

      {cartOpen && <CartMenu onClose={() => setCartOpen(false)} />}
    </header>
  );
}

export default Header;