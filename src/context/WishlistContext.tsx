import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { fetchProducts } from "../api/client";
import type { Product, WishlistContextValue } from "../types";

/**
 * Its own key, separate from the cart: the wishlist is a saved-for-later list,
 * not a pending purchase, and clearing one must never touch the other.
 */
const WISHLIST_KEY = "wishlist";

const WishlistContext = createContext<WishlistContextValue | undefined>(
  undefined
);

function isProductId(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

/** Only ids are persisted. Anything else in storage is dropped, not trusted. */
function loadWishlist(): number[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const stored = window.localStorage.getItem(WISHLIST_KEY);

    if (!stored) {
      return [];
    }

    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return [];
    }

    const ids: number[] = [];

    for (const value of parsed) {
      if (isProductId(value) && !ids.includes(value)) {
        ids.push(value);
      }
    }

    return ids;
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<number[]>(loadWishlist);
  const [catalog, setCatalog] = useState<Product[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attemptRef = useRef(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids));
    } catch {
      // Storage can be unavailable in privacy-restricted browser contexts.
    }
  }, [ids]);

  const load = useCallback(() => {
    const attempt = attemptRef.current + 1;
    attemptRef.current = attempt;
    setLoading(true);
    setError(null);

    fetchProducts()
      .then((products) => {
        if (attemptRef.current === attempt) {
          setCatalog(products);
          setLoading(false);
        }
      })
      .catch((caught: unknown) => {
        if (attemptRef.current === attempt) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Failed to load your wishlist"
          );
          setLoading(false);
        }
      });
  }, []);

  // One catalog request is enough to validate every saved id. It is only made
  // when there is something saved, and only retried after refresh().
  useEffect(() => {
    if (ids.length > 0 && catalog === null && !loading && error === null) {
      load();
    }
  }, [ids.length, catalog, loading, error, load]);

  // Drop saved ids the catalog no longer has, so the count never lies.
  useEffect(() => {
    if (!catalog) {
      return;
    }

    const available = new Set(catalog.map((product) => product.id));

    if (ids.some((id) => !available.has(id))) {
      setIds((current) => current.filter((id) => available.has(id)));
    }
  }, [catalog, ids]);

  const products = useMemo(() => {
    if (!catalog) {
      return [];
    }

    const byId = new Map(catalog.map((product) => [product.id, product]));

    return ids
      .map((id) => byId.get(id))
      .filter((product): product is Product => product !== undefined);
  }, [catalog, ids]);

  const isWishlisted = useCallback(
    (productId: number) => ids.includes(productId),
    [ids]
  );

  const toggleWishlist = useCallback((productId: number) => {
    setIds((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [productId, ...current]
    );
  }, []);

  const removeFromWishlist = useCallback((productId: number) => {
    setIds((current) => current.filter((id) => id !== productId));
  }, []);

  const refresh = useCallback(() => {
    setError(null);
    setCatalog(null);
  }, []);

  return (
    <WishlistContext.Provider
      value={{
        ids,
        products,
        count: ids.length,
        loading,
        error,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        refresh,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);

  if (context === undefined) {
    throw new Error("useWishlist must be used within WishlistProvider");
  }

  return context;
}
