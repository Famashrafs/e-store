import { useEffect, useState } from "react";
import type { Product } from "../types";
import { fetchProducts } from "../api/client";

export interface ProductsResult {
  products: Product[];
  loading: boolean;
  error: string | null;
}

/** `query` is the encoded filter string, e.g. "category=best&sort=rating". */
export function useProducts(query = ""): ProductsResult {
  const [state, setState] = useState<ProductsResult>({
    products: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    setState((current) => ({ ...current, loading: true, error: null }));

    fetchProducts(query)
      .then((products) => {
        if (!cancelled) {
          setState({ products, loading: false, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            products: [],
            loading: false,
            error: error instanceof Error ? error.message : "Failed to load products",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  return state;
}
