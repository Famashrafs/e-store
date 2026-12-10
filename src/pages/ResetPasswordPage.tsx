import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import { ApiError, authApi } from "../api/auth";

const MIN_PASSWORD_LENGTH = 8;
const labelClass = "text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted";
const inputClass =
  "w-full bg-transparent border-b-2 border-ink/25 py-3 text-base text-ink placeholder-muted/70 focus:outline-none focus:border-ink transition-colors";

type TokenState = "checking" | "valid" | "invalid";

function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get("token") ?? "").trim();
  const [tokenState, setTokenState] = useState<TokenState>("checking");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  useEffect(() => {
    if (token === "") {
      setTokenState("invalid");
      return;
    }

    let cancelled = false;

    authApi
      .checkResetToken(token)
      .then(({ valid }) => {
        if (!cancelled) {
          setTokenState(valid ? "valid" : "invalid");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTokenState("invalid");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldError(null);
    setFormError(null);

    if (password.length < MIN_PASSWORD_LENGTH) {
      setFieldError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      return;
    }

    if (password !== confirmPassword) {
      setFieldError("Passwords do not match");
      return;
    }

    setSubmitting(true);

    try {
      const { message } = await authApi.resetPassword({ token, password });

      setDoneMessage(message);
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);

        if (error.status === 400) {
          setTokenState("invalid");
        }
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const headline =
    doneMessage !== null
      ? "Back in, with a new password."
      : tokenState === "invalid"
        ? "That link is spent."
        : "Pick a new password.";

  return (
    <AuthShell
      eyebrow="Password"
      headline={headline}
      note="A reset link works once, expires in 60 minutes, and signs every other device out when it is used."
    >
      <h2 className="m-0 text-2xl font-black tracking-[-0.02em] text-ink">
        Set a new password
      </h2>

      {tokenState === "checking" && (
        <p className="m-0 mt-4 text-base text-ink" role="status">
          Checking your link…
        </p>
      )}

      {tokenState === "invalid" && (
        <div>
          <p className="m-0 mt-4 text-base leading-relaxed text-ink" role="alert">
            This reset link is invalid, already used or expired.
          </p>
          <Link
            to="/forgot-password"
            className="mt-8 inline-block rounded-md border-2 border-ink bg-ink px-6 py-3 text-base font-bold text-cream no-underline transition-colors hover:bg-night hover:text-on-night hover:text-on-night"
          >
            Request a new link
          </Link>
        </div>
      )}

      {tokenState === "valid" && doneMessage === null && (
        <form className="mt-7" onSubmit={handleSubmit} noValidate>
          <p className="m-0 mb-6 text-sm leading-relaxed text-muted">
            At least {MIN_PASSWORD_LENGTH} characters. Choose something you have
            not used here before.
          </p>

          {formError !== null && (
            <p
              role="alert"
              className="mt-0 mb-5 rounded border border-sale/40 bg-sale/10 px-3 py-2 text-sm text-sale"
            >
              {formError}
            </p>
          )}

          <div className="mb-5">
            <label htmlFor="new-password" className={labelClass}>
              New password
            </label>
            <input
              id="new-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="confirm-password" className={labelClass}>
              Repeat the new password
            </label>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              className={inputClass}
            />
          </div>

          {fieldError !== null && (
            <p className="mt-2 mb-0 text-sm text-red-800">{fieldError}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-8 w-full cursor-pointer rounded-md border-2 border-ink bg-ink py-3 text-base font-bold text-cream transition-colors hover:bg-night hover:text-on-night hover:text-on-night disabled:opacity-60"
          >
            {submitting ? "Saving…" : "Save the new password"}
          </button>
        </form>
      )}

      {doneMessage !== null && (
        <div>
          <p className="m-0 mt-4 text-base leading-relaxed text-ink" role="status">
            {doneMessage}
          </p>
          <p className="m-0 mt-3 text-sm text-muted">
            Every other device has been signed out.
          </p>
          <Link
            to="/login"
            className="mt-8 inline-block rounded-md border-2 border-ink bg-ink px-6 py-3 text-base font-bold text-cream no-underline transition-colors hover:bg-night hover:text-on-night hover:text-on-night"
          >
            Sign in
          </Link>
        </div>
      )}
    </AuthShell>
  );
}

export default ResetPasswordPage;
