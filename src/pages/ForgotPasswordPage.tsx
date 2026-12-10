import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import { ApiError, authApi } from "../api/auth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const labelClass = "text-[0.65rem] font-bold uppercase tracking-[0.18em] text-muted";

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldError(null);

    if (!EMAIL_PATTERN.test(email.trim())) {
      setFieldError("Enter a valid email address");
      return;
    }

    setSubmitting(true);

    try {
      const { message } = await authApi.forgotPassword(email.trim());

      setSentMessage(message);
    } catch (error) {
      if (error instanceof ApiError) {
        const field = error.fields.find((entry) => entry.field === "email");

        setFieldError(field ? field.message : null);
        setFormError(error.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Password"
      headline="Let's get you back in."
      note="Enter the email on your account. The link we send works once and expires in 60 minutes."
    >
      <h2 className="m-0 text-2xl font-black tracking-[-0.02em] text-ink">
        Forgot password
      </h2>

      {sentMessage !== null ? (
        <div>
          <p className="m-0 mt-4 text-base leading-relaxed text-ink" role="status">
            {sentMessage}
          </p>
          <p className="m-0 mt-3 text-sm text-muted">
            Nothing in your inbox? Check the spam folder, then try again in a few
            minutes.
          </p>
          <Link
            to="/login"
            className="mt-8 inline-block rounded-md border-2 border-ink bg-ink px-6 py-3 text-base font-bold text-cream no-underline transition-colors hover:bg-night hover:text-on-night hover:text-on-night"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form className="mt-7" onSubmit={handleSubmit} noValidate>
          <p className="m-0 mb-6 text-sm leading-relaxed text-muted">
            We never say whether an address has an account, so the answer looks
            the same either way.
          </p>

          {formError !== null && (
            <p
              role="alert"
              className="mt-0 mb-5 rounded border border-sale/40 bg-sale/10 px-3 py-2 text-sm text-sale"
            >
              {formError}
            </p>
          )}

          <label htmlFor="reset-email" className={labelClass}>
            Email
          </label>
          <input
            id="reset-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            aria-invalid={fieldError ? true : undefined}
            className={`w-full bg-transparent border-b-2 ${
              fieldError ? "border-red-700" : "border-ink/25"
            } py-3 text-base text-ink placeholder-muted/70 focus:outline-none focus:border-ink transition-colors`}
          />
          {fieldError !== null && (
            <p className="mt-1 mb-0 text-sm text-red-800">{fieldError}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-8 w-full cursor-pointer rounded-md border-2 border-ink bg-ink py-3 text-base font-bold text-cream transition-colors hover:bg-night hover:text-on-night hover:text-on-night disabled:opacity-60"
          >
            {submitting ? "Sending…" : "Send the link"}
          </button>

          <Link
            to="/login"
            className="mt-6 inline-block text-sm text-ink underline decoration-gold underline-offset-4"
          >
            Back to sign in
          </Link>
        </form>
      )}
    </AuthShell>
  );
}

export default ForgotPasswordPage;
