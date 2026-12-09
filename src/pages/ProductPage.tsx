import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Heart, ShoppingCart, Share2, Star } from "lucide-react";
import { useCart } from "../context/CartContext";
import { productById, products } from "../data/products";
import ProductCard from "../components/ProductCard";
import type { Product } from "../types";

const defaultImages = [
  "/img/product-review-4.jpg",
  "/img/product-review.jpg",
  "/img/product-review-2.jpg",
  "/img/product-review-3.jpg",
];

const fallbackProduct: Product = {
  id: -1,
  category: "best",
  name: "Product Name",
  price: 0,
  image: "/img/product-review-4.jpg",
  rating: 0,
  ratingCount: "",
};

function ProductPage() {
  const { id } = useParams();
  const product = productById(id ?? "") || fallbackProduct;
  const { addToCart } = useCart();

  const [activeImg, setActiveImg] = useState(0);
  const [quantity, setQuantity] = useState(0);
  const [selectedColor, setSelectedColor] = useState("red");
  const [selectedSize, setSelectedSize] = useState("40");
  const [wishlist, setWishlist] = useState(false);
  const [reviewStars, setReviewStars] = useState(0);

  const images = product.image
    ? [product.image, ...defaultImages.slice(1)]
    : defaultImages;

  const relatedProducts = products
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  return (
    <div className="w-full">
      {/* breadcrumb */}
      <nav className="flex gap-2 mx-6 my-6 text-sm font-bold">
        <Link to="/" className="text-[#222] no-underline hover:text-gray-400">
          Home
        </Link>
        <span>/</span>
        <span className="text-[#222]">{product.name}</span>
      </nav>

      {/* product detail */}
      <div className="flex flex-col lg:flex-row items-start justify-center gap-8 px-6">
        {/* images */}
        <div className="w-full lg:max-w-[400px]">
          <div className="overflow-hidden">
            <div className="flex" style={{ transform: `translateX(-${activeImg * 100}%)`, transition: "all 0.5s ease" }}>
              {images.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt={product.name}
                  className="min-w-full object-cover"
                />
              ))}
            </div>
          </div>
          <div className="flex justify-evenly mt-2">
            {images.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImg(i)}
                className="cursor-pointer bg-transparent border-0 p-0 hover:opacity-70 transition-opacity"
              >
                <img
                  src={img}
                  alt={`thumb-${i}`}
                  className={`h-[100px] md:h-[130px] object-cover ${i === activeImg ? "opacity-100" : "opacity-60"}`}
                />
              </button>
            ))}
          </div>
        </div>

        {/* info */}
        <div className="flex-1 max-w-[600px]">
          <h1 className="text-3xl md:text-[3rem] capitalize font-bold relative text-[#12263a] mb-4">
            {product.name}
            <span className="block h-1 w-20 bg-[#12263a] mt-1" />
          </h1>
          <div className="flex items-center gap-1 mb-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} size={18} className="fill-[#ff9c1a] text-[#ff9c1a]" />
            ))}
            <span className="ml-2 text-sm font-bold text-gray-600">{product.ratingCount}</span>
          </div>
          <span className="inline-block text-[#1c8b48] bg-[#b8ffd4cf] font-bold px-3 py-0.5 mb-3">
            in stock
          </span>
          <h3 className="font-bold text-2xl my-2">${product.price}</h3>

          {/* color */}
          <div className="mb-4">
            <h4 className="font-bold mb-2">Color</h4>
            <div className="flex gap-3">
              {[
                { id: "red", bg: "bg-[#f93c3c]" },
                { id: "blue", bg: "bg-[#45a0ff]" },
                { id: "lightgreen", bg: "bg-[#1dd1a1]" },
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedColor(c.id)}
                  className={`w-8 h-8 rounded-full border-2 cursor-pointer ${c.bg} ${
                    selectedColor === c.id ? "border-white outline outline-2 outline-gray-400" : "border-transparent"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* size */}
          <div className="mb-6 pt-6">
            <h4 className="font-bold mb-2">Size</h4>
            <div className="flex gap-3">
              {["40", "41", "42", "43"].map((s) => (
                <button
                  key={s}
                  onClick={() => setSelectedSize(s)}
                  className={`w-8 h-8 rounded-full text-sm font-bold cursor-pointer border-none ${
                    selectedSize === s
                      ? "bg-black text-white"
                      : "bg-transparent text-black"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* quantity */}
          <div className="flex items-center">
            <button
              onClick={() => setQuantity((q) => Math.max(0, q - 1))}
              className="bg-[#222] text-white text-xl font-bold px-2.5 py-2 rounded-md border-none cursor-pointer"
            >
              -
            </button>
            <span className="text-xl font-bold mx-6">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => q + 1)}
              className="bg-[#222] text-white text-xl font-bold px-2.5 py-2 rounded-md border-none cursor-pointer"
            >
              +
            </button>
          </div>

          {/* buttons */}
          <div className="flex items-center mt-8 gap-4 flex-wrap">
            <button
              onClick={() => addToCart(product)}
              className="flex items-center bg-[#2d94ff] border-none rounded-[35px] text-white text-[15px] px-6 py-2.5 cursor-pointer"
            >
              <ShoppingCart size={18} className="mr-2" />
              add to cart
            </button>
            <button className="flex items-center bg-[#f55047] border-none rounded-[35px] text-white text-[15px] px-6 py-2.5 cursor-pointer">
              Compare
            </button>
          </div>

          {/* wishlist / share */}
          <div className="flex gap-6 mt-8">
            <button
              onClick={() => setWishlist((w) => !w)}
              className="flex items-center gap-1.5 bg-transparent border-none cursor-pointer font-bold"
            >
              {wishlist ? (
                <Heart size={22} fill="black" />
              ) : (
                <Heart size={22} />
              )}
              WISHLIST
            </button>
            <div className="flex items-center gap-1.5">
              <Share2 size={22} />
              <span className="font-bold">SHARE</span>
            </div>
          </div>

          {/* details accordion */}
          <div className="mt-6">
            <details className="mb-8">
              <summary className="font-bold text-2xl relative list-none cursor-pointer marker:hidden">
                information
              </summary>
              <div className="accordion-body mt-4">
                <ul className="flex flex-col list-none m-0 p-0">
                  <li>brand new product</li>
                  <li>brand new product</li>
                  <li>brand new product</li>
                </ul>
              </div>
            </details>

            <details className="mb-8">
              <summary className="font-bold text-2xl relative list-none cursor-pointer marker:hidden">
                description
              </summary>
              <div className="accordion-body mt-4">
                <p className="max-w-[575px]">
                  Lorem ipsum dolor sit amet consectetur adipisicing elit. Sunt
                  rerum alias praesentium culpa excepturi nesciunt, iure
                  perferendis quia odio cumque itaque ipsam necessitatibus, rem
                  provident ea. Aliquam vero dignissimos eveniet.
                </p>
              </div>
            </details>

            <details className="mb-8">
              <summary className="font-bold text-2xl relative list-none cursor-pointer marker:hidden">
                REVIEWS
              </summary>
              <div className="accordion-body mt-4">
                <div className="mb-8">
                  <h2 className="text-gray-500 text-xl mb-3">Customers Reviews</h2>
                  <div className="flex items-center gap-5">
                    <h1 className="font-bold text-3xl">4.9</h1>
                    <p className="font-bold m-0">2,261 Reviews</p>
                  </div>
                  <button className="bg-[#12263a] text-white border-none px-28 py-2 rounded-[20px] mt-3 cursor-pointer">
                    Write review
                  </button>
                </div>

                {[
                  { name: "Review By Joao Cancelo", date: "On 7/9/22" },
                  { name: "Review By Michael Jordan", date: "On 7/9/22" },
                  { name: "Review By Sarah Luka", date: "On 7/9/22" },
                ].map((review, i) => (
                  <div key={i} className="my-12">
                    <p className="font-semibold m-0">{review.name}</p>
                    <p className="text-gray-400 text-xs">{review.date}</p>
                    <div className="flex gap-0.5 my-2">
                      {Array.from({ length: 5 }).map((_, j) => (
                        <Star
                          key={j}
                          size={14}
                          className="fill-[#ff9c1a] text-[#ff9c1a]"
                        />
                      ))}
                    </div>
                    <p className="font-semibold max-w-[400px]">
                      Lorem ipsum dolor sit, amet consectetur adipisicing elit.
                      At nemo temporibus ut a, illo, similique quaerat est quod
                      nam
                    </p>
                  </div>
                ))}

                {/* write a review */}
                <div className="mt-10">
                  <h2 className="text-2xl font-bold my-4">Write a review</h2>
                  <div className="flex items-center gap-3 mb-4">
                    <span>How was your experience?</span>
                    <div className="flex gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={22}
                          onClick={() => setReviewStars(i + 1)}
                          className={`cursor-pointer ${
                            i < reviewStars
                              ? "fill-[#ff9c1a] text-[#ff9c1a]"
                              : "text-gray-300"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <form className="flex flex-col items-start gap-3">
                    <div className="flex flex-col gap-1 w-full max-w-[400px]">
                      <label>Name</label>
                      <input type="text" className="border border-gray-400 rounded-md p-2" />
                    </div>
                    <div className="flex flex-col gap-1 w-full max-w-[400px]">
                      <label>Summary</label>
                      <input type="text" className="border border-gray-400 rounded-md p-2" />
                    </div>
                    <div className="flex flex-col gap-1 w-full max-w-[400px]">
                      <label>Review</label>
                      <textarea rows={5} className="border border-gray-400 rounded-md p-2 mb-5" />
                    </div>
                    <input
                      type="submit"
                      value="submit review"
                      className="bg-[#dd4848] text-white border-none rounded-[20px] px-6 py-2.5 font-bold cursor-pointer"
                      onClick={(e) => e.preventDefault()}
                    />
                  </form>
                </div>
              </div>
            </details>
          </div>
        </div>
      </div>

      {/* related products */}
      <section className="mt-12">
        <h2 className="text-center text-2xl font-bold mb-6">
          Products related to this item
        </h2>
        <div className="flex flex-wrap justify-center gap-4 px-6">
          {relatedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}

export default ProductPage;