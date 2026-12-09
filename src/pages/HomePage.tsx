import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "../components/ProductCard";
import Reveal from "../components/Reveal";
import { categories, products } from "../data/products";
import type { CategoryId } from "../types";

/* ---------------- hero slider ---------------- */

function useCarousel(
  length: number,
  interval = 5000
): {
  current: number;
  setCurrent: Dispatch<SetStateAction<number>>;
} {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % length);
    }, interval);
    return () => clearInterval(timer);
  }, [length, interval]);
  return { current, setCurrent };
}

function HeroSlider() {
  const { current, setCurrent } = useCarousel(5);

  return (
    <div className="relative overflow-hidden select-none">
      {/* indicators */}
      <div className="absolute bottom-1 left-1/2 -translate-x-1/2 z-10 flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <span
            key={i}
            onClick={() => setCurrent(i)}
            className={`w-[45px] h-1.5 cursor-pointer ${
              current === i ? "bg-[#000000] opacity-100" : "bg-[#000000] opacity-30"
            }`}
          />
        ))}
      </div>

      {/* slides */}
      <div>
        {/* slide 1 */}
        {current === 0 && (
          <section className="relative flex justify-start items-center bg-[#ededed] min-h-[calc(100vh-114px)]">
            <div className="absolute top-0 right-0 bottom-0 bg-[#242424] w-[850px] max-w-[60%] max-lg:hidden [clip-path:polygon(80%_0,100%_0,100%_100%,0%_100%)]" />
            <div className="relative z-10 flex flex-col ml-9 md:ml-24 items-start">
              <h3 className="text-[22px] md:text-[40px] m-0">Big Sale up to 40% off</h3>
              <h2 className="font-bebas text-[38px] md:text-[65px] my-1">NIKE BLACK</h2>
              <a
                href="/"
                className="mt-4 text-black border border-black rounded-lg px-8 py-4 no-underline font-bold hover:bg-[#242424] hover:text-white transition-all duration-500"
              >
                SHOP NOW
              </a>
            </div>
            <img
              src="/img/nike.png"
              alt="shoes"
              className="absolute right-36 top-10 z-[111] w-[300px] md:w-[350px] animate-updown hidden md:block"
            />
          </section>
        )}

        {/* slide 2 */}
        {current === 1 && (
          <section className="relative flex justify-around items-center min-h-[calc(100vh-114px)]">
            <div className="relative">
              <span className="absolute top-[245px] left-4 md:left-[120px] w-[110px] h-2.5 bg-[#cd38c4] -z-10 animate-left" />
              <h1 className="font-tangerine text-[60px] md:text-[82px] font-bold relative text-center">
                fashion revolution
              </h1>
              <p className="max-w-[400px] px-4 text-center">
                Lorem ipsum dolor sit amet consectetur adipisicing elit. Esse
                vitae beatae similique itaque consectetur assumenda at dolor
                delectus voluptatem
              </p>
            </div>
            <div className="relative hidden md:block">
              <span className="absolute top-1 right-4 w-[50px] h-[500px] bg-[#d829cf] -z-10 animate-down" />
              <img src="/img/fashion.jpg" alt="fashion" className="relative w-[500px] h-[500px]" />
              <span className="absolute bottom-[72px] right-[495px] w-10 h-[500px] bg-[#fdbffa] z-10 animate-down" />
            </div>
            <button className="absolute bottom-10 hidden md:block bg-gradient-to-b from-[#1767e9] to-[#6495ed] w-[185px] h-[180px] border-none text-white text-[28px] font-bold rounded-[19%_81%_69%_31%/53%_29%_71%_47%] px-10 py-14 cursor-pointer">
              collection here
            </button>
          </section>
        )}

        {/* slide 3 */}
        {current === 2 && (
          <section className="relative flex justify-around items-center bg-gray-100 min-h-[calc(100vh-114px)]">
            <div className="relative hidden lg:block w-[500px] h-[400px]">
              <img src="/img/slide-3-1.jpg" alt="vr-glasses" className="absolute top-5 left-10 z-10 w-[195px] aspect-[195/235] object-cover rounded-[20px] shadow-[5px_5px_1px_#d7d4d4]" />
              <img src="/img/slide-3-2.jpg" alt="vr-glasses" className="absolute top-16 left-52 z-0 w-[195px] aspect-[195/235] object-cover rounded-[20px] shadow-[5px_5px_1px_#d7d4d4]" />
              <img src="/img/slide-3-3.jpg" alt="vr-glasses" className="absolute bottom-5 left-24 z-[5] w-[195px] aspect-[195/235] object-cover rounded-[20px] shadow-[5px_5px_1px_#d7d4d4]" />
              <img src="/img/slide-3-4.jpg" alt="vr-glasses" className="absolute bottom-4 left-[295px] z-[2] w-[195px] aspect-[195/235] object-cover rounded-[20px] shadow-[5px_5px_1px_#d7d4d4]" />
              <img src="/img/slide-3-5.jpg" alt="vr-glasses" className="absolute top-12 left-[380px] w-[195px] aspect-[195/235] object-cover rounded-[20px] shadow-[5px_5px_1px_#d7d4d4]" />
            </div>
            <div className="text-center lg:text-left px-6">
              <h1 className="font-bold max-w-[420px] text-4xl lg:text-[50px]">
                Rentals delivered to your door
              </h1>
              <p className="text-[#4a4343] max-w-[385px]">
                Rent high-quality gear from trusted equipment owners across the
                country
              </p>
              <button className="bg-[#2165d3] text-white border-none rounded-[20px] px-5 py-2.5 cursor-pointer">
                BROWSE PRODUCTS
              </button>
            </div>
          </section>
        )}

        {/* slide 4 */}
        {current === 3 && (
          <section className="relative flex justify-between items-center min-h-[calc(100vh-114px)]">
            <div className="flex flex-col items-start ml-3 md:ml-12 justify-center">
              <h2 className="font-bold pl-12 tracking-wider text-2xl md:text-[40px] m-0">
                Find best furniture here
              </h2>
              <p className="font-raleway pl-12 max-w-[600px] text-sm">
                the geralt the witcher, a mutant monster hunter, is looking for
                his place in a world where people often turn out to be worse
                than the most terrible monsters
              </p>
              <button className="bg-transparent border-2 border-black text-black px-5 py-2.5 font-bold ml-12 mt-4 cursor-pointer hover:bg-[#000000ba] hover:text-white transition-all duration-500">
                Buy Now
              </button>
              <div className="flex mt-5">
                <img
                  src="/img/fur1.png"
                  alt="furniture"
                  className="w-[175px] bg-[#000000ba] mx-5 rounded-[25px] p-2.5 hover:scale-110 transition-transform duration-500"
                />
                <img
                  src="/img/fur2.png"
                  alt="furniture"
                  className="w-[175px] bg-[#000000ba] mx-5 rounded-[25px] p-2.5 hover:scale-110 transition-transform duration-500"
                />
                <img
                  src="/img/fur3.png"
                  alt="furniture"
                  className="w-[175px] bg-[#000000ba] mx-5 rounded-[25px] p-2.5 hover:scale-110 transition-transform duration-500"
                />
              </div>
            </div>
            <div className="relative hidden md:flex flex-col mr-4">
              <img src="/img/slider41.jpg" className="w-[330px] mr-9" alt="furniture" />
              <img src="/img/slider4.jpg" className="absolute w-[250px] right-[245px] top-40" alt="furniture" />
            </div>
          </section>
        )}

        {/* slide 5 */}
        {current === 4 && (
          <section
            className="relative flex items-center justify-center min-h-[calc(100vh-114px)]"
            style={{
              backgroundImage: "url(/img/slide-5.jpg)",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            <div className="flex flex-col max-w-[600px] text-center items-center text-white">
              <h1 className="text-3xl lg:text-[42px] font-normal">
                Discover the assortment of exquisite, high-precision watches
              </h1>
              <button className="bg-transparent text-white border-2 border-[#3b2c1c] px-9 py-3 font-bold text-lg mt-5 cursor-pointer hover:bg-[#3b2c1c] transition-all duration-500">
                Buy Now
              </button>
            </div>
          </section>
        )}
      </div>

      {/* controls */}
      <button
        onClick={() => setCurrent((current - 1 + 5) % 5)}
        className="absolute top-1/2 -translate-y-1/2 left-6 z-[1000] bg-black w-12 h-12 rounded-full flex items-center justify-center cursor-pointer"
      >
        <ChevronLeft className="text-white" />
      </button>
      <button
        onClick={() => setCurrent((current + 1) % 5)}
        className="absolute top-1/2 -translate-y-1/2 right-6 z-[1000] bg-black w-12 h-12 rounded-full flex items-center justify-center cursor-pointer"
      >
        <ChevronRight className="text-white" />
      </button>
    </div>
  );
}

