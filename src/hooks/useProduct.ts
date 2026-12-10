import { useEffect, useState } from "react";
import type { Product } from "../types";
import { fetchProduct } from "../api/client";
import { ApiError } from "../api/http";

export interface ProductResult {
  product: Product | null;
  loading: boolean;
  error: string | null;
  /** The API answered 404: the product genuinely does not exist. */
  notFound: boolean;
}

export function useProduct(id: string | undefined): ProductResult {
  const [state, setState] = useState<ProductResult>({
    product: null,
    loading: true,
    error: null,
    notFound: false,
  });

  useEffect(() => {
    if (!id) {
      setState({
        product: null,
        loading: false,
        error: "Missing product id",
        notFound: false,
      });
      return;
    }

    let cancelled = false;

    setState({ product: null, loading: true, error: null, notFound: false });

    fetchProduct(id)
      .then((product) => {
        if (!cancelled) {
          setState({ product, loading: false, error: null, notFound: false });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            product: null,
            loading: false,
            error:
              error instanceof Error ? error.message : "Failed to load product",
            notFound: error instanceof ApiError && error.status === 404,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  return state;
}
