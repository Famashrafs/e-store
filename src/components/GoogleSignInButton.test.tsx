import { afterEach, describe, expect, it, vi } from "vitest";
import { render, waitFor } from "@testing-library/react";

const CLIENT_ID = "test-client-id.apps.googleusercontent.com";

interface InitializeOptions {
  client_id: string;
  callback: (response: { credential?: string }) => void;
}

async function loadButton() {
  vi.resetModules();

  const module = await import("./GoogleSignInButton");

  return module.default;
}

afterEach(() => {
  vi.unstubAllEnvs();
  delete window.google;
});

describe("GoogleSignInButton", () => {
  it("renders nothing when no Google client id is configured", async () => {
    vi.stubEnv("VITE_GOOGLE_CLIENT_ID", "");

    const Button = await loadButton();
    const { container } = render(<Button onCredential={() => {}} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("asks Google for the button and hands the id token back", async () => {
    vi.stubEnv("VITE_GOOGLE_CLIENT_ID", CLIENT_ID);

    let capturedCallback: ((response: { credential?: string }) => void) | null = null;
    const renderButton = vi.fn();
    const initialize = vi.fn((options: InitializeOptions) => {
      capturedCallback = options.callback;
    });

    window.google = {
      accounts: {
        id: { initialize, renderButton },
      },
    };

    const Button = await loadButton();
    const onCredential = vi.fn();

    render(<Button onCredential={onCredential} />);

    await waitFor(() => expect(renderButton).toHaveBeenCalled());

    expect(initialize).toHaveBeenCalledWith(
      expect.objectContaining({ client_id: CLIENT_ID })
    );

    capturedCallback!({ credential: "google-id-token" });

    expect(onCredential).toHaveBeenCalledWith("google-id-token");
  });

  it("ignores a dismissed account picker", async () => {
    vi.stubEnv("VITE_GOOGLE_CLIENT_ID", CLIENT_ID);

    let capturedCallback: ((response: { credential?: string }) => void) | null = null;

    window.google = {
      accounts: {
        id: {
          initialize: vi.fn((options: InitializeOptions) => {
            capturedCallback = options.callback;
          }),
          renderButton: vi.fn(),
        },
      },
    };

    const Button = await loadButton();
    const onCredential = vi.fn();

    render(<Button onCredential={onCredential} />);

    await waitFor(() => expect(capturedCallback).not.toBeNull());

    capturedCallback!({});

    expect(onCredential).not.toHaveBeenCalled();
  });
});