/* ---------------- ads ---------------- */

function Ads() {
  return (
    <section className="flex justify-around bg-black text-white min-h-[60vh] relative overflow-hidden">
      <div className="relative py-6 text-center">
        <h1 className="font-montserrat text-5xl md:text-[72px] mt-[25px] gradient-text m-0">
          HEADPHONES
        </h1>
        <h2 className="font-bangers text-4xl md:text-[52px] gradient-text text-center my-1">
          75% oFF
        </h2>
        <h3 className="font-blinker text-4xl md:text-[62px] font-light tracking-wide m-0">
          PREMIUM SOUND
        </h3>
        <div className="border-l-4 border-[#1767e9] ml-2.5 pl-1.5 text-left inline-block">
          <p>Surround sound experience</p>
          <p>Noise reduction</p>
          <p>Noise isolation</p>
        </div>
        <button className="bg-gradient-to-tr from-[#9a55cf] to-[#697bdc] border-none rounded-[20px] px-5 py-2.5 text-white font-bold absolute bottom-[10%] left-[55%] cursor-pointer hover:bg-gradient-to-tl transition-all duration-500">
          Order now
        </button>
      </div>
      <div className="hidden md:block">
        <img
          src="/img/headphone.png"
          alt="ads"
          className="w-[350px] mt-24"
          style={{
            filter:
              "drop-shadow(-35px 0px 28px #b441c9) drop-shadow(-35px -20px 15px #fff) drop-shadow(20px -20px 20px #b441c9)",
          }}
        />
      </div>
    </section>
  );
}

