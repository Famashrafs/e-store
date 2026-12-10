import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ResetPasswordPage from "./ResetPasswordPage";

interface FakeResponse {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

function jsonResponse(status: number, body: unknown): FakeResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function renderPage(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <ResetPasswordPage />
    </MemoryRouter>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ResetPasswordPage", () => {
  it("sets the new password and confirms", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);

      if (init?.method === "POST") {
        return Promise.resolve(
          jsonResponse(200, {
            message: "Your password is changed. Sign in with the new one.",
          })
        );
      }

      if (url.includes("/api/auth/reset-password/")) {
        return Promise.resolve(jsonResponse(200, { valid: true }));
      }

      return Promise.resolve(jsonResponse(404, { error: "Not found" }));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderPage("/reset-password?token=abc123");

    await user.type(await screen.findByLabelText("New password"), "brand new passphrase");
    await user.type(
      screen.getByLabelText("Repeat the new password"),
      "brand new passphrase"
    );
    await user.click(screen.getByRole("button", { name: "Save the new password" }));

    expect(
      await screen.findByText("Your password is changed. Sign in with the new one.")
    ).toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/reset-password",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("stops when the two passwords differ", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(
      (_input: RequestInfo | URL, _init?: RequestInit) =>
        Promise.resolve(jsonResponse(200, { valid: true }))
    );
    vi.stubGlobal("fetch", fetchMock);

    renderPage("/reset-password?token=abc123");

    await user.type(await screen.findByLabelText("New password"), "brand new passphrase");
    await user.type(screen.getByLabelText("Repeat the new password"), "something else");
    await user.click(screen.getByRole("button", { name: "Save the new password" }));

    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();

    const posted = fetchMock.mock.calls.filter(
      (call) => (call[1] as RequestInit | undefined)?.method === "POST"
    );
    expect(posted).toHaveLength(0);
  });

  it("shows the expired state for a link that no longer works", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(jsonResponse(200, { valid: false })))
    );

    renderPage("/reset-password?token=stale-token");

    expect(
      await screen.findByText(/This reset link is invalid, already used or expired/)
    ).toBeInTheDocument();
  });

  it("shows the expired state when the link has no token", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(jsonResponse(200, { valid: true })));
    vi.stubGlobal("fetch", fetchMock);

    renderPage("/reset-password");

    expect(
      await screen.findByText(/This reset link is invalid, already used or expired/)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
