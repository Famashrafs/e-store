import type { CategoryId, Order, OrdersResponse, Product } from "../types";
import { ApiError, request } from "./http";

/**
 * The admin endpoints. Every call needs a signed-in admin session; the API
 * answers 401 when signed out and 403 for a customer.
 */
/** What the dashboard sends when it adds or edits a product. */
export interface ProductPayload {
  name: string;
  brand: string;
  category: CategoryId;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  image: string;
  /** The gallery, main picture first. Uploaded pictures are /api/images/<id>. */
  images?: string[];
  /** One credit per credited picture; a picture with none shows no credit. */
  imageCredits?: { name: string; url: string; image?: string }[];
  /** Alt text and credit per picture, keyed by the picture's address. */
  imageMeta?: {
    url: string;
    alt?: string;
    credit?: { name: string; url: string };
  }[];
  description: string;
  /** Colourways: name plus the swatch colour. Empty clears the choice. */
  colors?: { name: string; hex: string; image?: string }[];
  /** Size labels. Empty clears the choice. */
  sizes?: string[];
}

/** What the upload route returns for one stored picture. */
export interface UploadedImage {
  url: string;
  bytes: number;
  contentType: string;
}

export const adminApi = {
  products(): Promise<Product[]> {
    return request<Product[]>("/api/admin/products");
  },

  createProduct(payload: ProductPayload): Promise<Product> {
    return request<Product>("/api/admin/products", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateProduct(productId: number, payload: ProductPayload): Promise<Product> {
    return request<Product>(`/api/admin/products/${productId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  /**
   * Stores one picture. `data` is a base64 data URL from prepareImage.
   * Uses XHR rather than fetch because only XHR reports how much of the body
   * has actually been sent, which is what the progress bar shows.
   */
  uploadImage(
    pictures: { full: string; medium: string; small: string },
    onProgress?: (percent: number) => void
  ): Promise<UploadedImage> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/admin/uploads");
      xhr.setRequestHeader("Content-Type", "application/json");
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
        }
      };
      xhr.onload = () => {
        let body: (UploadedImage & { error?: string; fields?: never[] }) | null = null;

        try {
          body = JSON.parse(xhr.responseText) as UploadedImage;
        } catch {
          body = null;
        }

        if (xhr.status >= 200 && xhr.status < 300 && body) {
          onProgress?.(100);
          resolve(body);
          return;
        }

        reject(
          new ApiError(xhr.status, {
            error: body?.error ?? "The picture could not be uploaded",
          })
        );
      };
      xhr.onerror = () =>
        reject(new ApiError(0, { error: "The upload could not reach the server" }));
      xhr.send(
        JSON.stringify({
          data: pictures.full,
          medium: pictures.medium,
          small: pictures.small,
        })
      );
    });
  },

  /** Drops a stored picture nothing points at any more. */
  async deleteUpload(url: string): Promise<void> {
    const id = /^\/api\/images\/([a-f0-9]{24})$/i.exec(url.trim())?.[1];

    if (!id) {
      return;
    }

    try {
      await request<{ deleted: boolean }>(`/api/admin/uploads/${id}`, {
        method: "DELETE",
      });
    } catch (caught) {
      // A picture still used by a saved product is left alone on purpose; the
      // next product save sweeps it once nothing points at it.
      if (!(caught instanceof ApiError) || caught.status >= 500) {
        throw caught;
      }
    }
  },

  setStock(productId: number, stock: number): Promise<Product> {
    return request<Product>(`/api/admin/products/${productId}/stock`, {
      method: "PATCH",
      body: JSON.stringify({ stock }),
    });
  },

  orders(): Promise<OrdersResponse> {
    return request<OrdersResponse>("/api/admin/orders");
  },

  cancelOrder(orderId: string): Promise<{ order: Order }> {
    return request<{ order: Order }>(`/api/admin/orders/${orderId}/cancel`, {
      method: "POST",
    });
  },
};