/* ---------------- brands ---------------- */

const brands = ["zara", "gucci", "nike", "versace", "adidas"];

function BrandCarousel({ brand }: { brand: string }) {
  const images = [1, 2, 3, 4].map((i) => `/img/brands/${brand}-${i}.jpg`);
  const { current, setCurrent } = useCarousel(4, 4000);

  return (
    <div className="relative w-[300px] h-[400px] overflow-hidden group">
      <img
        src={images[current]}
        alt={brand}
        className="w-full h-full object-cover scale-110 group-hover:scale-100 transition-transform duration-700"
      />
      <span className="brand-sweep absolute inset-0" />
      <button
        onClick={() => setCurrent((current - 1 + 4) % 4)}
        className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 text-white rounded-md p-2 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity border-none"
      >
        <ChevronLeft size={18} />
      </button>
      <button
        onClick={() => setCurrent((current + 1) % 4)}
        className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 text-white rounded-md p-2 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity border-none"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

function Brands() {
  return (
    <section className="flex flex-wrap justify-center lg:flex-nowrap">
      {brands.map((brand) => (
        <BrandCarousel key={brand} brand={brand} />
      ))}
    </section>
  );
}

/* ---------------- tabs ---------------- */

function StoreTabs() {
  const [activeTab, setActiveTab] = useState<CategoryId>("best");

  return (
    <section className="px-6 py-6">
      <div className="role-tablist flex gap-4 justify-center mb-4">
        {categories.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`text-xl font-bold rounded-[30px] mr-5 px-4 py-1 cursor-pointer ${
              activeTab === tab.id
                ? "bg-[#000000db] text-white"
                : "bg-transparent text-black hover:bg-[#000000db] hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="container mx-auto max-w-[2000px] px-4">
        <div className="flex flex-wrap justify-center">
          {products
            .filter((p) => p.category === activeTab)
            .map((product) => (
              <Reveal key={product.id} className="mx-3 my-2">
                <ProductCard product={product} />
              </Reveal>
            ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- blogs ---------------- */

interface Blog {
  img: string;
  title: string;
}

const blogs: Blog[] = [
  { img: "/img/blog-1.jpg", title: "new designs out now" },
  { img: "/img/blog-2.jpg", title: "new designs out now" },
  { img: "/img/blog-3.jpg", title: "new designs out now" },
];

function Blogs() {
  return (
    <section className="container mx-auto max-w-[2000px] flex flex-wrap justify-center">
      {blogs.map((blog, i) => (
        <Reveal key={i} className="w-[400px] p-5 mx-5">
          <a href="/" className="text-black no-underline block">
            <img src={blog.img} alt="blog" className="w-full" />
            <h4 className="uppercase font-bold m-2">{blog.title}</h4>
            <p className="text-sm leading-relaxed">
              Lorem ipsum dolor sit, amet consectetur adipisicing elit.
              Assumenda quas dolorum mollitia
            </p>
          </a>
        </Reveal>
      ))}
    </section>
  );
}

/* ---------------- subscribe ---------------- */

function Subscribe() {
  return (
    <section className="relative w-full bg-gray-300 flex flex-col items-center px-9 py-12 text-center">
      <h3 className="bg-[#222] text-white rounded-[10px] px-6 py-4 font-bold text-xl">
        subscribe to our newsletter
      </h3>
      <p className="max-w-[400px]">
        Lorem ipsum dolor, sit amet consectetur adipisicing elit. Vitae ratione
        a tempora
      </p>
      <form className="flex flex-col md:flex-row justify-center items-center gap-3 mt-3">
        <input
          type="email"
          placeholder="email"
          className="w-[340px] md:w-[400px] h-[50px] border-none rounded-[20px] md:rounded-r-none px-5 focus:outline-none"
        />
        <input
          type="button"
          value="subscribe"
          className="bg-[#222] text-white border-none rounded-[20px] md:rounded-l-none px-5 py-2.5 cursor-pointer"
        />
      </form>
    </section>
  );
}

/* ---------------- page ---------------- */

function HomePage() {
  return (
    <>
      <HeroSlider />
      <Ads />
      <Brands />
      <StoreTabs />
      <Blogs />
      <Subscribe />
    </>
  );
}

export default HomePage;