import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

function Footer() {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY >= window.innerHeight);
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <footer className="w-full bg-[#000000db] text-white flex flex-wrap py-16 px-10 lg:px-28 gap-8">
        <div className="w-full lg:w-[20%] mx-5">
          <img
            src="/img/logoWhite.png"
            alt="logo"
            className="w-[170px] h-[100px] mb-4"
          />
          <p className="text-sm leading-relaxed">
            Lorem ipsum dolor sit amet consectetur adipisicing elit. Earum
            obcaecati voluptate vel! Vel repudiandae blanditiis officia!
          </p>
          <div className="flex gap-2 mt-4">
            <img src="/img/visa.jpg" alt="" className="w-[75px] h-[40px]" />
            <img src="/img/mastercard.png" alt="" className="w-[75px] h-[40px]" />
            <img src="/img/paypal.png" alt="" className="w-[75px] h-[40px]" />
          </div>
        </div>
        <div className="w-full lg:w-[20%] mx-5">
          <h4 className="mt-10 lg:mt-16 font-bold">About</h4>
          <p className="my-3"><Link to="/" className="text-white no-underline hover:text-gray-400">about us</Link></p>
          <p className="my-3"><Link to="/" className="text-white no-underline hover:text-gray-400">career</Link></p>
          <p className="my-3"><Link to="/" className="text-white no-underline hover:text-gray-400">privacy policy</Link></p>
        </div>
        <div className="w-full lg:w-[20%] mx-5">
          <h4 className="mt-10 lg:mt-16 font-bold">Help</h4>
          <p className="my-3"><Link to="/" className="text-white no-underline hover:text-gray-400">Help center</Link></p>
          <p className="my-3"><Link to="/" className="text-white no-underline hover:text-gray-400">FAQ</Link></p>
          <p className="my-3"><Link to="/" className="text-white no-underline hover:text-gray-400">accessibility</Link></p>
        </div>
        <div className="w-full lg:w-[20%] mx-5">
          <h4 className="mt-10 lg:mt-16 font-bold">More</h4>
          <p className="my-3"><Link to="/" className="text-white no-underline hover:text-gray-400">Blog</Link></p>
          <p className="my-3"><Link to="/" className="text-white no-underline hover:text-gray-400">Our story</Link></p>
          <p className="my-3"><Link to="/" className="text-white no-underline hover:text-gray-400">Products</Link></p>
          <p className="my-3"><Link to="/" className="text-white no-underline hover:text-gray-400">shipping</Link></p>
        </div>
        <div className="w-full lg:w-[20%] mx-5">
          <h4 className="mt-10 lg:mt-16 font-bold">Contact</h4>
          <div className="flex items-center gap-2 mt-3 mb-5">
            <img src="/img/address.png" alt="address" className="w-5 h-5" />
            <span className="text-sm">93 NORTH 9TH STREET, BROOKLYN NY 11211</span>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <img src="/img/site.png" alt="site" className="w-5 h-5" />
            <span>www.e-store.com</span>
          </div>
          <div className="flex gap-1">
            <img
              src="/img/instagram.png"
              alt="instagram"
              className="w-8 h-8 cursor-pointer hover:scale-110 transition-all grayscale hover:grayscale-0"
            />
            <img
              src="/img/facebook.png"
              alt="facebook"
              className="w-8 h-8 cursor-pointer hover:scale-110 transition-all grayscale hover:grayscale-0"
            />
            <img
              src="/img/twitter.png"
              alt="twitter"
              className="w-8 h-8 cursor-pointer hover:scale-110 transition-all grayscale hover:grayscale-0"
            />
            <img
              src="/img/linkedin.png"
              alt="linkedin"
              className="w-8 h-8 cursor-pointer hover:scale-110 transition-all grayscale hover:grayscale-0"
            />
          </div>
        </div>
      </footer>
      <div className="flex items-center justify-center bg-[#181515] text-white py-2">
        <p className="mx-3 text-sm">made by Fam Ashraf</p>
        <span className="text-sm">&copy;</span>
      </div>

      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-5 right-5 z-50 w-12 h-12 bg-gray-200 rounded-full border-none cursor-pointer flex items-center justify-center shadow-lg"
        >
          <ArrowUp size={28} />
        </button>
      )}
    </>
  );
}

export default Footer;