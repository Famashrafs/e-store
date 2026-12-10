import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import LoginPage from "./LoginPage";
import { AuthProvider } from "../context/AuthContext";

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

function renderLoginPage() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </MemoryRouter>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LoginPage", () => {
  it("shows the server message when the credentials are wrong", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);

      if (url.endsWith("/api/auth/me")) {
        return Promise.resolve(jsonResponse(401, { error: "You need to sign in" }));
      }

      return Promise.resolve(
        jsonResponse(401, { error: "Invalid email or password" })
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    renderLoginPage();

    await user.type(
      await screen.findByPlaceholderText("Email"),
      "fam@example.com"
    );
    await user.type(screen.getByPlaceholderText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Login" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Invalid email or password");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/login",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("blocks a short password before calling the API", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((_input: RequestInfo | URL) =>
      Promise.resolve(jsonResponse(401, { error: "You need to sign in" }))
    );
    vi.stubGlobal("fetch", fetchMock);

    renderLoginPage();

    await user.type(
      await screen.findByPlaceholderText("Email"),
      "fam@example.com"
    );
    await user.type(screen.getByPlaceholderText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Login" }));

    expect(
      await screen.findByText("Password must be at least 8 characters")
    ).toBeInTheDocument();

    const posted = fetchMock.mock.calls.filter((call) =>
      String(call[0]).includes("/api/auth/login")
    );
    expect(posted).toHaveLength(0);
  });

  it("switches between login and sign up from the icon toggle", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(jsonResponse(401, { error: "You need to sign in" })))
    );

    renderLoginPage();

    await screen.findByPlaceholderText("Email");

    const signUpSide = screen.getByRole("button", { name: "Create account" });

    expect(signUpSide).toHaveAttribute("aria-pressed", "false");

    await user.click(signUpSide);

    expect(await screen.findByPlaceholderText("Confirm Password")).toBeInTheDocument();
    expect(signUpSide).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.queryByPlaceholderText("Confirm Password")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Login" })).toBeInTheDocument();
  });

  it("shows the signed-in state after a successful login", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);

        if (url.endsWith("/api/auth/me")) {
          return Promise.resolve(
            jsonResponse(401, { error: "You need to sign in" })
          );
        }

        return Promise.resolve(
          jsonResponse(200, {
            user: { id: "1", email: "fam@example.com", name: "Fam Ashraf" },
          })
        );
      })
    );

    renderLoginPage();

    await user.type(
      await screen.findByPlaceholderText("Email"),
      "fam@example.com"
    );
    await user.type(screen.getByPlaceholderText("Password"), "correct-horse");
    await user.click(screen.getByRole("button", { name: "Login" }));

    expect(await screen.findByText("You are signed in")).toBeInTheDocument();
    expect(screen.getByText("fam@example.com")).toBeInTheDocument();
  });
});
