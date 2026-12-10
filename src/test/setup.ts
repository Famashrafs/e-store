import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// The API tests run in the node environment, where there is no DOM or storage.
afterEach(() => {
  if (typeof document !== "undefined") {
    cleanup();
  }

  if (typeof window !== "undefined") {
    window.localStorage.clear();
  }
});
