import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUp } from "lucide-react";
import Logo from "./Logo";

/**
 * Sample store details for the demo. They are placeholders, not the real shop
 * details: the address, the phone number, the domain and the social handles
 * are all invented and marked as sample data in the footer itself. Swap them
 * for the real ones before the site goes anywhere public.
 */
const storeDetails = {
  blurb:
    "Clothing, shoes and everyday things picked for people who want good pieces without the fuss.",
  address: "24 Sharia El-Geish, Assiut 71515, Egypt",
  phone: "+20 100 000 0000",
  phoneHref: "tel:+201000000000",
  email: "hello@e-store.example",
  site: "www.e-store.example",
  siteHref: "https://www.e-store.example",
};

const socialLinks = [
  { label: "Instagram", href: "https://www.instagram.com/e-store.example" },
  { label: "Facebook", href: "https://www.facebook.com/e-store.example" },
  { label: "X", href: "https://x.com/e_store_example" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/e-store-example" },
];

/**
 * Links that go somewhere real. The shop pages, the cart, the wishlist and
 * the sign-in are the only destinations this site has, so they are the only
 * ones listed here.
 */
const footerLinks = [
  { label: "Best Seller", to: "/shop?category=best" },
  { label: "New Arrival", to: "/shop?category=new" },
  { label: "Sale", to: "/shop?category=sale" },
  { label: "All products", to: "/shop" },
  { label: "Wishlist", to: "/wishlist" },
  { label: "Cart", to: "/cart" },
  { label: "Sign in", to: "/login" },
];

const detailLabel =
  "text-[0.65rem] font-bold uppercase tracking-[0.18em] text-on-night/50";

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
      <footer className="bg-night px-6 py-12 text-on-night">
        <div className="mx-auto max-w-[80rem]">
          <div className="flex flex-col gap-10 lg:flex-row lg:justify-between">
            <div className="max-w-[22rem]">
              <Link to="/" aria-label="Store home" className="inline-flex">
                <Logo
                  tone="light"
                  className="h-[52px] w-[176px] object-contain object-left"
                />
              </Link>
              <p className="mt-5 text-sm leading-relaxed text-on-night/70">
                {storeDetails.blurb}
              </p>
            </div>

            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
              <div>
                <p className={`m-0 ${detailLabel}`}>Visit</p>
                <address className="mt-3 text-sm not-italic leading-relaxed text-on-night/80">
                  {storeDetails.address}
                </address>
              </div>

              <div>
                <p className={`m-0 ${detailLabel}`}>Call</p>
                <p className="mt-3 text-sm">
                  <a
                    href={storeDetails.phoneHref}
                    className="text-on-night/80 no-underline transition-colors hover:text-gold"
                  >
                    {storeDetails.phone}
                  </a>
                </p>
                <p className={`m-0 mt-6 ${detailLabel}`}>Write</p>
                <p className="mt-3 text-sm">
                  <a
                    href={`mailto:${storeDetails.email}`}
                    className="text-on-night/80 no-underline transition-colors hover:text-gold"
                  >
                    {storeDetails.email}
                  </a>
                </p>
              </div>

              <div>
                <p className={`m-0 ${detailLabel}`}>Site</p>
                <p className="mt-3 text-sm">
                  <a
                    href={storeDetails.siteHref}
                    className="text-on-night/80 no-underline transition-colors hover:text-gold"
                  >
                    {storeDetails.site}
                  </a>
                </p>
              </div>

              <div>
                <p className={`m-0 ${detailLabel}`}>Follow</p>
                <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
                  {socialLinks.map((social) => (
                    <li key={social.label}>
                      <a
                        href={social.href}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-on-night/80 no-underline transition-colors hover:text-gold"
                      >
                        {social.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <nav aria-label="Footer" className="mt-10 border-t border-on-night/10 pt-8">
            <ul className="m-0 flex list-none flex-wrap gap-x-7 gap-y-3 p-0">
              {footerLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-xs font-bold uppercase tracking-[0.16em] text-on-night/80 no-underline transition-colors hover:text-gold"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </footer>

      <div className="bg-night px-6 pb-8 text-on-night/60">
        <div className="mx-auto flex max-w-[80rem] flex-wrap items-center justify-between gap-2 border-t border-on-night/10 pt-6 text-[0.7rem] uppercase tracking-[0.18em]">
          <p className="m-0">&copy; {new Date().getFullYear()} Store</p>
          <p className="m-0">Store details and social links are sample data</p>
          <p className="m-0">made by Fam Ashraf</p>
        </div>
      </div>

      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          className="fixed bottom-5 right-5 z-50 flex h-12 w-12 cursor-pointer items-center justify-center border-none bg-cream text-ink shadow-float"
        >
          <ArrowUp size={24} />
        </button>
      )}
    </>
  );
}

export default Footer;
