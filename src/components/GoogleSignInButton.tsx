import { useEffect, useRef, useState } from "react";

/**
 * Real Google sign-in through Google Identity Services.
 *
 * The button is rendered by Google itself into this div, so the look and the
 * account picker are Google's. The id token it hands back is posted to our own
 * API, which verifies it before creating a session. No client secret is used.
 *
 * With VITE_GOOGLE_CLIENT_ID unset nothing renders, so the page never shows a
 * button that cannot work.
 */

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "").trim();
const SCRIPT_ID = "google-identity-services";
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize(options: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    ux_mode?: "popup" | "redirect";
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: {
      type?: "standard" | "icon";
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill" | "circle" | "square";
      logo_alignment?: "left" | "center";
      width?: number;
    }
  ): void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

export function googleSignInConfigured(): boolean {
  return CLIENT_ID !== "";
}

let scriptPromise: Promise<GoogleAccountsId> | null = null;

function loadGoogleIdentity(): Promise<GoogleAccountsId> {
  const ready = window.google?.accounts?.id;

  if (ready) {
    return Promise.resolve(ready);
  }

  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<GoogleAccountsId>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    const script = existing ?? document.createElement("script");

    const settle = () => {
      const api = window.google?.accounts?.id;

      if (api) {
        resolve(api);
      } else {
        scriptPromise = null;
        reject(new Error("Google sign-in did not load"));
      }
    };

    script.addEventListener("load", settle);
    script.addEventListener("error", () => {
      scriptPromise = null;
      reject(new Error("Google sign-in did not load"));
    });

    if (!existing) {
      script.id = SCRIPT_ID;
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });

  return scriptPromise;
}

export interface GoogleSignInButtonProps {
  onCredential: (credential: string) => void;
  text?: "signin_with" | "signup_with" | "continue_with";
  width?: number;
}

export default function GoogleSignInButton({
  onCredential,
  text = "continue_with",
  width = 320,
}: GoogleSignInButtonProps) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!googleSignInConfigured()) {
      return;
    }

    let cancelled = false;

    loadGoogleIdentity()
      .then((api) => {
        if (cancelled || !container.current) {
          return;
        }

        api.initialize({
          client_id: CLIENT_ID,
          callback: (response) => {
            if (response.credential) {
              onCredential(response.credential);
            }
          },
          ux_mode: "popup",
          cancel_on_tap_outside: true,
        });

        api.renderButton(container.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text,
          shape: "rectangular",
          logo_alignment: "left",
          width,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [onCredential, text, width]);

  if (!googleSignInConfigured()) {
    return null;
  }

  if (failed) {
    return (
      <p className="text-sm text-ink m-0">
        Google sign-in could not load. Check your connection and reload the
        page.
      </p>
    );
  }

  return <div ref={container} className="flex justify-center" />;
}
