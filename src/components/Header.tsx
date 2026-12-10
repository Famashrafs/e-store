import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import CartMenu from "./CartMenu";
import Logo from "./Logo";
import Avatar from "./Avatar";
import ThemeToggle from "./ThemeToggle";

/**
 * Every entry here opens a page that exists. The shop's three categories are
 * the only product groupings the catalogue has, so they are the whole menu.
 */
const navLinks = [
  { label: "Home", to: "/" },
  { label: "Shop", to: "/shop" },
  { label: "Best Seller", to: "/shop?category=best" },
  { label: "New Arrival", to: "/shop?category=new" },
  { label: "Sale", to: "/shop?category=sale" },
];

const iconButton =
  "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink no-underline transition-colors hover:bg-sand hover:text-gold min-[360px]:h-9 min-[360px]:w-9 sm:h-10 sm:w-10";

const topLink =
  "whitespace-nowrap no-underline text-on-night/85 transition-colors hover:text-gold";

function firstNameOf(name: string, email: string): string {
  return name.trim().split(/\s+/)[0] || email.split("@")[0] || "Account";
}

function Header() {
  const { totalProducts, totalPrice } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const activeQuery = searchParams.get("q") ?? "";
  const [term, setTerm] = useState(activeQuery);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const cartRef = useRef<HTMLDivElement>(null);

  // The URL is the source of truth, including when the browser goes back.
  useEffect(() => {
    setTerm(activeQuery);
  }, [activeQuery]);

  // Every panel closes when the page changes, so a link inside one never
  // leaves it hanging open behind the new page.
  useEffect(() => {
    setMobileMenu(false);
    setSearchOpen(false);
    setAccountOpen(false);
    setCartOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;

      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }

      if (cartRef.current && !cartRef.current.contains(target)) {
        setCartOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountOpen(false);
        setCartOpen(false);
        setMobileMenu(false);
        setSearchOpen(false);
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = term.trim();
    navigate(query ? `/shop?q=${encodeURIComponent(query)}` : "/shop");
    setSearchOpen(false);
    setMobileMenu(false);
  }

  const searchField = (
    <form onSubmit={submitSearch} role="search" className="relative flex items-center">
      <label htmlFor="header-search" className="sr-only">
        Search products
      </label>
      <input
        id="header-search"
        type="search"
        name="q"
        placeholder="Search the store"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        className="h-10 w-full border border-line bg-card pl-9 pr-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none xl:w-[190px] 2xl:w-[240px]"
      />
      <Search
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute left-3 text-muted"
      />
    </form>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-cream">
      {/* announcement strip */}
      <div className="bg-night text-on-night">
        <div className="mx-auto flex h-9 w-full max-w-[90rem] items-center justify-between gap-4 px-4 text-[0.62rem] uppercase tracking-[0.18em] md:px-8">
          <Link to="/shop?category=new" className={topLink}>
            New arrivals
          </Link>
          <ul className="m-0 flex list-none items-center gap-5 p-0">
            <li className="max-sm:hidden">
              <Link to="/wishlist" className={topLink}>
                Wishlist
              </Link>
            </li>
            {user?.role === "admin" ? (
              <li className="max-sm:hidden">
                <Link to="/admin" className={topLink}>
                  Dashboard
                </Link>
              </li>
            ) : null}
            <li>
              {user ? (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="cursor-pointer border-none bg-transparent p-0 text-[0.62rem] uppercase tracking-[0.18em] text-on-night/85 transition-colors hover:text-gold"
                >
                  Sign out
                </button>
              ) : (
                <Link to="/login" className={topLink}>
                  Sign in
                </Link>
              )}
            </li>
          </ul>
        </div>
      </div>

      {/* main row: logo left, links centred, actions right */}
      <div className="mx-auto flex w-full max-w-[90rem] items-center gap-1 px-4 py-3 min-[360px]:gap-1.5 sm:gap-3 md:px-8 xl:grid xl:grid-cols-[auto_minmax(0,1fr)_auto] xl:items-center xl:gap-6">
        <Link
          to="/"
          aria-label="Store home"
          className="flex shrink-0 items-center"
        >
          <Logo
            tone="dark"
            className="h-[26px] w-[64px] object-contain min-[360px]:h-[30px] min-[360px]:w-[80px] sm:w-[100px] xl:h-[38px] xl:w-[127px]"
          />
        </Link>

        <nav aria-label="Main" className="hidden shrink-0 justify-center xl:flex">
          <ul className="m-0 flex list-none items-center gap-8 p-0">
            {navLinks.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="whitespace-nowrap text-[0.72rem] font-bold uppercase tracking-[0.16em] text-ink no-underline transition-colors hover:text-gold"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex min-w-0 items-center gap-0.5 sm:gap-1 xl:ml-0 xl:justify-end xl:gap-2">
          <div className="max-xl:hidden">{searchField}</div>

          <button
            type="button"
            aria-label="Search"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((open) => !open)}
            className={`${iconButton} xl:hidden`}
          >
            <Search size={20} />
          </button>

          <Link
            to="/wishlist"
            aria-label={
              wishlistCount > 0 ? `Wishlist, ${wishlistCount} saved` : "Wishlist"
            }
            className={iconButton}
          >
            <Heart size={20} />
            {wishlistCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-none text-cream">
                {wishlistCount}
              </span>
            )}
          </Link>

          <div ref={cartRef} className="relative flex items-center">
            <button
              type="button"
              onClick={() => setCartOpen((open) => !open)}
              aria-expanded={cartOpen}
              aria-label={
                totalProducts > 0
                  ? `Bag, ${totalProducts} ${
                      totalProducts === 1 ? "item" : "items"
                    }, $${totalPrice}`
                  : "Bag"
              }
              className={`${iconButton} cursor-pointer border-none bg-transparent`}
            >
              <ShoppingBag size={20} />
              {totalProducts > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-none text-cream">
                  {totalProducts}
                </span>
              )}
            </button>

            <div className="ml-1 hidden items-baseline gap-1 2xl:flex">
              <span className="text-[0.58rem] uppercase tracking-[0.16em] text-muted">
                Bag
              </span>
              <span className="text-sm font-bold text-ink">${totalPrice}</span>
            </div>

            {cartOpen && <CartMenu onClose={() => setCartOpen(false)} />}
          </div>

          <ThemeToggle />

          {/* account: picture, name, menu */}
          {user ? (
            <div ref={accountRef} className="relative ml-1">
              <button
                type="button"
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                aria-label={`Account menu for ${user.name || user.email}`}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-card py-1 pl-0.5 pr-0 transition-colors hover:border-ink min-[360px]:pl-1 min-[360px]:pr-1 sm:pr-2 md:pr-3"
              >
                <Avatar
                  name={user.name || user.email}
                  avatarUrl={user.avatarUrl}
                  size={30}
                />
                <span className="max-w-[10ch] truncate text-[0.68rem] font-bold uppercase tracking-[0.12em] text-ink max-md:hidden">
                  {firstNameOf(user.name, user.email)}
                </span>
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className="text-muted max-md:hidden"
                />
              </button>

              {accountOpen && (
                <div className="absolute right-0 top-full z-[60] mt-2 w-60 border border-line bg-card shadow-float">
                  <div className="border-b border-line px-4 py-3">
                    <p className="m-0 truncate text-sm font-bold text-ink">
                      {user.name || "Your account"}
                    </p>
                    <p className="m-0 truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <ul className="m-0 flex list-none flex-col p-0">
                    <li>
                      <Link
                        to="/account"
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink no-underline transition-colors hover:bg-sand"
                      >
                        <User size={16} />
                        My account
                      </Link>
                    </li>
                    {user.role === "admin" ? (
                      <li>
                        <Link
                          to="/admin"
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink no-underline transition-colors hover:bg-sand"
                        >
                          <LayoutDashboard size={16} />
                          Dashboard
                        </Link>
                      </li>
                    ) : null}
                    <li>
                      <button
                        type="button"
                        onClick={() => void signOut()}
                        className="flex w-full cursor-pointer items-center gap-3 border-none bg-transparent px-4 py-2.5 text-left text-sm text-ink transition-colors hover:bg-sand"
                      >
                        <LogOut size={16} />
                        Sign out
                      </button>
                    </li>
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              aria-label="Sign in"
              className={`${iconButton} ml-1`}
            >
              <User size={20} />
            </Link>
          )}

          <button
            type="button"
            aria-label={mobileMenu ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenu}
            onClick={() => setMobileMenu((open) => !open)}
            className={`${iconButton} cursor-pointer border-none bg-transparent xl:hidden`}
          >
            {mobileMenu ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* phone search */}
      {searchOpen && (
        <div className="border-t border-line bg-cream px-4 py-3 xl:hidden">
          {searchField}
        </div>
      )}

      {/* phone menu */}
      {mobileMenu && (
        <nav aria-label="Menu" className="border-t border-line bg-cream xl:hidden">
          <ul className="m-0 flex list-none flex-col p-0">
            {navLinks.map((link) => (
              <li key={link.to} className="border-b border-line/70">
                <Link
                  to={link.to}
                  className="block px-5 py-3 text-sm font-bold uppercase tracking-[0.16em] text-ink no-underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="border-b border-line/70">
              <Link
                to="/wishlist"
                className="block px-5 py-3 text-sm font-bold uppercase tracking-[0.16em] text-ink no-underline"
              >
                Wishlist
              </Link>
            </li>
            <li className="border-b border-line/70">
              <Link
                to={user ? "/account" : "/login"}
                className="block px-5 py-3 text-sm font-bold uppercase tracking-[0.16em] text-ink no-underline"
              >
                {user ? "My account" : "Sign in"}
              </Link>
            </li>
            {user?.role === "admin" ? (
              <li>
                <Link
                  to="/admin"
                  className="block px-5 py-3 text-sm font-bold uppercase tracking-[0.16em] text-ink no-underline"
                >
                  Dashboard
                </Link>
              </li>
            ) : null}
          </ul>
        </nav>
      )}
    </header>
  );
}

export default Header;
